"""Tests for the refresh.py driver — validation, cross-ref checking, output write."""

from __future__ import annotations

import json
import shutil
from datetime import date, timedelta
from pathlib import Path

import pytest

import refresh
from schema import Moratorium, MoratoriumsPayload, PoliciesPayload, Policy, Tariff, TariffsPayload

ROOT = Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"


def _copy_seed(tmp_path: Path) -> Path:
    """Copy the real seed into a tmp dir so we can mutate it without affecting the repo.

    Derived from refresh.PAYLOAD_FILES rather than a hardcoded list: the driver
    iterates all of them and raises FileNotFoundError on any missing seed, so a
    literal copy here silently rots every time a payload lands (it did, when
    signatories.json arrived in v2). Reading the same dict the driver reads
    means a new payload is copied automatically."""
    dst = tmp_path / "data" / "seed"
    dst.mkdir(parents=True)
    for name in refresh.PAYLOAD_FILES:
        shutil.copyfile(SEED / f"{name}.json", dst / f"{name}.json")
    return dst


def _redirect_paths(monkeypatch, seed_dir: Path, out_dir: Path) -> None:
    monkeypatch.setattr(refresh, "SEED_DIR", seed_dir)
    monkeypatch.setattr(refresh, "OUT_DIR", out_dir)


class TestRefreshHappyPath:
    def test_claim_badge_defaults_round_trip_without_redundant_false(self) -> None:
        from schema import ClaimsPayload

        seed = json.loads((SEED / "claims.json").read_text())
        model = ClaimsPayload.model_validate(seed)
        compact = refresh._strip_v6_defaults(
            "claims", model.model_dump(mode="json", exclude_none=True)
        )
        assert ClaimsPayload.model_validate(compact) == model
        expected_badges = {c.id for c in model.claims if c.formal_agreement}
        assert expected_badges
        assert {c["id"] for c in compact["claims"] if c.get("formal_agreement")} == expected_badges
        assert all(c.get("formal_agreement") is not False for c in compact["claims"])

    def test_check_only_returns_zero(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        rc = refresh.refresh(check_only=True)
        assert rc == 0
        assert not out.exists() or not any(out.iterdir())

    def test_writes_four_payloads(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        rc = refresh.refresh(pretty=True)
        assert rc == 0
        for name in ("companies", "claims", "projects", "responses"):
            assert (out / f"{name}.json").exists()

    def test_pretty_flag_indents(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        refresh.refresh(pretty=True)
        text = (out / "companies.json").read_text()
        assert "\n  " in text, "pretty mode should produce indented JSON"

    def test_minified_flag_default(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        refresh.refresh(pretty=False)
        text = (out / "companies.json").read_text()
        assert "\n  " not in text


class TestCrossRefDetection:
    def test_unknown_company_in_claim_fails(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        path = seed / "claims.json"
        data = json.loads(path.read_text())
        # Mutate the first claim's company_slug to a non-existent slug — but
        # one that's still in the COMPANY_SLUGS Literal so Pydantic accepts it,
        # then we delete that company from companies.json.
        data["claims"][0]["company_slug"] = "anthropic"
        path.write_text(json.dumps(data))
        co_path = seed / "companies.json"
        co = json.loads(co_path.read_text())
        co["companies"] = [c for c in co["companies"] if c["slug"] != "anthropic"]
        co_path.write_text(json.dumps(co))

        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        rc = refresh.refresh(check_only=True)
        assert rc == 1, "Should fail when claim references missing company"

    def test_unknown_project_in_response_fails(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        path = seed / "responses.json"
        data = json.loads(path.read_text())
        data["responses"][0]["project_id"] = "ghost-project-not-exist"
        path.write_text(json.dumps(data))

        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        rc = refresh.refresh(check_only=True)
        assert rc == 1


class TestValidationErrors:
    def test_invalid_seed_raises(self, tmp_path, monkeypatch):
        seed = _copy_seed(tmp_path)
        # Inject an invalid theme into a claim — Pydantic should reject.
        path = seed / "claims.json"
        data = json.loads(path.read_text())
        data["claims"][0]["theme"] = "bogus"
        path.write_text(json.dumps(data))

        out = tmp_path / "docs" / "data"
        _redirect_paths(monkeypatch, seed, out)
        from pydantic import ValidationError

        with pytest.raises(ValidationError, match="theme"):
            refresh.refresh(check_only=True)

    def test_missing_seed_file_raises(self, tmp_path, monkeypatch):
        seed = tmp_path / "data" / "seed"
        seed.mkdir(parents=True)
        # No JSON files in seed dir.
        _redirect_paths(monkeypatch, seed, tmp_path / "out")
        with pytest.raises(FileNotFoundError):
            refresh.refresh(check_only=True)


def _moratorium(id_: str, status: str, captured_at: date) -> Moratorium:
    return Moratorium(
        id=id_,
        jurisdiction="Test Jurisdiction",
        jurisdiction_type="state",
        state_code="OH",
        status=status,
        duration_description="1 year",
        summary="Test summary.",
        source_url="https://example.com/bill",
        source_title="Test Source",
        captured_at=captured_at,
    )


def _tariff(id_: str, status: str, captured_at: date) -> Tariff:
    return Tariff(
        id=id_,
        utility="Test Utility",
        state="OH",
        tariff_name="Test Tariff",
        status=status,
        regulator="Test PUC",
        summary="Test summary.",
        source_url="https://example.com/docket",
        source_title="Test Source",
        captured_at=captured_at,
    )


class TestStalePendingAudit:
    """`--audit` should flag `proposed` moratoriums/tariffs that have gone stale.

    A pending bill/docket is a moving target; `enacted`/`approved`/`rejected`/
    `failed` records are stable once captured and must never be flagged.
    """

    def test_stale_proposed_moratorium_flagged(self):
        old = date.today() - timedelta(days=refresh.STALE_PENDING_DAYS + 1)
        moratoriums = MoratoriumsPayload(
            generated_at=date.today(),
            moratoriums=[_moratorium("stale-mor", "proposed", old)],
        )
        tariffs = TariffsPayload(generated_at=date.today(), tariffs=[])
        stale = refresh._audit_stale_pending(moratoriums, tariffs)
        assert [r["id"] for r in stale] == ["stale-mor"]
        assert stale[0]["kind"] == "moratorium"
        assert stale[0]["age_days"] == refresh.STALE_PENDING_DAYS + 1

    def test_stale_proposed_tariff_flagged(self):
        old = date.today() - timedelta(days=refresh.STALE_PENDING_DAYS + 5)
        moratoriums = MoratoriumsPayload(generated_at=date.today(), moratoriums=[])
        tariffs = TariffsPayload(
            generated_at=date.today(), tariffs=[_tariff("stale-tar", "proposed", old)]
        )
        stale = refresh._audit_stale_pending(moratoriums, tariffs)
        assert [r["id"] for r in stale] == ["stale-tar"]
        assert stale[0]["kind"] == "tariff"

    def test_recent_proposed_not_flagged(self):
        recent = date.today() - timedelta(days=refresh.STALE_PENDING_DAYS - 1)
        moratoriums = MoratoriumsPayload(
            generated_at=date.today(),
            moratoriums=[_moratorium("fresh-mor", "proposed", recent)],
        )
        tariffs = TariffsPayload(generated_at=date.today(), tariffs=[])
        assert refresh._audit_stale_pending(moratoriums, tariffs) == []

    def test_stale_enacted_not_flagged(self):
        """Enacted/approved records are stable — never flagged, no matter how old."""
        ancient = date.today() - timedelta(days=999)
        moratoriums = MoratoriumsPayload(
            generated_at=date.today(),
            moratoriums=[_moratorium("old-enacted", "enacted", ancient)],
        )
        tariffs = TariffsPayload(
            generated_at=date.today(), tariffs=[_tariff("old-approved", "approved", ancient)]
        )
        assert refresh._audit_stale_pending(moratoriums, tariffs) == []

    def test_only_stale_proposed_policies_are_flagged(self):
        old = date.today() - timedelta(days=refresh.STALE_PENDING_DAYS + 1)
        recent = date.today() - timedelta(days=refresh.STALE_PENDING_DAYS - 1)
        def policy(id_: str, status: str, captured: date) -> Policy:
            return Policy(
                id=id_, title=id_, instrument="legislation", status=status,
                scope="state", jurisdiction="Ohio", state_code="OH",
                benefit_themes=["energy"], principles=["pay_own_way"],
                key_terms=["test term"], summary="Test summary.",
                source_url="https://example.gov/bill", source_title="Test bill",
                captured_at=captured,
            )
        policies = PoliciesPayload(generated_at=date.today(), policies=[
            policy("old-proposed", "proposed", old),
            policy("recent-proposed", "proposed", recent),
            policy("old-enacted", "in_effect", old),
        ])
        moratoriums = MoratoriumsPayload(generated_at=date.today(), moratoriums=[])
        tariffs = TariffsPayload(generated_at=date.today(), tariffs=[])
        stale = refresh._audit_stale_pending(moratoriums, tariffs, policies=policies)
        assert [(r["kind"], r["id"]) for r in stale] == [("policy", "old-proposed")]


class TestHomeDigest:
    """v6 (2026-10-08): data/home.json, everything Home renders."""

    @pytest.fixture(scope="class")
    def home(self):
        import json as _json

        return _json.loads((ROOT / "docs" / "data" / "home.json").read_text())

    def test_numbers_match_the_payloads(self, home) -> None:
        import json as _json

        data = ROOT / "docs" / "data"
        t = home["totals"]
        assert t["sites"] == len(_json.loads((data / "projects.json").read_text())["projects"])
        assert t["moratoriums"] == len(_json.loads((data / "moratoriums.json").read_text())["moratoriums"])
        # Laws and orders count governments' records; company-wide plans are
        # Company actions (2026-11-30).
        assert t["policies"] == sum(
            p["scope"] != "company" for p in _json.loads((data / "policies.json").read_text())["policies"])
        assert 0 < t["contested_sites"] <= t["sites"]

    def test_latest_is_newest_first_and_mixed(self, home) -> None:
        dates = [x["date"] for x in home["latest"]]
        assert dates == sorted(dates, reverse=True)
        assert len({x["type"] for x in home["latest"]}) >= 3, "one record type must not fill the feed"
        assert all(x["date"] <= home["generated_at"] for x in home["latest"])

    def test_upcoming_is_soonest_first_and_capped_per_type(self, home) -> None:
        import collections

        dates = [x["date"] for x in home["upcoming"]]
        assert dates == sorted(dates)
        assert all(x["date"] >= home["generated_at"] for x in home["upcoming"])
        assert max(collections.Counter(x["type"] for x in home["upcoming"]).values()) <= 3

    def test_every_item_has_an_openable_target(self, home) -> None:
        import json as _json

        # Kind AND id: openHomeTarget does nothing for an id missing from its
        # payload, so a dead click would otherwise pass.
        data = ROOT / "docs" / "data"
        ids = {
            "site": ("projects", "projects"),
            "moratorium": ("moratoriums", "moratoriums"),
            "policy": ("policies", "policies"),
            "agreement": ("policies", "policies"),
            "ratecase": ("rate_cases", "rate_cases"),
        }
        known = {
            k: {r["id"] for r in _json.loads((data / f"{f}.json").read_text())[key]}
            for k, (f, key) in ids.items()
        }
        for x in home["latest"] + home["upcoming"]:
            kind = x["target"]["kind"]
            assert kind in {*ids, "roster"}, kind
            if kind != "roster":
                assert x["target"]["id"] in known[kind], x


def test_home_digest_enacted_count_excludes_lifted() -> None:
    """A moratorium with a lifted_date has ended; Home must not call it enacted."""
    import json as _json

    morats = _json.loads((ROOT / "data" / "seed" / "moratoriums.json").read_text())["moratoriums"]
    home = _json.loads((ROOT / "docs" / "data" / "home.json").read_text())
    lifted = [m for m in morats if m["status"] == "enacted" and m.get("lifted_date")]
    assert lifted, "no lifted record in the seed; the test would prove nothing"
    expect = sum(m["status"] == "enacted" and not m.get("lifted_date") for m in morats)
    assert home["totals"]["moratoriums_enacted"] == expect


@pytest.mark.parametrize("snapshot", ["2026-10-26", "2026-10-27"])
def test_home_roster_activity_preserves_first_observation_dates(snapshot):
    """An unchanged pull preserves the real event without redating old signers."""
    payloads = {name: refresh._load_payload(name, model)
                for name, model in refresh.PAYLOAD_FILES.items()}
    sig = payloads["signatories"]
    template = next(s for s in sig.signatories if s.signed_track == "rolling")
    observations = ["2026-09-21", "2026-09-21", "2026-10-26", "2026-10-26", None,
                    "2027-01-01", "2026-13-01"]
    sig.signatories = [template.model_copy(update={
        "id": f"test-{i}", "name": f"Recaptured name {i}",
        "captured_at": date.fromisoformat(snapshot),
        "notes": f"first observed in the {observed} snapshot." if observed else None,
    }) for i, observed in enumerate(observations)]
    sig.roster_as_of = date.fromisoformat(snapshot)
    home = refresh._build_home(payloads, sig.roster_as_of)
    activity = [x for x in home["latest"] if x["type"] == "Pledge"]
    assert activity
    assert activity[0]["title"].startswith("2 more organizations")
    assert activity[0]["date"] == "2026-10-26"
    assert all(x["date"] in ("2026-09-21", "2026-10-26") for x in activity)


def _all_payloads():
    return {name: refresh._load_payload(name, model)
            for name, model in refresh.PAYLOAD_FILES.items()}


def test_home_toplines_agree_with_the_totals_and_their_tabs():
    """Each Home top line uses the rule its tab uses, so a reader who clicks
    through meets the same number."""
    payloads = _all_payloads()
    today = date(2026, 11, 23)
    home = refresh._build_home(payloads, today)
    t, tl = home["totals"], home["toplines"]
    assert tl["moratoriums"]["in_force"] == t["moratoriums_enacted"]
    assert tl["moratoriums"]["total"] == t["moratoriums"]
    assert tl["agreements"]["signed"] == t["agreements_signed"]
    assert tl["agreements"]["total"] == t["agreements"]
    assert tl["power"]["pending"] == t["rate_cases_pending"]
    assert tl["policy"]["in_effect"] == t["policies_in_effect"]
    assert tl["pledge"]["signers"] == t["pledge_organizations"] + t["pledge_governors"]
    bs = tl["pledge"]["by_status"]
    assert sum(bs.values()) == tl["pledge"]["assessed"]
    assert set(bs) == set(refresh.RATEPAYER_STATUSES)


def test_home_moratorium_months_end_this_month_and_never_count_the_future():
    payloads = _all_payloads()
    today = date(2026, 11, 23)
    mo = refresh._build_home(payloads, today)["toplines"]["moratoriums"]
    months = [m["month"] for m in mo["monthly"]]
    assert len(months) == 12 and months[-1] == "2026-11" and months[0] == "2025-12"
    assert months == sorted(months)
    newest = mo["newest"]
    assert newest is None or newest["date"] <= today.isoformat()
    # An earlier "today" must not see later enactments.
    early = refresh._build_home(payloads, date(2026, 3, 1))["toplines"]["moratoriums"]
    assert early["monthly"][-1]["month"] == "2026-03"
    assert early["newest"] is None or early["newest"]["date"] <= "2026-03-01"


def test_home_next_power_step_is_never_in_the_past():
    payloads = _all_payloads()
    today = date(2026, 11, 23)
    nxt = refresh._build_home(payloads, today)["toplines"]["power"]["next"]
    assert nxt is None or nxt["date"] >= today.isoformat()


def test_international_site_news_keeps_its_date_source_and_country(tmp_path: Path, monkeypatch) -> None:
    from schema import SiteUpdate

    payloads = _all_payloads()
    today = payloads["projects"].generated_at
    project = payloads["international"].projects[0]
    project.updates = [
        SiteUpdate(date=today - timedelta(days=1), kind="news", title="Local construction report",
                   source_url="https://news.example/site-report", source_title="Local news"),
        SiteUpdate(date=today + timedelta(days=1), kind="hearing", title="Future hearing",
                   source_url="https://town.example/hearing", source_title="Town", upcoming=True),
    ]
    monkeypatch.setattr(refresh, "OUT_DIR", tmp_path)
    refresh._write_home(payloads, pretty=False)
    actions = json.loads((tmp_path / "actions.json").read_text())["actions"]
    event = next(action for action in actions if action["title"] == "Local construction report")
    assert event["date"] == (today - timedelta(days=1)).isoformat()
    assert event["source_url"] == "https://news.example/site-report"
    assert event["href"] == f"#country/{project.country}"
    assert not any(action["title"] == "Future hearing" for action in actions)


class TestPolicyDeadlines:
    """2026-12-18: a law's own deadlines reach Home's Coming up, marked as deadlines."""

    @staticmethod
    def _law(deadlines):
        return Policy(
            id="fed-law", title="Test Act", instrument="legislation", status="in_effect",
            scope="federal", jurisdiction="United States", date=date(2026, 12, 3),
            benefit_themes=["energy"], principles=["pay_own_way"],
            key_terms=["test term"], summary="Test summary.",
            source_url="https://example.gov/act", source_title="Test Act",
            captured_at=date(2026, 12, 18), deadlines=deadlines,
        )

    def test_deadline_must_follow_the_policy_date(self) -> None:
        with pytest.raises(ValueError, match="deadline"):
            self._law([{"date": "2026-12-01", "title": "x", "authority": "FERC", "quote": "q"}])

    def test_future_deadlines_reach_upcoming_as_deadlines(self, monkeypatch) -> None:
        law = self._law([
            {"date": "2027-03-03", "title": "Proposed rule due", "authority": "FERC", "quote": "q"},
            {"date": "2026-12-10", "title": "Already passed", "authority": "DOE", "quote": "q"},
        ])
        payloads = {n: refresh._load_payload(n, m) for n, m in refresh.PAYLOAD_FILES.items()}
        payloads["policies"] = PoliciesPayload(generated_at=date(2026, 12, 18), policies=[law])
        home = refresh._build_home(payloads, date(2026, 12, 18), full=True)
        items = [u for u in home["upcoming"] if u.get("date_kind") == "deadline"]
        assert [(u["date"], u["type"], u["title"]) for u in items] == [
            ("2027-03-03", "Deadline", "FERC: Proposed rule due")
        ]
        assert items[0]["target"] == {"kind": "policy", "id": "fed-law"}


class TestFederalCompliance:
    """2026-12-19: BAAJA's required actions (Pledge and BAAJA > BAAJA since
    2026-12-21; Home's Pledge and BAAJA line)."""

    _law = staticmethod(TestPolicyDeadlines._law)

    def _home(self, law, today=date(2026, 12, 18)):
        payloads = {n: refresh._load_payload(n, m) for n, m in refresh.PAYLOAD_FILES.items()}
        payloads["policies"] = PoliciesPayload(generated_at=today, policies=[law])
        return refresh._build_home(payloads, today, full=True)

    def test_a_taken_step_counts_and_leaves_coming_up(self) -> None:
        action = {"date": "2027-02-01", "title": "Order No. 1", "url": "https://example.gov/order",
                  "captured_at": "2027-02-02"}
        law = self._law([
            {"date": "2027-03-03", "title": "Proposed rule due", "authority": "FERC", "quote": "q",
             "action": action},
            {"date": "2027-06-01", "title": "Program due", "authority": "DOE", "quote": "q"},
        ])
        home = self._home(law)
        fed = home["toplines"]["federal"]
        assert (fed["laws"], fed["required"], fed["taken"]) == (1, 2, 1)
        assert fed["next"] == {"date": "2027-06-01", "title": "DOE: Program due"}
        titles = [u["title"] for u in home["upcoming"] if u.get("date_kind") == "deadline"]
        assert titles == ["DOE: Program due"]

    def test_an_action_cannot_predate_the_law(self) -> None:
        with pytest.raises(ValueError, match="predates"):
            self._law([{"date": "2027-03-03", "title": "x", "authority": "FERC", "quote": "q",
                        "action": {"date": "2026-11-01", "title": "t", "url": "https://example.gov/a",
                                   "captured_at": "2026-12-18"}}])

    def test_the_pledge_commitments_carry_no_statute_quotes(self) -> None:
        # Owner, 2026-12-21: BAAJA stands on its own sub-tab; nothing of it
        # sits under the Pledge's commitments (supersedes 2026-12-18).
        import json as _json

        home = _json.loads((ROOT / "docs" / "data" / "home.json").read_text())
        assert "pledge_law" not in home
        assert "pledge_counterparts" not in Policy.model_fields

    def test_no_record_carries_a_compliance_grade(self) -> None:
        # SPEC_BAAJA.md: compliance is a legal judgment; no site, tariff or
        # rate case is tagged as covered or compliant.
        for f in (ROOT / "data" / "seed").glob("*.json"):
            text = f.read_text(encoding="utf-8")
            for word in ("baaja_compliant", "covered_by_law", "compliance_status"):
                assert f'"{word}"' not in text, (f.name, word)

    def test_home_federal_line_matches_the_pane_rule(self) -> None:
        import json as _json

        data = ROOT / "docs" / "data"
        home = _json.loads((data / "home.json").read_text())
        pols = _json.loads((data / "policies.json").read_text())["policies"]
        steps = [d for p in pols if p["scope"] == "federal" for d in (p.get("deadlines") or [])]
        fed = home["toplines"]["federal"]
        assert fed["required"] == len(steps) > 0
        assert fed["taken"] == sum(bool(d.get("action")) for d in steps)

    def test_baaja_counts_its_data_center_deadlines(self) -> None:
        import json as _json

        data = ROOT / "docs" / "data"
        home = _json.loads((data / "home.json").read_text())
        pols = _json.loads((data / "policies.json").read_text())["policies"]
        law = next(p for p in pols if p["id"] == "us-baaja-2026")
        fed = home["toplines"]["federal"]
        assert fed["required"] == len(law["deadlines"]) == 4
        assert fed["taken"] == sum(bool(d.get("action")) for d in law["deadlines"])

def test_every_payload_is_in_the_updates_feed_or_explicitly_exempt():
    import refresh

    fed = {name for name, _bucket, _prefix in refresh.CHANGE_FEED_GROUPS}
    exempt = set(refresh.CHANGE_FEED_EXEMPT)
    assert not fed & exempt
    assert set(refresh.PAYLOAD_FILES) == fed | exempt


def test_atomic_write_leaves_no_temp_files(tmp_path):
    import refresh

    target = tmp_path / "x.json"
    refresh._write_atomic(target, "one")
    refresh._write_atomic(target, "two")
    assert target.read_text() == "two"
    assert [p.name for p in tmp_path.iterdir()] == ["x.json"]


def test_duplicate_company_slugs_are_rejected():
    import json
    from pathlib import Path

    import pytest
    from pydantic import ValidationError

    from schema import CompaniesPayload

    data = json.loads((Path(__file__).resolve().parent.parent / "data/seed/companies.json").read_text())
    data["companies"].append(data["companies"][0])
    with pytest.raises(ValidationError, match="Duplicate company slugs"):
        CompaniesPayload.model_validate(data)


def test_committed_docs_data_matches_a_fresh_build(tmp_path, monkeypatch):
    """Unit and e2e tests read docs/data, the generated output. A PR that edits
    data/seed without re-running refresh.py would be tested against stale
    files; this rebuilds into a copy and compares everything but the date."""
    docs = ROOT / "docs" / "data"
    out = tmp_path / "docs" / "data"
    shutil.copytree(docs, out)
    monkeypatch.setattr(refresh, "OUT_DIR", out)
    # Build "on" the committed date: home.json's in-force count and Latest /
    # Coming up depend on the build day, so today's date would flag drift
    # that no seed edit caused.
    built_on = date.fromisoformat(json.loads((docs / "home.json").read_text())["generated_at"])
    monkeypatch.setattr(refresh, "_build_day", lambda: built_on)
    assert refresh.refresh() == 0

    def normalise(text: str) -> str:
        return refresh.re.sub(r'(generated_at\\?"\s*:\s*\\?")\d{4}-\d{2}-\d{2}', r"\1", text)

    stale = []
    for built in sorted(out.iterdir()):
        if built.name == "changes.json":
            continue  # its rows carry the build date by design
        committed = docs / built.name
        if not committed.exists() or normalise(committed.read_text(encoding="utf-8")) != normalise(
            built.read_text(encoding="utf-8")
        ):
            stale.append(built.name)
    assert not stale, f"docs/data is out of date; run python3 refresh.py: {stale}"


def test_a_crash_mid_build_leaves_outputs_untouched(tmp_path, monkeypatch):
    """Outputs are staged and moved into place only after everything builds,
    so a failure partway leaves docs/data (and the Updates history) as it was."""
    out = tmp_path / "docs" / "data"
    shutil.copytree(ROOT / "docs" / "data", out)
    before = {f.name: f.read_bytes() for f in out.iterdir()}
    monkeypatch.setattr(refresh, "OUT_DIR", out)

    def boom(*_a, **_k):
        raise RuntimeError("crash after payloads were written")

    monkeypatch.setattr(refresh, "_write_home", boom)
    with pytest.raises(RuntimeError):
        refresh.refresh()
    assert {f.name: f.read_bytes() for f in out.iterdir()} == before
    assert refresh.OUT_DIR == out
    assert not list((tmp_path / "docs").glob(".data-stage-*"))


def test_an_interrupted_promotion_is_finished_by_the_next_run(tmp_path, monkeypatch):
    """Codex on #207: a crash while moving staged files must not leave the
    payloads ahead of changes.json. The complete stage survives and the next
    run moves the rest before diffing."""
    out = tmp_path / "docs" / "data"
    shutil.copytree(ROOT / "docs" / "data", out)
    monkeypatch.setattr(refresh, "OUT_DIR", out)
    real_replace = refresh.os.replace
    calls = {"n": 0}

    def flaky_replace(src, dst):
        if Path(dst).parent == out:  # only the promotion step, not staging writes
            calls["n"] += 1
        if calls["n"] == 3:
            raise OSError("disk went away mid-promotion")
        return real_replace(src, dst)

    monkeypatch.setattr(refresh.os, "replace", flaky_replace)
    with pytest.raises(OSError):
        refresh.refresh()
    stages = list((tmp_path / "docs").glob(refresh.STAGE_PREFIX + "*"))
    assert len(stages) == 1 and (stages[0] / refresh.STAGE_COMPLETE).exists()

    monkeypatch.setattr(refresh.os, "replace", real_replace)
    refresh._recover_staged_outputs(out)
    assert not list((tmp_path / "docs").glob(refresh.STAGE_PREFIX + "*"))
    assert (out / "changes.json").exists()
