"""Draft navigation, evidence limits and the editable artifact users receive."""
from pathlib import Path

import pytest
from playwright.sync_api import expect
from .navigation import select_section, open_section_menu


@pytest.mark.parametrize('width', [375, 390, 1366])
def test_plans_and_evidence(page, base_url, width, tmp_path):
    page.set_viewport_size({'width': width, 'height': 844})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    requests = []
    page.on('request', lambda req: requests.append(req.url))
    page.goto(base_url)
    expect(page.locator('#home-latest-list .feed-item').first).to_be_visible()
    assert not any('community-plans.js' in url for url in requests)
    # 2026-11-30: templates sit under Government actions > Community agreements.
    page.click('#tab-government'); page.click('#tab-benefits')
    select_section(page, '#subtab-cba-drafts')
    expect(page.locator('#draft-plan-decision')).to_be_visible()
    assert page.url.endswith('#benefits/drafts')
    expect(page.locator('#cba-stats')).to_be_visible()
    expect(page.locator('.guide-notice')).to_contain_text('amounts, limits and deadlines are examples')
    for key, heading, sections in [('county', 'County plan', 8), ('state', 'State plan', 6)]:
        page.locator('#draft-plan-kind').select_option(key)
        expect(page.locator('#draft-plan-content h3')).to_contain_text(heading)
        assert page.locator('#draft-plan-content .guide-clause').count() == sections + 2
        with page.expect_download() as pdf:
            page.get_by_role("link", name="Download draft (PDF)").click()
        assert pdf.value.suggested_filename == f"{key}-community-benefits.pdf"
        assert pdf.value.path().read_bytes().startswith(b"%PDF-")
        with page.expect_download() as event:
            page.get_by_role('button', name='Download draft (.md)').click()
        download = event.value
        assert download.suggested_filename == f'{key}-community-benefits-draft.md'
        path = tmp_path / download.suggested_filename
        download.save_as(path)
        text = path.read_text()
        assert 'These are sample terms' in text and 'who can enforce' in text
        assert text.count('- Owner:') == sections
        assert text.count('- Remedy:') == sections
        case_link = 'noticias.uaq.mx' if key == 'county' else 'Resolucion-Ministerial-644-2024.pdf'
        assert case_link in text
        assert page.locator(f'#draft-plan-content details a[href*="{case_link}"]').count() == 1
        assert '## Before signing' in text and '## Sources' in text
        assert 'regs.maryland.gov' in text and 'nj.gov' in text
    select_section(page, '#subtab-cba-evidence')
    expect(page.locator('#impact-evidence-rule')).to_be_visible()
    assert page.url.endswith('#benefits/evidence')
    page.get_by_text('Water permission and water use', exact=True).click()
    expect(page.locator('[data-evidence-answer]').first).to_have_text('Actual water consumption is not established.')
    expect(page.locator('[data-evidence-status]').first).to_contain_text('actual use')
    expect(page.locator('[data-evidence-limit]').first).to_contain_text('does not show actual withdrawal')
    expect(page.locator('#subpane-cba-evidence')).to_contain_text('were not authenticated')
    expect(page.locator('#subpane-cba-evidence')).to_contain_text('does not show actual withdrawal')
    assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
    assert page.locator('#subpane-ben-agreements > .subtabs').count() == 0
    select_section(page, '#subtab-cba-features')
    expect(page.locator('#cba-stats')).to_be_visible()
    assert not errors


def test_guide_deep_link_and_keyboard(page, base_url):
    page.goto(base_url + '/#agreements/drafts')
    expect(page.locator('#draft-plan-decision')).to_be_visible()
    open_section_menu(page, '#subtab-cba-drafts').focus()
    page.keyboard.press('ArrowRight')
    expect(page.locator('#subtab-cba-evidence')).to_be_focused()
    expect(page.locator('#impact-evidence-rule')).to_be_visible()
    page.reload()
    expect(page.locator('#impact-evidence-rule')).to_be_visible()
    assert page.url.endswith('#benefits/evidence')


def test_guide_import_failure_can_retry(page, base_url):
    page.route('**/community-plans.js*', lambda route: route.abort(), times=1)
    page.goto(base_url)
    # 2026-11-30: templates sit under Government actions > Community agreements.
    page.click('#tab-government'); page.click('#tab-benefits')
    select_section(page, '#subtab-cba-drafts')
    expect(page.locator('#subpane-cba-drafts')).to_contain_text("Couldn't load")
    select_section(page, '#subtab-cba-features')
    select_section(page, '#subtab-cba-drafts')
    expect(page.locator('#draft-plan-decision')).to_be_visible()


@pytest.mark.parametrize("width", [375, 1366])
def test_blueprint_share_links_and_complete_downloads(page, base_url, width, tmp_path):
    page.set_viewport_size({"width": width, "height": 812})
    page.goto(base_url)
    # Plans live under Community benefits; the standalone page opens from there.
    page.click("#tab-government"); page.click("#tab-benefits")
    select_section(page, "#subtab-ben-plans")
    expect(page.locator("#ben-plans .bp-picker")).to_be_visible()
    entry = page.get_by_role("link", name="Open as a page", exact=True)
    expect(entry).to_be_in_viewport(ratio=1)
    entry.click()
    assert page.url.endswith("/community-benefits.html")
    for key, label in [("rural", "rural county"), ("town", "growing town or suburb"),
                       ("urban", "dense urban neighborhood"), ("corridor", "multi-campus corridor")]:
        page.locator(f'#choose a[href="#{key}"]').click()
        page.reload()
        article = page.locator(f"article#{key}")
        expect(article.locator("h2")).to_be_in_viewport()
        with page.expect_download() as event:
            article.get_by_role("button", name=f"Download {label} draft (.txt)", exact=True).click()
        path = tmp_path / event.value.suggested_filename
        event.value.save_as(path)
        draft = path.read_text()
        with page.expect_download() as pdf:
            article.get_by_role("link", name="(PDF)", exact=False).click()
        assert pdf.value.suggested_filename == f"{key}-community-benefits.pdf"
        assert pdf.value.path().read_bytes().startswith(b"%PDF-")
        assert article.locator("h3").first.inner_text() in draft
        assert article.locator("h2").inner_text() in draft
        assert all(s in draft for s in ("Sample agreement", "If your community has a moratorium", "Sources"))
        assert "https://pranava0x0.github.io/datacenterpolicytracker/index.html?" in draft
        assert "(.txt)" not in draft and "Payment and inspection record" in draft
        article.get_by_role("link", name="Choose another draft").click()
    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")


def test_blueprint_print_urls_fit_the_page(page, base_url):
    page.set_viewport_size({"width": 650, "height": 900})
    page.goto(base_url + "/community-benefits.html")
    page.emulate_media(media="print")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


@pytest.mark.parametrize("file_preview", [False, True])
def test_blueprint_back_restores_tracker_route(page, base_url, file_preview):
    if file_preview:
        base_url = (Path(__file__).resolve().parents[2] / "docs").as_uri()
    page.goto(base_url + "/index.html#benefits/plans")
    origin = page.url
    page.get_by_role("link", name="Open as a page", exact=True).click()
    page.locator('#choose a[href="#urban"]').click()
    page.reload()
    back = page.get_by_role("link", name="← Back to Community agreements", exact=True)
    expect(back).to_have_attribute("href", origin)
    back.click()
    expect(page.locator("#tab-benefits")).to_have_attribute("aria-current", "page")
    expect(page.locator("#subpane-ben-plans")).to_be_visible()
    # An independently opened shared link must not borrow an old return route.
    page.goto(base_url + "/community-benefits.html#corridor")
    page.get_by_role("link", name="← Back to Overview", exact=True).click()
    expect(page.get_by_role("link", name="Overview", exact=True)).to_have_attribute("aria-current", "page")


@pytest.mark.parametrize("width", [375, 1366])
def test_blueprint_main_navigation_from_shared_draft(page, base_url, width):
    page.set_viewport_size({"width": width, "height": 812})
    page.goto(base_url)
    dashboard = [["Overview", "#overview"], ["Ratepayer protection", "#ratepayer"], ["Government actions", "#benefits"],
                 ["Company actions", "#comparison"], ["Sites", "#explorer"], ["International actions", "#world"]]
    page.goto(base_url + "/community-benefits.html#rural")
    nav = page.get_by_role("navigation", name="Main navigation")
    expect(nav).to_be_in_viewport(ratio=1)
    links = nav.get_by_role("link").evaluate_all("(links) => links.map(a => [a.textContent, a.hash])")
    assert links == dashboard
    heading = page.locator("#rural h2")
    expect(heading).to_be_in_viewport(ratio=1)
    assert heading.bounding_box()["y"] >= nav.bounding_box()["y"] + nav.bounding_box()["height"] - 1
    nav.get_by_role("link", name="Government actions", exact=True).click()
    expect(page.locator("#tab-government")).to_have_attribute("aria-current", "page")
    expect(page.locator("#tab-benefits")).to_have_attribute("aria-current", "page")


def test_published_plan_pdfs_match_current_drafts():
    import subprocess
    import sys
    subprocess.run([sys.executable, str(Path(__file__).resolve().parents[2] / "tools/build_plan_pdfs.py"), "--check"], check=True)


def test_state_packet_return_link_preserves_the_editable_plan(page, base_url):
    page.goto(base_url + "/?p-draft=state#benefits/drafts")
    expect(page.locator("#draft-plan-kind")).to_have_value("state")
    expect(page.locator("#draft-plan-content h3")).to_contain_text("State plan")
    page.reload()
    expect(page.locator("#draft-plan-kind")).to_have_value("state")
    page.locator("#draft-plan-kind").select_option("county")
    assert "p-draft=state" not in page.url
    expect(page.locator("#draft-plan-pdf")).to_have_attribute("href", "plans/county-community-benefits.pdf")


def test_updated_records_link_to_the_schedule_and_host_site(page, base_url):
    page.goto(base_url + "/#tariffs/ratecases")
    rc = page.locator("#rc-fl-psc-tampa-electric-large-load-tariff-2026")
    rc.get_by_role("button", name="Read more").click()
    expect(rc.get_by_role("link", name="PSC-2026-0399", exact=False)).to_be_visible()
    page.goto(base_url + "/?policy=memphis-tn-community-benefits-fund-5953#policies")
    page.locator("#pd-related-list a").first.click()
    expect(page.locator("#project-detail")).to_be_visible()
    assert "project=xai-memphis-tn" in page.url


def test_inline_plans_offer_pdf_and_text_downloads(page, base_url, tmp_path):
    """Codex on #150: the inline Plans pane gets the same per-draft downloads
    as the standalone page."""
    page.goto(base_url + "/#benefits/plans")
    article = page.locator("#bp-rural")
    expect(article.get_by_role("button", name="Download rural county draft (.txt)", exact=True)).to_be_visible()
    with page.expect_download() as event:
        article.get_by_role("button", name="Download rural county draft (.txt)", exact=True).click()
    path = tmp_path / event.value.suggested_filename
    event.value.save_as(path)
    draft = path.read_text()
    assert event.value.suggested_filename == "rural-community-benefits-draft.txt"
    assert all(s in draft for s in ("Sample agreement", "If your community has a moratorium", "Sources"))
    assert "community-benefits.html#rural" in draft
    assert "https://pranava0x0.github.io/datacenterpolicytracker/index.html" in draft
    expect(article.get_by_role("link", name="(PDF)", exact=False)).to_have_attribute("href", "plans/rural-community-benefits.pdf")
