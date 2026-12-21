"""Guards from the 2026-11-09 UX audit (notes/ux/2026-11-09/UX_AUDIT.md).

A reader who clicks a Home card must meet the same number and the same name
on the tab it opens; the masthead keeps its full name on a phone; the
moratorium directory says where and when; the Pledge tab answers its own
question before its reference sections.
"""
from __future__ import annotations

import os
import re
from pathlib import Path

import pytest
from playwright.sync_api import Page, expect

E2E_WAIT = int(os.environ.get("E2E_WAIT_MS", "6000"))
ROOT = Path(__file__).resolve().parents[2]


def _home_cards(page: Page, base_url: str) -> list[dict]:
    page.goto(base_url + "/")
    page.wait_for_function(
        "() => [...document.querySelectorAll('#home-cards .home-card-num')].every(n => /\\d/.test(n.textContent))",
        timeout=E2E_WAIT,
    )
    return page.evaluate(
        """() => [...document.querySelectorAll('#home-cards .home-card')].map(c => ({
              target: c.dataset.pathTarget,
              title: c.querySelector('.home-card-title').textContent.trim(),
              num: c.querySelector('.home-card-num').textContent.trim(),
            }))"""
    )


def test_home_card_numbers_match_their_tab(page: Page, base_url: str):
    """Each card's number appears on the tab it opens, where a reader looks
    first (stat row, sub-tab pills, dek or the first section count)."""
    cards = _home_cards(page, base_url)
    assert cards, "no home cards"
    for card in cards:
        page.goto(base_url + "/")
        page.wait_for_selector(f".home-card[data-path-target='{card['target']}']", timeout=E2E_WAIT)
        page.locator(f".home-card[data-path-target='{card['target']}']").click()
        num = card["num"]
        page.wait_for_function(
            """(num) => {
                const v = document.querySelector('.view:not([hidden])');
                if (!v) return false;
                const lead = [...v.querySelectorAll('.rp-stat-value, .subtab-count, .hero-dek, .hero-status, .acc-count, .election-totals strong')]
                  .map(e => e.textContent).join(' | ');
                return new RegExp('(^|[^\\\\d,])' + num.replace(/,/g, ',?') + '([^\\\\d,]|$)').test(lead);
            }""",
            arg=num,
            timeout=E2E_WAIT,
        )
    # The Pledge and BAAJA line's second figure ("N of M BAAJA required
    # actions taken") is the BAAJA sub-tab's own status sentence.
    page.goto(base_url + "/")
    line = page.locator('[data-line-for="pledge"]')
    expect(line).to_contain_text("BAAJA required actions taken", timeout=E2E_WAIT)
    figure = re.search(r"([\d,]+ of [\d,]+) BAAJA", line.inner_text()).group(1)
    page.locator('[data-latest-for="pledge"] .ledger-ref').click()
    expect(page.locator("#baaja-status")).to_contain_text(figure + " required federal actions taken", timeout=E2E_WAIT)


def test_tab_name_is_the_same_everywhere(page: Page, base_url: str):
    """Tab label = Home card title = the tab's heading = llms.txt section name."""
    cards = {c["target"]: c["title"] for c in _home_cards(page, base_url)}
    tabs = page.evaluate(
        """() => VIEWS.map(v => ({
              name: v.name,
              label: document.getElementById(v.tab).textContent.trim().replace(/\\s+/g, ' '),
              aria: document.getElementById(v.tab).getAttribute('aria-label'),
              hero: (document.querySelector('#' + v.section + ' .hero-title') || {}).textContent || null,
            }))"""
    )
    target_of = {"ratepayer": "pledge", "comparison": "companies"}
    llms = (ROOT / "docs" / "llms.txt").read_text(encoding="utf-8")
    # 2026-11-30: the five Government actions areas share one Home card,
    # named like the primary tab that holds them; it opens the first area.
    gov = page.evaluate("() => GOV_VIEWS")
    gov_label = page.locator("#tab-government").inner_text().strip()
    assert cards.get(gov[0]) == gov_label, (cards, gov_label)
    for t in tabs:
        if t["aria"]:
            assert t["aria"] == t["label"], t
        card = cards.get(target_of.get(t["name"], t["name"]))
        if t["name"] not in ("overview", "compare", "updates"):
            if t["name"] not in gov:
                assert card == t["label"], (t, card)
            assert f"[{t['label']}](" in llms, f"llms.txt names {t['name']} differently"
        if t["hero"] is not None and t["name"] != "elections":
            assert t["hero"].strip() == t["label"], t
    # Elections renders its heading from a lazy module.
    page.goto(base_url + "/#elections")
    expect(page.locator("#view-elections .hero-title")).to_have_text("Elections", timeout=E2E_WAIT)


@pytest.mark.parametrize("width", [360, 390])
def test_phone_masthead_keeps_the_full_name(browser, base_url: str, width: int):
    ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    try:
        page.goto(base_url + "/")
        h1 = page.locator(".topbar h1")
        expect(h1).to_have_text("Data Center Policy Tracker")
        assert page.evaluate("() => document.querySelector('.topbar h1').innerText.replace(/\\s+/g, ' ').trim()") == "Data Center Policy Tracker"
        # Full tab names must fit their grid cell, not spill into a neighbour
        # (Codex on #117: the tabbar scroll width never caught this overlap).
        spill = page.evaluate(
            """() => VIEWS.map(v => document.getElementById(v.tab))
                 .filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.id)"""
        )
        assert not spill, spill
    finally:
        ctx.close()


def test_moratorium_rows_show_state_and_date_and_page(page: Page, base_url: str):
    page.set_viewport_size({"width": 1366, "height": 900})
    page.goto(base_url + "/#moratoriums")
    page.wait_for_selector("#moratoriums-tbody tr[data-id]", timeout=E2E_WAIT)
    total = page.evaluate("() => state.moratoriums.length")
    rows = page.locator("#moratoriums-tbody tr[data-id]")
    assert rows.count() < total, "desktop directory is not paged"
    assert page.locator("#moratoriums-tbody .project-list-more, #moratoriums-tbody button").count() >= 1
    checks = page.evaluate(
        """() => [...document.querySelectorAll('#moratoriums-tbody tr[data-id]')].map(tr => {
              const m = state.moratoriums.find(x => x.id === tr.dataset.id);
              return {type: m.jurisdiction_type, code: m.state_code, place: tr.cells[0].textContent,
                      date: tr.cells[1].textContent.trim(), hasDate: Boolean(m.enacted_date || m.effective_date)};
            })"""
    )
    for c in checks:
        if c["type"] in ("city", "county") and c["code"]:
            assert f", {c['code']}" in c["place"], c
        if c["hasDate"]:
            assert re.search(r"\d{4}", c["date"]), c
        else:
            assert c["date"] == "Not stated", c


def test_pledge_tab_shows_sites_before_reference_sections(browser, base_url: str):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    try:
        page.goto(base_url + "/#ratepayer")
        page.wait_for_selector("#rp-scorecard-section", state="attached", timeout=E2E_WAIT)
        order = page.evaluate(
            """() => ['rp-roster-section', 'rp-coverage-section', 'rp-scorecard-section', 'rp-category-section', 'rp-utility-section']
                 .map(id => document.getElementById(id).getBoundingClientRect().top + scrollY)"""
        )
        assert order == sorted(order), order
        # Reference sections above the sites stay collapsed to one bar each.
        assert page.evaluate("() => document.getElementById('rp-scorecard-section').open && !document.getElementById('rp-coverage-section').open && !document.getElementById('rp-roster-details').open")
        top = order[2] / 844
        assert top < 1.0, f"Tracked sites starts {top:.2f} screens down on a phone"
    finally:
        ctx.close()


def test_no_generated_summary_block():
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    assert "static-summary" not in html and "record at a glance" not in html.lower()


def test_phone_moratorium_rows_keep_duration_and_hide_reasons(browser, base_url: str):
    """Codex on #117: inserting Date shifted a positional :nth-child rule, so
    phones hid Duration and showed the badge column meant to be hidden."""
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    try:
        page.goto(base_url + "/#moratoriums")
        page.wait_for_selector("#moratoriums-tbody tr[data-id]", timeout=E2E_WAIT)
        headers = page.evaluate(
            """() => [...document.querySelectorAll('#moratoriums-table th')]
                 .filter(th => getComputedStyle(th).display !== 'none').map(th => th.textContent.trim())"""
        )
        assert "Duration" in headers and "Key Reasons" not in headers, headers
    finally:
        ctx.close()


@pytest.mark.parametrize(
    "old, view, pane",
    [
        ("#policies/pauses", "moratoriums", "subpane-mor-directory"),
        ("#policies/map", "moratoriums", "subpane-mor-map"),
        ("#policies/trends", "moratoriums", "subpane-mor-trends"),
        ("#policies/directory", "policies", "subpane-pol-rules"),
        ("#policies/drafts", "benefits", "subpane-cba-drafts"),
        ("#policies/agreements", "benefits", "subpane-ben-agreements"),
        ("#compare", "benefits", "subpane-ben-compare"),
    ],
)
def test_links_from_before_the_policy_merge_still_land(page: Page, base_url: str, old: str, view: str, pane: str):
    """Moratoriums and Frameworks became one Policy tab (2026-11-09); shared
    links and bookmarks to the old hashes open the equivalent pane."""
    page.goto(f"{base_url}/?legacy={old[1:].replace('/', '-')}{old}")
    expect(page.locator(f"#view-{view}")).to_be_visible(timeout=E2E_WAIT)
    expect(page.locator(f"#{pane}")).to_be_visible(timeout=E2E_WAIT)
    assert page.evaluate("() => !document.getElementById('tab-agreements')")


def test_home_next_power_step_skips_an_expired_milestone(page: Page, base_url: str):
    """Codex on #149: a day-old digest must not keep showing a passed
    milestone as "Next step"; it falls back to the next unexpired one."""
    page.goto(base_url + "/")
    page.wait_for_selector('[data-latest-for="tariffs"] .ledger-ref', timeout=E2E_WAIT)
    text = page.evaluate(
        """() => {
            const h = state.home;
            h.toplines.power.next = {...h.toplines.power.next, date: '2000-01-01', title: 'EXPIRED'};
            h.upcoming = [{type: 'Rate case', date: '2999-01-01', title: 'FUTURE', place: 'MN',
                           target: {kind: 'ratecase', id: h.toplines.power.next.id}}];
            renderHome();
            return document.querySelector('[data-latest-for="tariffs"]').textContent;
        }"""
    )
    assert "FUTURE" in text and "EXPIRED" not in text
    empty = page.evaluate(
        """() => { state.home.upcoming = []; renderHome();
                   return document.querySelector('[data-latest-for="tariffs"]').textContent; }"""
    )
    assert empty == ""


def test_bare_benefits_route_resets_the_inner_pane(page: Page, base_url: str):
    """Codex on #150: returning to #benefits after Evidence must show the
    default agreements pane, the same as a reload of that URL."""
    page.goto(base_url + "/#benefits/evidence")
    expect(page.locator("#subpane-cba-evidence")).to_be_visible(timeout=E2E_WAIT)
    # Each step waits for its route to settle: activateView rewrites the hash
    # and policies.json loads lazily, so back-to-back hash gotos raced (flaky).
    page.goto(base_url + "/#overview")
    expect(page.locator("#view-overview")).to_be_visible(timeout=E2E_WAIT)
    page.goto(base_url + "/#benefits")
    expect(page.locator("#subpane-cba-strongest")).to_be_visible(timeout=E2E_WAIT)
    page.go_back()
    expect(page.locator("#view-overview")).to_be_visible(timeout=E2E_WAIT)
    page.go_forward()
    expect(page.locator("#subpane-cba-strongest")).to_be_visible(timeout=E2E_WAIT)
    expect(page.locator("#subpane-cba-evidence")).to_be_hidden()


def test_benefits_shows_a_load_error_and_retries(page: Page, base_url: str):
    """Codex on #150: a failed policies.json must not read as an empty list."""
    page.route("**/data/policies.json", lambda route: route.abort(), times=1)
    page.goto(base_url + "/#benefits")
    expect(page.locator("#ben-load-error")).to_be_visible(timeout=E2E_WAIT)
    page.locator("#ben-retry").click()
    expect(page.locator("#ben-load-error")).to_be_hidden(timeout=E2E_WAIT)
    expect(page.locator("#cba-strongest .cba-card").first).to_be_visible(timeout=E2E_WAIT)
