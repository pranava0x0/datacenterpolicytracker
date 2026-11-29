"""Contract tests for field-level source evidence and its refresh exports."""

from __future__ import annotations

import csv
import importlib.util
import io
import json
import re
from datetime import date
from pathlib import Path

import pytest
from pydantic import ValidationError

import refresh
import schema
from schema import FieldEvidence, Project, ProjectsPayload


ROOT = Path(__file__).resolve().parents[1]
JS_MODULE = ROOT / "docs" / "field-evidence.js"
BACKFILL_MODULE = ROOT / "scripts" / "backfill_field_evidence.py"


def _backfill_module():
    spec = importlib.util.spec_from_file_location("backfill_field_evidence", BACKFILL_MODULE)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _project_data() -> dict:
    seed = json.loads((ROOT / "data" / "seed" / "projects.json").read_text())
    return next(record for record in seed["projects"] if len(record.get("updates", [])) > 1)


def _source(**updates) -> dict:
    return {
        "url": "https://example.com/source",
        "title": "Source title",
        "quote": "The site has 42 jobs.",
        "published_at": "2025-02-03",
        **updates,
    }


def _evidence(value, **updates) -> dict:
    return {
        "value": value,
        "status": "supported",
        "basis": "source_review",
        "scope": "The project site",
        "unit": "jobs",
        "source_unit": "jobs",
        "currency": None,
        "job_category": "operational",
        "as_of": "2025 reporting",
        "event_date": "2025-01-15",
        "checked_at": "2026-11-28",
        "limitation": None,
        "sources": [_source()],
        **updates,
    }


def test_field_path_snapshot_rejects_invalid_path_and_stale_value() -> None:
    record = _project_data()
    record["field_evidence"] = {"../name": _evidence(record["name"])}
    with pytest.raises(ValidationError, match="invalid evidence field path"):
        Project.model_validate(record)

    record = _project_data()
    record["field_evidence"] = {"name": _evidence(record["name"])}
    record["name"] = "Changed after review"
    with pytest.raises(ValidationError, match="stale evidence"):
        Project.model_validate(record)


def test_index_bound_evidence_snapshot_rejects_reordered_terms() -> None:
    record = _project_data()
    original = record["updates"][0]["summary"]
    record["field_evidence"] = {
        "updates[0].summary": _evidence(original, unit="text", job_category=None)
    }
    record["updates"].reverse()
    with pytest.raises(ValidationError, match="stale evidence"):
        Project.model_validate(record)


@pytest.mark.parametrize("basis", ["text_match", "number_match"])
def test_automatic_match_basis_cannot_claim_supported(basis: str) -> None:
    with pytest.raises(ValidationError, match="supported fields require source review"):
        FieldEvidence.model_validate(_evidence(42, basis=basis))


@pytest.mark.parametrize(
    "changes",
    [
        {"scope": None},
        {"unit": None},
        {"sources": [_source(quote=None)]},
    ],
)
def test_supported_requires_scope_unit_and_excerpt(changes: dict) -> None:
    with pytest.raises(ValidationError, match="supported fields require"):
        FieldEvidence.model_validate(_evidence(42, **changes))


def test_unverified_requires_explicit_limitation() -> None:
    with pytest.raises(ValidationError, match="explicit limitation"):
        FieldEvidence.model_validate(_evidence(42, status="unverified", basis="unmatched", limitation=None))
    evidence = FieldEvidence.model_validate(
        _evidence(42, status="unverified", basis="unreadable", limitation="Source text was inaccessible.")
    )
    assert evidence.status == "unverified"
    assert evidence.limitation == "Source text was inaccessible."


def test_publication_event_and_review_dates_remain_distinct() -> None:
    item = FieldEvidence.model_validate(_evidence(42))
    assert item.event_date == date(2025, 1, 15)
    assert item.checked_at == date(2026, 11, 28)
    assert item.sources[0].published_at == date(2025, 2, 3)
    assert len({item.event_date, item.checked_at, item.sources[0].published_at}) == 3


def test_backfill_covers_every_eligible_current_quote_field() -> None:
    backfill = _backfill_module()
    payloads = {name: json.loads((ROOT / "data" / "seed" / f"{name}.json").read_text()) for name in (
        "claims", "projects", "policies", "tariffs", "international", "elections"
    )}
    expected = {
        (filename, collection, backfill.record_key(record), path)
        for filename, collection, record in backfill.records(payloads)
        for path, _, _ in backfill.quote_fields(collection, record)
    }
    actual = {
        (filename, collection, backfill.record_key(record), path)
        for filename, collection, record in backfill.records(payloads)
        for path in record.get("field_evidence", {})
    }
    assert expected, "eligible quote registry must not be empty"
    assert expected <= actual


def test_backfill_covers_all_numeric_audit_fields_with_known_statuses() -> None:
    backfill = _backfill_module()
    signals = list(csv.DictReader((ROOT / "notes" / "refresh" / "2026-11-28" / "project-number-signals.csv").open()))
    payloads = {name: json.loads((ROOT / "data" / "seed" / f"{name}.json").read_text()) for name in (
        "claims", "projects", "policies", "tariffs", "international", "elections"
    )}
    by_id = {
        record["id"]: record for _, collection, record in backfill.records(payloads) if collection == "projects"
    }
    assert len(signals) == 366
    for signal in signals:
        item = by_id[signal["record_id"]]["field_evidence"][signal["field"]]
        assert item["status"] in schema.FIELD_EVIDENCE_STATUSES
        assert item["basis"] in schema.FIELD_EVIDENCE_BASES
    supported = [
        by_id[s["record_id"]]["field_evidence"][s["field"]]
        for s in signals
        if by_id[s["record_id"]]["field_evidence"][s["field"]]["status"] == "supported"
    ]
    assert supported
    assert all(item["basis"] == "source_review" and item["scope"] and item["unit"] for item in supported)


def test_python_csv_headers_and_vocabularies_match_browser_module() -> None:
    source = JS_MODULE.read_text()
    header_block = re.search(
        r"export const FIELD_EVIDENCE_EXPORT_HEADERS = Object\.freeze\(\[(.*?)\]\);",
        source,
        re.S,
    )
    assert header_block
    js_headers = re.findall(r'"([^"]+)"', header_block.group(1))
    assert tuple(js_headers) == refresh.FIELD_EVIDENCE_EXPORT_HEADERS

    for name, python_values in (
        ("FIELD_EVIDENCE_STATUS_LABELS", schema.FIELD_EVIDENCE_STATUSES),
        ("FIELD_EVIDENCE_BASIS_LABELS", schema.FIELD_EVIDENCE_BASES),
    ):
        block = re.search(r"export const " + name + r" = Object\.freeze\(\{(.*?)\n\}\);", source, re.S)
        assert block, name
        js_values = re.findall(r"^\s*([a-z_]+):", block.group(1), re.M)
        assert set(js_values) == set(python_values)


def test_refresh_exports_csv_and_keeps_evidence_in_companion_only(tmp_path, monkeypatch) -> None:
    record = _project_data()
    amount = record["claimed_investment_usd"]
    quote = '=HYPERLINK("bad","bad"), quoted text\nsecond line'
    record["field_evidence"] = {
        "claimed_investment_usd": _evidence(
            amount,
            unit="USD",
            source_unit="USD",
            currency="USD",
            job_category=None,
            as_of="2026 estimate",
            event_date="2026-04-10",
            checked_at="2026-11-28",
            sources=[_source(quote=quote, published_at="2026-04-09")],
        )
    }
    payload = ProjectsPayload.model_validate({"generated_at": "2026-11-28", "projects": [record]})
    monkeypatch.setattr(refresh, "OUT_DIR", tmp_path)

    refresh._write_payload("projects", payload, pretty=False)
    main_payload = json.loads((tmp_path / "projects.json").read_text())
    assert "field_evidence" not in main_payload["projects"][0]

    companion = json.loads((tmp_path / "projects.evidence.json").read_text())
    evidence_record = companion["records"][0]
    assert evidence_record["collection"] == "projects"
    assert evidence_record["record_id"] == record["id"]
    assert evidence_record["field_evidence"]["claimed_investment_usd"]["value"] == amount

    refresh._write_field_sources({"projects": payload})
    rows = list(csv.DictReader(io.StringIO((tmp_path / "field_sources.csv").read_text())))
    assert len(rows) == 1
    row = rows[0]
    assert row["dataset"] == "projects"
    assert row["collection"] == "projects"
    assert row["record_id"] == record["id"]
    assert row["record_name"] == record["name"]
    assert row["field_path"] == "claimed_investment_usd"
    assert row["value"] == str(amount)
    assert row["scope"] == "The project site"
    assert row["unit"] == "USD"
    assert row["source_unit"] == "USD"
    assert row["currency"] == "USD"
    assert row["as_of"] == "2026 estimate"
    assert row["event_date"] == "2026-04-10"
    assert row["checked_at"] == "2026-11-28"
    assert row["source_published_at"] == "2026-04-09"
    assert row["source_quote"] == "'" + quote


@pytest.mark.parametrize('change', ['value', 'evidence'])
def test_historical_migration_refuses_to_overwrite_later_curation(monkeypatch, change):
    from scripts import backfill_field_evidence as migration
    read = migration.load_json
    def changed(path):
        data = read(path)
        if path == migration.SEED / 'claims.json':
            record = data['claims'][0]
            if change == 'value':
                record['statement'] += ' A later correction.'
            else:
                record['field_evidence']['statement']['limitation'] = 'A later manual source review.'
        return data
    monkeypatch.setattr(migration, 'load_json', changed)
    with pytest.raises(ValueError, match='Historical audit inputs changed|Field evidence was edited'):
        migration.main()


def test_audited_numeric_fields_keep_declared_currency_and_gpu_units():
    for name in ('projects', 'international'):
        data = json.loads((refresh.SEED_DIR / f'{name}.json').read_text())
        for record in data['projects']:
            evidence = record.get('field_evidence', {})
            if 'gpu_count' in evidence:
                assert evidence['gpu_count']['unit'] == 'GPUs'
            if 'claimed_investment' in evidence:
                assert evidence['claimed_investment']['unit'] == record['claimed_investment']['currency']
                assert evidence['claimed_investment']['currency'] == record['claimed_investment']['currency']


def test_audited_null_keeps_its_field_in_main_payload_and_source_companion(tmp_path, monkeypatch):
    record=_project_data()
    record['claimed_jobs']=None
    record['field_evidence']={'claimed_jobs':_evidence(None,status='unverified',limitation='The regional total was removed; a site total is unknown.')}
    payload=ProjectsPayload.model_validate({'generated_at':'2026-11-28','projects':[record]})
    monkeypatch.setattr(refresh,'OUT_DIR',tmp_path)
    refresh._write_payload('projects',payload,pretty=False)
    assert json.loads((tmp_path/'projects.json').read_text())['projects'][0]['claimed_jobs'] is None
    assert json.loads((tmp_path/'projects.evidence.json').read_text())['records'][0]['field_evidence']['claimed_jobs']['value'] is None


def test_explicit_unknowns_do_not_create_record_change_events(tmp_path, monkeypatch):
    record=_project_data()
    record['claimed_jobs']=None
    record['field_evidence']={'claimed_jobs':_evidence(None,status='unverified',limitation='No site total verified.')}
    payload=ProjectsPayload.model_validate({'generated_at':'2026-11-28','projects':[record]})
    monkeypatch.setattr(refresh,'OUT_DIR',tmp_path)
    refresh._write_changes({'projects':payload},today=date(2026,11,28))
    refresh._write_payload('projects',payload,pretty=False)
    before=(tmp_path/'changes.json').read_bytes()
    refresh._write_changes({'projects':payload},today=date(2026,11,28))
    assert (tmp_path/'changes.json').read_bytes()==before
    assert refresh._material_record({'jobs':1000}) != refresh._material_record({'jobs':None})
