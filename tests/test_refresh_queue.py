"""The daily-refresh queue (scripts/refresh_queue.py).

The queue decides what the unattended daily routine works on, so the failure
modes worth pinning are the silent ones: a unit that never comes up, a
follow-up that never clears, a ledger entry pointing at a renamed record, a
review that forgets it was only a quick check. Expected sets are derived from
the payloads, never written out, so the tests can't go stale as data grows.
"""

from __future__ import annotations

import importlib.util
import json
import sys
from datetime import date
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"

_spec = importlib.util.spec_from_file_location("refresh_queue", ROOT / "scripts" / "refresh_queue.py")
rq = importlib.util.module_from_spec(_spec)
sys.modules["refresh_queue"] = rq  # dataclasses resolve annotations via sys.modules
_spec.loader.exec_module(rq)


@pytest.fixture
def tmp_ledger(tmp_path, monkeypatch):
    path = tmp_path / "refresh_ledger.json"
    path.write_text(json.dumps({"units": {}}))
    monkeypatch.setattr(rq, "LEDGER", path)
    return path


def _write(path: Path, units: dict) -> None:
    path.write_text(json.dumps({"units": units}))


# --- the real files ------------------------------------------------------------

def test_committed_ledger_is_valid() -> None:
    """Every ledger key must still name a unit. A renamed project id would
    otherwise orphan its review history without anyone noticing."""
    assert rq.check_ledger() == []


def test_backlog_carries_the_generated_queue_block() -> None:
    text = (ROOT / "BACKLOG.md").read_text()
    assert text.count(rq.START) == 1 and text.count(rq.END) == 1
    assert text.index(rq.START) < text.index(rq.END)


def test_every_record_owner_is_a_unit() -> None:
    units = rq.derive_units()
    projects = json.loads((SEED / "projects.json").read_text())["projects"]
    companies = json.loads((SEED / "companies.json").read_text())["companies"]
    for p in projects:
        assert f"site:{p['id']}" in units
    for c in companies:
        if c.get("international_only"):
            continue  # owned by its sites' country unit (v6)
        assert f"company:{c['slug']}" in units
    states = {k.split(":", 1)[1] for k, u in units.items() if u.kind == "state"}
    assert states == set(rq.state_names()) | {rq.FEDERAL}


def test_every_international_record_lands_in_its_country_unit() -> None:
    units = rq.derive_units()
    intl = json.loads((SEED / "international.json").read_text())
    for kind in ("policies", "moratoriums", "projects", "claims", "rate_cases"):
        for r in intl.get(kind, []):
            assert r["id"] in units[f"country:{r['country']}"].records.get(kind, []), r["id"]


def test_every_moratorium_lands_in_a_state_unit() -> None:
    """A record whose state never reaches a unit is a record the routine
    never re-checks."""
    units = rq.derive_units()
    placed = {rid for u in units.values() if u.kind == "state"
              for rid in u.records.get("moratoriums", [])}
    moratoriums = json.loads((SEED / "moratoriums.json").read_text())["moratoriums"]
    assert placed == {m["id"] for m in moratoriums}


def test_every_claim_and_policy_lands_in_a_unit() -> None:
    """Claims belong to a site (project_id) or, company-wide, to their company.
    Policies belong to a state, or, when company-scoped, to each company they
    name. A record outside every unit is one the routine never re-checks
    (Codex review, PR #49)."""
    units = rq.derive_units()
    placed = {(payload, rid) for u in units.values()
              for payload, ids in u.records.items() for rid in ids}
    claims = json.loads((SEED / "claims.json").read_text())["claims"]
    from schema import Claim
    for c in claims:
        site_ids = Claim.model_validate(c).project_ids
        if site_ids:
            for pid in site_ids:
                assert c["id"] in units[f"site:{pid}"].records.get("claims", []), c["id"]
            assert c["id"] not in units[f"company:{c['company_slug']}"].records.get("claims", [])
        else:
            assert c["id"] in units[f"company:{c['company_slug']}"].records.get("claims", []), c["id"]
    policies = json.loads((SEED / "policies.json").read_text())["policies"]
    assert {p["id"] for p in policies} <= {rid for payload, rid in placed if payload == "policies"}


# --- ranking ---------------------------------------------------------------------

def test_due_follow_ups_come_first(tmp_ledger) -> None:
    site = next(k for k in rq.derive_units() if k.startswith("site:"))
    _write(tmp_ledger, {site: {"follow_ups": [{"due": "2026-01-02", "what": "check the vote"}]}})
    plan = rq.run_plan(rq.merged_units(), date(2026, 9, 25), 3)
    assert plan[0][0].key == site
    assert "check the vote" in plan[0][1]


def test_rhythm_gives_states_and_companies_alternate_days(tmp_ledger, monkeypatch) -> None:
    monkeypatch.setattr(rq, "derived_follow_ups", lambda: {})
    units = rq.merged_units()
    odd, even = date(2026, 9, 25), date(2026, 9, 26)
    assert odd.toordinal() % 2 != even.toordinal() % 2
    kinds_odd = [u.kind for u, _ in rq.run_plan(units, odd, 5)]
    kinds_even = [u.kind for u, _ in rq.run_plan(units, even, 5)]
    assert kinds_odd[0] == kinds_even[0] == "site"
    assert {kinds_odd[1], kinds_even[1]} == {"state", "company"}
    assert sorted(kinds_odd) == sorted(kinds_even) == ["company", "federal", "site", "site", "state"]


def test_a_fresh_review_moves_a_unit_down(tmp_ledger, monkeypatch) -> None:
    monkeypatch.setattr(rq, "derived_follow_ups", lambda: {})
    today = date(2026, 9, 25)
    first_site = rq.run_plan(rq.merged_units(), today, 1)[0][0].key
    rq.mark(first_site, "reviewed", [], today, False, None)
    assert rq.run_plan(rq.merged_units(), today, 1)[0][0].key != first_site


# --- marking ---------------------------------------------------------------------

def test_mark_clears_due_follow_ups_and_keeps_future_ones(tmp_ledger) -> None:
    site = next(k for k in rq.derive_units() if k.startswith("site:"))
    _write(tmp_ledger, {site: {"follow_ups": [
        {"due": "2026-09-01", "what": "past"},
        {"due": "2026-12-01", "what": "future"},
    ]}})
    rq.mark(site, "checked", [["2027-01-15", "new"]], date(2026, 9, 25), False, None)
    entry = json.loads(tmp_ledger.read_text())["units"][site]
    assert entry["last_reviewed"] == "2026-09-25"
    assert [f["what"] for f in entry["follow_ups"]] == ["future", "new"]


def test_followups_only_mark_is_not_a_full_review(tmp_ledger) -> None:
    state = "state:GA"
    _write(tmp_ledger, {state: {"last_reviewed": "2026-06-01", "summary": "old",
                                "follow_ups": [{"due": "2026-09-20", "what": "vote"}]}})
    rq.mark(state, "vote was held", [], date(2026, 9, 25), False, None, followups_only=True)
    entry = json.loads(tmp_ledger.read_text())["units"][state]
    assert entry["last_reviewed"] == "2026-06-01" and entry["summary"] == "old"
    assert "follow_ups" not in entry


def test_followups_only_check_is_recorded_not_lost(tmp_ledger) -> None:
    """A derived follow-up (no stored ones) checked with --followups-only must
    leave its finding in the ledger: not a bare {}, and not nothing at all.
    The 2026-09-25 dry run hit both failure shapes."""
    rq.mark("state:MO", "St. Charles made its ban permanent", [], date(2026, 9, 25),
            False, None, followups_only=True)
    entry = json.loads(tmp_ledger.read_text())["units"]["state:MO"]
    assert entry == {"last_check": {"date": "2026-09-25", "summary": "St. Charles made its ban permanent"}}
    assert rq.check_ledger() == []


def test_check_flags_a_malformed_last_check(tmp_ledger) -> None:
    _write(tmp_ledger, {"state:MO": {"last_check": {"date": "soon"}}})
    assert any("last_check" in p for p in rq.check_ledger())


def test_mark_rejects_an_unknown_unit(tmp_ledger) -> None:
    with pytest.raises(SystemExit):
        rq.mark("site:not-a-real-project", "x", [], date(2026, 9, 25), False, None)


def test_check_flags_an_orphaned_entry(tmp_ledger) -> None:
    _write(tmp_ledger, {"site:renamed-away": {"last_reviewed": "2026-09-01", "summary": "x"}})
    assert any("not a unit" in p for p in rq.check_ledger())


# --- derived follow-ups -----------------------------------------------------------

def _fake_loader(moratoriums: list[dict], rate_cases: list[dict], projects: list[dict] | None = None):
    real = rq._load

    def load(name: str, key: str):
        if name == "moratoriums.json":
            return moratoriums
        if name == "rate_cases.json":
            return rate_cases
        if name == "projects.json":  # real projects carry live upcoming dates
            return projects or []
        if name == "international.json" and key == "rate_cases":
            return []  # isolate from the live Québec case
        return real(name, key)
    return load


def test_moratorium_end_date_is_due_until_the_record_is_recaptured(monkeypatch) -> None:
    rec = {"id": "x-2026-01", "jurisdiction": "X", "jurisdiction_type": "city", "state_code": "OH",
           "status": "enacted", "effective_date": "2026-01-31", "duration_months": 6,
           "captured_at": "2026-02-01"}
    monkeypatch.setattr(rq, "_load", _fake_loader([rec], []))
    items = rq.derived_follow_ups()["state:OH"]
    assert items[0]["due"] == "2026-07-31"  # month arithmetic clamps, doesn't overflow
    rec["captured_at"] = "2026-08-02"  # re-checked after it ended
    assert "state:OH" not in rq.derived_follow_ups()


def test_rate_case_milestone_is_due_the_day_after(monkeypatch) -> None:
    rc = {"id": "rc-1", "state_code": "NC", "status": "pending",
          "next_milestone_date": "2026-09-30", "captured_at": "2026-09-22"}
    monkeypatch.setattr(rq, "_load", _fake_loader([], [rc]))
    assert rq.derived_follow_ups()["state:NC"][0]["due"] == "2026-10-01"
    rc["status"] = "approved"
    # federal deadlines are derived from data/federal_watch.json, not from these records
    assert {k for k in rq.derived_follow_ups() if not k.startswith("federal:")} == set()


# --- the generated backlog block ---------------------------------------------------

def test_write_backlog_is_idempotent(tmp_ledger, tmp_path, monkeypatch) -> None:
    backlog = tmp_path / "BACKLOG.md"
    backlog.write_text(f"# B\n\nintro\n\n{rq.START}\nstale\n{rq.END}\n\n## After\n")
    monkeypatch.setattr(rq, "BACKLOG", backlog)
    today = date(2026, 9, 25)
    assert rq.write_backlog(rq.merged_units(), today) is True
    first = backlog.read_text()
    assert rq.write_backlog(rq.merged_units(), today) is False
    assert backlog.read_text() == first
    assert first.startswith("# B\n\nintro\n\n") and first.endswith("\n\n## After\n")
    assert "stale" not in first


def test_backlog_leads_are_found_by_exact_unit_heading(tmp_path, monkeypatch) -> None:
    backlog = tmp_path / "BACKLOG.md"
    backlog.write_text("## Leads\n\n#### state:GA — Georgia\n- Hall County vote\n\n"
                       "#### state:GAX — nope\n- wrong\n\n## Next\n")
    monkeypatch.setattr(rq, "BACKLOG", backlog)
    assert rq.backlog_leads("state:GA") == "- Hall County vote"
    assert rq.backlog_leads("state:G") == ""


# --- blocked units -----------------------------------------------------------------

def test_blocked_unit_is_skipped_then_retried_after_cooldown(tmp_ledger) -> None:
    units = rq.derive_units()
    top = rq.run_plan(units, date(2026, 10, 8), 1)[0][0].key
    rq.mark(top, "source_url 404, nothing citable", [], date(2026, 10, 8), False, None, blocked=True)
    entry = json.loads(tmp_ledger.read_text())["units"][top]
    assert entry == {"blocked": {"date": "2026-10-08", "reason": "source_url 404, nothing citable"}}
    assert rq.check_ledger() == []
    planned = [u.key for u, _ in rq.run_plan(rq.merged_units(), date(2026, 10, 9), 4)]
    assert top not in planned
    ranked = rq.ranked(rq.merged_units(), date(2026, 10, 9))
    assert ranked[-1][0].key == top and "blocked" in ranked[-1][1]
    later = date(2026, 10, 8).toordinal() + rq.BLOCKED_COOLDOWN_DAYS
    assert not rq.merged_units()[top].is_blocked(date.fromordinal(later))


def test_a_completed_review_lifts_the_block(tmp_ledger) -> None:
    key = "state:GA"
    rq.mark(key, "stuck", [], date(2026, 10, 8), False, None, blocked=True)
    rq.mark(key, "reviewed", [], date(2026, 10, 9), False, None)
    assert "blocked" not in json.loads(tmp_ledger.read_text())["units"][key]


def test_check_flags_a_malformed_block(tmp_ledger) -> None:
    _write(tmp_ledger, {"state:GA": {"blocked": {"date": "nope"}}})
    assert any("blocked" in p for p in rq.check_ledger())



def test_a_passed_upcoming_site_date_comes_due(tmp_path, monkeypatch) -> None:
    """An announced site date with no recorded outcome must reach the queue
    the day after it, or the timeline says "Outcome not yet recorded" forever."""
    data = tmp_path / "data"
    data.mkdir()
    for name, key in (
        ("rate_cases.json", "rate_cases"),
        ("moratoriums.json", "moratoriums"),
        ("international.json", "rate_cases"),
    ):
        (data / name).write_text(json.dumps({key: []}))
    (data / "projects.json").write_text(json.dumps({"projects": [{
        "id": "x-site", "captured_at": "2026-10-08",
        "updates": [{"date": "2026-10-14", "title": "Vote", "upcoming": True},
                    {"date": "2026-09-01", "title": "Old", "upcoming": False}],
    }]}))
    monkeypatch.setattr(rq, "_load", lambda name, key: json.loads((data / name).read_text())[key])
    out = rq.derived_follow_ups()
    assert [f["due"] for f in out["site:x-site"]] == ["2026-10-15"]


def test_parking_a_unit_keeps_its_due_follow_ups(tmp_ledger) -> None:
    """Codex, PR #61: --blocked pruned every due follow-up, so the question the
    run got stuck on vanished from the plan and from BACKLOG."""
    key = "state:GA"
    _write(tmp_ledger, {key: {"follow_ups": [{"due": "2026-10-07", "what": "Hall County vote"}]}})
    rq.mark(key, "source down", [], date(2026, 10, 8), False, None, blocked=True)
    entry = json.loads(tmp_ledger.read_text())["units"][key]
    assert [f["what"] for f in entry["follow_ups"]] == ["Hall County vote"]



def test_run_plan_schedules_country_units_and_terminates() -> None:
    """Codex review of #83: country units were ranked but never planned, and a
    queue holding only country units looped forever."""
    from datetime import date

    today = date(2026, 10, 19)
    units = rq.derive_units()
    plan = rq.run_plan(units, today, n=40)
    assert any(u.kind == "country" for u, _ in plan)
    only_country = {k: u for k, u in units.items() if u.kind == "country"}
    plan = rq.run_plan(only_country, today, n=999)  # must return, not spin
    assert {u.kind for u, _ in plan} == {"country"}
    assert len(plan) == len(only_country)



def test_international_rate_case_milestones_come_due_on_their_country(monkeypatch) -> None:
    """Synthetic, not the live Québec case: a real record moves (re-captured
    after its hearing, or decided) and a test pinned to it would go red on a
    correct refresh (Sonnet review of #84)."""
    rc = {"id": "xx-test-case", "country": "CA", "status": "pending",
          "next_milestone_date": "2026-12-07", "captured_at": "2026-10-19"}
    real = rq._load

    def load(name, key):
        if name == "international.json" and key == "rate_cases":
            return [rc]
        if name in ("rate_cases.json", "moratoriums.json", "projects.json"):
            return []
        return real(name, key)

    monkeypatch.setattr(rq, "_load", load)
    out = rq.derived_follow_ups()
    assert [f["due"] for f in out["country:CA"]] == ["2026-12-08"]
    rc["captured_at"] = "2026-12-08"  # re-checked after the hearing: no longer due
    assert "country:CA" not in rq.derived_follow_ups()


# --- federal units (data/federal_watch.json) -------------------------------------


def test_federal_units_come_from_the_watch_config() -> None:
    units = rq.derive_units()
    watch = rq.load_federal_watch()
    federal = {k for k, u in units.items() if u.kind == "federal"}
    assert federal == set(watch["units"]) and federal
    for key, w in watch["units"].items():
        assert w["sources"] and w["look_for"], key
        for s in w["sources"]:
            assert s["url"].startswith("https://"), s
    for dl in watch["deadlines"]:
        assert dl["unit"] in watch["units"] and dl["from"] in watch["events"], dl
        if "before_next" in dl:
            assert dl["what"] and "plus" not in dl and {"month", "day", "days"} <= dl["before_next"].keys(), dl
        else:
            assert dl["what"] and ("days" in dl["plus"]) != ("months" in dl["plus"]), dl


def test_every_baaja_authority_is_watched_by_a_federal_unit() -> None:
    """The unit set follows the law: each body BAAJA's dated actions direct
    sits in some unit's `covers` (data/federal_watch.json), so adding an action
    for a new agency fails here until a unit watches it."""
    watch = rq.load_federal_watch()
    covered = {a for u in watch["units"].values() for a in u.get("covers", [])}
    seed = json.loads((ROOT / "data" / "seed" / "policies.json").read_text())["policies"]
    law = next(p for p in seed if p["id"] == "us-baaja-2026")
    assert {d["authority"] for d in law["deadlines"]} <= covered
    for key in ("federal:ceq", "federal:epa", "federal:army-corps", "federal:fws-nmfs", "federal:nrc",
                "federal:interior", "federal:gao", "federal:ferc", "federal:doe", "federal:eia"):
        assert key in watch["units"], key


def test_federal_deadlines_are_computed_from_enactment() -> None:
    dates = {d["id"]: d["date"] for d in rq.federal_deadlines()}
    assert dates["baaja-ferc-nopr"] == date(2027, 3, 3)       # 90 days after 2026-12-03
    assert dates["baaja-doe-program"] == date(2027, 6, 1)     # 180 days
    assert dates["baaja-ferc-ai-rule"] == date(2027, 12, 3)   # 1 year
    assert dates["baaja-ferc-interconnection"] == date(2028, 6, 3)  # 18 months
    assert dates["baaja-to-planning-filings"] == date(2028, 12, 3)  # 2 years
    assert dates["baaja-eia-861"] == date(2027, 1, 1)  # 90 days before 2027-04-01


def test_federal_deadline_follow_ups_come_due_and_clear(tmp_ledger) -> None:
    due = rq.derived_follow_ups()["federal:ferc"]
    assert any(f["due"] == "2027-02-17" for f in due)  # 14 days before the 90-day clock
    assert any(f["due"] == "2027-03-04" for f in due)  # the day after
    assert all("not an announced date" in f["what"] or "has passed" in f["what"] for f in due)
    # A review on 2027-03-10 clears everything due by then, not later clocks.
    rq.mark("federal:ferc", "NOPR checked", [], date(2027, 3, 10), False, None)
    left = {f["due"] for f in rq.derived_follow_ups()["federal:ferc"]}
    assert "2027-02-17" not in left and "2027-03-04" not in left
    assert "2027-11-19" in left  # the 1-year clock's lead is still ahead


def test_a_due_federal_deadline_is_planned_first(tmp_ledger, monkeypatch) -> None:
    real = rq.derived_follow_ups
    monkeypatch.setattr(rq, "derived_follow_ups",
                        lambda: {k: v for k, v in real().items() if k.startswith("federal:")})
    units = rq.merged_units()
    plan = rq.run_plan(units, date(2027, 3, 5), n=3)
    # EIA's 2027-01-01 clock is the oldest overdue; FERC's 2027-03-03 follows.
    assert [u.key for u, _ in plan[:2]] == ["federal:eia", "federal:ferc"]
    assert all("deadline" in why for _, why in plan[:2])


def test_run_plan_includes_a_federal_unit_in_a_normal_run(tmp_ledger, monkeypatch) -> None:
    monkeypatch.setattr(rq, "derived_follow_ups", lambda: {})
    plan = rq.run_plan(rq.merged_units(), date(2026, 12, 18), n=4)
    assert any(u.kind == "federal" for u, _ in plan)
