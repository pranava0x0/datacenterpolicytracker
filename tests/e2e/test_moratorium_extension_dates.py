"""Two curated extensions stay readable without inferring dates from narrative."""
from datetime import datetime, timezone
import pytest
from playwright.sync_api import expect


@pytest.mark.parametrize('width', [390, 1366])
@pytest.mark.parametrize('record,query,visible', [
    ('tulsa-city-2026-03', 'Tulsa', 'March 31, 2027'),
    ('calvert-county-md-2026-08', 'Calvert', 'August 28, 2028'),
])
def test_extended_date_leads_directory_and_history_stays_in_detail(page, base_url, width, record, query, visible):
    page.set_viewport_size({'width': width, 'height': 900})
    page.clock.set_fixed_time(datetime(2026, 12, 25, tzinfo=timezone.utc))
    page.goto(base_url + '/')
    page.click('#tab-government')
    page.click('#tab-moratoriums')
    page.locator('#moratorium-q').fill(query)
    row = page.locator(f'#moratoriums-tbody tr[data-id="{record}"]')
    expect(row.locator('.mor-col-duration')).to_contain_text(visible)
    expect(row.locator('.mor-col-duration')).not_to_contain_text('Originally')
    row.click()
    expect(page.locator('#md-duration')).to_contain_text('History:')
    if query == 'Tulsa':
        expect(page.locator('#md-duration')).to_contain_text('automatic expiry')
        expect(page.locator('#md-duration')).to_contain_text('blank adoption')
    else:
        expect(page.locator('#md-duration')).to_contain_text('site-plan')
        expect(page.locator('#md-duration')).to_contain_text('earlier by resolution')


@pytest.mark.parametrize('day,status', [('2028-08-27','enacted'), ('2028-08-28','enacted'), ('2028-08-29','expired')])
def test_calvert_expiry_badge_uses_curated_end_date(page, base_url, day, status):
    page.clock.set_fixed_time(datetime.fromisoformat(day).replace(tzinfo=timezone.utc))
    page.goto(base_url + '/#moratoriums')
    page.locator('#moratorium-q').fill('Calvert')
    row = page.locator('#moratoriums-tbody tr[data-id="calvert-county-md-2026-08"]')
    expect(row.locator('.mor-col-status')).to_have_text(status)
    assert page.evaluate('''() => {
      const m = state.moratoriums.find(m => m.id === 'calvert-county-md-2026-08');
      return effectiveStatus({...m, ends_on: null});
    }''') == 'enacted'  # Never infer an expiry from the description's date.
