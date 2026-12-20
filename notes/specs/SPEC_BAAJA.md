# SPEC — How BAAJA shows across the tracker

Status: built 2026-12-19. Owner direction, 2026-12-19: "treat baaja like
RPP, but much smaller. think of it as federal compliance actions." and
"combine baaja and ratepayer protection"; placement picked on a decision
card: a section on the Ratepayer Pledge tab, and the tab renamed
"Ratepayer protection" (Pranava's "Yes", 2026-12-19). That
supersedes the 2026-12-18 line that BAAJA gets no view of its own and no
compliance treatment; it keeps the 2026-12-18 decision on the Pledge
(top line unchanged, sec. 2107 quoted under two commitments). Law record:
`us-baaja-2026`.

Read with: AGENTS.md (interface direction, editorial rules), DESIGN.md
(2026-11-21/28 direction), notes/agent/interface.md (Pledge view, tariffs,
v7 linked records), notes/agent/data-rules.md.

## Federal compliance (built 2026-12-19)

"Compliance" here means the law's own directives and whether the directed
body has acted on them. It never means grading a site, utility or company
as compliant (sections 2 and 3 still hold).

**Where.** Ratepayer protection (the former Ratepayer Pledge tab; hash
stays `#ratepayer`) > **Federal compliance**: a collapsed band
(`#rp-federal-section`, `PLEDGE_TARGETS.federal`) right after Five
commitments, so the promise and the obligation sit together. The bar shows
"0 of 7 taken" from home.json; the body loads policies.json on first open.
The Pledge hero is unchanged and the six-tab nav is unchanged. Any federal
`Policy` with `deadlines` gets a block, newest first; today that is BAAJA
alone. The law record itself still lists under Laws and orders (Federal).

**Shape: the Pledge tab in miniature.**

| Pledge tab | Federal compliance |
|---|---|
| Status line (signers) | "0 of 7 required federal actions taken. Next due Jan 1, 2027: EIA." |
| Five commitments, quoted | Seven dated steps (`Policy.deadlines`), each quoted with section and directed body |
| Per-commitment status chips | Per-step status: Due / Taken {date} + the agency's own record / "Deadline passed. None recorded" |
| Roster, scorecard | Standing and undated requirements (`Policy.duties`): utilities' financial assurances, no subsidy, continuing recovery (FPA 229(b)), FERC's final rule a year after the NOPR, the four-yearly queue rulemaking, DOE neutrality |
| Sites showing the pledge | Filings that cite the act: tariffs and rate cases linking `implements` to the law (links.json inverse `authorizes`); "None recorded." until one exists |

**Data.**

- `PolicyDeadline.action` `{date, title, url, captured_at}`: curated from
  the agency's own page (Federal Register, eLibrary, the published form),
  never news. Absent = no action recorded, never a failure. Validator: an
  action can't predate the law. A taken step leaves Home's Coming up.
- `Policy.duties[]` `{who, title, quote, section}`: verbatim from
  `source_url`.
- `Policy.pledge_counterparts[]` `{principle, quote, section}`: the
  curated Pledge pairing (section 1); `principle` must be a
  `PLEDGE_PRINCIPLES` key. refresh.py copies them to `home.json`
  `pledge_law` so the Pledge tab doesn't load policies.json for two quotes.

**Home.** The Ratepayer protection line (empty before) reads "0 of 7 BAAJA
federal actions taken" from `toplines.federal` (`refresh.py::_build_toplines`, same rule
as the pane: federal policies with deadlines; taken = steps with
`action`). No new lead figure; Coming up still lists the deadlines.

**Recording a step** (daily refresh, federal units): see
notes/agent/refresh.md "Recording a federal step".

**Verified 2026-12-19.** Every deadline, duty and Pledge quote was matched
against the govinfo HTML of the enrolled bill. Searches for agency action
(FERC policy statement or NOPR, EIA-861 revision, DOE program) found none
as of 2026-12-19, so all seven steps read Due.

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

Checked against the enrolled bill (govinfo BILLS-119hr2347enr, read
2026-12-18; corrections from the BAAJA record PR):

- Signed 2026-12-03.
- No MW threshold; the earlier 20 MW floor was dropped (Akin Gump).
- Owners/operators "should bear the full cost of the electric service they
  require"; utilities "must ... require reasonable financial assurances";
  existing state-approved arrangements "generally remain effective" (Akin).
- FERC: revise the 1994 transmission pricing policy statement and issue a
  NOPR within 90 days (2027-03-03); final rule one year after the NOPR.
  DOE program and toolkit within 180 days (2027-06-01). EIA to revise Form
  EIA-861 "not later than 90 days before the first April 1 after the date of
  enactment" (sec. 2114(b): 2027-01-01).
- Applicability confirmed: new FPA sec. 229(f)(1), "Subsections (b) and (c)
  apply to any computational load site that interconnects on or after the
  date of enactment of this section."
- The 18-month item is real and separate from sec. 2110's one-year AI
  rulemaking: sec. 2106 (new FPA sec. 228) has FERC "issue a rule requiring
  each Transmission Organization to file a consolidated interconnection and
  regional transmission planning process" within 18 months (2028-06-03), with
  filings due within 2 years (2028-12-03).

Consequence for design: the boundary holds, but nothing below depends
on it (sites have no interconnection date; section 2), and every BAAJA sentence on the site is a quotation of the
enacted text with its section number.

## 1. Ratepayer Pledge: a promise beside an obligation

The Pledge (2026-03-04) is voluntary. BAAJA sec. 2107 is law on part of the
same subject. That distinction is one of the few that AGENTS.md says earns
a sentence ("a promise vs an obligation").

**Top line.** Unchanged (owner, 2026-12-18: "Quotes under principles
only"). `renderPledgeStatus()` keeps its single figure; no sentence about
the law is added to the hero.

**Commitments section** (`#rp-commitments-section`). Under a principle that
sec. 2107 addresses, one line: the statute's own words, the section, and
the source link. Nothing under a principle it doesn't address. The mapping
is curated (a judgment, so it lives in data, not code):

| Pledge principle | BAAJA counterpart (to confirm in statute text) |
|---|---|
| `delivery_infra` — paying for delivery upgrades | sec. 2107 / FPA 229: full cost of service; transmission pricing |
| `separate_rate` — paying whether they use the power or not | sec. 2107: obligations continue if service isn't taken; financial assurances |
| `new_generation`, `local_jobs`, `grid_resilience` | none |

Data (built 2026-12-19): `Policy.pledge_counterparts` on the law record,
carried to `home.json` `pledge_law`. delivery_infra quotes sec.
2107(a)(1)(A) ("bear the full cost ... of any infrastructure built to serve
them"); separate_rate quotes FPA 229(b)(3) (recovery continues after a
site stops buying power). Rendered under the principle as a
`<blockquote>` with "Federal law, BAAJA sec. ... Source.", the first words
opening the Federal compliance band.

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
- The boundary is the interconnection date (sec. 229(f)(1), section 0), which sites don't record.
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
- No separate Federal tab. The level filter is the federal view of
  records; Federal compliance lives on the Ratepayer protection tab.
- Laws and orders sorts BAAJA first under Federal by date; nothing pins it.
- Home's Government actions top line still leads with moratoriums in
  force. BAAJA reaches Home through Latest (its 2026-12-03 date), Coming
  up (deadlines) and, since 2026-12-19, the Pledge line ("0 of 7 BAAJA
  federal actions taken").
- Deadlines on Coming up carry "Deadline, not an announced date." and drop
  off when the agency acts (the federal refresh unit records the action).

## 6. Copy

| Place | Text |
|---|---|
| Principle with a counterpart | > "…statute words…" BAAJA, sec. 2107. Source. |
| Coming up | FERC transmission pricing proposal due. Deadline, not an announced date. |
| Federal filter, empty area | No federal records. |
| Agreement templates, toolkit row | DOE Data Center Community Toolkit. Federal guidance for local officials, not an agreement. |

No eyebrows, no subtitles, no "now federal law!" banner.

## 7. Tests (built 2026-12-19: tests/test_refresh.py::TestFederalCompliance)

- Every deadline, duty and pledge-counterpart quote is found on the law's `source_url` (evidence
  probe), and its `policy_id` exists.
- Pledge principle map keys ⊆ `PLEDGE_PRINCIPLES` (derive, don't list).
- No record carries a BAAJA compliance field (schema has none; a guard test
  greps seed files for `baaja_compliant`/`covered_by_law`).
- The Pledge hero contains no BAAJA text (owner decision).
- `test_home_card_numbers_match_their_tab` unchanged (no new lead figure);
  the supporting figure is checked against policies.json.
- Interaction-cost task `federal_compliance` (journey `pledge`): Ratepayer
  Pledge tab > Federal compliance band, 2 taps on every device.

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
