"""Typed capacity and shared statements must survive source and reference checks."""
import copy
import json
from pathlib import Path

import pytest
from pydantic import ValidationError

import refresh
from schema import Claim, ClaimsPayload, Project, ProjectsPayload

ROOT = Path(__file__).resolve().parents[1]


def claim(**overrides):
    return Claim(id='shared', company_slug='amazon', theme='energy', statement='We pay for the power.',
                 source_url='https://example.com/statement', source_title='Company statement',
                 captured_at='2026-11-29', **overrides)


def project():
    records = json.loads((ROOT / 'data/seed/projects.json').read_text())['projects']
    return copy.deepcopy(next(p for p in records if p['id'] == 'brookfield-paducah-ky'))


@pytest.mark.parametrize('field', [name for name in Project.model_fields if name.endswith('_capacity_mw')])
def test_capacity_types_are_independent_nonnegative_and_value_bound(field):
    record = project()
    record['field_evidence'] = {}
    record[field] = -1
    with pytest.raises(ValidationError):
        Project.model_validate(record)
    record = project()
    record[field] += 1
    with pytest.raises(ValidationError, match='stale evidence'):
        Project.model_validate(record)


def test_legacy_site_reference_is_compatible_but_cannot_conflict_with_membership():
    assert claim(project_id='one').project_ids == ['one']
    shared = claim(project_ids=['one', 'two'], aliases=['old-two'])
    assert shared.project_id is None
    assert shared.project_ids == ['one', 'two']
    with pytest.raises(ValidationError, match='conflicts'):
        claim(project_id='one', project_ids=['one', 'two'])
    with pytest.raises(ValidationError, match='duplicate'):
        claim(project_ids=['one', 'one'])


def test_alias_cannot_collide_with_another_canonical_id_or_alias():
    first = claim(aliases=['retired'])
    other = first.model_copy(update={'id': 'retired', 'aliases': []})
    with pytest.raises(ValidationError, match='Duplicate claim ids'):
        ClaimsPayload(generated_at='2026-11-29', claims=[first, other])


def test_legacy_normalization_precedes_site_list_evidence_validation():
    data = claim(project_id='one').model_dump(mode='json', exclude_none=True)
    data.pop('project_ids')  # Legacy input does not have the new list field.
    data['field_evidence'] = {'project_ids': {
        'value': [], 'status': 'unverified', 'basis': 'unmatched',
        'checked_at': '2026-11-29', 'limitation': 'Site linkage not checked.',
        'sources': [{'url': 'https://example.com/statement'}],
    }}
    with pytest.raises(ValidationError, match='stale evidence'):
        Claim.model_validate(data)
    data['field_evidence']['project_ids']['value'] = ['one']
    validated = Claim.model_validate(data)
    assert validated.project_ids == validated.field_evidence['project_ids'].value == ['one']


def test_null_agreement_conflict_survives_compact_payload():
    record = claim(formal_agreement=None)
    compact = record.model_dump(mode='json', exclude_none=True)
    assert 'formal_agreement' in compact and compact['formal_agreement'] is None
    assert Claim.model_validate(compact).formal_agreement is None
    assert claim().formal_agreement is False


def test_ratepayer_reference_resolves_alias_and_checks_all_explicit_sites():
    payloads = {name: refresh._load_payload(name, model) for name, model in refresh.PAYLOAD_FILES.items()}
    statements = payloads['claims']
    p = next(p for p in payloads['projects'].projects if p.ratepayer and p.ratepayer.evidence_claim_id)
    current = next(c for c in statements.claims if p.ratepayer.evidence_claim_id in [c.id, *c.aliases])
    old_id = p.ratepayer.evidence_claim_id
    current.aliases.append('reference-before-canonicalization')
    p.ratepayer.evidence_claim_id = 'reference-before-canonicalization'
    args = [payloads[name] for name in ['companies', 'claims', 'projects', 'responses']]
    assert refresh._check_cross_refs(*args) == []
    current.project_id = None
    current.project_ids = [pid for pid in current.project_ids if pid != p.id]
    assert any('not this one' in error and p.id in error for error in refresh._check_cross_refs(*args))


def test_typed_capacity_satisfies_presence_audit_without_recreating_legacy_number():
    record = Project.model_validate(project())
    record.field_evidence = {}  # Presence audit fixture; source binding is tested separately.
    record.power_mw = None
    critical, medium = refresh._audit_missing_commitments(
        ProjectsPayload(generated_at='2026-11-29', projects=[record]),
        refresh._load_payload('signatories', refresh.PAYLOAD_FILES['signatories']))
    missing = critical.get(record.id, medium.get(record.id, {})).get('missing', [])
    assert 'capacity' not in missing
    record.electrical_capacity_mw = record.it_capacity_mw = record.generation_capacity_mw = None
    critical, medium = refresh._audit_missing_commitments(
        ProjectsPayload(generated_at='2026-11-29', projects=[record]),
        refresh._load_payload('signatories', refresh.PAYLOAD_FILES['signatories']))
    assert 'capacity' in critical.get(record.id, medium.get(record.id, {})).get('missing', [])


def test_migration_preserves_retired_ids_and_does_not_duplicate_storage_as_generation():
    claims = refresh._load_payload('claims', ClaimsPayload).claims
    lookup = {identifier: c for c in claims for identifier in [c.id, *c.aliases]}
    archive = json.loads((ROOT / 'notes/refresh/2026-11-29/statement-applied-changes.json').read_text())
    for group in archive:
        canonical = lookup[group['canonical_id']]
        for original in group['original_records']:
            assert lookup[original['id']] is canonical
            assert original['statement'] == canonical.statement
    paducah = Project.model_validate(project())
    assert paducah.generation_capacity_mw == 2000  # 2.6 GW storage is a separate quantity.
    assert 'battery' in paducah.field_evidence['generation_capacity_mw'].limitation
