# SPEC — How BAAJA shows across the tracker

Status: draft for owner decision, 2026-12-18. Design only; no code in this
change. The law itself is added as a `Policy` record by a separate change
(working id `us-baaja-2026`; use whatever id that change lands).

Read with: AGENTS.md (interface direction, editorial rules), DESIGN.md
(2026-11-21/28 direction), notes/agent/interface.md (Pledge view, tariffs,
v7 linked records), notes/agent/data-rules.md.

## 0. What is verified, and what is not

Checked 2026-12-18. Statute text (Division B of H.R. 2347 as enacted) was
not reachable from this environment: congress.gov blocks automated fetches
and govinfo.gov is outside the network allowlist. Everything below the
"verified" line must be re-checked against the enacted text before any of
it is quoted on the site.

Verified from first-party or CRS pages:

- The bill began as S. 5653, introduced 2026-09-30 (Capito, Heinrich, Lee,
  Whitehouse). Its text became S.Amdt. 6883 to **H.R. 2347**; the Senate
  passed H.R. 2347 as amended on 2026-11-19 (CRS R49506, 2026-12-01).
- **S. 5848 is a technical-corrections bill**, not the Senate's manager's
  amendment. Its enrolled text is titled "To make technical changes to the
  Bipartisan American Affordability and Jobs Act of 2026". It narrows
  "computational load site" in secs. 2107, 2114 and 2117 and new FPA sec. 229
  to exclude computing ancillary to a non-data-center facility and
  internet/cable/telecom equipment (govinfo enrolled bill
  `BILLS-119s5848enr`). Whether it has been signed is not confirmed.
- Section titles: sec. 2107 "Ratepayer protection" (adds FPA sec. 229);
  sec. 2114 "Collection of data on computational load entities"; sec. 2117
  Data Center Community Assistance Program (CRS R49506; Senate ENR PDF TOC).
- CRS: sec. 2107 would "direct FERC to change its policy regarding how
  transmission costs are charged" and "affirm that states have authority to
  implement certain policies regarding electricity rates" for new data
  centers. Sec. 2114: "BAAJA does not specify what kind of information is to
  be collected." Sec. 2117: a program for state, local and tribal
  governments, a six-part Data Center Community Toolkit, and, on request, an
  independent DOE assessment of information developers provide.

Reported by law firms, not yet checked against the statute:

- Signed 2026-12-03 (Akin Gump; Data Center Knowledge).
- No MW threshold; the earlier 20 MW floor was dropped (Akin Gump).
- Owners/operators "should bear the full cost of the electric service they
  require"; utilities "must ... require reasonable financial assurances";
  existing state-approved arrangements "generally remain effective" (Akin).
- FERC: revise the 1994 transmission pricing policy statement and issue a
  NOPR within 90 days (2027-03-03). DOE program within 180 days
  (2027-06-01). EIA to revise Form EIA-861 (no deadline).
- Applicability: Baker Hostetler's "BAAJA Is Law" alert says the cost rule
  covers sites "interconnecting on or after December 3, 2026", and that
  FERC's final rule is due one year after its proposal. CRS and Akin Gump
  don't say either. One law-firm source; unconfirmed until sec. 2107 is read.
- Not found anywhere: a "consolidated interconnection process in 18
  months". Sec. 2110's one-year
  FERC rulemaking is about computing tools for generator interconnection
  studies, not data-center costs (CRS).

Consequence for design: even if the boundary holds, nothing below depends
on it (sites have no interconnection date; section 2), and every BAAJA sentence on the site is a quotation of the
enacted text with its section number.

## 1. Ratepayer Pledge: a promise beside an obligation

The Pledge (2026-03-04) is voluntary. BAAJA sec. 2107 is law on part of the
same subject. That distinction is one of the few that AGENTS.md says earns
a sentence ("a promise vs an obligation").

**Top line.** `renderPledgeStatus()` keeps its figure. One sentence follows
it, inside the same `.hero-status` paragraph, with a link to the law:

> {N} signers as of {date}. Since December 3, 2026, federal law
> sets electricity-cost rules for data centers. BAAJA, sec. 2107 →

No quotation on the top line (it would be a stacked sub-line). The link
opens `#policy/us-baaja-2026`.

**Commitments section** (`#rp-commitments-section`). Under a principle that
sec. 2107 addresses, one line: the statute's own words, the section, and
the source link. Nothing under a principle it doesn't address. The mapping
is curated (a judgment, so it lives in data, not code):

| Pledge principle | BAAJA counterpart (to confirm in statute text) |
|---|---|
| `delivery_infra` — paying for delivery upgrades | sec. 2107 / FPA 229: full cost of service; transmission pricing |
| `separate_rate` — paying whether they use the power or not | sec. 2107: obligations continue if service isn't taken; financial assurances |
| `new_generation`, `local_jobs`, `grid_resilience` | none |

Data: a new optional `statute` list on each principle's entry in the
signatories payload's principles block, or a small `PLEDGE_LAW_LINKS` map
in `data/seed/signatories.json` — each item `{policy_id, section,
verbatim, source_url}`; `verbatim` must appear on the cited page
(`scripts/probe.py --evidence`). Rendered under the principle as a
`<blockquote>` with "BAAJA, sec. 2107. Source."

**What does not change.** The site scorecard (`affirmed`, `pledge_only`,
`contested`) and the per-principle statuses (`met`, `partial`, `not_met`,
`unknown`) stay about the pledge. No site is marked "covered by law",
"compliant" or "required". No count of sites the law reaches. The roster
stays the roster.

## 2. Sites: no "after enactment" cohort

Not derivable, and not curated for now.

- `Project` has `announced_date` / `announced_year` only. There is no
  interconnection or energization date, and announcement is not
  interconnection (Pecos County's notes: Amazon "did not disclose ... whether
  it has submitted an ERCOT large-load interconnection request").
- The applicability boundary itself is unconfirmed (section 0).
- Coverage is a legal conclusion about each site's utility, state
  arrangement and service date. A curator can't source it from a press
  release, and the tracker doesn't classify.

What a site can carry instead, all existing structures:

- A utility filing or commission order that names the site and cites BAAJA
  goes on the site as a `SiteUpdate` (`kind: "filing"`, `authority` = the
  commission) and as a linked rate case (section 3).
- A DOE independent technical assessment of a site (sec. 2117) is a
  `SiteUpdate` (`kind: "filing"`, `authority: "U.S. Department of Energy"`,
  title "DOE technical assessment"), linked to the report. No new kind until
  three exist (BACKLOG entry then).

Revisit when FERC's final rule or a state commission defines which loads
the new rules reach; then a curated `Project.grid_service_date` with
`field_evidence` could support a cohort filter.

## 3. Tariffs and rate cases: link, don't tag

No "BAAJA-compliant" flag, chip or count. Compliance is a judgment.

- **FERC's transmission-pricing proceeding** (policy statement revision +
  NOPR) is a `RateCase` with `jurisdiction_level: "federal"`,
  `state_code: "US"`, `case_type: "rulemaking"`, regulator FERC, docket
  from eLibrary, and `related: [{kind: "policy", id: "us-baaja-2026",
  relation: "implements", note: "Sec. 2107 directs this rulemaking."}]`.
  Before the NOPR issues it does not exist as a record; the deadline sits
  in Home's Coming up from the law record's `Policy.deadlines` (PR 190),
  shown as type "Deadline".
- **Existing `ferc-rm26-4-large-loads`** (DOE-directed large-load ANOPR)
  gets a `related` link to BAAJA only if FERC's own order or notice says
  the act bears on that docket. Otherwise no link.
- **A utility's tariff or rate case** gets `relation: "implements"` to BAAJA
  only when the filing or order itself cites the act; the `note` quotes
  the filing's words. A filing that merely resembles the act's terms gets
  nothing. The existing "Related records" panel (`renderRelatedRecords`,
  `links.json`) shows it; BAAJA's own panel lists the inverse
  ("Implemented by") automatically.
- **Power Costs `brief`** gets one dated, sourced paragraph naming the act,
  the FERC deadline and the state-authority clause, linked by record. It is
  curated and is refreshed when the March 3 deadline passes.
- The LBL tariff elements are not touched.

## 4. Community agreements: DOE's program and toolkit

DOE's program and toolkit are federal resources for local officials, not
agreements, templates by a community, or evidence. They don't belong in
the Agreements or Impact case study panes.

- Until DOE publishes (deadline 2027-06-01): nothing on Community
  agreements. The deadline shows in Home's Coming up from the law record:
  "DOE community assistance program due. Deadline, not an announced date."
- When DOE publishes the program or toolkit: one federal `Policy` with
  `instrument: "government_framework"`, `scope: "federal"`,
  principles `community_input` + `transparency`, `related implements` BAAJA,
  key terms quoted from energy.gov. It lists under Laws and orders
  (Federal), and Agreement templates gets a single ruled row after the
  templates: "DOE Data Center Community Toolkit. Federal guidance for local
  officials, not an agreement." (This is the one-sentence distinction the
  copy rules allow.)
- Site assessments: section 2.

## 5. Federal level in Government actions

The level filter (`GOV_LEVELS`, `govLevel()`) already derives Federal from
each record's own field. With BAAJA, Federal shows:

| Area | Federal records |
|---|---|
| Moratoriums | none |
| Laws and orders | BAAJA; 2025 permitting EO |
| Community agreements | none (DOE toolkit when published) |
| Tariffs and rate cases | 1 FERC tariff case, 4 FERC rate cases |
| Elections | none |

Rules:

- An area with no federal records says "No federal records." — no
  explanation, no hidden pane.
- No separate Federal tab or section. The level filter is the federal view.
- Laws and orders sorts BAAJA first under Federal by date; nothing pins it.
- Home's Government actions top line still leads with moratoriums in
  force. BAAJA reaches Home through Latest (its 2026-12-03 date) and Coming
  up (deadlines), both of which already exist. No new figure.
- Deadlines on Coming up carry "Deadline, not an announced date." and drop
  off when the agency acts (the federal refresh unit records the action).

## 6. Copy

| Place | Text |
|---|---|
| Pledge top line, after the figure | Since December 3, 2026, federal law sets electricity-cost rules for data centers. BAAJA, sec. 2107 → |
| Principle with a counterpart | > "…statute words…" BAAJA, sec. 2107. Source. |
| Coming up | FERC transmission pricing proposal due. Deadline, not an announced date. |
| Federal filter, empty area | No federal records. |
| Agreement templates, toolkit row | DOE Data Center Community Toolkit. Federal guidance for local officials, not an agreement. |

No eyebrows, no subtitles, no "now federal law!" banner.

## 7. Tests when implemented

- Every `statute` item's `verbatim` is found on its `source_url` (evidence
  probe), and its `policy_id` exists.
- Pledge principle map keys ⊆ `PLEDGE_PRINCIPLES` (derive, don't list).
- No record carries a BAAJA compliance field (schema has none; a guard test
  greps seed files for `baaja_compliant`/`covered_by_law`).
- `test_no_eyebrow_labels_on_home` style check on the Pledge hero.
- `test_home_card_numbers_match_their_tab` unchanged (no new figure).
- Interaction-cost: add "find the federal law on data-center power costs
  from Home" to `JOURNEYS`; budget it.

## 8. Out of scope

The law record and its deadlines (separate change); the federal refresh
unit (separate change); FERC/DOE/EIA follow-ups as they happen; any
per-site legal coverage.

## Sources

- CRS R49506, 2026-12-01: https://www.everycrsreport.com/files/2026-12-01_R49506_12a99a7b50b1118ba6502848e24e2734cade57bd.pdf
- S. 5848 enrolled: https://www.govinfo.gov/bulkdata/BILLS/uslm/119/2/s/BILLS-119s5848enr.xml
- S. 5653 as introduced (Senate ENR): https://www.energy.senate.gov/wp-content/uploads/2026/09/Bipartisan-American-Affordability-and-Jobs-Act.pdf
- Akin Gump alert: https://www.akingump.com/en/insights/alerts/permitting-reform-law-establishes-new-framework-for-data-center-development
- Congressional Record, 2026-12-03: https://www.govinfo.gov/content/pkg/CREC-2026-12-03/html/CREC-2026-12-03-pt1-PgS5932-5.htm (not read)
