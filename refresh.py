"""Refresh driver — validates `data/seed/*.json` and emits `docs/data/*.json`.

In v1, the seed is the source of truth (curated by hand); this script's job is
to validate it against `schema.py` and copy validated payloads to `docs/data/`
for the frontend.

Usage:
    python refresh.py                 # validate + emit all four payloads
    python refresh.py --check         # validate only; do NOT write outputs
    python refresh.py --pretty        # emit pretty-printed JSON (default: minified)
    python refresh.py --audit         # flag projects missing key commitment details

Per CLAUDE.md:
- Schema enforces `extra="forbid"` so any seed drift fails fast here.
- All four payload IDs must be unique within their type (enforced in schema).
- Cross-record references (claim.project_id, response.project_id, claim.company_slug)
  are checked here as a post-validation pass — Pydantic doesn't know about
  cross-payload joins.
- Commitment audit (--audit) identifies projects missing key fields based on status.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import logging
import re
import shutil
import sys
import os
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path

from pydantic import ValidationError

from schema import (
    RATEPAYER_STATUSES,
    COUNTRIES,
    RATEPAYER_PLEDGE_DATE,
    THEMES,
    ClaimsPayload,
    CompaniesPayload,
    ElectionsPayload,
    MapGeographyPayload,
    DOESitesPayload,
    MoratoriumsPayload,
    PoliciesPayload,
    TopicPauseExample,
    InternationalPayload,
    ProjectsPayload,
    Project,
    RateCasesPayload,
    ResponsesPayload,
    SignatoriesPayload,
    TariffsPayload,
)

RATEPAYER_PLEDGE_YEAR = int(RATEPAYER_PLEDGE_DATE[:4])
RATEPAYER_PLEDGE_DATE_OBJ = date.fromisoformat(RATEPAYER_PLEDGE_DATE)

ROOT = Path(__file__).parent
SEED_DIR = ROOT / "data" / "seed"
OUT_DIR = ROOT / "docs" / "data"

PAYLOAD_FILES: dict[str, type] = {
    "companies": CompaniesPayload,
    "claims": ClaimsPayload,
    "projects": ProjectsPayload,
    "responses": ResponsesPayload,
    "moratoriums": MoratoriumsPayload,
    "tariffs": TariffsPayload,
    "signatories": SignatoriesPayload,
    "rate_cases": RateCasesPayload,
    "policies": PoliciesPayload,
    # v6: every non-US record, one lazy file for the International tab.
    "international": InternationalPayload,
    "elections": ElectionsPayload,
    "map_geography": MapGeographyPayload,
    "doe_sites": DOESitesPayload,
}

# The Updates feed (changes.json): (payload, collection, route prefix) per
# tracked collection. Every PAYLOAD_FILES entry is either here or in
# CHANGE_FEED_EXEMPT (tests/test_refresh.py checks), so a new payload can't
# drop out of the feed silently.
CHANGE_FEED_GROUPS: list[tuple[str, str, str]] = [
    ("projects", "projects", "site"), ("policies", "policies", "policy"),
    ("moratoriums", "moratoriums", "moratorium"), ("tariffs", "tariffs", "tariff"),
    ("rate_cases", "rate_cases", "ratecase"), ("companies", "companies", "company"),
    ("claims", "claims", "company"), ("responses", "responses", "site"),
    ("signatories", "signatories", "ratepayer"),
] + [("international", bucket, "country") for bucket in
     ["countries", "projects", "policies", "moratoriums", "rate_cases", "claims", "responses"]
] + [("elections", bucket, "elections") for bucket in ["races", "measures"]]
CHANGE_FEED_EXEMPT: dict[str, str] = {
    "map_geography": "census boundary shapes, not records a reader follows",
    "doe_sites": "federal-site reference list, shown in Sites, not dated actions",
}



def _build_day() -> date:
    """The build's date in UTC, the same clock app.js uses for effectiveStatus,
    so Home's in-force count and the tab agree whatever machine builds."""
    return datetime.now(timezone.utc).date()


def _write_atomic(path: Path, text: str) -> None:
    """Write via a temp file in the same directory and os.replace, so a crash
    never leaves a half-written payload for the site (or the next diff) to read."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=f".{path.name}.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


logger = logging.getLogger("refresh")


def _load_payload(name: str, model: type):
    """Load + validate one seed payload. Raises on schema drift."""
    src = SEED_DIR / f"{name}.json"
    if not src.exists():
        raise FileNotFoundError(f"Seed file missing: {src}")
    raw = json.loads(src.read_text(encoding="utf-8"))
    try:
        return model.model_validate(raw)
    except ValidationError as e:
        logger.error("Validation failed for %s.json:\n%s", name, e)
        raise


def _check_international_refs(companies: CompaniesPayload, intl, projects=None, claims=None) -> list[str]:
    """Company slugs in international.json must resolve against companies.json
    (the payload validator already checks refs inside the file). And a US
    record may not point at an international_only company: the US views
    filter those out, so its site would silently vanish (Sonnet review, #84)."""
    slugs = {c.slug for c in companies.companies}
    intl_only = {c.slug for c in companies.companies if c.international_only}
    errors = []
    for kind, payload in (("projects", projects), ("claims", claims)):
        for r in getattr(payload, kind, None) or []:
            if r.company_slug in intl_only:
                errors.append(f"{kind}.json: {r.id!r} is a US record of international_only company {r.company_slug!r}; clear the flag")
    for kind in ("projects", "claims"):
        for r in getattr(intl, kind):
            if r.company_slug not in slugs:
                errors.append(f"international.json: {kind[:-1]} {r.id!r} references unknown company {r.company_slug!r}")
    for p in intl.policies:
        for slug in p.company_slugs or []:
            if slug not in slugs:
                errors.append(f"international.json: policy {p.id!r} references unknown company {slug!r}")
    return errors


def _check_cross_refs(
    companies: CompaniesPayload,
    claims: ClaimsPayload,
    projects: ProjectsPayload,
    responses: ResponsesPayload,
    signatories=None,
    tariffs=None,
    rate_cases=None,
    policies=None,
    moratoriums=None,
    elections=None,
) -> list[str]:
    """Cross-payload reference checks. Returns list of error messages (empty = OK)."""
    errors: list[str] = []

    if elections is not None:
        for field, payload, collection in (
            ("related_moratorium_ids", moratoriums, "moratoriums"),
            ("related_policy_ids", policies, "policies"),
        ):
            if payload is None:
                continue
            known_ids = {record.id for record in getattr(payload, collection)}
            for contest in [*elections.races, *elections.measures]:
                for reference in getattr(contest, field):
                    if reference not in known_ids:
                        errors.append(f"elections.json: {contest.id!r} references unknown {field} {reference!r}")

    # Policies link to tracked sites and to the moratorium record that carries
    # the same instrument; a broken id would render as a dead link.
    if policies is not None:
        project_ids = {p.id for p in projects.projects}
        moratorium_ids = (
            {m.id for m in moratoriums.moratoriums} if moratoriums is not None else None
        )
        for pol in policies.policies:
            for pid in pol.related_project_ids or []:
                if pid not in project_ids:
                    errors.append(
                        f"policies.json: {pol.id!r} references unknown "
                        f"related_project_id {pid!r}"
                    )
            mid = pol.related_moratorium_id
            if mid is not None and moratorium_ids is not None and mid not in moratorium_ids:
                errors.append(
                    f"policies.json: {pol.id!r} references unknown "
                    f"related_moratorium_id {mid!r}"
                )

    # Rate cases join onto tariffs and projects; a broken id renders as a dead
    # link in the state panel, so it must fail here, not in the browser.
    if rate_cases is not None:
        # tariffs is None means "not passed to this check", not "no tariffs
        # exist" — treating it as an empty set would flag every non-null
        # related_tariff_id as unknown. Skip the check rather than false-fail.
        tariff_ids = {t.id for t in tariffs.tariffs} if tariffs is not None else None
        rc_project_ids = {p.id for p in projects.projects}
        for rc in rate_cases.rate_cases:
            if (
                tariff_ids is not None
                and rc.related_tariff_id is not None
                and rc.related_tariff_id not in tariff_ids
            ):
                errors.append(
                    f"rate_cases.json: case {rc.id!r} references unknown "
                    f"related_tariff_id {rc.related_tariff_id!r}"
                )
            for pid in rc.related_project_ids or []:
                if pid not in rc_project_ids:
                    errors.append(
                        f"rate_cases.json: case {rc.id!r} references unknown "
                        f"related_project_id {pid!r}"
                    )

    # serving_utility_signatory_id must resolve to a real roster row. A typo
    # here fails silently in the browser — the utility lens simply shows no
    # sites, which reads as "this utility serves nothing we track".
    if signatories is not None:
        roster_ids = {s.id for s in signatories.signatories}
        for p in projects.projects:
            sid = p.serving_utility_signatory_id
            if sid and sid not in roster_ids:
                errors.append(
                    f"projects.json: project {p.id!r} serving_utility_signatory_id "
                    f"{sid!r} not found in signatories.json"
                )
            if sid and not p.serving_utility:
                errors.append(
                    f"projects.json: project {p.id!r} sets serving_utility_signatory_id "
                    "without serving_utility — the display name is what readers see"
                )

    company_slugs = {c.slug for c in companies.companies}
    project_ids = {p.id for p in projects.projects}
    claims_by_id = {identifier: c for c in claims.claims for identifier in [c.id, *c.aliases]}
    claim_ids = set(claims_by_id)

    for c in claims.claims:
        if c.company_slug not in company_slugs:
            errors.append(
                f"claims.json: claim {c.id!r} references unknown company_slug {c.company_slug!r}"
            )
        for pid in c.project_ids:
            if pid not in project_ids:
                errors.append(f"claims.json: claim {c.id!r} references unknown project_id {pid!r}")
        if c.theme not in THEMES:
            errors.append(
                f"claims.json: claim {c.id!r} has theme {c.theme!r} not in THEMES vocabulary"
            )

    for p in projects.projects:
        if p.company_slug not in company_slugs:
            errors.append(
                f"projects.json: project {p.id!r} references unknown company_slug {p.company_slug!r}"
            )
        # Ratepayer assessment integrity (v1.15): `affirmed` must cite a backing
        # claim; the cited claim must exist and belong to this project.
        rp = p.ratepayer
        if rp is not None:
            if rp.status == "affirmed":
                if rp.evidence_claim_id is None:
                    errors.append(
                        f"projects.json: project {p.id!r} ratepayer status 'affirmed' "
                        "requires evidence_claim_id"
                    )
                elif rp.evidence_claim_id not in claim_ids:
                    errors.append(
                        f"projects.json: project {p.id!r} ratepayer.evidence_claim_id "
                        f"{rp.evidence_claim_id!r} not found in claims.json"
                    )
            if rp.evidence_claim_id is not None and rp.evidence_claim_id in claim_ids:
                claim = claims_by_id[rp.evidence_claim_id]
                if p.id not in claim.project_ids:
                    errors.append(
                        f"projects.json: project {p.id!r} ratepayer.evidence_claim_id "
                        f"{rp.evidence_claim_id!r} belongs to project "
                        f"{claim.project_ids!r}, not this one"
                    )

    for r in responses.responses:
        if r.project_id not in project_ids:
            errors.append(
                f"responses.json: response {r.id!r} references unknown project_id {r.project_id!r}"
            )

    return errors


def _check_map_refs(geography: MapGeographyPayload, moratoriums: MoratoriumsPayload,
                    policies: PoliciesPayload) -> list[str]:
    """Boundaries attach to jurisdictional records, not individual agreements."""
    records = {("moratorium", item.id): item for item in moratoriums.moratoriums}
    records.update({("policy", item.id): item for item in policies.policies})
    errors: list[str] = []
    for jurisdiction in geography.jurisdictions:
        for kind, ids in [("moratorium", jurisdiction.moratorium_ids), ("policy", jurisdiction.policy_ids)]:
            for key in ids:
                item = records.get((kind, key))
                if item is None:
                    errors.append(f"map_geography.json: unknown {kind} {key!r}")
                    continue
                level = item.jurisdiction_type if kind == "moratorium" else item.scope
                if item.state_code != jurisdiction.state_code or level != jurisdiction.level:
                    errors.append(f"map_geography.json: state/level mismatch for {key!r}")
                if kind == "policy" and item.instrument in {"benefit_agreement", "company_plan"}:
                    errors.append(f"map_geography.json: project/company agreement {key!r} is not a jurisdiction-wide framework")
    for gap in geography.unmatched:
        if (gap.record_kind, gap.record_id) not in records:
            errors.append(f"map_geography.json: unknown unmatched record {gap.record_id!r}")
    return errors


def _signatory_dates(signatories) -> dict[str, date]:
    """company slug -> the date that company joined the pledge.

    Read from the roster rather than assumed, because the July 2026 expansion
    made the join date vary by company: the original seven signed 2026-03-04,
    QTS 2026-04-24, and CoreWeave / Crusoe / Prologis 2026-07-23.
    """
    out: dict[str, date] = {}
    for s in signatories.signatories:
        if s.matched_company_slug and s.signed_date:
            out[s.matched_company_slug] = s.signed_date
    return out


def _is_ratepayer_eligible(p, signed_dates: dict[str, date]) -> bool:
    """Mirror docs/app.js's isPrePledgeProject.

    A site is expected to carry a ratepayer assessment only when its operator
    had ALREADY SIGNED when the site was announced. Before v2 this compared
    every project against the single White House date; that silently mislabeled
    the July cohort, whose sites announced in (say) May 2026 predate their own
    operator's signature by two months and cannot reasonably be assessed
    against a pledge that company had not yet made.

    A year-only announcement is treated as pledge-era when the year is at or
    after the signing year: a bare "2026" cannot be placed either side of a
    specific day, so it stays in the awaiting-assessment bucket rather than
    being confidently mislabeled pre-pledge.
    """
    signed = signed_dates.get(p.company_slug)
    if signed is None:
        return False
    if p.announced_date:
        return p.announced_date >= signed
    return p.announced_year >= signed.year


def _audit_missing_commitments(
    projects: ProjectsPayload, signatories
) -> tuple[dict, dict]:
    """Audit projects for missing key commitment details.

    Returns: (critical_missing, medium_missing) dicts keyed by severity.
    """
    signed_dates = _signatory_dates(signatories)

    # Key commitment fields to check
    EXPECTATIONS = {
        "operational": {
            "required": ["claimed_investment_usd", "capacity"],
            "important": ["claimed_jobs", "at_a_glance", "ratepayer"],
        },
        "construction": {
            "required": ["claimed_investment_usd"],
            "important": ["claimed_jobs", "capacity", "at_a_glance", "ratepayer"],
        },
        "announced": {
            "required": [],
            "important": ["claimed_investment_usd", "claimed_jobs", "capacity", "at_a_glance"],
        },
    }

    capacity_fields = [name for name in Project.model_fields if name.endswith("_capacity_mw")] + ["power_mw"]

    def missing(project, field):
        if field == "capacity":
            return all(getattr(project, name) is None for name in capacity_fields)
        return getattr(project, field, None) is None

    critical = {}
    medium = {}

    for p in projects.projects:
        status = p.status
        expectations = EXPECTATIONS.get(status, {})
        required = expectations.get("required", [])
        important = expectations.get("important", [])

        missing_critical = []
        missing_medium = []

        for field in required:
            if missing(p, field):
                missing_critical.append(field)

        for field in important:
            if field == "ratepayer" and not _is_ratepayer_eligible(p, signed_dates):
                continue
            if missing(p, field):
                missing_medium.append(field)

        if missing_critical:
            critical[p.id] = {
                "company": p.company_slug,
                "name": p.name,
                "status": status,
                "missing": missing_critical,
            }
        elif missing_medium:
            medium[p.id] = {
                "company": p.company_slug,
                "name": p.name,
                "status": status,
                "missing": missing_medium,
            }

    return critical, medium


STALE_PENDING_DAYS = 21  # matches the skill's "3-week research window" cadence


def _audit_stale_pending(
    moratoriums: MoratoriumsPayload,
    tariffs: TariffsPayload,
    rate_cases: RateCasesPayload | None = None,
    policies: PoliciesPayload | None = None,
) -> list[dict]:
    """Flag proposed/pending public records not re-checked in STALE_PENDING_DAYS.

    A `proposed` bill or docket is a moving target (it can be signed, vetoed,
    or fail in committee at any time) — unlike an `enacted`/`approved` record,
    which is stable once captured. Don't flag those; only pending ones go stale.
    """
    today = _build_day()
    stale: list[dict] = []

    for m in moratoriums.moratoriums:
        if m.status == "proposed":
            age = (today - m.captured_at).days
            if age >= STALE_PENDING_DAYS:
                stale.append(
                    {
                        "kind": "moratorium",
                        "id": m.id,
                        "jurisdiction": m.jurisdiction,
                        "captured_at": str(m.captured_at),
                        "age_days": age,
                    }
                )

    for t in tariffs.tariffs:
        if t.status == "proposed":
            age = (today - t.captured_at).days
            if age >= STALE_PENDING_DAYS:
                stale.append(
                    {
                        "kind": "tariff",
                        "id": t.id,
                        "jurisdiction": t.state,
                        "captured_at": str(t.captured_at),
                        "age_days": age,
                    }
                )

    for rc in rate_cases.rate_cases if rate_cases is not None else []:
        if rc.status == "pending":
            age = (today - rc.captured_at).days
            if age >= STALE_PENDING_DAYS:
                stale.append(
                    {
                        "kind": "rate_case",
                        "id": rc.id,
                        "jurisdiction": rc.state_code,
                        "captured_at": str(rc.captured_at),
                        "age_days": age,
                    }
                )

    for policy in policies.policies if policies is not None else []:
        if policy.status == "proposed":
            age = (today - policy.captured_at).days
            if age >= STALE_PENDING_DAYS:
                stale.append(
                    {
                        "kind": "policy",
                        "id": policy.id,
                        "jurisdiction": policy.jurisdiction,
                        "captured_at": str(policy.captured_at),
                        "age_days": age,
                    }
                )

    return stale


def _write_audit_report(
    critical: dict, medium: dict, stale_pending: list[dict] | None = None
) -> None:
    """Write audit report to ISSUES.md."""
    audit_file = ROOT / "ISSUES.md"

    report_lines = [
        "# ISSUES.md — Data Audit Report\n",
        f"Generated: {_build_day()}\n",
        f"Total projects needing attention: {len(critical) + len(medium)}\n",
        "\n## Critical Missing Commitment Details\n",
        f"({len(critical)} projects)\n",
        "\nProjects missing required fields based on status:\n",
    ]

    for proj_id in sorted(critical.keys()):
        p = critical[proj_id]
        report_lines.append(f"- **{proj_id}** ({p['status']}): {', '.join(p['missing'])}\n")

    report_lines.extend([
        "\n## Medium Priority Missing Details\n",
        f"({len(medium)} projects)\n",
        "\nProjects with important gaps:\n",
    ])

    for proj_id in sorted(medium.keys()):
        p = medium[proj_id]
        report_lines.append(f"- **{proj_id}** ({p['status']}): {', '.join(p['missing'])}\n")

    if stale_pending:
        report_lines.extend([
            "\n## Stale Pending Records\n",
            f"({len(stale_pending)} {'record' if len(stale_pending) == 1 else 'records'})\n",
            f"\n`proposed` moratoriums/tariffs/policies or `pending` rate cases not re-verified in "
            f"{STALE_PENDING_DAYS}+ days — status may have changed "
            "(signed/vetoed/enacted/rejected). Re-check source and update:\n",
        ])
        for rec in sorted(stale_pending, key=lambda r: -r["age_days"]):
            report_lines.append(
                f"- **{rec['id']}** ({rec['kind']}, {rec['jurisdiction']}): "
                f"captured {rec['captured_at']}, {rec['age_days']} days ago\n"
            )

    audit_file.write_text("".join(report_lines), encoding="utf-8")
    logger.info("Wrote audit report to ISSUES.md")


# "XX" is the sentinel for virtual / multi-site partnerships with no physical
# location. It is not a place and must never become a state.
NON_GEOGRAPHIC_STATE = "XX"


def _build_coverage(projects, tariffs, moratoriums, rate_cases=None, policies=None) -> dict:
    """Per-state record counts for the landing page's coverage surfaces.

    Precomputed here rather than derived in the browser because the landing view
    would otherwise have to download moratoriums.json + tariffs.json (~50 KB
    gzipped) just to draw a state grid. Without this, the strip silently reported
    site counts only: a state with a moratorium and no tracked site rendered as
    "No records yet", which is precisely the opposite of what that chip is for.

    ~2 KB, so it can join first paint without troubling the budget.
    """
    states: dict[str, dict[str, int]] = {}

    def bucket(code):
        if not code:
            return None
        key = str(code).upper()
        if key == NON_GEOGRAPHIC_STATE:
            return None
        return states.setdefault(
            key, {"projects": 0, "tariffs": 0, "moratoriums": 0, "rate_cases": 0, "policies": 0}
        )

    for p in projects.projects:
        b = bucket(p.state)
        if b is not None:
            b["projects"] += 1
    for t in (t for t in tariffs.tariffs if not t.excluded_from_stats):
        b = bucket(t.state)
        if b is not None:
            b["tariffs"] += 1
    for m in moratoriums.moratoriums:
        b = bucket(m.state_code)
        if b is not None:
            b["moratoriums"] += 1
    if rate_cases is not None:
        for rc in rate_cases.rate_cases:
            if rc.jurisdiction_level == "federal":
                continue  # "US" is not a state cell
            b = bucket(rc.state_code)
            if b is not None:
                b["rate_cases"] += 1
    if policies is not None:
        for pol in policies.policies:
            b = bucket(pol.state_code)  # company-wide / federal have none
            if b is not None:
                b["policies"] += 1

    # Whole-record totals for the Home numbers band. NOT the sum of the state
    # cells: federal records (a FERC rate case, a federal moratorium) are
    # excluded from state cells by design, so summing the grid client-side
    # undercounts. len() of each payload is the honest total.
    totals = {
        "projects": len(projects.projects),
        "tariffs": sum(not t.excluded_from_stats for t in tariffs.tariffs),
        "moratoriums": len(moratoriums.moratoriums),
        "rate_cases": len(rate_cases.rate_cases) if rate_cases is not None else 0,
        "policies": len(policies.policies) if policies is not None else 0,
    }

    return {"states": dict(sorted(states.items())), "totals": totals}


def _write_coverage(payloads, *, pretty: bool) -> int:
    """Emit the derived coverage rollup alongside the validated payloads."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    data = _build_coverage(
        payloads["projects"],
        payloads["tariffs"],
        payloads["moratoriums"],
        payloads.get("rate_cases"),
        payloads.get("policies"),
    )
    data["generated_at"] = payloads["projects"].generated_at.isoformat()
    out = OUT_DIR / "coverage.json"
    text = json.dumps(data, indent=2) + "\n" if pretty else json.dumps(data, separators=(",", ":"))
    _write_atomic(out, text)
    return len(text.encode("utf-8"))


# ---------------------------------------------------------------------------
# Home digest (v6, 2026-10-08)
# ---------------------------------------------------------------------------
# Home used to load projects + the pledge roster + coverage (~90 KB gzipped) to
# show six numbers, and its "Recent changes" feed only knew about the roster.
# This ~4 KB digest is everything Home renders: whole-record numbers, the
# latest dated events across every record type, and announced dates ahead.

HOME_LATEST_MAX = 12
HOME_LATEST_PER_TYPE = 4  # so a burst of one record type can't fill the feed
def moratorium_in_force(m, today: date) -> bool:
    """Mirror of effectiveStatus() in docs/app.js: enacted, not lifted, and
    not past its curated ends_on (expired)."""
    return (m.status == "enacted" and not m.lifted_date
            and not (m.ends_on and m.ends_on < today))


HOME_UPCOMING_MAX = 8
HOME_UPCOMING_PER_TYPE = 3


def _is_contested(p, neg_projects: set, disputed_projects: set) -> bool:
    """Mirror of contestedReasons() in docs/app.js (parity-tested in e2e):
    a critical community response, a contested ratepayer assessment, a
    contested/shortfall delivery finding, or a lawsuit on the timeline."""
    # A withdrawn site is history, not a live dispute (#78).
    if p.status == "withdrawn":
        return False
    return (
        p.id in neg_projects
        or (p.ratepayer is not None and p.ratepayer.status == "contested")
        or p.id in disputed_projects
        or any(u.kind == "lawsuit" for u in (p.updates or []))
    )


# A parenthetical that already states a status. "(Brookwood)" or "(HB 15)"
# does not, so the feed still appends "(proposed)" to those.
_TITLE_STATUS = re.compile(
    r"\((?:[^)]*\b)?(?:proposed|failed|vetoed|withdrawn|rejected|"
    r"first reading|second reading|pending|died|enacted|signed)\b",
    re.I,
)
_SCOPE_LABEL = {
    "federal": "Federal policy",
    "state": "State policy",
    "county": "Local policy",
    "city": "Local policy",
    "company": "Company plan",
}


def _is_agreement(pol) -> bool:
    """Mirror of isAgreementRecord in app.js: a developer-community deal, or a
    company's pledge to one host community. Company-wide plans are not."""
    if not pol.community_benefits_framework:
        return False
    if pol.instrument == "benefit_agreement":
        return True
    return pol.instrument == "company_plan" and pol.scope != "company"


def _place(city: str | None, state: str | None) -> str:
    return ", ".join(x for x in (city, state) if x)


def _build_home(payloads, today: date, *, full: bool = False) -> dict:
    projects = payloads["projects"].projects
    responses = payloads["responses"].responses
    claims = payloads["claims"].claims
    morats = payloads["moratoriums"].moratoriums
    policies = payloads["policies"].policies
    intl = payloads["international"]
    tariffs = payloads["tariffs"].tariffs
    rate_cases = payloads["rate_cases"].rate_cases
    sig = payloads["signatories"]

    neg = {r.project_id for r in responses if r.stance == "negative"}
    disputed = {
        pid for c in claims for pid in c.project_ids
        if c.delivered and c.delivered.status in ("contested", "shortfall")
    }
    contested = [p for p in projects if _is_contested(p, neg, disputed)]
    orgs = [s for s in sig.signatories if s.category != "governor"]

    totals = {
        "sites": len(projects),
        "contested_sites": len(contested),
        # US-tracked operators only: international_only ones (v6) live on
        # the International tab, not the Companies tab this card opens.
        "companies": sum(not c.international_only for c in payloads["companies"].companies),
        "moratoriums": len(morats),
        # mirrors effectiveStatus() in app.js: a lifted record is not enacted
        "moratoriums_enacted": sum(moratorium_in_force(m, today) for m in morats),
        # Laws and orders: company-wide plans are Company actions.
        "policies": sum(p.scope != "company" for p in policies),
        "policies_in_effect": sum(p.status == "in_effect" and p.scope != "company" for p in policies),
        "agreements": sum(_is_agreement(p) for p in policies),
        # Same cohort as the Benefits tab's "Signed agreements" tile
        # (agreementRecords → benefit_agreement → in_effect), so Home and the
        # tab can never disagree (#72: Home said 19, the tab said 18).
        "agreements_signed": sum(
            _is_agreement(p)
            and p.instrument == "benefit_agreement"
            and p.status == "in_effect"
            for p in policies
        ),
        "tariffs": sum(not t.excluded_from_stats for t in tariffs),
        "rate_cases": len(rate_cases),
        "rate_cases_pending": sum(r.status == "pending" for r in rate_cases),
        # v6: International tab card. Records, never money (no cross-currency sums).
        "international_countries": sum(c.code in COUNTRIES for c in intl.countries),
        # Everything a reader can open as its own card abroad: rules, pauses,
        # sites, rate cases and company-wide statements (Codex review, #84).
        "international_records": sum(
            len(getattr(intl, k)) for k in ("policies", "moratoriums", "projects", "rate_cases")
        ) + sum(1 for c in intl.claims if not c.project_ids),
        "pledge_organizations": len(orgs),
        "pledge_governors": len(sig.signatories) - len(orgs),
        "roster_as_of": sig.roster_as_of.isoformat() if sig.roster_as_of else None,
        "election_races": len(payloads["elections"].races),
        "election_winners": sum(bool(r.result.winner) for r in payloads["elections"].races),
        "election_measures": len(payloads["elections"].measures),
        # Company actions / Sites / International actions top lines on Home.
        "claims": len(claims),
        "company_plans": sum(p.scope == "company" for p in policies),
        "sites_announced": sum(p.status == "announced" for p in projects),
        "sites_construction": sum(p.status == "construction" for p in projects),
        "sites_operational": sum(p.status == "operational" for p in projects),
        "international_policies": len(intl.policies),
        "international_sites": len(intl.projects),
        "election_results_verified": sum(
            contest.result.status != "unverified"
            for contest in [*payloads["elections"].races, *payloads["elections"].measures]
        ),
    }

    latest: list[dict] = []
    for m in morats:
        if m.status == "enacted" and m.enacted_date and m.enacted_date <= today:
            latest.append({
                "date": m.enacted_date.isoformat(), "type": "Moratorium",
                "title": f"{m.jurisdiction} enacts a data center moratorium",
                "place": m.state_code or "", "target": {"kind": "moratorium", "id": m.id},
            })
    for pol in policies:
        if pol.date and pol.date <= today:
            verb = {"in_effect": "", "proposed": " (proposed)", "failed": " (failed)"}[pol.status]
            if _TITLE_STATUS.search(pol.title):  # "(vetoed)", "(first reading)"
                verb = ""
            agreement = _is_agreement(pol)
            kind_label = (
                "Agreement" if agreement
                else "Company plan" if pol.instrument == "company_plan"
                else _SCOPE_LABEL[pol.scope]
            )
            latest.append({
                "date": pol.date.isoformat(),
                "type": kind_label,
                "title": pol.title + verb,
                "place": pol.state_code or "",
                "target": {"kind": "agreement" if agreement else "policy", "id": pol.id},
            })
    for rc in rate_cases:
        d = rc.decided_date if rc.status != "pending" else rc.filed_date
        if d and d <= today:
            what = {"pending": "filed", "approved": "approved", "rejected": "rejected"}[rc.status]
            latest.append({
                "date": d.isoformat(), "type": "Rate case",
                "title": f"{rc.title} ({what})",
                "place": rc.state_code or "", "target": {"kind": "ratecase", "id": rc.id},
            })
    for p in projects:
        for u in p.updates or []:
            if not u.upcoming and u.date <= today:
                latest.append({
                    "date": u.date.isoformat(), "type": "Site", "subtype": u.kind,
                    "title": u.title, "place": _place(p.city, p.state),
                    "target": {"kind": "site", "id": p.id},
                })
    joined = [x for x in sig.signatories if x.signed_track == "expansion-2026-07-23"]
    if joined:
        govs = sum(x.category == "governor" for x in joined)
        latest.append({
            "date": "2026-07-23", "type": "Pledge",
            "title": f"{len(joined) - govs} organizations and {govs} governors join the Ratepayer Protection Pledge",
            "place": "", "target": {"kind": "roster"},
        })
    # Capture dates change on every pull. Keep activity on each cohort's
    # first-observed date, including after an unchanged pull or a rename.
    rolling: dict[date, int] = {}
    for signer in sig.signatories:
        if signer.signed_track != "rolling":
            continue
        match = re.search(r"\bfirst observed in the (\d{4}-\d{2}-\d{2}) snapshot\.", signer.notes or "")
        if not match:
            continue  # unknown provenance cannot establish a dated event
        try:
            observed = date.fromisoformat(match.group(1))
        except ValueError:
            logger.warning("Invalid first-observed date for signatory %s", signer.id)
            continue
        if observed > today or not sig.roster_as_of or observed > sig.roster_as_of:
            continue
        rolling[observed] = rolling.get(observed, 0) + 1
    for observed, count in rolling.items():
        latest.append({
            "date": observed.isoformat(), "date_kind": "observed", "type": "Pledge",
            "title": f"{count} more organizations appear on the pledge roster (join dates unpublished)",
            "place": "", "target": {"kind": "roster"},
        })
    latest.sort(key=lambda x: x["date"], reverse=True)
    picked: list[dict] = []
    per_type: dict[str, int] = {}
    for item in latest:
        if per_type.get(item["type"], 0) >= HOME_LATEST_PER_TYPE:
            continue
        per_type[item["type"]] = per_type.get(item["type"], 0) + 1
        picked.append(item)
        if len(picked) == HOME_LATEST_MAX:
            break

    upcoming: list[dict] = []
    for rc in rate_cases:
        d = rc.next_milestone_date  # regulator-announced; any status can have one
        if d and d >= today:
            upcoming.append({
                "date": d.isoformat(), "type": "Rate case", "title": rc.title,
                "place": rc.state_code or "", "target": {"kind": "ratecase", "id": rc.id},
            })
    for p in projects:
        for u in p.updates or []:
            if u.upcoming and u.date >= today:
                upcoming.append({
                    "date": u.date.isoformat(), "type": "Site", "subtype": u.kind, "title": u.title,
                    "place": _place(p.city, p.state), "target": {"kind": "site", "id": p.id},
                })
    # A law's own deadlines (BAAJA, 2026-12-18): due by, not announced for.
    for pol in policies:
        for d in pol.deadlines or []:
            if d.date >= today and d.action is None:
                upcoming.append({
                    "date": d.date.isoformat(), "date_kind": "deadline", "type": "Deadline",
                    "title": f"{d.authority}: {d.title}",
                    "place": "", "target": {"kind": "policy", "id": pol.id},
                })
    # Moratorium end dates are NOT listed: duration_months is often a
    # rounded "45 days" or "through Oct 16", so start + N months invents a
    # deadline (Codex on #63: Cleveland, Vance County). They return when the
    # schema carries an explicit curated end date (BACKLOG).
    upcoming.sort(key=lambda x: x["date"])
    soon: list[dict] = []
    per_type = {}
    for item in upcoming:  # keep one busy type from filling the list
        if per_type.get(item["type"], 0) >= HOME_UPCOMING_PER_TYPE:
            continue
        per_type[item["type"]] = per_type.get(item["type"], 0) + 1
        soon.append(item)
        if len(soon) == HOME_UPCOMING_MAX:
            break

    return {
        "totals": totals,
        "toplines": _build_toplines(payloads, today, upcoming),
        "latest": latest if full else picked,
        "upcoming": soon,
    }


def _ref(kind: str, rid: str, title: str, when: date | None, place: str = "") -> dict:
    return {"kind": kind, "id": rid, "title": title,
            "date": when.isoformat() if when else None, "place": place}


def _build_toplines(payloads, today: date, upcoming: list[dict]) -> dict:
    """`upcoming` is the full date-sorted list, not Home's capped one.

    The five questions Home answers before anything else: where the pledge
    stands, how many moratoriums are in force, what communities have won,
    what regulators decide next, and how much policy is in effect. Each
    count uses the same rule as the tab it links to."""
    projects = payloads["projects"].projects
    morats = payloads["moratoriums"].moratoriums
    policies = payloads["policies"].policies
    rate_cases = payloads["rate_cases"].rate_cases
    sig = payloads["signatories"]

    # The Pledge: ratepayerAssessedProjects() in app.js.
    assessed = [p for p in projects if p.ratepayer]
    by_status = {s: sum(p.ratepayer.status == s for p in assessed) for s in RATEPAYER_STATUSES}

    # Moratoriums: effectiveStatus() — a lifted record is no longer enacted.
    in_force = [m for m in morats if moratorium_in_force(m, today)]
    dated = sorted((m for m in in_force if m.enacted_date and m.enacted_date <= today),
                   key=lambda m: m.enacted_date, reverse=True)
    months: list[dict] = []
    y, mo = today.year, today.month
    for _ in range(12):
        months.append({"month": f"{y:04d}-{mo:02d}", "count": 0})
        y, mo = (y, mo - 1) if mo > 1 else (y - 1, 12)
    months.reverse()
    slot = {m["month"]: m for m in months}
    for m in morats:  # every enactment, including ones later lifted
        if m.enacted_date and m.status == "enacted" and m.enacted_date <= today:
            key = m.enacted_date.strftime("%Y-%m")
            if key in slot:
                slot[key]["count"] += 1
    newest_m = dated[0] if dated else None

    # Community benefits: the Agreements pane's signed cohort.
    agreements = [p for p in policies if _is_agreement(p)]
    signed = sorted(
        (p for p in agreements if p.instrument == "benefit_agreement" and p.status == "in_effect"
         and p.date and p.date <= today),
        key=lambda p: p.date, reverse=True,
    )
    newest_a = signed[0] if signed else None

    # Power costs: the next regulator-announced step, from the Coming up list.
    nxt = next((u for u in upcoming if u["type"] == "Rate case"), None)

    # Policy: the Laws and orders stat row.
    gov_policies = [p for p in policies if p.scope != "company"]
    newest_p = max(
        (p for p in policies if p.status == "in_effect" and p.date and p.date <= today
         and not _is_agreement(p) and p.instrument != "company_plan"),
        key=lambda p: p.date, default=None,
    )
    # BAAJA: what a federal law directs agencies to do by a date, and how
    # many of those steps the agencies have recorded taking (the whole law).
    # Same rule as the BAAJA sub-tab (federalLaws() in app.js).
    fed_laws = sorted((p for p in policies if p.scope == "federal" and p.deadlines),
                      key=lambda p: p.date or date.min, reverse=True)
    fed_steps = [d for p in fed_laws[:1] for d in p.deadlines]  # the pane shows the newest law
    fed_next = min((d for d in fed_steps if d.action is None and d.date >= today),
                   key=lambda d: d.date, default=None)
    graph, _ = _build_links(payloads)
    fed_law = fed_laws[0] if fed_laws else None
    return {
        "federal": {
            "laws": min(len(fed_laws), 1),
            "parts": len(fed_law.parts or []) if fed_law else 0,
            "duties": len(fed_law.duties or []) if fed_law else 0,
            # Records whose own text cites the law ("Where it shows up").
            "cited": sum(e["relation"] == "authorizes" for e in graph.get(f"policy:{fed_law.id}", [])) if fed_law else 0,
            "required": len(fed_steps),
            "taken": sum(d.action is not None for d in fed_steps),
            "next": ({"date": fed_next.date.isoformat(),
                      "title": f"{fed_next.authority}: {fed_next.title}"} if fed_next else None),
        },
        "pledge": {
            "signers": len(sig.signatories),
            "as_of": sig.roster_as_of.isoformat() if sig.roster_as_of else None,
            "assessed": len(assessed),
            "by_status": by_status,
        },
        "moratoriums": {
            "in_force": len(in_force),
            "total": len(morats),
            "states": len({m.state_code for m in in_force if m.state_code and m.jurisdiction_type != "federal"}),
            # Same base as the monthly bars: every enactment, lifted or not.
            "last_90_days": sum(
                m.status == "enacted" and m.enacted_date is not None
                and 0 <= (today - m.enacted_date).days <= 90 for m in morats),
            "monthly": months,
            "newest": _ref("moratorium", newest_m.id, newest_m.jurisdiction, newest_m.enacted_date,
                           newest_m.state_code or "") if newest_m else None,
        },
        "agreements": {
            "total": len(agreements),
            "signed": sum(p.instrument == "benefit_agreement" and p.status == "in_effect"
                          for p in agreements),
            "newest": _ref("agreement", newest_a.id, newest_a.title, newest_a.date,
                           newest_a.state_code or "") if newest_a else None,
        },
        "power": {
            "rate_cases": len(rate_cases),
            "pending": sum(r.status == "pending" for r in rate_cases),
            "tariffs": sum(not t.excluded_from_stats for t in payloads["tariffs"].tariffs),
            "next": ({"kind": "ratecase", "id": nxt["target"]["id"], "title": nxt["title"],
                      "date": nxt["date"], "place": nxt["place"]} if nxt else None),
        },
        "policy": {
            # Laws and orders: governments' own records; company-wide plans
            # sit under Company actions (governmentPolicies() in app.js).
            "in_effect": sum(p.status == "in_effect" for p in gov_policies),
            "total": len(gov_policies),
            "states": len({p.state_code for p in policies if p.scope == "state" and p.state_code}),
            "newest": _ref("policy", newest_p.id, newest_p.title, newest_p.date,
                           newest_p.state_code or "") if newest_p else None,
        },
    }


def _record_index(payloads) -> dict[str, set[str]]:
    """Every linkable record id, by RecordRef kind (US + international)."""
    intl = payloads.get("international")
    def ids(name, attr, extra=None):
        out = {r.id for r in getattr(payloads[name], attr)} if name in payloads else set()
        if intl is not None and extra:
            out |= {r.id for r in getattr(intl, extra, [])}
        return out
    elections = payloads.get("elections")
    return {
        "policy": ids("policies", "policies", "policies"),
        "moratorium": ids("moratoriums", "moratoriums", "moratoriums"),
        "tariff": ids("tariffs", "tariffs"),
        "rate_case": ids("rate_cases", "rate_cases", "rate_cases"),
        "project": ids("projects", "projects", "projects"),
        "company": {c.slug for c in payloads["companies"].companies},
        "election": (
            {r.id for r in [*elections.races, *elections.measures]} if elections is not None else set()
        ),
    }


def _linkable_records(payloads):
    """Yield (kind, record) for every record type that can carry `related`."""
    intl = payloads.get("international")
    for kind, name, attr in (
        ("policy", "policies", "policies"),
        ("moratorium", "moratoriums", "moratoriums"),
        ("tariff", "tariffs", "tariffs"),
        ("rate_case", "rate_cases", "rate_cases"),
    ):
        if name in payloads:
            for r in getattr(payloads[name], attr):
                yield kind, r
        if intl is not None:
            for r in getattr(intl, attr, []) or []:
                yield kind, r


def _build_links(payloads) -> tuple[dict[str, list[dict]], list[str]]:
    """The derived link graph: every stored link plus its inverse.

    Sources, in one pass: `related` on policies/moratoriums/tariffs/rate cases;
    the older single-purpose fields (Policy.related_moratorium_id,
    related_project_ids, RateCase.related_tariff_id, Election
    related_*_ids); and Tariff.legislation[].policy_id. Returns the graph keyed
    "kind:id" and a list of unresolved-reference errors.
    """
    from schema import RELATION_INVERSE

    index = _record_index(payloads)
    edges: dict[str, dict[str, dict]] = {}
    errors: list[str] = []

    def add(src_kind, src_id, dst_kind, dst_id, relation, note=None):
        # Both ends: a tariff-legislation link is emitted with the policy as
        # its SOURCE, so checking only the destination let a typo through
        # (Codex review of #137).
        if src_id not in index.get(src_kind, set()):
            errors.append(f"{dst_kind} {dst_id!r} links to unknown {src_kind} {src_id!r}")
            return
        if dst_id not in index.get(dst_kind, set()):
            errors.append(f"{src_kind} {src_id!r} links to unknown {dst_kind} {dst_id!r}")
            return
        if (src_kind, src_id) == (dst_kind, dst_id):
            errors.append(f"{src_kind} {src_id!r} links to itself")
            return
        for a, b, rel in (
            ((src_kind, src_id), (dst_kind, dst_id), relation),
            ((dst_kind, dst_id), (src_kind, src_id), RELATION_INVERSE[relation]),
        ):
            key = f"{a[0]}:{a[1]}"
            tgt = f"{b[0]}:{b[1]}"
            bucket = edges.setdefault(key, {})
            # A specific relation beats the generic one if a pair is linked twice.
            if tgt not in bucket or bucket[tgt]["relation"] == "related":
                entry = {"kind": b[0], "id": b[1], "relation": rel}
                if note:
                    entry["note"] = note
                bucket[tgt] = entry

    for kind, r in _linkable_records(payloads):
        for ref in getattr(r, "related", None) or []:
            add(kind, r.id, ref.kind, ref.id, ref.relation, ref.note)
        if kind == "policy":
            if getattr(r, "related_moratorium_id", None):
                add(kind, r.id, "moratorium", r.related_moratorium_id, "related")
            for pid in getattr(r, "related_project_ids", None) or []:
                add(kind, r.id, "project", pid, "related")
        if kind == "rate_case":
            if getattr(r, "related_tariff_id", None):
                add(kind, r.id, "tariff", r.related_tariff_id, "related")
            for pid in getattr(r, "related_project_ids", None) or []:
                add(kind, r.id, "project", pid, "related")
        if kind == "tariff":
            for leg in r.legislation or []:
                if leg.policy_id:
                    add("policy", leg.policy_id, "tariff", r.id, "authorizes")
    elections = payloads.get("elections")
    if elections is not None:
        for c in [*elections.races, *elections.measures]:
            for mid in c.related_moratorium_ids:
                add("election", c.id, "moratorium", mid, "related")
            for pid in c.related_policy_ids:
                add("election", c.id, "policy", pid, "related")

    graph = {k: sorted(v.values(), key=lambda e: (e["kind"], e["id"])) for k, v in sorted(edges.items())}
    return graph, errors


def _write_links(payloads, *, pretty: bool) -> int:
    graph, _ = _build_links(payloads)
    data = {"generated_at": payloads["projects"].generated_at.isoformat(), "links": graph}
    out = OUT_DIR / "links.json"
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n" if pretty else json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    _write_atomic(out, text)
    return len(text.encode("utf-8"))


def _write_home(payloads, *, pretty: bool) -> int:
    today = payloads["projects"].generated_at
    data = _build_home(payloads, today)
    data["generated_at"] = today.isoformat()
    out = OUT_DIR / "home.json"
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n" if pretty else json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    _write_atomic(out, text)
    actions = _build_home(payloads, today, full=True)["latest"]
    records = {f"{kind}:{r.id}": r for kind, group in [("site", payloads["projects"].projects), ("moratorium", payloads["moratoriums"].moratoriums), ("policy", payloads["policies"].policies), ("agreement", payloads["policies"].policies), ("ratecase", payloads["rate_cases"].rate_cases)] for r in group}
    for action in actions:
        target = action["target"]
        record = records.get(f"{target['kind']}:{target.get('id', '')}")
        if record:
            source = record.source_url
            if target["kind"] == "site":
                update = next((u for u in record.updates or [] if u.title == action["title"] and u.date.isoformat() == action["date"]), None)
                source = getattr(update, "source_url", None) or source
            action["source_url"] = str(source)
    international = payloads["international"]
    for project in international.projects:
        for update in project.updates or []:
            if not update.upcoming and update.date <= today:
                actions.append({"date": update.date.isoformat(), "type": "Site", "subtype": update.kind,
                                "title": update.title, "place": project.country,
                                "href": f"#country/{project.country}", "source_url": str(update.source_url)})
    for bucket, label, date_fields in [("policies", "Policy", ("date",)), ("moratoriums", "Moratorium", ("enacted_date",)), ("rate_cases", "Rate case", ("decided_date", "filed_date"))]:
        for record in getattr(international, bucket):
            event_date = next((getattr(record, field, None) for field in date_fields if getattr(record, field, None)), None)
            if event_date and event_date <= today:
                actions.append({"date": event_date.isoformat(), "type": label, "title": getattr(record, "title", None) or getattr(record, "jurisdiction", record.id), "place": record.country, "href": f"#country/{record.country}", "source_url": str(record.source_url)})
    for record in [*payloads["elections"].races, *payloads["elections"].measures]:
        if record.election_date <= today:
            evidence = getattr(record, "result", None)
            source = getattr(evidence.evidence, "source_url", None) if evidence else None
            actions.append({"date": record.election_date.isoformat(), "type": "Election", "title": getattr(record, "title", None) or f"{record.jurisdiction} — {record.office}", "place": record.state_code, "href": f"#elections/{record.id}", "source_url": str(source) if source else None})
    actions.sort(key=lambda action: action["date"], reverse=True)
    _write_atomic((OUT_DIR / "actions.json"), json.dumps({"actions": actions}, ensure_ascii=False, separators=(",", ":")) + "\n")
    return len(text.encode("utf-8"))


SITE_URL = "https://pranava0x0.github.io/datacenterpolicytracker/"

# Each tab's hash and one plain line on what it holds. llms.txt reads from
# this, so a new view needs one entry here (test_agent_files_cover_every_view
# derives the expected set from app.js VIEWS).
VIEW_GUIDE = {
    "overview": ("Overview", "Search records and places, the top lines for each topic, latest actions and dated upcoming decisions."),
    "benefits": ("Community agreements", "Signed benefit agreements and their terms, draft plans for four kinds of host community, and side-by-side comparison of agreements or tariffs."),
    "updates": ("Updates", "Dated actions and material changes to published records."),
    "elections": ("Elections", "Incoming and prior officeholders' data-center policies, proposed changes, and local ballot measures."),
    "ratepayer": ("Pledge and BAAJA", "Two sub-tabs. Ratepayer Pledge: the White House Ratepayer Protection Pledge (its five commitments, quoted; every signatory; a per-site scorecard). BAAJA: the Bipartisan American Affordability and Jobs Act of 2026, what each title does, the dated actions it requires of federal agencies and grid operators, and which have been taken."),
    "policies": ("Laws and orders", "Federal, state and local laws, bills, executive orders, regulations and rules, by topic."),
    "moratoriums": ("Moratoriums", "Enacted, proposed, lifted and failed restrictions, with a searchable directory, map and trends."),
    "tariffs": ("Tariffs and rate cases", "Large-load electricity tariff terms, source documents and related rate cases."),
    "comparison": ("Company actions", "What each operator has published about jobs, tax, energy, water, grants, infrastructure, education and engagement, with quotes, and company-wide community plans."),
    "explorer": ("Sites", "Individual data-center sites on a map, with status, claims, community responses and a dated timeline."),
    "world": ("International actions", "Policies, pauses, sites and company statements outside the US, with original-language quotes and labelled translations."),
}


def _write_agent_files(payloads, *, today: date) -> None:
    """llms.txt and sitemap.xml, regenerated with the data so their counts
    and dates can't go stale (the "hand-written list rots" rule)."""
    home = _build_home(payloads, today)["totals"]
    docs = OUT_DIR.parent
    data_files = sorted(f.name for pattern in ("*.json", "*.csv") for f in OUT_DIR.glob(pattern))
    lines = [
        "# Data Center Policy Tracker",
        "",
        "> A sourced public record of data-center policy — what governments, utilities and residents have done, "
        "and what operators have promised host communities — in the US and selected countries. "
        "Every record links to its primary source and carries a capture date; company statements are quoted verbatim.",
        "",
        f"Last refreshed {today.isoformat()}. Record counts: {home['sites']} sites, "
        f"{home['companies']} companies, {home['moratoriums']} moratoriums ({home['moratoriums_enacted']} enacted), "
        f"{home['policies']} policies, {home['agreements']} benefit agreements, {home['tariffs']} tariffs, "
        f"{home['rate_cases']} rate cases, {home['pledge_organizations']} pledge signatories, "
        f"{home['international_records']} international records across {home['international_countries']} countries.",
        "",
        "## Sections",
        "",
    ]
    for key, (title, desc) in VIEW_GUIDE.items():
        lines.append(f"- [{title}]({SITE_URL}#{key}): {desc}")
    lines += ["", "## Data (JSON records, evidence companions and source CSV)", ""]
    for name in data_files:
        lines.append(f"- [{name}]({SITE_URL}data/{name})")
    lines += [
        "",
        "## How to cite",
        "",
        "Cite the record's own `source_url`, not this site, for any fact. Dates are event dates "
        "(the vote, filing or signing), not article dates. A missing assessment means not yet reviewed, not a finding.",
        "",
        "## Optional",
        "",
        "- [Source code and methodology](https://github.com/pranava0x0/datacenterpolicytracker)",
        "",
    ]
    _write_atomic((docs / "llms.txt"), "\n".join(lines))
    urls = [SITE_URL, SITE_URL + "llms.txt"] + [f"{SITE_URL}data/{n}" for n in data_files]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{u}</loc><lastmod>{today.isoformat()}</lastmod></url>" for u in urls]
    sm.append("</urlset>")
    _write_atomic((docs / "sitemap.xml"), "\n".join(sm) + "\n")



def _stamp_index_date(today: date) -> None:
    """Keep the JSON-LD dateModified in index.html current."""
    index = OUT_DIR.parent / "index.html"
    if not index.exists():
        return
    text = index.read_text(encoding="utf-8")
    text = re.sub(r'"dateModified": "[0-9-]+"', f'"dateModified": "{today.isoformat()}"', text)
    _write_atomic(index, text)


# v6 fields whose default is the US value. Written out on every US record
# they added ~12 KB gzipped to first paint for no information, so the US
# payloads omit them (the frontend treats a missing value as the default).
# international.json keeps them: there the value is the point.
_V6_US_DEFAULTS = {
    "international_only": False,
    "country": "US", "source_lang": "en", "statement_lang": "en", "formality": "formal",
    # The claim badge checks truthiness; absence preserves the schema default.
    "formal_agreement": False,
}
_V6_STRIP = {
    "companies": ("international_only",),
    "claims": ("country", "statement_lang", "formal_agreement"),
    "policies": ("country", "source_lang"),
    "moratoriums": ("country", "source_lang", "formality"),
    "projects": ("source_lang",),
    "responses": ("source_lang",),
    "rate_cases": ("country", "source_lang"),
}


def _strip_v6_defaults(name: str, data: dict) -> dict:
    keys = _V6_STRIP.get(name)
    if not keys:
        return data
    for rec in data.get(name, []):
        for k in keys:
            if rec.get(k) == _V6_US_DEFAULTS[k]:
                del rec[k]
    return data


FIELD_EVIDENCE_EXPORT_HEADERS = (
    "dataset", "collection", "record_id", "record_name", "company_slug", "statement_aliases", "related_site_ids", "field_path", "value", "value_as_stated",
    "status", "basis", "scope", "unit", "source_unit", "currency", "job_category", "as_of",
    "event_date", "checked_at", "limitation", "source_url", "source_title", "source_quote", "source_published_at",
)


def _evidence_records(data: dict):
    """Walk record collections from the payload, including singleton records."""
    for collection, value in data.items():
        if isinstance(value, list):
            for record in value:
                if isinstance(record, dict) and record.get("field_evidence"):
                    yield collection, record
        elif isinstance(value, dict) and value.get("field_evidence"):
            yield collection, value


def _evidence_identity(record: dict, fallback: str = "") -> str:
    return str(record.get("id") or record.get("slug") or record.get("code") or record.get("name") or fallback)


def _write_field_sources(payloads: dict) -> int:
    """Readable, lossless one-field/source-per-row export from the same models."""
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=FIELD_EVIDENCE_EXPORT_HEADERS, lineterminator="\n")
    writer.writeheader()
    def cell(value):
        if value is None or value == "":
            return "Not stated"
        if isinstance(value, (list, dict)):
            value = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
        value = str(value)
        return "'" + value if re.match(r"^[\x00-\x20]*[=+@-]", value) else value
    for name, payload in payloads.items():
        for collection, record in _evidence_records(payload.model_dump(mode="json", exclude_none=True)):
            for path, evidence in sorted(record["field_evidence"].items()):
                for source in evidence["sources"]:
                    row = dict(dataset=name, collection=collection, record_id=_evidence_identity(record, collection),
                               record_name=record.get("name") or record.get("title") or record.get("jurisdiction") or record.get("tariff_name") or record.get("code"),
                               company_slug=record.get("company_slug"), statement_aliases=record.get("aliases"),
                               related_site_ids=record.get("project_ids") or ([record["project_id"]] if record.get("project_id") else None), field_path=path)
                    row.update({k: evidence.get(k) for k in FIELD_EVIDENCE_EXPORT_HEADERS if k in evidence and k != "sources"})
                    row.update(source_url=source["url"], source_title=source.get("title"),
                               source_quote=source.get("quote"), source_published_at=source.get("published_at"))
                    row["status"] = {"supported": "Supported by cited source", "unverified": "Unverified"}[evidence["status"]]
                    row["basis"] = {"source_review": "Source reviewed", "text_match": "Automatic text match", "number_match": "Automatic number match", "unreadable": "Source unreadable", "unmatched": "No match found"}[evidence["basis"]]
                    writer.writerow({key: cell(row.get(key)) for key in FIELD_EVIDENCE_EXPORT_HEADERS})
    text = output.getvalue()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    _write_atomic(OUT_DIR / "field_sources.csv", text)
    return len(text.encode("utf-8"))


def _write_source_archive(*, pretty: bool) -> int:
    """docs/data/source_archive.json: every cited URL with the day it was first
    cited and, where one exists, a Wayback snapshot. Rows come from the seed
    sidecar (scripts/archive_sources.py); a URL cited since the last sync is
    published as pending with its date, so the list can't fall behind."""
    from schema import SourceArchivePayload
    sys.path.insert(0, str(Path(__file__).resolve().parent / "scripts"))
    import archive_sources  # noqa: E402  (imports this module; loaded lazily)

    seed = SEED_DIR / "source_archive.json"
    doc = json.loads(seed.read_text(encoding="utf-8")) if seed.exists() else {
        "generated_at": _build_day().isoformat(), "sources": []}
    archive_sources.sync(doc)
    model = SourceArchivePayload.model_validate(doc)
    data = model.model_dump(mode="json", exclude_none=True)
    text = (json.dumps(data, indent=2, ensure_ascii=False) + "\n") if pretty else json.dumps(
        data, separators=(",", ":"), ensure_ascii=False)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    _write_atomic((OUT_DIR / "source_archive.json"), text)
    return len(text.encode("utf-8"))


def _write_payload(name: str, model_obj, *, pretty: bool) -> int:
    """Emit one payload to docs/data/<name>.json. Returns bytes written."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{name}.json"
    data = _strip_v6_defaults(name, model_obj.model_dump(mode="json", exclude_none=True))
    # Keep record reads light; evidence is joined only by views that use it.
    evidence = []
    full_evidence = {(collection, _evidence_identity(record, collection)): record["field_evidence"]
                     for collection, record in _evidence_records(model_obj.model_dump(mode="json"))}
    for collection, record in _evidence_records(data):
        evidence.append({"collection": collection, "record_id": _evidence_identity(record, collection),
                         "field_evidence": full_evidence[(collection, _evidence_identity(record, collection))]})
        # Audited nulls must survive in the base payload so the companion joins
        # them as explicit unknowns rather than treating them as deleted fields.
        for path, item in full_evidence[(collection, _evidence_identity(record, collection))].items():
            if item.get("value") is None and "." not in path and "[" not in path:
                record[path] = None
        record.pop("field_evidence")
    companion = {"generated_at": data["generated_at"], "records": evidence}
    _write_atomic((OUT_DIR / f"{name}.evidence.json"), json.dumps(companion, ensure_ascii=False, separators=(",", ":")))
    if pretty:
        text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    else:
        text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    _write_atomic(out, text)
    return len(text.encode("utf-8"))


def _write_preview_adapters() -> None:
    """Classic scripts let file/webview previews load the same curated JSON."""
    for path in sorted(OUT_DIR.glob("*.json")):
        key = f"data/{path.name}"
        script = ("window.__DCB_PREVIEW_DATA__ = window.__DCB_PREVIEW_DATA__ || {};\n"
                  f"window.__DCB_PREVIEW_DATA__[{json.dumps(key)}] = {json.dumps(path.read_text(encoding='utf-8'), ensure_ascii=False)};\n")
        _write_atomic(path.with_suffix(".preview.js"), script)


def _material_record(record: dict) -> dict:
    """Ignore refresh/check metadata recursively; retain substantive record changes."""
    if "statement" in record and "theme" in record:
        record = dict(record)
        legacy_site = record.pop("project_id", None)
        if legacy_site and not record.get("project_ids"):
            record["project_ids"] = [legacy_site]
        if not record.get("project_ids"):
            record.pop("project_ids", None)
        record.pop("aliases", None)
    return {
        key: _material_record(value) if isinstance(value, dict) else
        [_material_record(item) if isinstance(item, dict) else item for item in value]
        if isinstance(value, list) else value
        for key, value in record.items()
        if value is not None and key not in {"captured_at", "generated_at", "last_reviewed", "reviewed_at", "field_evidence"}
    }


def _write_changes(payloads: dict, *, today: date) -> None:
    """Build and write changes.json at once (tests and one-off tools)."""
    _write_atomic(OUT_DIR / "changes.json", _build_changes(payloads, today=today))


def _build_changes(payloads: dict, *, today: date) -> str:
    """Append material changes against the previous published snapshot.

    The first run establishes a baseline, not a fabricated historical feed.
    Diffs against the previous outputs in OUT_DIR. refresh() builds into a
    staging copy and moves files into place only once everything is built, so
    a crash mid-build changes nothing. A second build is a no-op.
    """
    path = OUT_DIR / "changes.json"
    history = json.loads(path.read_text()) if path.exists() else {"since": today.isoformat(), "changes": []}
    # Explicit unknowns and omitted optional values are equivalent. Older
    # builds could emit empty change rows when those representations differed.
    history["changes"] = [item for item in history["changes"]
                          if not (item.get("action") == "changed" and not item.get("fields"))]
    if path.exists():
        for name, bucket, prefix in CHANGE_FEED_GROUPS:
            if name not in payloads:
                continue
            previous_path = OUT_DIR / f"{name}.json"
            if not previous_path.exists():
                raise FileNotFoundError(f"Change history needs its previous snapshot: {previous_path}")
            previous = json.loads(previous_path.read_text()).get(bucket, [])
            current = payloads[name].model_dump(mode="json", exclude_none=True).get(bucket, [])
            current = _strip_v6_defaults(name, {bucket: current})[bucket]
            old = {r.get("id", r.get("slug", r.get("code"))): _material_record(r) for r in previous}
            new = {r.get("id", r.get("slug", r.get("code"))): _material_record(r) for r in current}
            retired_ids = {alias for r in current for alias in r.get("aliases", [])}
            for key in sorted(old.keys() | new.keys()):
                if key in retired_ids and key not in new:
                    continue  # Canonicalization retains this ID as an alias; the statement was not removed.
                before, after = old.get(key, {}), new.get(key, {})
                if before == after:
                    continue
                record = after or before
                fields = sorted(k for k in before.keys() | after.keys() if before.get(k) != after.get(k))
                target = record.get("country", record.get("code", "")) if prefix == "country" else record.get("company_slug") if bucket == "claims" else record.get("project_id") if bucket == "responses" else key
                if prefix == "country" and not target and record.get("project_id"):
                    target = next((r.country for r in payloads["international"].projects if r.id == record["project_id"]), None)
                href = f"#{prefix}/{target}" if target and prefix != "ratepayer" else "#world" if prefix == "country" else "#ratepayer"
                if not after:
                    href = "#" + {"site": "explorer", "policy": "policies", "moratorium": "moratoriums", "tariff": "tariffs", "ratecase": "tariffs", "company": "comparison", "country": "world", "elections": "elections", "ratepayer": "ratepayer"}[prefix]
                history["changes"].insert(0, {
                    "date": today.isoformat(), "title": record.get("title") or record.get("name") or record.get("tariff_name") or record.get("jurisdiction") or key,
                    "href": href,
                    "action": "added" if not before else "removed" if not after else "changed",
                    "fields": fields, "source_url": record.get("source_url") or record.get("dedicated_page_url") or record.get("result", {}).get("evidence", {}).get("source_url"),
                })
    return json.dumps(history, ensure_ascii=False, separators=(",", ":")) + "\n"


def refresh(*, check_only: bool = False, pretty: bool = False, audit: bool = False) -> int:
    """Validate seed and (optionally) write payloads. Returns exit code."""
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )

    payloads = {}
    for name, model in PAYLOAD_FILES.items():
        logger.info("Validating %s.json …", name)
        payloads[name] = _load_payload(name, model)

    cross_errors = _check_cross_refs(
        payloads["companies"],
        payloads["claims"],
        payloads["projects"],
        payloads["responses"],
        payloads.get("signatories"),
        payloads.get("tariffs"),
        payloads.get("rate_cases"),
        payloads.get("policies"),
        payloads.get("moratoriums"),
        payloads.get("elections"),
    )
    cross_errors += _check_international_refs(
        payloads["companies"], payloads["international"], payloads["projects"], payloads["claims"]
    )
    cross_errors += _check_map_refs(payloads["map_geography"], payloads["moratoriums"], payloads["policies"])
    # v7: every typed `related` link (and legacy link field) must resolve.
    cross_errors += [f"links: {e}" for e in _build_links(payloads)[1]]
    brief = payloads["tariffs"].brief
    if brief is not None:
        index = _record_index(payloads)
        for para in brief.paragraphs:
            for ref in para.record_refs:
                if ref.id not in index.get(ref.kind, set()):
                    cross_errors.append(f"tariffs.json brief {para.heading!r}: unknown {ref.kind} {ref.id!r}")
    if cross_errors:
        for err in cross_errors:
            logger.error(err)
        logger.error("Cross-reference validation failed: %d error(s)", len(cross_errors))
        return 1

    logger.info(
        "Loaded: %d companies, %d claims, %d projects, %d responses",
        len(payloads["companies"].companies),
        len(payloads["claims"].claims),
        len(payloads["projects"].projects),
        len(payloads["responses"].responses),
    )

    payloads["policies"].pause_examples = [
        TopicPauseExample.model_validate(m, from_attributes=True)
        for m in payloads["moratoriums"].moratoriums if m.topic_notes
    ]

    # Audit missing commitment details if requested
    if audit:
        critical, medium = _audit_missing_commitments(
            payloads["projects"], payloads["signatories"]
        )
        stale_pending = _audit_stale_pending(
            payloads["moratoriums"], payloads["tariffs"],
            payloads.get("rate_cases"), payloads.get("policies"),
        )
        logger.warning(
            "Audit found %d critical + %d medium gaps in project commitment details; "
            "%d stale pending bills/tariffs/rate cases/policies",
            len(critical),
            len(medium),
            len(stale_pending),
        )
        _write_audit_report(critical, medium, stale_pending)
        if check_only:
            return 0

    # Stamp generated_at on the emitted payloads (always today).
    today = _build_day()
    for p in payloads.values():
        p.generated_at = today

    if check_only:
        logger.info("--check passed; no outputs written.")
        return 0

    # Build every output into a staging copy of docs/data, mark it complete,
    # then move the files into place. A crash while building leaves docs/data
    # untouched (the incomplete stage is discarded). A crash while moving
    # leaves a complete stage behind, and the next run finishes moving it
    # before it diffs anything, so the payload snapshot and the Updates
    # history (changes.json) never end up out of step.
    global OUT_DIR
    final_dir = OUT_DIR
    final_dir.parent.mkdir(parents=True, exist_ok=True)
    _recover_staged_outputs(final_dir)
    stage = Path(tempfile.mkdtemp(dir=final_dir.parent, prefix=STAGE_PREFIX))
    complete = False
    try:
        if final_dir.exists():
            shutil.copytree(final_dir, stage, dirs_exist_ok=True)
        OUT_DIR = stage
        total = _write_outputs(payloads, today=today, pretty=pretty)
        (stage / STAGE_COMPLETE).write_text(today.isoformat(), encoding="utf-8")
        complete = True
        _promote_stage(stage, final_dir)
    finally:
        OUT_DIR = final_dir
        if not complete:
            shutil.rmtree(stage, ignore_errors=True)
    logger.info("Total payload size: %.1f KB", total / 1024)
    return 0


STAGE_PREFIX = ".data-stage-"
STAGE_COMPLETE = ".complete"


def _promote_stage(stage: Path, final_dir: Path) -> None:
    """Move a complete stage's files into final_dir, then remove the stage.
    Safe to repeat: files already moved are simply no longer in the stage."""
    final_dir.mkdir(parents=True, exist_ok=True)
    for f in sorted(stage.iterdir()):
        if f.name != STAGE_COMPLETE:
            os.replace(f, final_dir / f.name)
    shutil.rmtree(stage)


def _recover_staged_outputs(final_dir: Path) -> None:
    """Finish a promotion an earlier run started (complete stage), or discard
    a stage that never finished building."""
    for stage in sorted(final_dir.parent.glob(STAGE_PREFIX + "*")):
        if (stage / STAGE_COMPLETE).exists():
            logger.warning("Finishing an interrupted output promotion from %s", stage.name)
            _promote_stage(stage, final_dir)
        else:
            shutil.rmtree(stage, ignore_errors=True)


def _write_outputs(payloads: dict, *, today: date, pretty: bool) -> int:
    """Write every generated output into OUT_DIR (a staging copy, see refresh)."""
    changes_text = _build_changes(payloads, today=today)
    total = 0
    for name, payload in payloads.items():
        nbytes = _write_payload(name, payload, pretty=pretty)
        total += nbytes
        logger.info("Wrote %s.json (%d bytes)", name, nbytes)
    nbytes = _write_coverage(payloads, pretty=pretty)
    total += nbytes
    logger.info("Wrote coverage.json (%d bytes)", nbytes)
    nbytes = _write_home(payloads, pretty=pretty)
    total += nbytes
    logger.info("Wrote home.json (%d bytes)", nbytes)
    nbytes = _write_links(payloads, pretty=pretty)
    total += nbytes
    logger.info("Wrote links.json (%d bytes)", nbytes)
    total += _write_field_sources(payloads)
    nbytes = _write_source_archive(pretty=pretty)
    total += nbytes
    logger.info("Wrote source_archive.json (%d bytes)", nbytes)
    # Before the adapters that embed it; moved into place last (see refresh).
    _write_atomic(OUT_DIR / "changes.json", changes_text)
    _write_preview_adapters()
    _write_agent_files(payloads, today=payloads["projects"].generated_at)
    _stamp_index_date(payloads["projects"].generated_at)
    logger.info("Wrote llms.txt and sitemap.xml")
    return total


def _parse_args(argv: list[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument(
        "--check",
        action="store_true",
        help="Validate seed without writing outputs.",
    )
    p.add_argument(
        "--pretty",
        action="store_true",
        help="Emit indented JSON (default: minified).",
    )
    p.add_argument(
        "--audit",
        action="store_true",
        help="Audit projects for missing key commitment details (generates ISSUES.md).",
    )
    return p.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv if argv is not None else sys.argv[1:])
    return refresh(check_only=args.check, pretty=args.pretty, audit=args.audit)


if __name__ == "__main__":
    raise SystemExit(main())
