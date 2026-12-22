"""BAAJA as the Pledge's counterpart (owner, 2026-12-21): data-shape guards.

The rendered pane is checked in tests/e2e/test_baaja.py."""

import json
from pathlib import Path

import refresh
from schema import PolicyDeadline, PolicyDuty, PolicyPart, PolicyPartSection

ROOT = Path(__file__).resolve().parent.parent
LAW_ID = "us-baaja-2026"


def _law() -> dict:
    data = json.loads((ROOT / "docs" / "data" / "policies.json").read_text())
    return next(p for p in data["policies"] if p["id"] == LAW_ID)


def test_parts_cover_every_table_of_contents_section_exactly_once() -> None:
    toc = json.loads((ROOT / "notes" / "refresh" / "2026-12-21" / "baaja-toc-sections.json").read_text())["sections"]
    used = [s["number"] for part in _law()["parts"] for s in part["sections"]]
    assert sorted(used) == sorted(toc), "a section is missing from, or repeated across, the parts"
    assert len(used) == len(set(used))


def test_every_part_is_quoted_and_lists_sections() -> None:
    for part in _law()["parts"]:
        assert part["quote"].strip() and part["sections"], part["heading"]
    assert {p["division"] for p in _law()["parts"]} == {"A", "B", "C"}


def test_no_grading_fields_on_parts_deadlines_or_duties() -> None:
    # Schema forbids extras; pin the exact vocabularies so a "score" or
    # "compliant" field can't be added without a deliberate edit here.
    assert set(PolicyPart.model_fields) == {"division", "title", "heading", "section", "quote", "sections"}
    assert set(PolicyPartSection.model_fields) == {"number", "heading"}
    assert set(PolicyDeadline.model_fields) == {"date", "title", "authority", "quote", "section", "action"}
    assert set(PolicyDuty.model_fields) == {"who", "title", "quote", "section"}


def test_home_figure_is_actions_taken_over_all_required() -> None:
    law = _law()
    home = json.loads((ROOT / "docs" / "data" / "home.json").read_text())
    fed = home["toplines"]["federal"]
    assert fed["required"] == len(law["deadlines"]) == 53
    assert fed["taken"] == sum(bool(d.get("action")) for d in law["deadlines"])


def test_baaja_is_not_quoted_under_the_pledge() -> None:
    # Supersedes the 2026-12-18 "quotes under principles" decision.
    home = json.loads((ROOT / "docs" / "data" / "home.json").read_text())
    assert "pledge_law" not in home
    assert "pledge_counterparts" not in _law()


def test_coming_up_is_not_flooded_by_deadlines() -> None:
    home = json.loads((ROOT / "docs" / "data" / "home.json").read_text())
    deadlines = [u for u in home["upcoming"] if u.get("date_kind") == "deadline"]
    assert len(deadlines) <= refresh.HOME_UPCOMING_PER_TYPE
