"""C1 evidence is readable and exportable on an actual record, including unknowns."""
from __future__ import annotations

import csv
import io
import json
from pathlib import Path

import refresh
import pytest

from playwright.sync_api import expect


@pytest.mark.parametrize("width", [390, 1366])
def test_project_sources_and_exports_keep_dates_units_and_unknowns(page, base_url, width):
    page.set_viewport_size({"width": width, "height": 900})
    page.goto(base_url + '/#site/prologis-coweta-ga')
    panel = page.locator('#project-facts-field-evidence .field-evidence')
    expect(panel).to_be_visible()
    panel.locator('summary').click()
    expect(panel).to_contain_text('Proposed Project Sail campus')
    expect(panel).to_contain_text('900')
    expect(panel).to_contain_text('MW')
    expect(panel).to_contain_text('Unverified')  # acreage remains unresolved
    expect(panel).to_contain_text('2026-11-28')
    expect(panel).to_contain_text('Not stated')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    with page.expect_download() as event:
        panel.get_by_role('button', name='Export field sources (CSV)').click()
    rows = list(csv.DictReader(io.StringIO(event.value.path().read_text())))
    power = next(row for row in rows if row['field_path'] == 'power_mw')
    assert power['record_id'] == 'prologis-coweta-ga'
    assert power['unit'] == 'MW'
    assert power['checked_at'] == '2026-11-28'
    assert 'ajc.com' in power['source_url']
    assert '900' in power['source_quote']
    assert power['event_date'] == 'Not stated'
    acreage = next(row for row in rows if row['field_path'] == 'acreage')
    assert acreage['status'] == 'Unverified'
    assert acreage['limitation'] != 'Not stated'


def test_automatic_quote_match_is_unverified_and_pdf_contains_source_urls(page, base_url):
    page.goto(base_url + '/#comparison')
    page.wait_for_function('typeof _fieldEvidenceModule !== "undefined" && _fieldEvidenceModule')
    result = page.evaluate('''() => {
      const record = state.claims.find(c => c.field_evidence?.statement?.basis === 'text_match');
      return {evidence: record.field_evidence.statement,
        html: _fieldEvidenceModule.fieldEvidenceHTML([record]),
        json: JSON.parse(evidenceJSON(record))};
    }''')
    assert result['evidence']['status'] == 'unverified'
    assert result['json']['statement']['basis'] == 'text_match'
    assert 'Unverified' in result['html']
    assert 'Not stated' in result['html']
    assert result['evidence']['sources'][0]['url'].replace('&', '&amp;') in result['html']


def test_all_audited_fields_join_without_changing_review_results(page, base_url):
    page.goto(base_url + '/')
    expected = []
    datasets = []
    for name in refresh.PAYLOAD_FILES:
        records = list(refresh._evidence_records(json.loads((refresh.SEED_DIR / f'{name}.json').read_text())))
        if records:
            datasets.append(name)
            expected.extend(evidence for _, record in records for evidence in record['field_evidence'].values())
    result = page.evaluate('''async (datasets) => {
      await Promise.all(datasets.map(fetchRecordPayload));
      const fields = [..._fieldEvidenceRecords.values()].flatMap(r => Object.values(r.field_evidence));
      return {total: fields.length, supported: fields.filter(e => e.status === 'supported').length,
        stale: fields.filter(e => e.limitation?.startsWith('Previous evidence')).length};
    }''', datasets)
    assert result == {'total': len(expected), 'supported': sum(e['status'] == 'supported' for e in expected), 'stale': 0}


def test_stale_cached_review_is_explicitly_unverified(page, base_url):
    def change(route):
        data = json.loads(route.fetch().text())
        project = next(p for p in data['projects'] if p['id'] == 'prologis-coweta-ga')
        project['power_mw'] = 901
        route.fulfill(json=data)
    page.route('**/data/projects.json', change)
    page.goto(base_url + '/#site/prologis-coweta-ga')
    page.wait_for_selector('#project-facts-field-evidence')
    evidence = page.evaluate("state.projects.find(p => p.id === 'prologis-coweta-ga').field_evidence.power_mw")
    assert evidence['value'] == 901
    assert evidence['status'] == 'unverified'
    assert evidence['scope'] is None
    assert evidence['checked_at'] is None
    assert 'different stored value' in evidence['limitation']


def test_portable_preview_exports_complete_source_ledger_offline(page, tmp_path, monkeypatch):
    from tools import build_preview
    monkeypatch.setattr(build_preview, 'OUT_DIR', tmp_path)
    monkeypatch.setattr(build_preview, 'OUT', tmp_path / 'dashboard.html')
    preview = build_preview.build()
    page.goto(preview.as_uri())
    with page.expect_download() as event:
        page.locator('#all-field-sources').click()
    rows = list(csv.DictReader(io.StringIO(event.value.path().read_text())))
    identities = {(r['dataset'], r['collection'], r['record_id'], r['field_path']) for r in rows}
    expected = sum(len(record['field_evidence']) for name in refresh.PAYLOAD_FILES
                   for _, record in refresh._evidence_records(json.loads((refresh.SEED_DIR / f'{name}.json').read_text())))
    assert len(identities) == expected
    assert any(r['status'] == 'Unverified' and r['scope'] == 'Not stated' for r in rows)


def test_large_pdf_ledger_uses_bounded_canvases_and_keeps_every_field(page, base_url):
    page.goto(base_url + '/#comparison')
    page.wait_for_function('state.claims.length > 0')
    result = page.evaluate('''async () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      const evidence = _fieldEvidenceModule;
      const chunks = evidence.buildPDFChunks('Test export', '<p>Base table</p>', state.claims);
      const host = document.createElement('div'); host.style.width='1040px'; document.body.append(host);
      let maxHeight=0, fields=0;
      for (const chunk of chunks) {
        host.append(chunk); maxHeight=Math.max(maxHeight, chunk.scrollHeight);
        fields += chunk.querySelectorAll('.pdf-source-scope').length;
      }
      const printColor=getComputedStyle(host.querySelector(".pdf-source-scope")).color;
      const linkColor=getComputedStyle(host.querySelector(".pdf-source-scope a")).color;
      const text=host.textContent;
      const missing=state.claims.filter(c => !text.includes(c.statement)).map(c=>c.id);
      host.remove();
      let initial=0, images=0, saved=0;
      const pdf={internal:{pageSize:{getWidth:()=>297,getHeight:()=>210}},addPage(){},addImage(){images++},save(){saved++}};
      const lib=()=>({set(){return this},from(){return this},toPdf(){initial++;return this},toCanvas(){return this},
        get(key){if(key==='pdf')return Promise.resolve(pdf);const c=document.createElement('canvas');c.width=800;c.height=1000;return Promise.resolve(c)}});
      await evidence.savePDFChunks(lib,{margin:10,filename:'test.pdf'},chunks);
      return {chunks:chunks.length,maxHeight,fields,missing,initial,images,saved,printColor,linkColor,
        expected:state.claims.reduce((n,c)=>n+Object.keys(c.field_evidence||{}).length,0)};
    }''')
    assert result['chunks'] > 1
    assert result['maxHeight'] <= 12000
    assert result['fields'] == result['expected']
    assert result['missing'] == []
    assert result['initial'] == 1
    assert result['images'] >= result['chunks'] - 1
    assert result['saved'] == 1
    assert result['printColor'] == result['linkColor'] == 'rgb(17, 17, 17)'


def test_project_job_categories_and_source_qualifiers_remain_distinct(page, base_url):
    page.goto(base_url + '/#site/meta-richland-la')
    expect(page.locator('#d-investment')).to_contain_text('more than $50 billion')
    expect(page.locator('#d-construction-jobs')).to_contain_text('7,500')
    expect(page.locator('#d-operational-jobs')).to_contain_text('approximately 1,000 operational jobs')
    assert '8,500' not in page.locator('#d-jobs').inner_text()
    assert '5' not in page.locator('#d-power').inner_text()
    panel=page.locator('#project-facts-field-evidence')
    panel.locator('summary').click()
    expect(panel).to_contain_text('IT capacity')
    expect(panel).to_contain_text('Source wording')


def test_pledge_has_no_assessment_or_contested_top_line(page, base_url):
    page.goto(base_url + '/#ratepayer')
    page.wait_for_function('state.home && state.home.toplines')
    text=page.locator('#rp-status').inner_text().lower()
    assert 'signers' in text
    assert all(word not in text for word in ('assessed','contested','awaiting'))


def test_changed_money_currency_cannot_keep_previous_review_units(page, base_url):
    def change(route):
        payload = json.loads(route.fetch().text())
        record = next(r for r in payload['projects'] if r['id'] == 'ca-google-beauharnois')
        record['claimed_investment'] = {'amount': 600000000, 'currency': 'CAD', 'as_stated': 'C$600 million'}
        route.fulfill(json=payload)
    page.route('**/data/international.json', change)
    page.goto(base_url + '/#country/CA')
    card = page.locator('[data-id="ca-google-beauharnois"]').first
    expect(card).to_be_visible()
    result = page.evaluate('''() => {
      const record = state.intl.projects.find(p => p.id === 'ca-google-beauharnois');
      return {field: record.field_evidence.claimed_investment,
        rows: _fieldEvidenceModule.fieldEvidenceRows(record)};
    }''')
    assert result['field']['status'] == 'unverified'
    assert result['field']['value']['currency'] == 'CAD'
    assert result['field']['currency'] is None
    assert result['field']['unit'] is None
    money = next(row for row in result['rows'] if row['field_path'] == 'claimed_investment')
    assert money['currency'] == money['unit'] == 'Not stated'
    card.locator(':scope > details > summary').click()
    panel = card.locator('.field-evidence').first
    panel.locator('summary').click()
    section = panel.locator('.field-evidence-item').filter(
        has=page.get_by_role('heading', name='Claimed investment', exact=True))
    expect(section.get_by_text('Recorded unit', exact=True).locator('xpath=following-sibling::dd[1]')).to_have_text('Not stated')
    with page.expect_download() as event:
        panel.get_by_role('button', name='Export field sources (CSV)').click()
    exported = list(csv.DictReader(io.StringIO(event.value.path().read_text())))
    row = next(row for row in exported if row['field_path'] == 'claimed_investment')
    assert row['currency'] == row['unit'] == 'Not stated'
    assert 'CAD' in row['value']
