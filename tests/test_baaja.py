"""BAAJA as the Pledge's counterpart (owner, 2026-12-21), kept to its
data-center sections (owner, 2026-12-23): data-shape guards.

The rendered pane is checked in tests/e2e/test_baaja.py."""

import json
from pathlib import Path

import refresh
from schema import Policy, PolicyDeadline, PolicyDuty

ROOT = Path(__file__).resolve().parent.parent
LAW_ID = "us-baaja-2026"


def _law() -> dict:
    data = json.loads((ROOT / "docs" / "data" / "policies.json").read_text())
    return next(p for p in data["policies"] if p["id"] == LAW_ID)


# The sections of the act that name computational load sites (data centers).
# Checked against the enrolled text 2026-12-23: 2106, 2110 and 2118 do not.
DATA_CENTER_SECTIONS = {"2107", "2114", "2117"}


def _section_number(section: str) -> str:
    return section.removeprefix("Sec. ").split(",")[0].split("(")[0].strip()


def test_only_data_center_deadlines_and_rules_are_recorded() -> None:
    law = _law()
    for row in law["deadlines"] + law["duties"]:
        assert _section_number(row["section"]) in DATA_CENTER_SECTIONS, row["title"]
    # Every dated data-center directive in the act: FERC pricing policy (2107),
    # Form EIA-861 (2114), DOE program and Toolkit (2117).
    assert sorted(_section_number(d["section"]) for d in law["deadlines"]) == ["2107", "2114", "2117", "2117"]
    assert "parts" not in law and "parts" not in Policy.model_fields


def test_no_grading_fields_on_deadlines_or_duties() -> None:
    # Schema forbids extras; pin the exact vocabularies so a "score" or
    # "compliant" field can't be added without a deliberate edit here.
    assert set(PolicyDeadline.model_fields) == {"date", "title", "authority", "quote", "section", "action"}
    assert set(PolicyDuty.model_fields) == {"who", "title", "quote", "section"}


def test_home_figure_is_actions_taken_over_all_required() -> None:
    law = _law()
    home = json.loads((ROOT / "docs" / "data" / "home.json").read_text())
    fed = home["toplines"]["federal"]
    assert fed["required"] == len(law["deadlines"]) == 4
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
