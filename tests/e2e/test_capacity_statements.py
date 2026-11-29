"""Capacity kinds, canonical site links and exports agree in the reader's view."""
import csv
import io
import json

import pytest
from playwright.sync_api import expect


@pytest.mark.parametrize('width', [390, 820, 1366])
def test_capacity_types_and_exported_sources_keep_phase_and_qualifiers(page, base_url, width):
    page.set_viewport_size({'width': width, 'height': 900})
    page.goto(base_url + '/#site/brookfield-paducah-ky')
    expect(page.locator('#d-electrical-capacity')).to_have_text('up to 1.8 GW')
    expect(page.locator('#d-it-capacity')).to_have_text('over 1.2 GW')
    expect(page.locator('#d-generation-capacity')).to_have_text('up to 2 GW')
    expect(page.locator('#d-power')).not_to_be_visible()
    panel = page.locator('#project-facts-field-evidence .field-evidence')
    panel.locator('summary').click()
    expect(panel).to_contain_text('battery storage')
    with page.expect_download() as event:
        panel.get_by_role('button', name='Export field sources (CSV)').click()
    rows = list(csv.DictReader(io.StringIO(event.value.path().read_text())))
    byfield = {r['field_path']: r for r in rows}
    assert byfield['electrical_capacity_mw']['value_as_stated'] == 'up to 1.8 GW'
    assert byfield['it_capacity_mw']['value_as_stated'] == 'over 1.2 GW'
    assert byfield['generation_capacity_mw']['value'] == '2000'
    assert all(byfield[field]['unit'] == 'MW' for field in ['electrical_capacity_mw', 'it_capacity_mw', 'generation_capacity_mw'])
    assert byfield['generation_capacity_mw']['source_published_at'] == '2026-07-29'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def test_shared_statement_has_one_identity_all_links_and_exported_aliases(page, base_url):
    page.goto(base_url + '/#site/google-stillwater-ok')
    page.wait_for_function('state.claims.length > 0 && _fieldEvidenceModule')
    result = page.evaluate('''() => {
      const oldId = 'google-stillwater-ok-infrastructure-costs-2026';
      const claim = state.claims.find(c => claimHasId(c, oldId));
      const memberships = claimProjectIds(claim).map(id => ({id,
        matches: state.claimsByProject.get(id).filter(c => c.id === claim.id).length}));
      const card = renderClaimCard(claim);
      return {id: claim.id, aliases: claim.aliases, memberships,
        links:[...card.querySelectorAll('.claim-sites a')].map(a => a.hash),
        csv: _fieldEvidenceModule.buildFieldEvidenceCSV([claim]),
        pdf: _fieldEvidenceModule.fieldEvidenceHTML([claim]),
        companyFallback: !claimProjectIds(claim).length};
    }''')
    assert len(result['memberships']) == 2
    assert all(item['matches'] == 1 for item in result['memberships'])
    assert set(result['links']) == {'#site/google-stillwater-ok', '#site/google-muskogee-county-ok'}
    assert result['companyFallback'] is False
    assert 'google-stillwater-ok-infrastructure-costs-2026' in result['aliases']
    rows = list(csv.DictReader(io.StringIO(result['csv'])))
    for row in rows:
        assert row['record_id'] == result['id']
        assert json.loads(row['statement_aliases']) == result['aliases']
        assert len(json.loads(row['related_site_ids'])) == 2
    assert result['aliases'][0] in result['pdf']


def test_stale_site_membership_does_not_inherit_supported_linkage(page, base_url):
    def change(route):
        data = json.loads(route.fetch().text())
        claim = next(c for c in data['claims'] if c['id'] == 'google-muskogee-county-ok-infrastructure-costs-2026')
        claim['project_ids'] = ['google-muskogee-county-ok']
        route.fulfill(json=data)
    page.route('**/data/claims.json', change)
    page.goto(base_url + '/#comparison')
    page.wait_for_function('state.claims.length > 0')
    field = page.evaluate('''() => state.claims.find(c => c.id === 'google-muskogee-county-ok-infrastructure-costs-2026').field_evidence.project_ids''')
    assert field['status'] == 'unverified'
    assert field['limitation'].startswith('Previous evidence')


def test_unknown_site_identity_and_conditional_international_target_are_visible(page, base_url):
    page.goto(base_url + '/#site/google-cheyenne-tembo-wy')
    expect(page.locator('#d-generation-capacity')).to_have_text('Not verified')
    page.goto(base_url + '/?target=drax#country/GB')
    card = page.locator('[data-id="gb-brookfield-drax-north-yorkshire"]')
    expect(card).to_be_visible()
    disclosure = card.locator('summary').first
    if disclosure.count():
        disclosure.click()
    expect(card).to_contain_text('up to 100 MW (Phase 1 target)')
    expect(card).to_contain_text('not a committed capacity contract')
    expect(card).to_contain_text('final investment decision')
