"""Government actions (2026-11-30): five areas under one tab with a shared
All / Federal / State / Local filter."""
from __future__ import annotations

import os

from playwright.sync_api import Page, expect

E2E_WAIT = int(os.environ.get("E2E_WAIT_MS", "6000"))


def _level(page: Page, level: str) -> None:
    page.click(f'#gov-level button[data-level="{level}"]')


def test_level_change_reaches_an_area_rendered_earlier(page: Page, base_url: str):
    # Codex on #163: cached areas kept the previous level's rows.
    page.goto(base_url + "/#moratoriums")
    page.wait_for_selector("#moratoriums-tbody tr", timeout=E2E_WAIT)
    page.click("#tab-tariffs")
    page.wait_for_selector("#rate-cases-list .rc-item", state="attached", timeout=E2E_WAIT)
    _level(page, "federal")
    page.click("#tab-moratoriums")
    fed = page.evaluate("() => state.moratoriums.filter(m => m.jurisdiction_type === 'federal').length")
    expect(page.locator("#moratoriums-meta")).to_contain_text(f"{fed} of ")


def test_federal_tariffs_follow_their_jurisdiction_level(page: Page, base_url: str):
    # Codex on #163: a FERC proceeding counted as a state tariff.
    page.goto(base_url + "/#tariffs")
    page.wait_for_selector("#tariffs-tbody tr[role=button]", timeout=E2E_WAIT)
    fed = page.evaluate("() => state.tariffs.filter(t => t.jurisdiction_level === 'federal').length")
    assert fed > 0
    _level(page, "federal")
    assert page.locator("#tariffs-tbody tr[role=button]").count() == fed


def test_laws_and_orders_stats_exclude_company_plans_on_every_pane(page: Page, base_url: str):
    # Codex on #163: the Latest pane's load callback restored the full count.
    page.goto(base_url + "/#policies/latest")
    page.wait_for_function("() => state.moratoriums && state.policies", timeout=E2E_WAIT)
    total = page.evaluate("() => governmentPolicies().length")
    expect(page.locator("#policy-stats")).to_contain_text(f"{total} Policy records")


def test_elections_and_company_profiles_page_on_phones(page, base_url, election_counts):
    """Phones show 10 election records and 8 company profiles, then "Show more";
    desktop renders every row."""
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(f"{base_url}/#elections")
    page.wait_for_selector("#elections-directory .election-row", state="attached")
    assert page.locator(".election-row").count() == 10
    page.locator(".election-more button").click()
    assert page.locator(".election-row").count() == 20
    page.goto(f"{base_url}/#comparison")
    page.wait_for_selector("#co-cards .co-card")
    assert page.locator("#co-cards .co-card").count() == 8
    page.locator("#co-cards .project-list-more button").click()
    assert page.locator("#co-cards .co-card").count() == 16
    page.set_viewport_size({"width": 1366, "height": 900})
    page.wait_for_function("document.querySelectorAll('#co-cards .co-card').length > 16")
    assert page.locator("#co-cards .project-list-more").count() == 0
    page.goto(f"{base_url}/#elections")
    page.wait_for_function(f"document.querySelectorAll('.election-row').length === {election_counts['total']}")


def test_tribal_level_is_offered_only_on_moratoriums(page: Page, base_url: str):
    page.goto(base_url + "/#moratoriums")
    page.wait_for_selector("#moratoriums-tbody tr", timeout=E2E_WAIT)
    tribal = page.locator('#gov-level button[data-level="tribal"]')
    expect(tribal).to_be_visible()
    _level(page, "tribal")
    n = page.evaluate("() => state.moratoriums.filter(m => m.jurisdiction_type === 'tribal').length")
    assert n > 0
    expect(page.locator("#moratoriums-meta")).to_contain_text(f"{n} of ")
    page.click("#tab-tariffs")
    expect(tribal).to_be_hidden()
    expect(page.locator('#gov-level button[data-level=""]')).to_have_attribute("aria-pressed", "true")
