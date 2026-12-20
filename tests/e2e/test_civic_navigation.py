"""The primary journeys: cross-directory search, sources and shareable comparison."""
import re
import pytest

from playwright.sync_api import expect
from .navigation import select_section


@pytest.mark.parametrize('width', [390, 820, 1366])
def test_one_top_navigation_with_section_menus(page, base_url, width):
    page.set_viewport_size({'width': width, 'height': 900})
    page.goto(base_url)
    expect(page.locator('.topbar nav')).to_have_count(1)
    expect(page.locator('main .subtabs')).to_have_count(0)
    expect(page.locator('.nav-menu-toggle')).to_have_count(0)
    expect(page.locator('.section-navigation:visible')).to_have_count(0)
    page.click("#tab-government"); page.click("#tab-benefits")
    expect(page.locator('#sections-benefits')).to_be_visible()
    expect(page.locator('#subtab-cba-drafts')).to_have_text('Agreement templates')
    select_section(page, '#subtab-cba-drafts')
    expect(page.locator('#draft-plan-decision')).to_be_visible()
    expect(page).to_have_url(re.compile('#benefits/drafts$'))
    page.click("#tab-government"); page.click("#tab-moratoriums")
    expect(page.locator('#sections-benefits')).to_be_hidden()
    expect(page.locator('.section-navigation:visible')).to_have_count(1)
    expect(page.locator('#sections-moratoriums')).to_be_visible()
    page.locator('#subtab-mor-directory').focus()
    page.keyboard.press('ArrowRight')
    expect(page.locator('#subtab-mor-map')).to_be_focused()
    expect(page.locator('#subtab-mor-map')).to_have_attribute('aria-selected', 'true')


@pytest.mark.parametrize('width', [390, 1366])
def test_benefits_reaches_first_agreement_without_stacked_navigation(page, base_url, width):
    page.set_viewport_size({'width': width, 'height': 900})
    page.goto(base_url + '/#benefits')
    first = page.locator('.cba-title').first
    expect(first).to_be_visible()
    # Government actions adds its area row above the area's own subtabs
    # (2026-11-30); one 44px row more than the 450 the five-tab nav allowed.
    assert first.bounding_box()['y'] < 500
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')


def test_unverified_claim_keeps_quote_source_and_visible_limitation(page, base_url):
    # PR 203 re-quoted the Saline claim from its source, so it no longer
    # carries a review note; this Meta claim still does.
    page.goto(base_url + '/#site/meta-prineville-or')
    expect(page.locator('#project-detail')).to_be_visible()
    page.locator('#dtab-claims').click()
    claim = page.locator('[data-claim-id="meta-prineville-or-community-grants-school-funding"]')
    expect(claim.locator('.claim-quote')).to_contain_text('$5.3M+')
    expect(claim.locator('.source-review-note')).to_contain_text('not verified')
    expect(claim.locator('.claim-source a')).to_be_visible()


def test_search_place_and_record_back(page, base_url):
    page.goto(base_url + '/?find=Pennsylvania#overview')
    expect(page.locator('#civic-search-status')).to_contain_text('records')
    expect(page.locator('#civic-places')).to_contain_text('Pennsylvania')
    page.locator('#civic-places a').first.click()
    expect(page.locator('#civic-place-heading')).to_have_text('Pennsylvania')
    expect(page.locator('#civic-results > li')).not_to_have_count(0)
    before = page.url
    page.locator('#civic-results h3 a').first.click()
    page.go_back()
    expect(page).to_have_url(before)
    expect(page.locator('#civic-place-heading')).to_have_text('Pennsylvania')


def test_compare_share_reload_and_remove(page, base_url):
    page.goto(base_url + '/?kind=agreement#overview')
    expect(page.locator('#civic-results input').first).to_be_visible()
    page.locator('#civic-results input').nth(0).check()
    page.locator('#civic-results input').nth(1).check()
    page.locator('#civic-compare-tray a').click()
    expect(page.locator('#civic-compare-grid article')).to_have_count(2)
    expect(page).to_have_url(re.compile('records=.*#benefits/compare'))
    page.reload()
    expect(page.locator('#civic-compare-grid article')).to_have_count(2)
    expect(page.locator('#civic-compare-grid')).to_contain_text('Terms')
    page.locator('#civic-compare-grid button').first.click()
    expect(page.locator('#civic-compare-grid article')).to_have_count(1)
    page.locator('#civic-compare-clear').click()
    expect(page.locator('#civic-compare-grid article')).to_have_count(0)


def test_search_failure_is_explicit_and_retryable(page, base_url):
    page.route('**/data/projects.json', lambda route: route.abort())
    page.goto(base_url + '/?find=Google#overview')
    expect(page.locator('#civic-search-status')).to_contain_text('Unavailable: projects')
    expect(page.locator('#civic-results > li')).not_to_have_count(0)
    page.unroute('**/data/projects.json')
    page.locator('#civic-retry').click()
    expect(page.locator('#civic-retry')).to_be_hidden()
    expect(page.locator('#civic-search-status')).not_to_contain_text('Unavailable')


def test_phone_primary_navigation_and_updates(page, base_url):
    page.set_viewport_size({'width': 375, 'height': 812})
    page.goto(base_url)
    # The first top line is readable on the first phone screen.
    expect(page.locator('[data-count-for="pledge"]')).not_to_be_empty()
    assert page.locator('[data-count-for="pledge"]').bounding_box()['y'] < 600
    for name in ['Overview', 'Ratepayer protection', 'Government actions']:
        expect(page.get_by_role('link', name=name, exact=True)).to_be_in_viewport()
    # Updates has no tab (2026-11-23); Home's Latest links to it.
    page.locator('.home-all-updates').click()
    page.locator('#civic-update-kind').select_option('action')
    expect(page.locator('#civic-updates')).to_contain_text('Event date')
    page.locator('#civic-update-kind').select_option('record')
    expect(page.locator('#civic-updates-status')).to_contain_text('Record history since')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def test_typing_then_leaving_does_not_rewrite_destination(page, base_url):
    page.goto(base_url)
    page.locator('#civic-query').fill('Virginia')
    page.locator('.home-all-updates').click()
    expect(page.locator('#civic-updates > li')).not_to_have_count(0)
    expect(page).to_have_url(re.compile('#updates$'))
    expect(page.locator('#view-overview')).to_be_hidden()


def test_places_exclude_virtual_codes_and_include_federal_records(page, base_url):
    page.goto(base_url + '/?browse=places#overview')
    expect(page.locator('#civic-places')).to_contain_text('United States')
    assert 'US-US' not in page.locator('#civic-places').inner_text()
    assert 'US-XX' not in page.locator('#civic-places').inner_text()
    page.locator('#civic-places').get_by_role('link', name='United States', exact=True).click()
    expect(page.locator('#civic-place-heading')).to_have_text('United States')
    page.locator('#civic-query').fill('RM26-4')
    expect(page.locator('#civic-results')).to_contain_text('FERC')


def test_international_news_source_is_visible_on_site_and_updates(page, base_url):
    source = 'https://www.datacenterdynamics.com/en/news/construction-paused-at-google-data-center-in-farciennes-belgium/'
    filing = 'https://www.rtbf.be/article/farciennes-google-depose-la-demande-de-permis-pour-la-construction-de-son-futur-site-11224063'
    page.goto(base_url + '/#world/sites')
    site = page.locator('#world-site-list [data-id="be-google-farciennes"]')
    site.locator(':scope > summary, :scope > details:not(.field-evidence) > summary').click()
    expect(site.locator(f'a[href="{source}"]')).to_be_visible()
    expect(site.locator(f'.world-site-updates a[href="{filing}"]')).to_be_visible()
    expect(site).to_contain_text('reported on November 27, 2026')
    page.goto(base_url + '/?audit=news#updates')
    page.locator('#civic-update-kind').select_option('action')
    expect(page.locator('#civic-updates')).to_contain_text('Event date')
    link = page.locator(f'#civic-updates a[href="{filing}"]')
    rows = page.locator('#civic-updates > li')
    while not link.count() and page.locator('#civic-updates-more').is_visible():
        count = rows.count()
        page.locator('#civic-updates-more').click()
        expect(rows).not_to_have_count(count)
    expect(link).to_be_visible()


def test_rate_case_links_to_explicit_tariff_and_site_records(page, base_url):
    page.goto(base_url + '/#ratecase/va-scc-dominion-biennial-2025')
    case=page.locator('#rc-va-scc-dominion-biennial-2025')
    expect(case.locator('a[href="#tariff/dominion-virginia-gs5-rate-class"]')).to_be_visible()
    site=case.locator('a[href="#site/google-chesterfield-va"]')
    expect(site).to_be_visible()
    site.click()
    expect(page.locator('#project-detail')).to_be_visible()
    assert 'google-chesterfield-va' in page.url
    assert page.evaluate('state.selectedProjectId') == 'google-chesterfield-va'
    page.reload()
    expect(page.locator('#project-detail')).to_be_visible()
    assert page.evaluate('state.selectedProjectId') == 'google-chesterfield-va'
