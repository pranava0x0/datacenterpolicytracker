"""Pledge and BAAJA: the BAAJA sub-tab (owner, 2026-12-21)."""

import re

import pytest
from playwright.sync_api import Page, expect

pytestmark = pytest.mark.e2e

GRADE_WORDS = re.compile(r"\b(failed|failure|non-?compliant|missed|violat\w*|late|delinquent|grade[ds]?|score[ds]?)\b", re.I)


def _ready(page: Page) -> None:
    page.wait_for_selector("#baaja-actions .fc-step")


def test_baaja_hash_opens_the_baaja_subtab(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    expect(page.locator("#subtab-pb-baaja")).to_have_attribute("aria-selected", "true")
    expect(page.locator("#subpane-pb-baaja")).to_be_visible()
    expect(page.locator("#subpane-pb-pledge")).to_be_hidden()
    expect(page.locator("#tab-ratepayer")).to_have_attribute("aria-current", "page")
    assert page.evaluate("location.hash") == "#baaja"
    # The Pledge's own cohort strip stays with the Pledge.
    expect(page.locator('[data-group="rp-sites"]')).to_be_hidden()


def test_ratepayer_hash_opens_the_pledge_subtab(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#ratepayer")
    expect(page.locator("#subtab-pb-pledge")).to_have_attribute("aria-selected", "true")
    expect(page.locator("#subpane-pb-pledge")).to_be_visible()
    expect(page.locator("#subpane-pb-baaja")).to_be_hidden()
    expect(page.locator("#rp-status")).to_contain_text("signers")


def test_old_federal_route_lands_on_baaja(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#ratepayer")
    page.wait_for_selector("#rp-status:not(:empty)")
    page.evaluate("goToPledgeTarget('federal')")
    _ready(page)
    expect(page.locator("#subtab-pb-baaja")).to_have_attribute("aria-selected", "true")
    assert page.evaluate("location.hash") == "#baaja"
    # Back to the Pledge by its own sub-tab: hash returns to #ratepayer.
    page.click("#subtab-pb-pledge")
    assert page.evaluate("location.hash") == "#ratepayer"
    expect(page.locator("#subpane-pb-pledge")).to_be_visible()


def test_pledge_carries_no_federal_band_or_statute_quotes(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#ratepayer")
    page.wait_for_selector("#rp-commitments .rp-commit", state="attached")
    assert page.locator("#rp-federal-section").count() == 0
    assert page.locator("#rp-commitments .rp-commit-law").count() == 0


def test_status_line_is_taken_over_all_required(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    counts = page.evaluate(
        """() => { const l = federalLaws()[0]; return [l.deadlines.filter(d => d.action).length, l.deadlines.length]; }"""
    )
    assert counts[1] == 53
    status = page.locator("#baaja-status")
    expect(status).to_contain_text(f"{counts[0]} of {counts[1]} required federal actions taken.")
    expect(status).to_contain_text("Next due")
    # Home shows the same figure, without ratepayer wording.
    page.goto(base_url + "/#overview")
    line = page.locator('[data-line-for="pledge"]')
    expect(line).to_contain_text(f"{counts[0]} of {counts[1]} BAAJA required actions taken")
    assert "ratepayer" not in line.inner_text().lower()


def test_actions_search_and_agency_filter(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    assert page.locator("#baaja-actions .fc-step").count() == 15
    expect(page.locator("#baaja-actions-more")).to_be_visible()
    page.click("#baaja-actions-more")
    assert page.locator("#baaja-actions .fc-step").count() == 35
    # Agency options come from the data, one per distinct authority.
    options = page.evaluate("[...document.querySelectorAll('#baaja-agency option')].slice(1).map(o => o.value)")
    assert options == sorted(set(options), key=str.casefold)
    assert set(options) == set(page.evaluate("federalLaws()[0].deadlines.map(d => d.authority)"))
    page.select_option("#baaja-agency", "FERC")
    expect(page.locator("#baaja-actions .fc-step").first).to_contain_text("FERC")
    for meta in page.locator("#baaja-actions .fc-step .fc-meta").all_inner_texts():
        assert meta.startswith("FERC")
    page.select_option("#baaja-agency", "")
    page.fill("#baaja-q", "zzzz-no-such-action")
    expect(page.locator("#baaja-actions-shown")).to_have_text("No actions match.")


def test_parts_rows_fold_their_sections(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    rows = page.locator("#baaja-parts .baaja-part")
    assert rows.count() == 16
    first = rows.first
    expect(first.locator("details.baaja-sections")).not_to_have_attribute("open", "")
    expect(first).to_contain_text("Division A, Title I")
    expect(first.locator("blockquote")).not_to_be_empty()
    # Data-center sections are rows in the list like any other: no callout.
    assert page.locator("#subpane-pb-baaja [class*='highlight'], #subpane-pb-baaja [class*='callout']").count() == 0


def test_where_it_shows_up_says_none_recorded(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    page.wait_for_function("state.links")
    cited = page.evaluate(
        "(((state.links || {})['policy:' + federalLaws()[0].id]) || []).filter(e => e.relation === 'authorizes').length"
    )
    if cited == 0:
        expect(page.locator("#baaja-shows")).to_have_text("None recorded.")
    else:
        assert page.locator("#baaja-shows li").count() == cited


def test_a_lapsed_deadline_is_never_graded(page: Page, base_url: str) -> None:
    page.goto(base_url + "/#baaja")
    _ready(page)
    page.evaluate(
        """() => {
          const law = federalLaws()[0];
          law.deadlines.forEach((d, i) => { if (i < 5) d.date = '2026-12-04'; });
          renderBaaja();
        }"""
    )
    expect(page.locator("#baaja-actions .fc-chip.is-lapsed").first).to_have_text("Deadline passed. None recorded")
    # The statute's own quotes may use ordinary words; the chips and
    # chrome we write may not.
    chrome = page.evaluate(
        """() => [...document.querySelectorAll('#subpane-pb-baaja .fc-chip, #baaja-status, #baaja-actions-shown, #subpane-pb-baaja summary, #subpane-pb-baaja h3, #subpane-pb-baaja button')].map(e => e.innerText).join(' ')"""
    )
    assert not GRADE_WORDS.search(chrome), GRADE_WORDS.search(chrome)


def test_baaja_loads_policies_lazily(page: Page, base_url: str) -> None:
    requested: list[str] = []
    page.on("request", lambda r: requested.append(r.url))
    page.goto(base_url + "/#overview")
    page.wait_for_selector('[data-line-for="pledge"]:not(:empty)')
    assert not [u for u in requested if u.endswith("/data/policies.json")]
    page.goto(base_url + "/#ratepayer")
    page.click("#subtab-pb-baaja")
    _ready(page)
    assert [u for u in requested if u.endswith("/data/policies.json")]
