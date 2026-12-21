# SPEC — How BAAJA shows across the tracker

Status: redesigned 2026-12-21 (first built 2026-12-19). Owner direction,
2026-12-21: "treat baaja just like the ratepayer pledge. don't over
emphasize the data center provisions on ratepayers or community benefits."
Placement, owner's pick: one top-level tab, **Pledge and BAAJA**, with two
equal sub-tabs, **Ratepayer Pledge** and **BAAJA**. This supersedes the
2026-12-19 "collapsed Federal compliance band under the Pledge's Five
commitments" and the 2026-12-18 decision to quote sec. 2107 under two
Pledge commitments. Law record: `us-baaja-2026`. Plan:
the 2026-12-21 "BAAJA, treated like the Ratepayer Pledge" plan.

Read with: AGENTS.md (interface direction, editorial rules), DESIGN.md,
notes/agent/interface.md, notes/agent/data-rules.md.

**S. 5848 (technical corrections).** Enrolled, but its signature is not
confirmed as of 2026-12-21. It narrows "computational load site" in secs.
2107, 2114 and 2117 and new FPA sec. 229, and it changes no deadline, so
nothing on the BAAJA sub-tab depends on it. Re-check before quoting any
definition of "computational load site".

## The BAAJA sub-tab (built 2026-12-21)

"Compliance" here means the law's own directives and whether the directed
body has acted on them. It never means grading a site, utility, agency or
company (sections 2 and 3 still hold). The whole law is tracked: Division A
(NEPA, Clean Water Act, Endangered Species Act, project certainty, nuclear
licensing, other environmental matters), Division B (transmission, onshore
energy, geothermal, hydropower, hiring, offshore, DOE nuclear transparency,
historic preservation) and Division C (an unrelated tax provision). The
data-center sections (2106, 2107, 2110, 2114, 2117) are rows inside
Division B, Title I like any other: no highlight, no callout, no mention
on the Pledge sub-tab.

**Where.** `#ratepayer` opens the Ratepayer Pledge sub-tab; `#baaja` (also
`#ratepayer/baaja`) opens BAAJA. Sub-tab group `pb` in `SUBTAB_GROUPS`
(`["pledge", "baaja"]`), `VIEW_SUBTAB_GROUP.ratepayer = "pb"`; the
`PLEDGE_TARGETS.federal` route and the new `baaja` target both land on
BAAJA. Each sub-tab opens on its own status sentence. policies.json loads
on first open of BAAJA (promise-memoized), not with the tab.

**Same anatomy as the Pledge.**

| Pledge sub-tab | BAAJA sub-tab |
|---|---|
| Status line (signers) | "N of 53 required federal actions taken. Next due {date}: {agency}." N counts the whole law. Never "taken" until `deadlines[].action` is curated. |
| Five commitments, quoted | What the law does: one row per title or subtitle (`Policy.parts`, 16 rows): heading, "Division B, Title I · Sec. 2101", one verbatim line, and the part's sections (number + heading, verbatim from the table of contents) in a collapsed disclosure |
| Signatory roster (search, filter) | Required actions: all 53 dated directives by date, search plus an agency filter (options derived from the distinct `authority` values), paged 15 at a time. Each row: date, title, agency · section, a chip, the verbatim quote in a disclosure |
| Tracked sites | Where it shows up: records whose own text cites the act (`authorizes` edges in links.json); "None recorded." until then. No site or utility is graded |
| Coverage | Standing rules: the 14 undated duties (`Policy.duties`) |

**Chips.** Due; Taken {date} with the agency's own record linked;
"Deadline passed. None recorded". Never a failure, a miss or a grade
(`tests/e2e/test_baaja.py` pins the wording).

**Data.**

- `Policy.parts[]` `{division, title?, heading, section, quote,
  sections[{number, heading}]}` (`PolicyPart`, `PolicyPartSection`): the
  quote is verbatim from `source_url`; `title` is absent for Division C;
  `tests/test_baaja.py` checks the sections of all parts cover the act's
  table of contents exactly once (83 sections;
  `notes/refresh/2026-12-21/baaja-toc-sections.json`).
- `Policy.deadlines[]` (53) and `Policy.duties[]` (14): shapes unchanged
  from 2026-12-19. `PolicyDeadline.action` `{date, title, url, captured_at}`
  is curated from the agency's own page, never news; absent means no action
  recorded, never a failure; an action can't predate the law.
- Removed: `Policy.pledge_counterparts` and `home.json` `pledge_law`.
- Statute pass: `notes/refresh/2026-12-21/` holds the probe evidence
  (`baaja-statute-evidence.jsonl`, all 83 quotes HIT on the govinfo
  enrolled text) and `build_statute.py` / `build_parts.py`, which
  regenerate the three JSON files from the enrolled text.

**Home.** One top line, **Pledge and BAAJA**: the large figure stays the
signer count; the supporting line reads "0 of 53 BAAJA required actions
taken" (`toplines.federal`, `refresh.py::_build_toplines`, the same rule as
the pane: the newest federal law with deadlines, all its dated actions;
taken = those with `action`). No ratepayer wording. Coming up lists BAAJA
deadlines under the existing per-type cap (`HOME_UPCOMING_PER_TYPE`), so 53
dated actions never flood it. A BAAJA link on that row opens the sub-tab.

**Refresh.** The federal refresh units follow the agencies the act directs
(`data/federal_watch.json`, each unit's `covers`: CEQ, EPA, Army Corps,
FWS/NMFS, NRC, FERC, DOE, Interior/BLM and Agriculture, EIA, GAO, White
House). A test fails if a dated action names an authority no unit covers.

**Recording an action** (daily refresh, federal units): see
notes/agent/refresh.md "Recording a federal step".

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

## 1. Ratepayer Pledge: a promise beside an obligation (revised 2026-12-21)

The Pledge (2026-03-04) is voluntary; BAAJA is law. They now sit side by
side as two sub-tabs and nothing of one is quoted inside the other. The
2026-12-18 "quotes under principles" decision and the 2026-12-19
`pledge_counterparts` data are gone: the Pledge's Five commitments carry
no statute text, and the Pledge hero carries no BAAJA sentence.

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
  records; BAAJA's required actions live on the Pledge and BAAJA tab.
- Laws and orders sorts BAAJA first under Federal by date; nothing pins it.
- Home's Government actions top line still leads with moratoriums in
  force. BAAJA reaches Home through Latest (its 2026-12-03 date), Coming
  up (deadlines) and, since 2026-12-19, the Pledge and BAAJA line ("0 of 53
  BAAJA required actions taken").
- Deadlines on Coming up carry "Deadline, not an announced date." and drop
  off when the agency acts (the federal refresh unit records the action).

## 6. Copy

| Place | Text |
|---|---|
| BAAJA status | 0 of 53 required federal actions taken. Next due Jan 2, 2027: Every federal agency. |
| Lapsed action | Deadline passed. None recorded |
| Where it shows up, empty | None recorded. |
| Coming up | FERC transmission pricing proposal due. Deadline, not an announced date. |
| Federal filter, empty area | No federal records. |
| Agreement templates, toolkit row | DOE Data Center Community Toolkit. Federal guidance for local officials, not an agreement. |

No eyebrows, no subtitles, no "now federal law!" banner.

## 7. Tests (tests/test_baaja.py, tests/e2e/test_baaja.py, tests/test_refresh.py::TestFederalCompliance)

- Every deadline, duty and part quote is found on the law's `source_url`
  (evidence probe, 83 of 83 on 2026-12-21).
- Parts cover every table-of-contents section exactly once.
- Parts, deadlines and duties have no grading, score or compliance field;
  the rendered pane, with deadlines forced past due, uses none of the words
  failed, non-compliant, missed.
- `#baaja` opens BAAJA, `#ratepayer` the Pledge, the old `federal` route
  lands on `#baaja`; the Pledge has no band or statute quotes.
- Home's supporting figure and the pane's status sentence are both taken
  over all required actions.
- Interaction-cost tasks `baaja_next_action` and `federal_compliance`
  (journey `pledge`): one tap from Home's BAAJA link.

## 8. Out of scope

Agency follow-ups as they happen; any per-site legal coverage; DOE's
toolkit row on Community agreements stays deferred until DOE publishes.

## Sources

- CRS R49506, 2026-12-01: https://www.everycrsreport.com/files/2026-12-01_R49506_12a99a7b50b1118ba6502848e24e2734cade57bd.pdf
- S. 5848 enrolled: https://www.govinfo.gov/bulkdata/BILLS/uslm/119/2/s/BILLS-119s5848enr.xml
- S. 5653 as introduced (Senate ENR): https://www.energy.senate.gov/wp-content/uploads/2026/09/Bipartisan-American-Affordability-and-Jobs-Act.pdf
- Akin Gump alert: https://www.akingump.com/en/insights/alerts/permitting-reform-law-establishes-new-framework-for-data-center-development
- Congressional Record, 2026-12-03: https://www.govinfo.gov/content/pkg/CREC-2026-12-03/html/CREC-2026-12-03-pt1-PgS5932-5.htm (not read)
