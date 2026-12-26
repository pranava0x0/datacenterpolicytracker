# BACKLOG.md: the one planning doc

Everything planned, pending, or waiting on a decision lives here. Everything
else is reference:

| Doc | What it is |
|---|---|
| [REFRESH.md](REFRESH.md) | How to refresh data: the playbook plus dated lessons |
| [.claude/skills/daily-refresh/SKILL.md](.claude/skills/daily-refresh/SKILL.md) | The procedure the 10:00 daily routine follows |
| [CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md) | Rules for agents working in this repo |
| [DESIGN.md](DESIGN.md) | Design system and editorial rubrics (stance, constituency) |
| [ISSUES.md](ISSUES.md) | **Generated** data-gap audit (`refresh.py --audit`). Never hand-edit |
| [AGENT_RUNS.md](AGENT_RUNS.md) | Cost and quality log for every subagent run |
| [notes/specs/](notes/specs/) | Detailed specs: signatory pages (not built), Policy Playbook and Pledge v2 (built) |
| [notes/archive/](notes/archive/) | Finished or superseded plans, including this file's full text before it was consolidated on 2026-09-25 |

**Conventions.** Priority is in bold: **high**, **medium**, **low**. Delete an
item when it ships; git history is the done log. A lead about one place,
company or site goes under that unit's heading in §3
(`#### state:GA`, `#### company:meta`, `#### site:<project-id>`). The daily
routine greps those headings, so a lead filed anywhere else never gets worked.
Dated re-checks ("the Oct 6 hearing") don't go in this file. Add them to the
review ledger with `scripts/refresh_queue.py --mark … --follow-up` and they
surface in §2 on their date.

Contents: [§1 Decisions](#1-decisions-waiting-on-the-owner) ·
[§2 Refresh queue](#2-refresh-queue-generated) ·
[§3 Refresh leads](#3-refresh-leads-by-unit) ·
[§4 Product and UX](#4-product-and-ux) ·
[§5 Performance and engineering](#5-performance-and-engineering) ·
[§6 Data model](#6-data-model-and-schema) ·
[§7 Watch list](#7-watch-list-not-addable-yet)

---

## 1. Decisions waiting on the owner

Each item is blocked on a call only the owner can make. Pick one and the work
behind it unblocks.

2. **Daily routine merge policy.** The 10:00 routine squash-merges to `main`
   when its gates pass, like the other refresh routines. The alternative is
   to leave each run's PR open for review. Auto-merge keeps the site current
   and the review ledger moving. PR-only is safer editorially, but unmerged
   runs repeat each other's units, because the ledger lives on `main`. **high**
3. **Moratorium lifecycle.** DECIDED 2026-12-18 (owner): add curated `ends_on` plus an `expired` status, each end date taken from the record's own source, so lapsed pauses stop counting as enacted. Implemented 2026-12-18 (PR 194): `ends_on` backfilled where the record states an end date (Indio CA 2027-10-16, Larimer County CO 2027-02-25); none has expired yet, so the "four already past" was stale. **medium**
4. **Cancelled projects.** DECIDED 2026-12-18 (owner): add a `withdrawn`/`cancelled` Project status and keep such sites in the Pledge ratepayer cohort, labelled withdrawn. Implemented 2026-12-18 (PR 194) with the existing `withdrawn` status. Done 2026-12-19: `qts-prince-william-digital-gateway-va` and `microsoft-caledonia-wi` added as withdrawn, on press sources quoting the company statements (the QTS, county and Microsoft/village pages were not fetchable); swap in the Virginia Supreme Court docket or a first-party release when reachable. **low**
5. **Tribal jurisdictions.** DECIDED 2026-12-18 (owner): add a `tribal` jurisdiction_type and curate Cherokee Nation (2026-08-10), Seminole Nation (Mar 2026) and Kickapoo Tribe (Jul 2026), each only with a first-party tribal source. Vocabulary implemented 2026-12-18 (PR 194). Done 2026-12-19: `cherokee-nation-2026-08` (administrative; Cherokee Phoenix, the Nation's newspaper, plus the Nation's task-force report PDF on cherokee.gov; the anadisgoi.com release resets scripted fetches). Still held, no first-party text reachable: Seminole Nation (TR 2026-38, 24-0 on 2026-03-07; resolution quoted only by Red Lake Nation News/Native News Online; sno-nsn.gov has no posting) and Kickapoo Tribe of Oklahoma (Business Committee statement of July 2026 was posted on Facebook; kickapootribeofoklahoma.com/announcements lists no such notice; press calls it opposition, not a ban, so it may not be a moratorium at all). Needs a browser read of the tribes' Facebook pages or a records request. **medium**
6. **Executive-order "conditions" regimes.** DECIDED 2026-12-18 (owner): file MA EO 658 as a Policy `executive_order`, like VA EO 22. Already filed as `ma-eo658-2026`; nothing to change. **medium**
7. **Nebius.** It has a 1.2 GW Pennsylvania campus, which clears gate 1.
   Does it publish its own community-impact framing (gate 2)? Onboarding a
   company touches four registries. **low**
8. **Infrastructure partnerships.** Google-SpaceX GPU lease and the
   Anthropic-xAI compute rental are `Project` records with no site. Options:
   exclude them, give them their own section, or fold them into the company
   pop-out. **low**
9. **Taxes filed as tariffs.** DECIDED 2026-12-18 (owner): flag `virginia-data-center-electricity-consumption-tax` with `excluded_from_stats` so it leaves tariff tiles. Implemented 2026-12-18 (PR 194). **low**
10. **Per-signatory pages.** Three open questions in
    [notes/specs/SPEC_SIGNATORY_PAGES.md](notes/specs/SPEC_SIGNATORY_PAGES.md) §8:
    whether cooperatives get a light curation pass, modal vs. URL, and the
    promotion path to `Company`. **medium**
12. **Repository setting: auto-delete merged branches.** Cloud routine runs
    can't delete remote branches through their git proxy. The
    vibe-coding-security repo has about 24 stale run branches for this
    reason. Turning on "Automatically delete head branches" fixes it
    server-side. **low**
13. **Trade-association compilations as docket citations.** Otter Tail Power
    MN docket 26-211 has been confirmed only in EEI's "Large Load Projects
    and Tariffs" compilation (updated 2026-09-11); mn.gov/puc is
    bot-walled. Is that citation enough for a `proposed` record? **low**
14. **Post-pledge expansions of pre-pledge sites.** `meta-el-paso-tx` was
    first announced around 2024. Its $10B expansion came 2026-03-29, and
    EPE plans to move a $500M / 366 MW plant into general rates. Does the
    expansion put the site in the ratepayer cohort, and would that make it
    `contested`? **low**

---

## 2. Refresh queue (generated)

The daily routine works this list top-down. Each review is recorded in
`data/refresh_ledger.json`, and the block below is regenerated at the end of
every run.

<!-- refresh-queue:start -->
_Generated by `python3 scripts/refresh_queue.py --write-backlog` on 2026-12-26. Do not edit between the markers: review dates and follow-ups live in `data/refresh_ledger.json`, and units come from the data itself._

**Coverage:** 109 of 199 sites reviewed within 90 days; 12 of 17 companies reviewed within 30 days; 10 of 52 states reviewed within 120 days; 4 of 4 federals reviewed within 30 days.

**Due now (3)**

| Due | Unit | Check |
|---|---|---|
| 2026-12-16 | `state:CO` | moratorium `archuleta-county-co-2026-06` (Archuleta County) reaches its computed end date 2026-12-16: lapsed, extended, or replaced by a permanent rule? |
| 2026-12-19 | `country:CA` | rate case `ca-qc-regie-r-4333-2026`: 2026-12-18 milestone passed; record the outcome and the next announced step |
| 2026-12-22 | `state:MO` | moratorium `jackson-county-mo-2026-06` (Jackson County) reaches its computed end date 2026-12-22: lapsed, extended, or replaced by a permanent rule? |

**Next run works through**

1. `state:CO` (Colorado): follow-up due 2026-12-16: moratorium `archuleta-county-co-2026-06` (Archuleta County) reaches its computed end date 2026-12-16: lapsed, extended, or replaced by a permanent rule?
2. `country:CA` (CA (international)): follow-up due 2026-12-19: rate case `ca-qc-regie-r-4333-2026`: 2026-12-18 milestone passed; record the outcome and the next announced step
3. `state:MO` (Missouri): follow-up due 2026-12-22: moratorium `jackson-county-mo-2026-06` (Jackson County) reaches its computed end date 2026-12-22: lapsed, extended, or replaced by a permanent rule?
4. `site:crusoe-abilene-tx` (Stargate Abilene AI Factory Campus (Crusoe) (Abilene, TX; construction)): never reviewed; record curated 2026-10-19 (0.8x target)

**Then, sites**

| Unit | What | Why now |
|---|---|---|
| `site:crusoe-goodnight-tx` | Goodnight Campus (Project Llano) (Claude, TX; construction) | never reviewed; record curated 2026-10-19 (0.8x target) |
| `site:google-armstrong-tx` | Google Armstrong County Data Center (Claude, TX; construction) | never reviewed; record curated 2026-10-19 (0.8x target) |
| `site:google-barber-county-ks` | Google 'Project Helium', Sharon (Sharon, KS; announced) | never reviewed; record curated 2026-10-19 (0.8x target) |
| `site:google-chesterfield-va` | Chesterfield Data Center (Project Peanut) (Chester, VA; construction) | never reviewed; record curated 2026-10-19 (0.8x target) |
| `site:google-clay-county-mo` | Google Kansas City Data Center (Project Mica) (Kansas City, MO; construction) | never reviewed; record curated 2026-10-19 (0.8x target) |
| `site:google-haskell-tx` | Google Haskell County Data Center (Haskell, TX; construction) | never reviewed; record curated 2026-10-19 (0.8x target) |

**Then, states**

| Unit | What | Why now |
|---|---|---|
| `state:PA` | Pennsylvania | never reviewed; 26 records |
| `state:SC` | South Carolina | never reviewed; 23 records |
| `state:WI` | Wisconsin | never reviewed; 22 records |
| `state:MN` | Minnesota | never reviewed; 21 records |

**Then, companies**

| Unit | What | Why now |
|---|---|---|
| `company:wonder-valley` | Wonder Valley (1 tracked sites) | reviewed 2026-11-19 (1.2x its 30-day target) |
| `company:xai` | xAI (3 tracked sites) | reviewed 2026-11-20 (1.2x its 30-day target) |
| `company:prologis` | Prologis (5 tracked sites) | reviewed 2026-11-22 (1.1x its 30-day target) |
| `company:google` | Google (55 tracked sites) | reviewed 2026-11-23 (1.1x its 30-day target) |

**Then, federals**

| Unit | What | Why now |
|---|---|---|
| `federal:doe` | DOE (community assistance program, assessments, grid orders) | reviewed 2026-12-19 (0.2x its 30-day target) |
| `federal:eia` | EIA (Form EIA-861 and data-center load data) | reviewed 2026-12-22 (0.1x its 30-day target) |
| `federal:ferc` | FERC (large-load pricing, interconnection, co-location) | reviewed 2026-12-23 (0.1x its 30-day target) |
| `federal:white-house` | White House and agencies (executive orders, Pledge, permitting) | reviewed 2026-12-24 (0.1x its 30-day target) |

**Coming up in the next 30 days (54)**

| Due | Unit | Check |
|---|---|---|
| 2026-12-28 | `state:CA` | Hayward (hayward-ca-2026-10): extension length and new expiration from the Dec 1 extension ordinance (Legistar ID 7400268); Dublin moratorium vote date |
| 2026-12-28 | `state:GA` | moratorium `paulding-county-ga-2026-07` (Paulding County) reaches its computed end date 2026-12-28: lapsed, extended, or replaced by a permanent rule? |
| 2026-12-29 | `site:oracle-dona-ana-nm` | Project Jupiter air permit (AQB 26-57): has the hearing officer set a new hearing date after the Air Quality Bureau recommendation? |
| 2026-12-29 | `state:IN` | Starke County (starke-county-in-2025-12): commissioners' December minutes for an extension, lapse or data center zoning amendment. |
| 2026-12-30 | `state:UT` | moratorium `logan-ut-2026-06` (Logan) reaches its computed end date 2026-12-30: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-01 | `state:CO` | moratorium `montrose-county-co-2026-07` (Montrose County) reaches its computed end date 2027-01-01: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-01 | `state:GA` | Bulloch County moratorium ends Dec 31, 2026 unless extended or replaced (bulloch-county-ga-2026-02) |
| 2027-01-01 | `state:OK` | Luther (luther-ok-2026-06): extended, lapsed or replaced after Dec 31, 2026? |
| 2027-01-01 | `state:OR` | Oregon PUC deadline Dec 31 on PacifiCorp Schedule 401 (UE 463; Order 26-310 suspended it to Dec 31) |
| 2027-01-02 | `federal:eia` | BAAJA sec. 2114(b): EIA to revise Form EIA-861 to report computational load sites separately; the 2027-01-01 deadline has passed. Record what was issued, or that nothing was |
| 2027-01-03 | `state:NC` | moratorium `camden-county-nc-2026-08` (Camden County) reaches its computed end date 2027-01-03: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-05 | `state:AZ` | APS rate case (az-acc-aps-rate-case-2025): fetch the written decision on docket E-01345A-25-0105 and set status/decided_date/effective_date |
| 2027-01-05 | `state:ME` | Eliot: commencement date of the Question 5 moratorium (clerk notice or Select Board minutes) |
| 2027-01-05 | `state:MI` | moratorium `northville-mi-2026-01` (Northville) reaches its computed end date 2027-01-05: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-05 | `state:MO` | Jackson County MO (jackson-county-mo-2026-06): did the moratorium lapse ~Dec 19 2026, or was it extended or replaced? Check the county legislature's December journal/ordinances. |
| 2027-01-06 | `state:CA` | San Luis Obispo County: outcome of the Jan 5, 2027 reconsideration vote |
| 2027-01-06 | `state:CO` | Archuleta County (archuleta-county-co-2026-06): did Resolution 2026-47 lapse ~Dec 16 2026 or was it extended/replaced? Check BoCC minutes and Pagosa Springs SUN |
| 2027-01-06 | `state:MN` | Minneapolis: did Mayor Frey sign or veto the revised data center ordinance passed Dec 17? (MPR / city data-centers page) |
| 2027-01-06 | `state:MO` | moratorium `independence-mo-2026-07` (Independence) reaches its computed end date 2027-01-06: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-07 | `state:KS` | Emporia: Lyon County District Court ruling in the city's declaratory-judgment case on the data center ordinance (stay of legal effect). |
| 2027-01-07 | `state:SC` | moratorium `colleton-county-sc-2026-05` (Colleton County) reaches its computed end date 2027-01-07: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-08 | `state:OH` | Howland Township: was Resolution 2026-078 renewed for six months at a Dec trustees meeting? Check howlandoh.gov minutes and the Tribune Chronicle. |
| 2027-01-10 | `state:TX` | Texas: did the Governor lift the TCEQ permit / interconnection holds after ERCOT's Dec 10 audit? Dec 17 PUCT open meeting Batch Zero schedule; TWDB enforcement report |
| 2027-01-12 | `country:CA` | Québec R-4333-2026: decision on the data-centre rate filed? Need an English source (Hydro-Québec or press). |
| 2027-01-12 | `state:MI` | Allen Park: did the June 9 six-month moratorium lapse on/around Dec 9 or get extended? Check council minutes (Dec 2026) and Planet Detroit/WXYZ. |
| 2027-01-12 | `state:NY` | Buffalo (buffalo-ny-2026-12): was the two-year local law signed, vetoed or filed? |
| 2027-01-12 | `state:TN` | Shelby County (shelby-county-tn-2026-12): third and final reading outcome; flip to enacted with date and vote if passed. |
| 2027-01-13 | `state:IA` | Waterloo: did the moratorium lapse or get extended? Check Dec council minutes and the Jan 12 P&Z agenda for the data center zoning amendment. |
| 2027-01-13 | `state:TX` | Fort Worth: Jan 12 second public hearing/first reading of moratorium ordinance (fort-worth-tx-2026-08); also record Nov 10 hearing outcome if published |
| 2027-01-13 | `state:WA` | moratorium `marysville-wa-2026-07` (Marysville) reaches its computed end date 2027-01-13: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-13 | `state:WI` | moratorium `madison-city-2026-01` (Madison) reaches its computed end date 2027-01-13: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-14 | `state:IA` | moratorium `asbury-ia-2026-07` (Asbury) reaches its computed end date 2027-01-14: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-14 | `state:MO` | moratorium `st-charles-county-mo-2026-07` (St. Charles County) reaches its computed end date 2027-01-14: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-14 | `state:OR` | moratorium `woodburn-or-2026-09` (Woodburn) reaches its computed end date 2027-01-14: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-15 | `company:goodman` | Goodman LAX01 Vernon: confirm whether it opened (reports cite Dec 2026 first 6 MW); move status to operational only on a fetched page. |
| 2027-01-15 | `state:GA` | Savannah: data-center ordinance and the extension's exact end date (60 days max from the Dec 10 vote / Jan 29 sunset); Garden City: was the data-center zoning ordinance adopted before or after the Dec 15 lapse? |
| 2027-01-15 | `state:OH` | Official canvasses for Trenton Issue 17 (Butler), Pataskala/Granville (Licking), Conneaut Issue 10 (Ashtabula); BOE pages 403 to curl on Dec 1 and Dec 16; try a BOE PDF or local press citing the certified count |
| 2027-01-15 | `state:OH` | moratorium `cleveland-city-2026-04` (Cleveland) reaches its computed end date 2027-01-15: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-15 | `state:OK` | OG&E large-load tariff: OCC cause number and any hearing/order (search reports a Jan 12 commission meeting; unverified) |
| 2027-01-15 | `state:TN` | Elizabethton: second reading of the one-year moratorium held? |
| 2027-01-16 | `state:CA` | Dublin (dublin-ca-2026-12): 45-day moratorium from Dec 1, 2026 extended or lapsed? |
| 2027-01-16 | `state:MO` | rate case `mo-psc-ameren-grc-2026`: 2027-01-15 milestone passed; record the outcome and the next announced step |
| 2027-01-17 | `state:GA` | moratorium `coweta-county-ga-2026-06` (Coweta County) reaches its computed end date 2027-01-17: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-17 | `state:OK` | moratorium `luther-ok-2026-06` (Luther) reaches its computed end date 2027-01-17: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-18 | `state:US` | ferc-pjm-colocated-el25-49: has FERC acted on PJM's Nov 16 ER27-522-000 filing (proposed effective Jan 16, 2027)? |
| 2027-01-20 | `site:sb-energy-piketon-oh` | PORTS-Pike Energy Center I: OPSB January evidentiary hearing date/outcome (find case number); Pike County development agreement ($3.3B over 15 years) vote status. |
| 2027-01-20 | `state:CO` | Moffat County: any BOCC moratorium decision or adopted data-center regulations? (Craig Daily Press / BOCC minutes) |
| 2027-01-20 | `state:CO` | moratorium `monument-city-2026-07` (Monument) reaches its computed end date 2027-01-20: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-20 | `state:GA` | moratorium `thomas-county-ga-2026-01` (Thomas County) reaches its computed end date 2027-01-20: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-20 | `state:WA` | moratorium `pasco-wa-2026-07` (Pasco) reaches its computed end date 2027-01-20: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-21 | `state:GA` | moratorium `cherokee-county-ga-2026-07` (Cherokee County) reaches its computed end date 2027-01-21: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-21 | `state:SD` | moratorium `yankton-county-sd-2026-07` (Yankton County) reaches its computed end date 2027-01-21: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-22 | `state:AZ` | moratorium `pima-county-az-2026-09` (Pima County) reaches its computed end date 2027-01-22: lapsed, extended, or replaced by a permanent rule? |
| 2027-01-25 | `site:amazon-wheatfield-in` | IDEM Part 70 permit T 073-50413-00077 (Amazon Data Services, Wheatfield): final decision issued? Check permits.air.idem.in.gov/50413f.pdf |

**Reviewed or checked in the last 14 days (61)**

- 2026-12-26 `state:TN` (check): Added Elizabethton (first reading Dec 10) as proposed.
- 2026-12-26 `state:NY` (check): Added Buffalo's two-year ban (council vote Dec 22) as proposed pending the mayor's action.
- 2026-12-26 `state:MO` (check): Jackson County: Dec 26 search finds nothing after the Oct 1 KCTV5 story. Record unchanged; Jan 5 follow-up stands.
- 2026-12-26 `state:CO` (check): Archuleta: Dec 26 search finds no extension, lapse notice or permanent rule; record unchanged, Jan 6 follow-up stands. Added Adams County's nine-month moratorium (Dec 15).
- 2026-12-26 `state:CA` (check): Added Dublin (Dec 1, 45 days) and San Luis Obispo County (proposed). Hayward question still open.
- 2026-12-26 `site:qts-bessemer-al` (review): Fetched WBRC (Oct 20, Dec 22), WVTM, ABC 33/40. Added the Oct 19 cease letter and the neighbors' objections as responses and the blasting permits to the notes. Status stays construction.
- 2026-12-26 `site:coreweave-ellendale-nd` (review): Fetched DCD: second building complete, 250 of 400 MW live. No local news after summer 2026 found. Status stays construction.
- 2026-12-26 `site:aws-kline-township-pa` (review): Fetched the DEP consent order (Dec 4), Yahoo/Republican Herald, Times News, FOX56, WILK. Added 496 MW, 380 acres, PPL, two agreements ($12.5M township; $15.5M county), one response, pledge_only. Status stays announced.
- 2026-12-26 `site:aws-king-george-va` (review): Fetched the county release, Free Press (Sep 29, Oct 7) and 7News (Nov 23). Added the $10M settlement agreement, water-intake talks, a supervisor response, pledge_only. Status stays announced.
- 2026-12-26 `site:aws-homer-city-pa` (review): Fetched WJAC, WDAD, DCD and Indiana Gazette. Planning commission approved the preliminary plan 8-1 on Dec 9; added the vote, a response, job/phase/power notes and pledge_only. Status stays announced.
- 2026-12-26 `country:CA` (check): R-4333-2026: Dec 26 search finds no decision; last English coverage is Dec 17 (Google's argument). Record unchanged; Jan 12 follow-up stands.
- 2026-12-26 `company:qts` (review): q.com/news: new items since Nov 16 are tree planting (Irving, New Albany), a Maricopa donation, meals and a grid explainer; no new site. Bessemer updated. Fayetteville Eastwood and Clinton IA ordinance left as leads.
- 2026-12-25 `state:OK` (check): Tulsa: council voted unanimously Dec 2, 2026 to extend the moratorium through March 31, 2027 (News On 6, Tulsa Flyer); record updated. Zoning amendments go to council after the new year.
- 2026-12-25 `state:MD` (check): Calvert County: commissioners voted Dec 15, 2026 to extend the moratorium to two years, through Aug 28, 2028 (county page); record updated. Text Amendment 26-31 (ban in every zone) pending.
- 2026-12-25 `site:aws-calvert-cliffs-md` (review): Still withdrawn; no new AWS filing found. Staff said Dec 15 that no site plans are under review. County moratorium extended to Aug 28, 2028 (state:MD).
- …and 46 more (see `data/refresh_ledger.json`).
<!-- refresh-queue:end -->

---

## 3. Refresh leads, by unit

Undated leads the routine should work when it reaches the unit. Each bullet
records what's known and why it isn't in the data yet. Cross-cutting items
come first, then locations, companies and sites.

### Cross-cutting

- **medium (2026-11-05):** Direct winner data-center positions remain unsourced
  for AR, HI, ID, MA, SD and VT after bounded searches. Extend county coverage
  beyond Frederick County and Georgia PSC when a policy-relevant race is
  documented. See the November 5 coverage ledger in
  [ELECTION_2026.md](notes/specs/ELECTION_2026.md#policy-comparison-revision--november-5-2026).

- (2026-10-26) Singapore: MDDI's October 7 second-reading closing speech
  expects staged Digital Infrastructure Act commencement in 2027. Context
  added to World; verify parliamentary passage, assent and commencement
  before adding an in-force policy. Primary source:
  https://www.mddi.gov.sg/newsroom/closing-speech-by-sms-tan-kiat-how-for-the-second-reading-of-the-digital-infrastructure-bill/
- (2026-10-26) Memphis: company FAQ still describes turbines as awaiting
  approval; reconcile against existing permit history before updating it.
  No new power approval or change in operating capacity verified this pass.

- **Audit the 19 homepage-sourced moratoriums.** `HOMEPAGE_SOURCED_MORATORIUMS`
  in tests/test_policies.py lists them and only lets the list shrink. For
  each one, find the ordinance or bill page, confirm the facts, then re-cite
  or remove the record. The July "enhanced" batch was 5 of 9 fabricated with
  this exact shape: a real bill number and a homepage citation. **high**
- **Mine the Moratorium Nation inventory** (`mjbommar.github.io/moratorium-data-2026`,
  222 rows, stopped updating Aug 19). Use it as a work-list only, since
  rows carry no source URL. Candidates are listed under their states below.
  **medium**
- **Upgrade the no-.gov moratorium records.** Run `validate_moratoriums.py
  --links-only` for the list, and promote any live council page
  (Granicus/Legistar/Municode) to `source_url` or `resources`. 153 of 157
  records read "incomplete" (no ordinance number, sponsors or gov link),
  mostly because local actions are covered only by local outlets. **medium**
- **Serving utility for the remaining ~99 sites.** Only where a source states
  it ("served by X"). Never infer it from geography: half the automated
  candidates were wrong. **medium**
- **Delivery evidence for 14 in-force site agreements.** The bar is a
  recipient's record of receipt, or an announcement naming recipients. Start
  with Wilmington OH and Hammond IN (see their sites). **medium**
- **EEI large-load tariff compilation** (updated 2026-09-11). Each docket is
  listed under its state; each needs its own docket-page fetch. **medium**
- **Roster: date the 44 rolling adds.** Use each organization's own press
  release (Oncor, Puget Sound Energy, Hawaiian Electric, Cleco, Digital
  Realty, Lambda, NRECA), cited in `notes`. Never guess from the snapshot
  date. The roster page lists 323 organizations but advertises 321;
  `drift_note` says so. **low**
- **Quote the governor addendum verbatim** if the signed pledge PDF carries
  its text. Today the 23 governor rows paraphrase it. **low**

### Locations

#### federal:doe
- (2026-12-19) DOE announced the Digital Infrastructure Innovation Forum on
  Dec 2 2026 (energy.gov/cmei/articles/energy-department-announces-digital-infrastructure-innovation-forum),
  framed as "fulfilling President Trump's historic Ratepayer Protection Pledge";
  launch roundtable Nov 30 2026 with Google, Microsoft, Amazon, QTS and others.
  A convening forum, not an order, rule or the BAAJA Community Assistance
  Program; decide whether it belongs on the Pledge timeline (curated). No
  BAAJA Data Center Community Assistance Program notice found yet.

#### federal:eia
- (2026-12-19) EIA published a proposed new survey, Form EIA-872 Data Center
  Energy Consumption Survey (FR doc 2026-24077, public inspection PDF; scheduled
  for publication 2026-11-27; 60-day comments). Not the BAAJA sec. 2114(b)
  Form EIA-861 revision, which has not been found. Decide whether a proposed
  information collection belongs as a federal Policy record (curated).


#### federal:white-house
- (2026-12-24) First review. whitehouse.gov/presidential-actions page 1 (Dec
  10–23) has no data-center, grid or ratepayer item. Federal Register API, EOP
  presidential documents matching "data center": newest is the Ratepayer
  Protection Pledge (2026-04645, Mar 9 2026); nothing since. Not tracked and
  worth a curated look: EO "Ensuring a National Policy Framework for Artificial
  Intelligence" (FR 2025-23092, Dec 16 2025) and the Jan 2025 EO 14141 on AI
  infrastructure on federal land (FR 2025-01395), which may have been revoked
  by the July 2025 permitting EO; confirm from that EO's text before recording.


#### state:US — Federal
- (2026-11-17) EL25-49 (`ferc-pjm-colocated-el25-49`): Nov 16 compliance
  deadline passed. PJM's Oct 14 answer
  (https://www.pjm.com/-/media/DotCom/documents/ferc/filings/2026/20261014-el25-49-002.pdf)
  says further changes are "being proposed in November". No filed November
  document found (pjm.com index is JS-rendered). Fetch it from FERC eLibrary
  or pjm.com and update `next_milestone`. **medium**
- (2026-10-21) Trump 'data center dividend' remarks of
  Sept 29, 2026 (Newsweek): he floated residents being paid a dividend and
  teachers a bonus. One secondary source only; no White House transcript found
  and no company response. Not recorded as a policy because no instrument
  exists. A claim that he said developers should pay for their own power is
  search-snippet only.
- (2026-10-21) Trump 'data center dividend' remarks, Sept 29, 2026: Context
  only, no record type fits. Newsweek (Sept 29, updated Oct 1): Trump told
  reporters residents of data center communities could receive a 'dividend';
  no formal program or company response reported.
- SPP High Impact Large Load (HILL): FERC approved it Jan 2026, per FERC's
  April release. The docket number is unverified. Add a federal rate case
  once it's pinned. **low**
- PJM capacity-market finding (Monitoring Analytics: data centers were 40%
  of the Dec 2025 auction). The fetchable source predates the pledge; find
  a post-March-4 edition, such as the State of the Market. **low**

#### state:AL — Alabama
- (2026-12-03) Birmingham: the March 3 vote count (search summaries say
  unanimous) and whether the six-month moratorium lapsed in September or was
  ended early by the June 9 regulations are not on a fetched page; the record
  holds no `lifted_date`. Check council minutes or birminghamal.gov/datacenters.
- Fort Payne is a zoning action, not a moratorium.

#### state:AZ — Arizona
- (2026-12-16) Pima County Ordinance No. 2026-11: KVOA (Dec 15, 2026,
  https://www.kvoa.com/news/local/pima-county-approves-new-zoning-rules-for-data-centers-in-4-1-vote/article_d6073e69-db25-4b3e-a594-2b82e8acba83.html)
  says supervisors voted 4-1 to approve it (data-center definitions and
  development standards; special permit with board approval per Tucson Daily
  Brief). Policy candidate (`local_ordinance`): quote key terms from the
  adopted ordinance on pima.gov before adding. **medium**
- (2026-10-21) APS large-load rate case: AG Mayes asked the ACC on Oct 9, 2026
  to investigate alleged cost shifting (KJZZ Oct 10; allegations, not
  findings). ALJ opinion timing from search only; azcc.gov docket
  E-01345A-25-0105 not read.
- Pima County / Beale MOA: KVOA (2026-06-11) reports the Pima Community
  College board approved a $5.9M five-year gift (record says $5M). Acceptance
  is not receipt; look for a payment record before attaching `delivered`. **low**
- Pinal County project denial: a site fight, not a moratorium.

#### state:CA — California
- (2026-12-09) Hayward: city data-center page
  (https://hayward-ca.gov/business/for-developers/data-center-development-applications)
  still says only that on Dec 1, 2026 the council "will meet to consider
  extending" Ordinance 26-09; outcome not posted, Legistar web API 403s. No
  press report found. Dublin (untracked): Local News Matters (Dec 3, 2026,
  https://localnewsmatters.org/2026/12/03/getting-ahead-of-the-ai-boom-dublin-council-puts-temporary-moratorium-on-data-centers/)
  reports a unanimous 45-day urgency moratorium at "Tuesday's meeting"; the
  page 403s to WebFetch, so the vote date is unverified. Needs the city's
  agenda/minutes before adding a record. **medium** (2026-12-26) Dublin resolved: added as `dublin-ca-2026-12` from the Livermore Vine (Dec 2: "on Tuesday approved", Dec 1).
- Lake Elsinore extension and Prologis San Jose (99 MW): no verified new outcome in the November 4 pass.
- El Monte (Moratorium Nation).
- Nvidia-leased San Jose site (300 Holger Way): permit appeal, operator
  unknown. Not addable until the operator is named.
- Imperial County project denial: a site fight, not a moratorium.
- (2026-11-23) Pittsburg: NBC Bay Area (Oct 26) says the council voted
  unanimously for a 45-day moratorium on new data center development (Avaio
  project's later phases) but gives no meeting date. Needs the adoption date
  from the city's agenda/minutes before recording.
- (2026-11-23) Moreno Valley 45-day data center moratorium (Riverside Record)
  and Dixon's Nov 3 extension through Sept 30, 2027: both pages blocked or
  aggregator-only this pass. Confirm on the city's own pages.
- (2026-11-23) San Jose standards (urgency ordinance) were set for council on
  Dec 8; adoption ends the new `san-jose-ca-2026-11` moratorium.

#### state:CO — Colorado
- (2026-12-26) Adams County CO: besides the Dec 15 moratorium (recorded), commissioners voted Nov 17 to make data centers a conditional use in industrial zones with a 100-acre minimum parcel (Denver Gazette, Dec 15). Policy candidate (`local_ordinance`); needs the county's adopted text.
- (2026-12-21) Archuleta County (`archuleta-county-co-2026-06`, Res. 2026-47, June 16, six months): no December extension, lapse notice or permanent rule found; pagosasun.com search 404s. Fetch the BoCC December agenda/minutes. Also: Town of Pagosa Springs adopted first reading of its own six-month moratorium Aug 4, 2026 (Pagosa Springs Sun, Aug 5, https://www.pagosasun.com/stories/town-joins-county-in-placing-six-month-moratorium-on-data-centers,147485); (2026-12-22) resolved: added as `pagosa-springs-co-2026-08` (Ordinance 1037, second reading Aug 18, 2026; Pagosa Springs Sun Sept 2). **medium**
- (2026-12-17) Archuleta County: Resolution 2026-47 reportedly ran to Dec 15 2026; an extension (Resolution 26-12-01754, Dec 8, to June 16 2027) appears only in a newsletter aggregator. archuletacounty.gov proceedings PDFs sit behind a bot check; no Pagosa Springs Sun story found. Needs the Dec 8 proceedings. **high** (2026-12-18: still no Pagosa Sun story or fetchable proceedings; Pagosa Sun Jun 17 confirms "The moratorium will end on Dec. 15 unless terminated or extended by a resolution from the BoCC.")
- (2026-12-02) Boulder County: the Nov 10 Land Use Code amendment (50 kW cap,
  DC-26-0003) that ended the moratorium is a Policy candidate
  (`local_ordinance`); cite bouldercounty.gov's DC-26-0003 page or the adopted
  resolution, not press.
- (2026-10-27) Aurora: Denver7 (undated page) says the council "voted 6-5 to reject an emergency resolution introduced by Council Member Amy Wiles" (six-month moratorium) and passed Gardner's development-standards resolution; it says only "Monday night", and its image filenames carry 2026-08-10, so it may be an August vote, not Oct 26. Confirm the Oct 26 outcome with Colorado Politics / Sentinel before recording.
- (2026-10-21) Moffat County: Craig Daily Press (Sept
  14) says commissioners unanimously tabled the six- or twelve-month
  moratorium to Oct 13. The Oct 13 outcome is not found (moffatcounty.net
  refused connection). Needs BOCC minutes or a Craig Daily Press story.
- (2026-10-21) Moffat County Oct 13 moratorium decision: Craig Daily Press
  front page showed nothing; commissioners' minutes not read.
- (2026-10-19) Brighton: KUNC (Oct 8) says the council "approved a one-year ban on data centers" on a Tuesday night (Oct 6 by weekday); it never names the instrument. Headline word, not a confirmed legal action: find the ordinance or minutes before recording a moratorium. Kiowa County Resolution 2026-4 is recorded (stated end Oct 9, 2026; check for extension).
- Global AI, Weld County (up to 1 GW, approved Sept 9) is a two-gate
  candidate; see §7.
- Six Colorado records cite news, not `.gov`. larimer.gov 403s, and
  jeffco.us is a real government domain that the `.gov` regex misses. Look
  for each city's own ordinance page.
- No state-level policy record: HB26-1030 died in committee.

#### state:CT — Connecticut
- No state-level policy record: PA 26-122 is administrative only. The
  governor has stated intentions but taken no action.

#### state:DE — Delaware
- EEI: Delmarva docket 25-0826.

#### state:FL — Florida
- (2026-11-29) `lake-county-fl-2026-06` extended six months on Tue Oct 27,
  2026 "through June 2027" (WFTV, Oct 28); no day or tally stated. Fetch the
  county's extension ordinance for the exact end date and vote.
- (2026-11-29) Indiantown: after the failed Sept vote, the council approved a
  first reading of a one-year moratorium ordinance (special meeting set for
  Nov 5; CBS12) with a second public hearing reported for Nov 19, excluding
  several planned projects (DCD). Outcome of Nov 19 not found; if adopted,
  add a new record (keep `indiantown-fl-2026-09` as failed).
- (2026-11-29) Untracked candidates seen in search, not yet fetched: DeSoto
  County one-year moratorium that exempts an 800-plus-acre project (WUSF,
  2026-07-29); North Port "moves to halt data centers" (WUSF, 2026-09-05).
- (2026-10-21) Added rate case fl-psc-duke-large-load-
  tariff-2026 (docket 20260064-EI). The Aug 17 hearing was a standing hearing
  for four intervenors before the Prehearing Officer; the evidentiary hearing
  was noticed for Aug 25-26. No order or hearing outcome found; check the FPSC
  docket for post-hearing recommendation. Still missing: TECO docket number
  (Spectrum, Sept 30: plan filed, approval 'late this year or early next
  year') and any FPL filing; FPSC search was unreachable.
- (2026-10-21) SB 484 large-load tariff dockets: Duke Energy Florida docket
  20260064-EI (filed Apr 22, 2026; tariff suspended by Order
  PSC-2026-0218-PCO-EI June 19; motion to dismiss denied July 28) was found in
  PSC PDFs by a researcher but not re-fetched by synthesis. TECO (Spectrum,
  Sept 30) and FPL docket numbers not found. Policy fl-sb484-large-load-
  tariffs-2026 may need these.
- Okaloosa County: Commissioner Paul Mixon's 12-month moratorium proposal
  has no confirmed vote. An earlier note said it failed 3-2 on Sept 15; no
  fetched source supports that. WEAR's article (weartv.com) describes the
  board choosing to regulate through conditional use instead. Confirm any
  vote from county minutes before recording `failed`.
- `hernando-county-fl-2026-06`: unverified after five passes. Search snippets
  point to Ordinance No. 2026-23 (through June 16, 2027), but every article
  403s. Use the county's own agenda and minutes system.
- EEI: FPL 20250011, Duke Energy Florida 20260064.
- Not moratoriums: Palm Beach County ("could be next"); Minneola (advanced,
  final vote unknown); Alachua and Orange counties (votes only to draft).

#### state:GA — Georgia
- (2026-12-17) Coweta County: Newnan Times-Herald "Data center moratorium extended into 2027" (paywalled; meta description: the board "extended the county's data center development moratorium into 2027") gives no vote date or end date on a fetchable page. A newsletter aggregator says Dec 1, 5-0, to Feb 2, 2027; not citable. Fetch the BOC Dec 1 minutes or the adopted resolution. **high**
- (2026-12-11) Forest Park: the Nov 16 2026 regular-session summary minutes (in the
  Dec 7 packet, CivicClerk fileId=2505, plainText=true) record Case #TA-2026-04
  approved 4-0-1; the moratorium record now says so. Still open: (a) a Policy
  record (`local_ordinance`) for TA-2026-04 once the adopted ordinance text is
  fetched (it sets residential buffers, cooling/generator/noise standards,
  by-right vs conditional use by size, a workforce housing overlay); (b) the
  date the moratorium itself ended, which the minutes do not state, before
  setting `lifted_date`. **medium**
- **medium (2026-11-04):** Governor and PSC D3/D5 results/statements added. Both D5 candidates state cost-responsibility protections; no policy difference is inferred from party. Further county-race coverage remains open.
- (2026-10-21) Effingham/OpenAI: the policy record's key
  term 'Electricity rates will not go up for residents because of this
  project' and its '$20 billion, four-building campus' phrasing were not found
  on any fetched page (openai.com 403s, Wayback refused); a Pulse2 reprint of
  OpenAI's post says rates will not rise, with different wording. Verify
  against openai.com or archive, then fix the quote. The IDA development
  agreement (July 21, IDA-Octans GA, LLC) appears only in a search summary.
  The suit's described tax abatement is 'nearly $900 million' per SELC.
- (2026-10-21) Effingham County OpenAI/Camellia community benefits: openai.com
  page returned 403; the M figure is from Pulse2 (fetched) and search
  summaries. Read the primary page via another route before changing the
  record. Prologis Coweta: ~900 MW and the B figure are not in the fetched
  Times-Herald/ANF articles.
- **The Georgia wave (high).** 14 tracked. GPB and The Current say "about
  40" municipalities. Still open: Hall County (debating 180 days, no vote
  found), Lee County (WALB 5/27,
  "consider extending"), Floyd County (probably an ordinance; others cite it
  as the model), Lowndes, Effingham, Meriwether (Feb 24, extended to Nov 21,
  2026; only an AI aggregator and a 403'd paper so far, so not citable
  yet).
  Muscogee/Columbus is an enabling overlay district, **not** a moratorium.
  The northwestgeorgianews.com roster of about 53 jurisdictions (June 2025)
  is a stale work-list.
- **2026-10-12 leads (untracked, not yet added).** Paulding County: Spectrum News 2026-08-03 says "Commissioners unanimously approved a temporary moratorium through Jan. 1, 2027", vote "last Tuesday" (likely Jul 28; confirm date from the county minutes). Camden County (6-month moratorium from May, ending soon; actionnewsjax), Newton County (extension, resolution R 040726b on newtoncountyga.gov). Each needs a primary source and vote date.
- EEI: Georgia Power 44847.
- Microsoft "ATL50" (see company:microsoft) needs the Georgia DCA DRI record
  (apps.dca.ga.gov).

#### state:HI — Hawaii
- No state-level policy record: non-binding resolutions only.

#### state:IL — Illinois
- (2026-10-26) Chicago proposed one-year moratorium is O2026-0028856,
  confirmed on Councilmatic (introduced/referred September 23). Still needed:
  ordinance PDF, size thresholds, exemptions, committee identity and later
  action. City Clerk page loaded only empty field labels. EO 2026-5 itself
  pauses nothing; do not conflate it with the proposed ordinance.
- (2026-10-26) Bloomington: WGLT reports the October 16 hearing continued
  to November 16 and says the pause expires November 16. The original
  six-month duration from May 26 computes to November 26. Find the ordinance
  to resolve that discrepancy before publishing an exact end date.
  Update 2026-11-17: WGLT's Nov 17 report now says the pause expires "at the
  end of November", and the Planning Commission unanimously recommended a
  12-month extension (recorded). The exact day is still unpublished; the
  council's extension vote is the next step.
- Prologis "Project Steel", Yorkville (see company:prologis).

#### state:IN — Indiana
- 2026-11-16 lead: **HB 1007 (2025)** large-load provisions; the IGA site is
  JavaScript and its API needs a key. Verify from the enrolled act PDF.
- (2026-10-19) Madison County: Indiana Public Radio (Aug 2026) says commissioners voted unanimously to extend the data center moratorium to a full year, but gives no vote date (2026-08-04 is the article date). Get the commissioners' minutes before adding; the original six-month June 2026 passage is also unverified.
  (2026-11-25) IPR, June 16 2026 (indianapublicradio.org/news/2026/06/madison-county-passes-data-center-moratorium/): "Madison County Commissioners voted unanimously for the moratorium, which took effect immediately." Six months; no vote date stated, so still not addable. Commissioners' minutes not found online.
- (2026-12-16) Starke County ban: WKVI (Oct 19, 2026,
  https://wkvi.com/2026/10/starke-county-commissioners-approve-ban-on-commercial-data-centers/)
  says Commissioners approved an ordinance prohibiting commercial data centers
  in unincorporated Starke County, effective after legal publication. A Policy
  candidate (`local_ordinance`); read the ordinance text (search names it
  ORD-2026-34 on starke.in.gov) and the publication date before adding.
  Noted in `starke-county-in-2025-12` summary. **medium**
- (2026-11-25) Inside Indiana Business (Dec 16 2025, Starke County article) names White County (Oct 2025) and Putnam County (Nov 2025) data center moratoriums; neither is in the dataset. Find each county's own ordinance or a dated local report before adding.
- Jasper County / Amazon "Project Rise": Fortune (2026-07-23) reports a
  "$98 million upfront and $23 million a year for a decade" community benefit
  plan, but only in a utility executive's op-ed that doesn't name the
  developer. Find the county's own ordinance (04-06-2026B amends 02-02-2026A)
  before adding. **medium**
- St. Joseph County CEA: the delivered block was removed 2026-10-08. Its
  source ties AWS's $250K community fund to AWS's Indiana investment, not to
  the $143M agreement. Look for county records of CEA payments. **low**
- Indiana ratepayer conflict (Mirror Indy, 2026-06-25: bills up ~27%, with
  data centers cited as one driver). Needs a source that pins a cost shift
  to a specific Indiana site before it can be surfaced.
- Kokomo: zoning and regulatory actions, not a moratorium.

#### site:google-little-rock-ar
- (2026-11-22) The record may blend two sites: notes put the Port campus "off Zueber Road in
  Sweet Home", while search results describe a separate ~100 MW Google site at Sweet Home /
  Harper Rd under Army Corps wetland review. Confirm from a county or Corps document before
  editing. The `source_url` (DCD) was not re-fetched (bot wall).
- (2026-11-22) Little Rock's data center ordinance (passed unanimously June 2 2026, Arkansas
  Times) is a Policy candidate (`local_ordinance`); not filed this run. The Arkansas
  Democrat-Gazette sued for the Entergy-Google contract (arkansasonline.com, Jun 18 2026); not
  fetched. arkansasadvocate.com returns 403.

#### site:meta-huntsville-al
- (2026-11-22) The info-sheet link now redirects to a Sept 2026 PDF
  (`https://datacenters.atmeta.com/wp-content/uploads/2026/09/Meta_s-Huntsville-Data-Center.pdf`)
  with newer figures, read with pdftotext this run: "$4.5M+ Direct funding to Madison
  County-area schools and nonprofits" (was $3.9M+), "three projects in Alabama that are adding
  487 megawatts of new clean and renewable energy" (was 227 MW), and a site-specific line:
  "Meta worked with Tennessee Valley Authority to plan for our energy needs and to ensure we
  are paying the full costs for the energy used by our data center, so consumers are not
  negatively impacted." Also "Meta has also worked with Huntsville Utilities to pay the full
  cost of water and wastewater service for our data center." Not shipped: probe.py cannot read
  PDFs on Linux, so the gate can't verify them. Add as new dated Claims from a macOS session.
  Site is pre-pledge (2018), so no ratepayer assessment either way.

#### site:openai-saline-mi
- (2026-11-22) Detroit News, Nov 11 2026 ("Saline Township sticks with Oracle tax break for data
  center amid protest", detroitnews.com/story/news/local/michigan/2026/11/11/...): per search
  results the board ratified the Industrial Development District and reaffirmed the 12-year
  tax break after an attorney argued the required public hearing was skipped. Paywalled (402);
  not shipped. Find a WEMU / township minutes source for the vote date and count.
- (2026-11-22) AG Nessel and groups filed Court of Appeals briefs (Aug 2026) challenging the
  MPSC's approval of DTE's contracts for the site; no decision found. Feb 20 2026 Washtenaw
  ruling denying the resident's bid to reopen the settlement (WEMU) is a candidate
  local_government/court response if not already covered.

#### site:qts-van-wert-oh
- (2026-11-21) `power_mw` 500 is sourced to a DCD article that blocks fetches; QTS's own page (q.com/data-centers/van-wert/) says it does not disclose power capacity. Verify the 500 MW figure on a fetchable page or null it in a curated pass. Groundbreaking reported only by Construction Review Online (Oct 28); a local confirmation (Van Wert Independent) would strengthen the `construction` status.

#### site:qts-salem-twp-pa
- **high (2026-11-16, held by budget):** q.com/data-centers/qts-pennsylvania/ (verified with WebFetch and probe) says: "QTS will pay for all project energy infrastructure and there will be no cost impact to existing PPL Electric customers as a result." Add claim `qts-salem-twp-pa-ratepayer-pledge` (theme energy, project_id) and flip ratepayer pledge_only → affirmed with delivery_infra met, mirroring qts-clinton-ia.

#### site:qts-eagle-mountain-ut
- **medium (2026-11-16, held by budget):** QTS statement of 2026-07-23 (q.com/news/qts-statement-on-responsible-data-center-growth-and-ratepayer-protection/): "QTS committed to covering the full cost of project-related road and traffic control infrastructure upgrades near its data center campus in the City of Eagle Mountain, Utah." Add as infrastructure claim with project_id.

#### company:oracle
- (2026-12-25) Project Jupiter: Oracle's Dec 1 offer ($592M: $540M in bill credits over 18 years, $52M in health, water and wastewater) would amend the executed CBA. No action taken; Searchlight NM (Dec 2) expected a vote the next Tuesday, and Organ Mountain News (Dec 19) reports none. Update `oracle-jupiter-epe-credit-proposal-2026` or add an amendment Policy once Oracle's own release is fetchable (oracle.com/news returns 403) or the commission votes. **medium**
- (2026-12-25) Port Washington $27M community center (Ozaukee Press, Nov 24): is there a signed donation agreement or council resolution? If so it is a `benefit_agreement` Policy candidate. **medium**

#### site:amazon-wheatfield-in
- (2026-12-25) Jasper County's development agreements with AWS (approved June 15, 2026; $98M upfront, $23M a year for 10 years, $25M for Wheatfield Township water) are a `benefit_agreement` Policy candidate. Needs the signed agreements or commissioners' minutes from jaspercountyin.gov. **high**
- (2026-12-25) Northwest Indiana Business gives June 17 for the approval; InkFreeNews gives June 15, and newsbug.info describes a later plan commission meeting to fix a June 15 procedural error. Settle from county minutes, then correct the site update dated June 17. **medium**
- (2026-12-25) Just Transition NWI says 13 buildings; DCD said nine. Check the IDEM draft permit (T 073-50413-00077). The `at_a_glance` figures "$1.2M → $420M+" and "$1.25B committed" have no source on any page fetched this run. **medium**

#### state:KS — Kansas
- **high (2026-11-04, re-checked 2026-12-07):** Governor resolved: SOS certified Dec 1 and `ks-governor-2026` is reported (Holscher, Kansas Reflector/HPPR). Emporia ballot passage is recorded in Elections (official unofficial-final 4,346–2,891); Newsweek reports the Aug 20 Lyon County District Court order stays the ordinance's legal effect pending the city's declaratory-judgment case. Add an enacted legal record only after a ruling lifts the stay.
- (2026-10-19) Saline County KS: KSN says the commission voted 4-0 "on Tuesday" for a three-year pause on data centers, nuclear and hydrogen facilities; the article has no date (likely early 2026). Needs county minutes for an event date. Not Saline County NE (recorded).
- Marysville KS: reportedly 12 months from Sept 14, one outlet so far.
  Distinct from Marysville WA.
- EEI: Evergy 25-EKME-315-TAR.

#### state:KY — Kentucky
- (2026-10-21) Anthropic/Fluidstack TX-NY towns; The Nuclear Company: No town
  named for Fluidstack's Anthropic TX/NY sites.
- (2026-10-19) Edmonson County: Ordinance EC26-18 (one-year moratorium on data centers, AI and crypto-mining facilities) text is verified, but the adoption date is blank in the copy. Get the fiscal court minutes or the clerk's adoption date before adding.
- (2026-10-19) Allen County: WBKO (2026-06-12) quotes Judge Executive Dennis Harper that a 24-month moratorium "was put in place" but names no enacting body or date. Get the fiscal court order before adding.
- Rowan County: a two-year moratorium passed unanimously at the Fiscal
  Court's August 2026 meeting (Rowan Review on rcky.us; LEX18; WTVQ, Sept 1),
  but no source states the day. Get it from the court's minutes before adding
  the record; don't infer it from the third-Tuesday meeting schedule.
- EEI: KU/LG&E 2025-00113 / 2025-00114; Kentucky Power 2024-00305.
- (2026-10-21) Lewis County: The Nuclear Company announced "Prosperity One"
  (PR Newswire, Oct 21, 2026). It is a proposed campus of up to six AP1000
  reactors, about 6.6 GW, on the Ohio River, with construction targeted for
  2028. The release names no data center, offtaker or large-load customer;
  probe.py confirms "data center" is absent. Not a site record. Watch for a
  co-located data center or a named offtaker, and for the county's
  nuclear-ready designation filing with the Kentucky Nuclear Energy
  Development Authority.

#### state:LA — Louisiana
- EEI: Entergy Louisiana U-36595.

#### state:MA — Massachusetts
- EO 658: see decision 7. Westfield (council "supports") and Northampton
  (study committee) are not moratoriums.

#### state:MD — Maryland
- (2026-12-25) Calvert County Text Amendment 26-31 would prohibit data centers in every zoning district; it still needs a planning commission recommendation (hearing continued to Dec 16) and a final commissioners' vote. A `local_ordinance` Policy candidate once voted. **medium**
- **medium (2026-11-04):** Frederick County executive comparison added; other relevant county races remain incomplete. Missing candidate statements are coverage gaps, not an absence of a policy.

- **Prince George's County: second 3-month data-center permit pause (lead, 2026-10-19).** Instagram caption dated 2026-10-17 only; county Council newsroom (Oct items) and WTOP index showed nothing, search engines blocked. Needs a pgccouncil.us or major-outlet source before appending to `prince-georges-county-md-2026-07`. **medium**
- PC72: Potomac Edison and the Exelon Maryland utilities filed large-load
  rate schedules Sept 1, 2026 (per EEI). No MD PSC case numbers located yet.

#### state:ME — Maine
- (2026-12-16) Brunswick: resolved. Nov 16, 2026 minutes record the extension carried 8-0; the packet ordinance runs 180 days from Nov 28, 2026. Record updated (duration_months 12).
- (2026-12-04) Scarborough: resolved for the moratorium. WMTW (Nov 4, 2026,
  https://www.wmtw.com/article/scarborough-town-council-bans-data-centers/74339290)
  says the council unanimously approved zoning changes prohibiting data centers
  in all zoning districts and repealed the moratorium; `lifted_date` set. The
  zoning ban itself is a Policy candidate (`local_ordinance`), not yet recorded.
- **high (2026-11-04):** Eliot certified passage but ordinance refers to seven days after adoption; check commencement before adding an in-effect moratorium. North Berwick certified a permanent ban for aggregate data-center area ≥25,000 sq ft; verify commencement. Peru remains unreviewed. Wells/Sabattus/Wiscasset added with distinct term anchors.
- (2026-10-21) Bangor: BDN's Oct 7 article says the pause
  was 'recently extended for another 180 days' with no vote date or tally.
  bangormaine.gov AgendaCenter 403s and the Oct 14 agenda PDF has no
  extractable text. Needs council minutes before recording an extension date.

#### state:MI — Michigan
- (2026-12-17) Orion Township: Lake Orion Review (Dec 9 2026) says the board adopted the original resolution "On June 15 of this year"; the record's enacted_date is 2026-06-17 (from the paper's June article). Confirm against the township's June minutes before changing. **low**
- (2026-11-19) Saginaw Township ordinance (approved Mon Nov 9, effective
  Nov 16): 40 dB at property line, 500 ft residential setback, closed-loop or
  recycled water, half-mile notice + two community meetings (Michigan Public
  Nov 10, citing MLive). Candidate `local_ordinance` Policy; fetch MLive or the
  township ordinance text first. **medium**
- (2026-11-19) Governor-elect Jocelyn Benson has called for a statewide
  moratorium pending regulations (Michigan Public Nov 10). Watch for a 2027
  executive order; relates to `michigan-state-2026-06`. **low**
- (2026-11-19) Marshall lead still open: no coverage found of the Aug 3 vote.
- (2026-10-21) Schoolcraft Township (Kalamazoo County) Ordinance 295: WOOD TV:
  township board set to review Ordinance 295, a one-year moratorium on data
  center permits/licenses/approvals (or until zoning is amended), at a Tuesday
  evening meeting; article undated, outcome unknown. Check township board
  minutes, then add a moratorium record.
- (2026-10-19) Marshall: WWMT (Aug 10) reports a 365-day moratorium; the only date is the resolution PDF label "8-3-2026", not a stated vote date. Confirm Aug 3 from council minutes, then record (enacted, 12 months).
- Zeeland Township: a new year-long moratorium passed unanimously at a
  Tuesday meeting in early September 2026 (FOX17, which has no dateline).
  It needs the meeting date from township minutes before it can be added.
- Moratorium Nation candidates: Pontiac, Saginaw, Saline, Northville,
  Taylor. Wixom: zoning action.
- Policy: HB6137 / SB1050 (would require CBAs) were introduced, not passed.
  Gov. Whitmer's "Affordable and Responsible Growth Action Plan"
  (~2026-07-20) is a framework; watch for the MPSC filing that implements it.
- EEI: Consumers U-21859, I&M U-21986, DTE U-22061.

#### state:MN — Minnesota
- (2026-12-26) St. Joseph has a one-year moratorium (KNSI, Dec 21); Rosemount and Carver are also reported to have one. None recorded: vote dates not sourced. KNSI also reports Monticello cleared a 550-acre hyperscale campus 4-1 and that MCEA is suing over the environmental review.
- (2026-11-21) `minneapolis-city-2026-05`: record cites only a homepage (datacenterbans.com) and has `enacted_date` 2026-05-21, but a Fox 9 URL is dated June 25 2026 ("data-center-development-pause-approved-city-council-june-25-2026"). Verify the adoption date against city council minutes and repoint `source_url` to a primary page. (2026-12-23) `source_url` now MPR News, Dec 17 (council unanimously approved revised rules; mayor's action pending); the May 21 vs June 25 adoption date is still unverified.
- (2026-10-19) Waite Park: KNSI (May 5) says the council "unanimously passed" a one-year moratorium; no meeting date in the article (May 4 is unverified). Needs the council agenda or minutes.
- Otter Tail Power docket 26-211: see decision 13. Its South Dakota twin is
  EL26-021 (75 MW threshold); don't reuse that number or threshold for MN.
- EEI: Minnesota Power 26-126. This docket is independently confirmed as
  Minnesota Power's, not Otter Tail's.
- Moratorium Nation: Inver Grove Heights.

#### state:MO — Missouri
- (2026-10-19) Ralls County: Muddy River News (Aug 25) reports a one-year moratorium to Sept 1, 2027; the vote date is not stated. Needs commission minutes.
- EEI: Evergy EO-2025-0154.
- Crusoe Warrenton (see company:crusoe).

#### state:NC — North Carolina
- (2026-12-21) Vance County: Civic Action Network filed a Board of Adjustment appeal (Thursday, Dec 17) of the Nov 30 final approval letter and Dec 1 zoning compliance permit for Natelli's Vance County Technology Campus, US 158 Business, arguing vesting has not begun (WIZS, Dec 18, https://wizs.com/citizens-group-files-appeal-with-vance-county-about-data-center-application/; blocks scripts). Natelli is not a tracked company; a CommunityResponse needs a tracked project. Hearing expected within 30 days. **low**
- (2026-12-17) Vance County: 30-day extension ended Dec 13; WIZS shows no story after Nov 16. Check the commissioners' December agenda/minutes for a further extension, lapse or UDO amendment. **high** (2026-12-18: WIZS local-news index and searches show no December story; Henderson Dispatch nothing newer.)
- (2026-11-19) Duke DEC rate order: WFAE/WUNC (Nov 17) report the NCUC
  approved new rates incl. data-center rates (>50 MW, "Stranded Generation
  Charge"). (2026-12-03: starw1 ViewFile 403s to curl, no Wayback snapshot,
  and Chrome renders it as an image-only PDF; needs a manual download.) Fetch
  the order document (E-7 Sub 1329 / E-2 Sub 1380 on NCUC
  eDockets), then flip `nc-ncuc-duke-settlement-2026` to approved with
  decided_date, and update tariff `duke-nc-large-load-rate-case-2025`
  (still `proposed`). **high**
- (2026-11-19) Pitt County: Nov 16 public hearing on a temporary data center
  moratorium (scheduled Oct 19, per a WITN-citing aggregator); outcome not
  found. Check WITN / county minutes. **medium**
- (2026-12-16) Cumberland County: resolved. CityView (Dec 15, 2026) says
  "Initially the moratorium was six months, ending Tuesday" and that a 7-0
  vote extended it through June 15, 2027; record updated to 12 months.
- (2026-12-16) Vance County: moratorium extension ended Dec 13, 2026. The
  Dec 7 agenda (vancecounty.org/wp-content/uploads/2026/12/MASTERFILE-1-reduced-5.pdf)
  lists "Article 5 – Text Amendment – Data Centers" (NFocus Planning); no
  report of adoption, lapse or another extension found. Check WIZS / Dec 7
  minutes. **high**
- (2026-10-21) Charlotte extension vote, Fayetteville, Cumberland, Pitt:
  Charlotte pause expires Nov 5; extension vote date (Oct 26?) is snippet-
  only. Fayetteville council approved a 120-day delay on considering a
  moratorium Apr 27 (CityView, not a pause). Cumberland County six-month
  moratorium (June 15) and Pitt County Nov 16 hearing: snippet-only.
- (2026-10-18) Charlotte extension: Oct 12 public hearing held per GovTech's
  schedule; outcome and final vote not found. WSOC says up to 9 months,
  GovTech 11 months (to Oct 11, 2027). Update `charlotte-city-2026-06` when
  the council votes. Davidson County: Oct 26 agenda item
  (`davidson-county-nc-2026-09`). Columbus County: Oct 5 hearing on a 120-day
  pause, outcome unfound; add a record once minutes or coverage report it.
- (2026-10-18) Duke large-load settlement (filed ~Oct 6, E-7 Sub 1329 /
  E-2 Sub 1380): thresholds (50 MW@80% LF or 150 MW, 75% minimum billing,
  Jan 1 2027) are in the SELC-hosted PDF but probe couldn't extract text.
  Fetch the NCUC filing and add them to `nc-ncuc-duke-settlement-2026`.
- AG Jeff Jackson's proposed ≥100 MW rate class, filed in Duke's dockets
  (ncdoj.gov, Sept 14; E-2 Sub 1406 alongside E-7 Sub 1329). Confirmed live
  2026-09-29 via ncnewsline.com / ncdoj.gov coverage — still worth its own
  RateCase once the docket page itself is fetched to pin the exact docket
  numbers and filing date.
- Moratorium Nation: Hillsborough, Durham, Apex, Boone, Canton, Wendell,
  Kings Mountain — not yet checked.
- Forsyth County: the Sept 28 item was a commissioners' briefing (work
  session), not a formal vote — co.forsyth.nc.us lists it as "Briefing,"
  and a Sept 14 WS Chronicle piece said staff would return with tax-revenue
  estimates, legal language and milestones before any formal moratorium
  vote. No post-briefing outcome coverage found as of 2026-09-29; re-check
  after the Oct 5 regular meeting.

#### state:NH — New Hampshire
- The governor has stated intentions only.

#### state:NJ — New Jersey
- NJ S731 / A796: a large-load tariff mandate for 100 MW+, passed and
  awaiting signature as of July. Watch for the utility filing that
  implements it. The NJ transparency law is a Policy candidate.

#### state:NM — New Mexico
- (2026-11-18) Grant County NM: `grant-county-nm-2026-10` added (Oct 22, 4-1, one year; Albuquerque Journal). Ordinance number not stated; search also mentions an Ordinance 4-2026 (24-month, March 2026): check against the county's ordinance list whether that is a separate action. **low**
- Doña Ana PILOT record: probe.py found neither the "$50M water fund" nor
  the "$360M" on the record's own source_url. Both may be real (Oracle blog,
  El Paso Matters), but the executed CBA (now its own record) doesn't contain
  the water fund. Re-source or trim the PILOT record. **high**
- EEI: El Paso Electric 25-00082-UT. See also site:oracle-dona-ana-nm.

#### state:NV — Nevada
- (2026-10-21) Haiku could not reach the PUCN portal for
  docket 26-06023; the seed's Procedural Order No. 1 text was previously read
  from the portal API, so no change was made.
- (2026-10-21) Callisto/Google ESA docket 26-06023: PUCN portal search (puc-
  onbase.nv.gov) needed; homepage listed no 26-06023 documents.
- `nv-microsoft-ratepayer-protection-tariff`: the October and January hearing
  dates carried over from an earlier pass couldn't be re-confirmed (DCD
  blocked the fetch; mlq.ai is AI-generated). Confirm them from the PUCN
  docket (puc-onbase.nv.gov).

#### state:NY — New York
- (2026-12-26) Buffalo (`buffalo-ny-2026-12`, proposed): did Mayor Ryan sign the two-year local law the Common Council approved Dec 22? Set `enacted` with the signing date once a source states it. **high**
- **high (2026-12-25):** Chapter amendment to S10642/A11560 (signed as Ch. 595,
  Dec 23) expected in January 2027: 36 MW threshold, pause until six months
  after the state's environmental review, 70% renewable by 2040, $1M per MW
  community fund, two hearings per host community and a binding benefits
  agreement before DEC permits, and no state sales tax breaks or NYPA
  incentives at 20 MW+. When its bill is signed, update `ny-state-2026-06` and
  `ny-responsible-data-center-development-act-2026`. Approval memo 110's text
  was not reachable; read it if published.
- Policy: A9086 is still in committee. EO 62 and S10642/A11560 are
  moratoriums, already tracked.

#### state:OH — Ohio
- (2026-11-30) Certified Nov 3 results: boe.ohio.gov (Licking, Ashtabula) and
  liveresults.boe.ohio.gov (Butler) 403 to curl and WebFetch; measures stay
  `reported`. A certified canvass reached another way would let
  trenton/pataskala/granville/conneaut move to `certified` with `certified_on`.
- **medium (2026-11-04):** Election measure coverage is selective. Monroeville advisory and further Ohio charter questions remain unreviewed; obtain primary ballot text for Pataskala/Granville before asserting commencement.
- (2026-10-18) Trenton: city charter amendment banning data centers >25 MW;
  FOX19 calls it Issue 17 on the Nov 3 ballot, but the Butler County BOE
  page wasn't reachable and an Ohio Supreme Court ruling said November
  placement wasn't required. AWS held an Oct 15 open house. No project
  record until AWS's site, size and utility are public.
- Wilmington / AWS compensation agreement: local coverage (search only,
  Journal-News 429) says the 30-year abatement's final council vote had not
  happened by Sept 2026 and the offer changed to $10M. The record says
  in_effect with $1.5M. Check council minutes; correct status/terms. **high**
  (2026-11-13) Search still shows no final abatement vote; a federal judge
  ordered the city to redo the ordinances (WCPO), council re-passed them as
  emergency ordinances (FOX19 Aug 20) and a resident sued (WCPO). Not
  fetched this run; next pass should read those three and the council agenda.
  (2026-11-15) WYSO (Jul 14 federal order) and FOX19 (Sep 4 Brooks suit) read
  and added as `lawsuit` updates on aws-wilmington-oh. The abatement's final
  vote and the $10M figure are still unread; the policy record is unchanged.
- Ashville / EdgeConneX (proposed): the Aug 7 Supreme Court order is
  confirmed and already in the record. (2026-11-13) Search coverage (Axios
  Columbus, NBC4) reports ~82% voted Nov 3 to reverse Resolution 06-2026, but
  the Pickaway BOE results (boe.ohio.gov/pickaway, liveresults) 403 to both
  curl and WebFetch. Once a result page is readable: add an Elections measure
  and move the policy to `failed` with the vote. **medium**
  (2026-11-15) Search still shows only unofficial counts (1,469 no / 331 yes)
  via trackers; no local outlet page with the count was readable. Wait for
  the Nov 30 certified-results follow-up.
- Moratorium Nation candidates (30+): Findlay, Avon, Massillon, Maumee, Kent, Ravenna, Tallmadge, Tiffin,
  Vermilion, Norton, Cincinnati.
- EEI: FirstEnergy 26-0697-EL-ATA, Duke Ohio 26-0755-EL-ATA, AES Ohio
  25-0958-EL-AIR.

#### state:OK — Oklahoma
- (2026-12-01) OCC Data Center Customer Ratepayer Protection Act page lists notices of intent incl. 'Google, LLC - Tulsa County - October 15, 2026' (oklahoma.gov/occ/.../data-center-customer-ratepayer-protection-act.html). Possibly Sand Springs/Project Spring or a new site; identify before linking. OG&E large-load tariff cause number still unstated on any fetched page.
- (2026-10-19) Shawnee: News 9 (Aug 19) says the commission approved a moratorium through the end of 2027, effective immediately, without a meeting date or vote. Aug 17 is unconfirmed. Needs city minutes. Luther is recorded.
- EEI: PSO PUD2025-000075, OG&E PUD2026-000046.
- (2026-11-30) PSO rate case PUD2025-000075 is decided: OKCFox (Nov 6, upd. Nov 19)
  says the OCC "approved the decision Thursday, Nov. 5, in a 2-1 vote" and links
  "OCC Order No. 761871 in case PUD2025-000075"; GCN (Nov 16) says the order
  "also creates a new large-load tariff aimed at data centers" and that the OCC
  "meets again on January 12 to take up OG&E’s large-load tariff, a separate
  case." Not tracked as a rate case or tariff yet: read the order on
  imaging.occ.ok.gov, then add both. OG&E cause number still unverified.

#### state:OR — Oregon
- Portland and Eugene NDA bans: Policy candidates (principle "no secret
  deals"). The Eugene project denial is a site fight.

#### state:PA — Pennsylvania
- **high (2026-12-26)** Kline Township consent order (Dec 4, 2026, files.dep.state.pa.us NERO DataCenters/AmazonDCKlineTwp): signed by Amazon under EO 2026-05, with clean-energy, water, air-monitoring, 50-job and cost-causation terms. Curated decision: is paragraph 4.f enough to move the site's ratepayer status to `affirmed`, and should the order be its own Policy record? Reported PILOT with Kline Township (total about $15.5M) and a Hazleton Area School District deal are not sourced to a document.
- (2026-12-26) Homer City: two appeals of the gas plant's DEP air plan approval are reported pending at the Environmental Hearing Board (2025-135-L environmental groups, 2025-136-L young residents); the EHB docket was not read. DCD says AWS committed to a community benefits agreement; watch for a signed one.
- (2026-12-17) Partial pass, unit not marked: HB 2198 unchanged on palegis.us (Senate Finance since June 26, 2026; captured_at bumped). Untracked local moratoriums surfaced by search, none yet on a fetched first-party page: Muncy Township (Lycoming; 9-month, Williamsport Sun-Gazette May 2026, 403 to scripts), Watson Township (Lycoming; 180 days, July 16 2026), Warminster (Bucks; six-month moratorium plus curative-amendment process). Only aggregator (citizenportal) pages found for Watson and Warminster; fetch township minutes or a local paper before adding. Conewago, Gregg, Springhill, projects and PUC dockets not re-checked. **medium**
- (2026-12-11) Partial pass, unit not marked: Springhill Township's Sept 17 2026
  ordinance votes still have no report or posted minutes (Herald-Standard search).
  Conewago (ends Jan 3 2027) and Gregg (180 days from Aug 20) not re-checked.

- (2026-12-07) West Vincent Ordinance 227-2026 resolved: June 15, 2026 minutes record unanimous adoption; record set `in_effect`. Swatara/Corscale CBA left `proposed` (the township release makes it subject to final land-development approvals); check for those approvals. The PA unit's other records (Springhill Sept 17 ordinances, Conewago, Gregg, the six projects, PUC dockets) were not re-checked this run.
- **Philadelphia 'No Data Centers in Philly' campaign** calls for a council moratorium (WHYY, article ~2026-09-13; rally the Monday after). No tracked Philadelphia project to attach a response to and no council bill found; held as a lead. Source: https://whyy.org/articles/data-center-protest-philadelphia/ **low**
- (2026-12-25) Upper Burrell Township (Westmoreland): supervisors unanimously adopted a data center zoning ordinance on Thursday, Oct 22, 2026 (WESA, https://www.wesanews.org/development-transportation/2026-10-22/upper-burrell-township-puts-limits-on-data-centers-with-new-ordinance; also WPXI): 1,000 ft from homes, 75/65 dB limits, closed-loop cooling, own power source, a community benefit agreement. A `local_ordinance` Policy candidate; needs the ordinance text and number. WESA also says a six-month pause was to expire Nov 2, following Resolution 6-2026 (curative amendment, May 6 minutes). **high**
- (2026-12-25) Center Township (Butler County): supervisors voted unanimously June 10, 2026 for a curative amendment that "halts any data center or power generation plant system development for the next 180 days" (Butler Eagle, https://www.butlereagle.com/20260611/center-township-places-moratorium-on-data-center-development/). No later ordinance or lapse found. Decide whether it is a moratorium or, like Hazle, a policy; needs the June 10 and December minutes. **medium**
- (2026-12-25) Conewago Township: moratorium still ends Jan 3, 2027; search found no December extension or ordinance vote. PA unit not otherwise reviewed.
- Springhill Township: the board approved a resolution on Sept 3, 2026
  barring data-center and power-plant applications until its next meeting
  (recorded as `springhill-township-pa-2026-09`) and tabled two ordinances
  to a Sept 17 vote. The Sept 17 outcome is not found; an earlier note that
  permanent zoning was adopted Sept 19 is unsupported. Check township
  minutes, then add a Policy (`local_ordinance`) if adopted.
  West Hempfield and Clinton Twp are zoning actions or denials.
- King of Prussia (Upper Merion) denied MLP Ventures' five buildings. That
  is a single project's permit fate, so watch for an actual ordinance. The
  Allentown "Bill 20" setbacks are a zoning ordinance, not a moratorium.

#### state:RI — Rhode Island
- No state-level policy record: incentive bills died in committee.

#### state:SC — South Carolina
- **medium (2026-11-05):** `sc-act41-h3309-2025` removed: the cited Act 41
  lacks the stored data-center definition, special contracts and incremental
  cost-recovery provisions. Restore only if a correct enacted source supports
  those specific claims; energy-efficiency passages are insufficient.
- Jasper County, first reading. `chesterfield-county-sc-2026-05` has a
  disputed enacted date: its primary source says early May and a later Go
  Laurens roundup says June. Check the council minutes and drop the note.
- EEI: Duke 2025-172-E / 2025-154-E; generic docket 2026-138-E.

#### state:TN — Tennessee
- (2026-12-26) Johnson City: WJHL says its data center moratorium was extended in May to Dec 3, 2026; not in the seed. Find whether it lapsed or was replaced.
- (2026-11-30) Crossville (no record yet): UCNow reports first reading Jul 14
  and second reading Jul 28 (theucnow.com/2026/07/28/crossville-council-halts-development-of-new-data-centers/),
  third reading set for the August meeting. Search snippets attribute an Aug 12
  third-and-final-reading report to 102.5 WOW Country, but that URL
  (1025wowcountry.com/?p=38497) now 404s. Need city minutes or a live report
  with the final-reading date and ordinance number before adding an `enacted` record.
- (2026-12-01) Crossville: UCNow (Jul 28) confirms second reading of a 24-month moratorium on new data centers, third reading at the August meeting. The Aug 12 final-reading report (1025wowcountry.com/?p=38497) now 404s. Need the final-reading date and ordinance number (city minutes) before adding an enacted record.
- (2026-12-15) Shelby County: WREG (Dec 15, via Yahoo; wreg.com 403s scripts) reports the commission voted 9-3 on Monday (Dec 14) and the ordinance moves to third reading; added `shelby-county-tn-2026-12` as `proposed`. Third-reading date not stated. Flip to `enacted` only with the final-reading date and vote (commission minutes or press).
- (2026-10-28) Shelby County Commission passed an unincorporated-area moratorium on first reading Oct 12, 5-4 with four abstentions (Memphis Flyer, memphisflyer.com/shelby-county-commission-data-center-ordinance-passes-first-reading/). Search results say second reading deferred to November (WREG, blocked). Record only from commission minutes. Memphis Ord 18 signature still unreported.
- (2026-10-21) Shelby County (TN) commission: a Govly
  meeting summary (app.govly.com/public/meetings/99828) says the committee
  sent a proposed unincorporated-county data center moratorium forward without
  a recommendation (title Oct 7, metadata Oct 6). No full-commission vote
  found; needs commission minutes. Millington TN: two searches found no
  moratorium. Memphis: the mayor's signature and effective date for Ordinance
  18, and its ordinance number, are not in WREG's report; check City Clerk
  records. Added memphis-tn-mayor-eo-data-center-review-2026-10 (a study, not
  a pause).
- (2026-10-21) Shelby County Commission: WREG: Commission 'expected to
  continue discussions' on a possible moratorium; headline mentions a 12-month
  pause. No reading or vote found. Millington TN: nothing found.
- (2026-10-19) Gallatin: WSMV (Jul 29) says commissioners approved a 60-day pause on new data center applications, "not the full moratorium" proposed earlier; no vote date. Needs minutes before recording.
- (2026-10-18) Memphis council vote on `memphis-city-2026-10` set for Oct 20;
  WREG reportedly said it wasn't taken up. Record the outcome.
- (2026-10-19) Gallatin city: WSMV (2026-07-29) says commissioners "have approved a 60-day pause on new data center applications" but gives no vote date, and other outlets report a 12-month proposal advancing; reconcile from city minutes before adding a record.
- Gallatin: a six-month moratorium passed first reading, shortened to six
  months by a mayoral tie-break. The second-reading outcome is unconfirmed.

#### state:TX — Texas
- (2026-12-02) `microsoft-pecos-tx`: Bloomberg Government (Oct 30, 2026,
  paywalled, https://news.bgov.com/artificial-intelligence/chevron-keeps-microsoft-data-center-timeline-despite-texas-pause)
  says Chevron expects to power the Pecos site on schedule despite the permit
  pause. Public Citizen's TCEQ permit summary links a Reeves County air-permit
  record (project 415478); read the TCEQ record before noting permit status.
- (2026-10-26) AG's October 15 release confirms water-reporting letters to
  156 developments. No published TWDB October 14 enforcement outcome found;
  the letters establish neither violations by all recipients nor penalties.
- (2026-10-21) Fluidstack/TeraWulf: TeraWulf's July 6,
  2026 release says a Fluidstack-led group bought TeraWulf's 50.1% JV stake in
  a 168 MW campus in Abernathy, Texas, and will lead it; the release does not
  link it to Anthropic. TeraWulf also has a 20-year Anthropic lease at
  Hawesville, Kentucky. Anthropic/Fluidstack's Nov 12, 2025 post says only
  'New York and Texas'. No NY site confirmed. Do not attribute Abernathy to
  Anthropic without a source.
- (2026-10-21) TCEQ permitting after the Sept 21 directive: Seed now carries
  the Oct 19 TCEQ letter (Inside Climate News, WebFetch-read, probe-blocked).
  Still to fetch: Public Citizen/FracTracker analysis and TCEQ's own response;
  ERCOT audit expected mid-December 2026 (Bracewell, secondary).

- **Hill County TX / Project Aquila:** moratorium (3-2, 2026-05-12) and rescission (2026-06-04) shipped as `hill-county-tx-2026-05`. The old `hill-county-tx-2024-04` ("permanent", datacenterbans.com homepage) was removed: neither KWTX article mentions any 2024 moratorium. Project Aquila (RCM Hill, 1,235 MW, 800+ acres) has no project record: needs a developer or county source, KWTX only so far. **medium**
- El Paso / Meta CBA: council directed staff (2026-06-23) to draft one in 45
  days. No draft or signed agreement found as of 2026-10-08. Add when terms
  exist. **low**
- EEI: El Paso Electric 57568 / 56903 / 59611, SWEPCO 58796, TNMP 58964.
- Dallas (early stage), plus Lubbock and Jefferson County resolutions: not
  moratoriums.

#### state:VA — Virginia
- 2026-11-16 leads (not shipped): **HB 323** (Ch. 591, data center waste
  heat study by the Department of Energy) needs a US topic that fits before
  it can ship; **SB 619** (high-load certificate, LIS "Failed") needs the
  decision point (floor vote) confirmed. LIS bill pages are JavaScript; the
  LIS data service had the text.
- (2026-10-21) qts-manassas-va: QTS moved its site to q.com and the PWDG page
  (old source_url) is gone; the record now cites the Manassas campus page,
  which doesn't mention the Prince William Digital Gateway. Source the PWDG
  rezoning/litigation sentences in the notes to court or county pages.
- (2026-10-21) Spotsylvania 'Crossroads Technology
  Campus': WJLA (Sept 21, updated Sept 28) says the planning commission voted
  4-2 to recommend approval and the Board of Supervisors hearing is next;
  attorney claims $8B and $30M+/yr tax revenue; applicant RCK Digital
  Crossroads LLC (Kettler) per county filings; AWS named as applicant by the
  reporter only. No tracked project record exists. Not added: Amazon's role
  has no named or first-party statement, no MW, acreage conflict (555 vs 633
  acres), and the vote date is unstated. Re-check for the Board vote, then add
  as a project.
- (2026-11-22) Spotsylvania: the Board of Supervisors "voted 4-3 to advance the special use
  permit for the Crossroads Technology Campus" on Tuesday Nov 17 2026 (WJLA, published Nov 17:
  https://wjla.com/news/local/spotsylvania-county-board-approves-550-acre-data-center-site-despite-fierce-opposition).
  That article names no operator, so the Amazon-site rule below still holds. Add as a
  project once Amazon or the county names AWS; the vote is then a local_government response.
- (2026-10-21) Spotsylvania County: Crossroads Technology Campus (Kettler):
  Not added as a site. WJLA (published Sept 21, updated Sept 28, 2026):
  Planning Commission voted 4-2 to recommend a special-use permit and 4-2 that
  it is in accordance with the comprehensive plan; the article says the permit
  is for Amazon Web Services and the developer's attorney (Charles Payne,
  Kettler) says the project 'includes a cloud operator, Amazon'. County
  filings reviewed by the researcher name RCK Digital Crossroads LLC as
  applicant and no tenant; no first-party Amazon statement found. Campus ~555
  acres (633 in earlier filings), est. B and M+ annual county tax per the
  developer's attorney (stated, unverified), three substations, power early
  2030s. Next: Board of Supervisors hearing and vote, date unannounced. Add as
  an Amazon site only once Amazon or the county names AWS.

- **Spotsylvania Board of Supervisors 4-2 resolution (2026-08-11)** supporting a statewide moratorium (WJLA, https://wjla.com/news/local/spotsylvania-county-backs-call-for-statewide-moratorium-on-data-centers-abigail-spanberger-ai-energy-use-zoning-decisions). Advocacy resolution to the governor, no schema fit (not a moratorium, no tracked project). **low**
- **Prince William Dulles South Innovation Center rezoning declined (~2026-07-07; E&E News, vote count not reported).** No project record exists; event date is inferred from "Late Tuesday" in a 07-08 article, confirm on the dateline before adding. The Digital Gateway ending is already on `qts-manassas-va` (2026-07-02). **medium**
- (2026-10-18) Loudoun: Board resolution scheduled Oct 20 to pause its own
  legislative action on data center and substation applications for up to a
  year (county news flash, Sept 17/24). A pause on the Board's own docket, not
  a moratorium. Update `loudoun-county-va-2026-09` after the vote.
- EEI: APCO PUR-2025-00057.
- Prince William, Christiansburg and Henry County: zoning actions.
- A statewide moratorium call (the Sturtevant and Lucas letters) is not a
  bill. Re-add only if a bill or an executive order appears.

#### state:WA — Washington
- (2026-10-18) Pierce County: emergency ordinance (6-1, Aug 25) pausing
  data centers >10 MW; Oct 20 hearing. County pages 403'd and snippets
  disagree on the number (2026-577 vs O2026-557). Add once a county page
  confirms.
- Port Angeles only voted to draft. The Marysville record omits "Ordinance
  3381" because the number traces only to an AI aggregator. Add it if a city
  page confirms it.

#### state:WI — Wisconsin
- (2026-10-21) Port Washington TID referendum court ruling; Florence County:
  Port Washington: oral ruling reportedly set Oct 19 on the ballot initiative,
  outcome not found; not a moratorium. Florence County zoning agenda item
  'Moratorium for Data Centers' (Aug 5): outcome not found.
- (2026-10-18) Mount Pleasant Village Board vote on Microsoft's amended
  seven-building site plan expected "later this month" (WPR); no date.
- EEI: Xcel 4220-TE-119, MGE 3270-TE-124, WPL 6680-TE-119.

#### state:WV — West Virginia
- (2026-10-21) Nscale lost Microsoft deal (DCK Oct 19): Possible impact on the
  tracked Nscale Monarch (Mason County WV) site; article body unreadable.
  Follow up.
- Appalachian Power / Google large-load settlement (WVPB, Jan 2025: 100 MW
  minimum, 12-yr term, 80% take). Find the PSC case number and outcome.
  Pairs with `google-putnam-county-wv`. Also EEI docket 24-0611-E-T-PW.

### Companies

#### company:sb-energy
- (2026-12-22) New site for a tracked company: SB Energy's communities page (https://sbenergy.com/communities/) says it "is building a 1+ GW data center in the county" (Milam County, TX, where it energized 900 MW of generation in 2024). Not yet a Project record; build one per REFRESH.md > New Project Checklist from a dated first-party or local source (announcement date, site, offtaker). **medium**

#### site:microsoft-woodward-ia
- (2026-12-22) Woodward (Dallas County) Microsoft site: no council vote on a development agreement or site plan found for Nov–Dec 2026. DCD headline "Microsoft buys 616 acres for $95.5m in Dallas County, Iowa" (403 to fetch) may give a price and acreage; Construction Review Online says the council backed rezoning (unverified). Fetch Woodward City Council agendas/minutes. **medium**

#### site:oracle-port-washington-wi
- (2026-12-22) Port Washington: two Oracle press releases are not yet cited and return 403 to scripted fetches: Sept 17 2026 campaign "highlighting commitments to Wisconsin" (https://www.oracle.com/news/announcement/oracle-and-vantage-launch-campaign-highlighting-commitments-to-wisconsin-2026-09-17/) and Aug 11 2026 Light Station restoration contribution (https://www.oracle.com/news/announcement/vantage-data-centers-oracle-and-openai-announce-contribution-for-restoration-work-2026-08-11/). Also reported: arrests at an early-December Common Council meeting (search summary only, not yet sourced). **medium**

#### company:amazon
- (2026-12-06) Built Together reactions: AP (Inquirer, Oct 2) quotes no outside critic; Tom's Hardware "critics push back" body unreadable via fetch; GeekWire 403. aboutamazon.com/impact/built-together names no communities yet. Still no citable named reaction or first site-level grant.
- (2026-11-09) Site leads not added: Stafford County VA (Baxtel only), Spotsylvania (Cosner campus) and Hood County TX (conflicting reports).
- **medium (2026-11-04 source audit):** Recheck `aws-new-carlisle-in-community-fund`, `aws-new-carlisle-in-state-gdp`. The live source probe did not match the stored excerpt; this needs source review, not automatic rewriting. See [election refresh audit](notes/specs/ELECTION_2026.md#source-audit).
- Butler County / Trenton OH ($5B, 18 buildings): the annexation petition
  was withdrawn, and the 25 MW citizen measure is on the Nov 3 ballot
  (ledger follow-up on state:OH). No Amazon confirmation yet.
- Built Together (announced 2026-10-02, $1B/5yr company-wide community plan):
  too fresh for named-critic or local-government reaction coverage at capture
  time. Re-check in a week or two for NGO/resident/elected-official reactions
  (positive, mixed, or skeptical) to add as CommunityResponses; also watch
  for the first site-specific grant or training-center announcement under
  the program, which could become a project-tied Claim or a `delivered`
  assessment once independent reporting exists.

#### company:anthropic
- (2026-12-20) Sydney: Macquarie Technology announced Dec 15, 2026 that Anthropic signed a 15-year lease as sole tenant of the 55 MW IC3 SuperWest building, Macquarie Park (W.Media, https://w.media/anthropic-signs-15-year-lease-for-all-of-macquaries-ic3-superwest-data-centre/; not fetched this run). Candidate country:AU international record; needs Macquarie's ASX release as first-party source.
- Anthropic + Fluidstack ($50B, TX and NY): neither primary source names a
  town. Once one does, the site and Dario Amodei's quote on the Fluidstack
  blog ("meaningful economic impact in the communities where we operate")
  become addable together. Don't guess from third-party candidates
  (TeraWulf Abernathy, Cipher, Lake Mariner).
- Riot Platforms Rockdale TX ($9.1B lease): every source still says
  "reportedly", and Riot's 10-Q names only "a leading frontier AI lab".
- Honest permanent gaps: community_grants, education.

#### company:coreweave
- CoreWeave Cedar Creek / Bastrop County TX (EdgeConneX AUS02, first named
  Mar–May 2026): a real site that isn't tracked. 2026-09-27: DCD's own
  article on it (datacenterdynamics.com) 403'd this run; still not
  citable, still not tracked.
- CoreWeave / Prime Data Centers, Elk Grove Village IL: the $850M bond,
  15-year CoreWeave lease and ~$2.2B contracted-revenue figures are
  confirmed by a Bloomberg-sourced GuruFocus wire story (2026-06-01, mirrored
  on tradingview.com; Bloomberg's own page 403'd) — still not a first-party
  CoreWeave/Prime source, so not yet promoted to a tracked Project. Needs a
  primary source (SEC filing, company statement) before adding.

#### company:crusoe
- (2026-11-09; Childress resolved 2026-12-03, record cites Crusoe's Jul 15 release) Jayton TX ($4.8B, Kent County) appears only on Baxtel; the TDLR record for Jayton names Spur DC Owner 1 LLC, not Crusoe. Need a Crusoe or county source.
- `crusoe-warrenton-mo` added 2026-09-29 (announced, tax-abatement source
  only). Crusoe's own community page (crusoe.ai/about/communities/warrenton)
  404s — find its live equivalent and add a first-party Claim; also confirm
  site acreage and a total investment figure (only a per-phase $8.3B
  equipment-cost figure was found).
- (2026-12-03) Second Abilene TX campus (Microsoft, 900 MW) added as
  `crusoe-abilene-microsoft-tx` from Crusoe's Mar 27 2026 release. Bloomberg
  (Mar 27) frames it as capacity Oracle/OpenAI walked away from; not cited.
- `crusoe-cheyenne-wy`: decided 2026-10-19. The Crusoe record is `withdrawn`
  (Crusoe left Project Jade, per its own Wyoming Tribune Eagle source), and
  Google's campus is a separate record, `google-cheyenne-tembo-wy`. The tied
  claim and responses stay on the Crusoe record as history.

#### company:google
- **medium (2026-11-07):** Original announcement dates remain unresolved for
  Prince William County; Van Buren's historical ratepayer-evidence source
  remains blocked. See [refresh coverage](notes/refresh/2026-11-07/README.md).
- Google as a "possible customer" of MidAmerican's Salix IA site: no deal,
  and annexation litigation is ongoing. Too early.
- (2026-11-23) datacenters.google lists Prince William County VA as an
  operating location and Pryor/Tulsa/Muskogee etc.; Prince William has no
  project record. Needs a sourced announcement date before adding.
- (2026-11-23) Google announced a $15B Malaysia expansion (Nov 4, DCD) for
  2027-28 (Elmina, new Selangor and Negeri Sembilan campuses); an
  international lead for country:MY, not a US record.

#### company:meta
- **medium (2026-11-07):** Singapore's current opening status remains
  unconfirmed. Keep its last dated company-evidenced phase explicit.
  New Albany is now tracked; its historical operating-site record does not
  automatically qualify for a post-pledge site assessment.
- "Future Is for Everyone Fund" ($1B): company-wide, no site to attach.
- Honest gap: tax_revenue. Meta executives don't quote tax figures.

#### site:meta-los-lunas-nm
- (2026-11-23) Expansion: KOB (undated) says Los Lunas Village Council
  approved a partnership with tax incentives requiring Meta to invest $350M
  by year 10, and Meta bought nearly 500 adjacent acres. Needs a dated
  source (Albuquerque Business First, 2026-03-17 link) before recording.

#### company:microsoft
- (2026-11-09) Site leads not added: Lowell Township MI (WOOD TV page gives no absolute date; Microsoft asked the developer to pause) and a proposed 490-acre Mecklenburg County VA campus (unverified).
- **medium (2026-11-07):** Silver Springs has a company construction update
  but no verified original announcement year; retain the sourced lead in
  the roster ledger rather than substituting the construction year.
- "ATL50", 5235 Stonewall Tell Rd, Union City GA: a GA DCA DRI application
  filed Sept 17 2026 (88 ac, two 3-story buildings, launch 2032). It sits
  next to the tracked `microsoft-union-city-ga` (4810 Stonewall Tell Rd) and
  is probably a second campus. Confirm it from the DRI record.
- IREN / Microsoft Childress TX "Horizon 1" ($9.7B contract, Nov 2025):
  not tracked.
- The "Responsible datacenter development in the state of Texas" letter to
  Gov. Abbott (local.microsoft.com PDF, Aug 2026) is an image-only scan.
  It needs OCR before it can be quoted; possibly relevant to
  `microsoft-pecos-tx` and `microsoft-castroville-tx`.
- The Northern Virginia community page's five region-wide commitments are a
  candidate company claim.

#### company:openai
- openai.com 403s to scripts. The Stargate Community tax language, the
  Abilene announcement and the Effingham County GA post all need a
  browser read for verbatim quotes. Effingham is likely `affirmed` material.
- Honest gap: tax_revenue.
- **high (2026-11-15):** OpenAI published "Setting a new standard for responsible
  AI infrastructure" on Nov 5 2026 (openai.com/index/setting-new-standard-responsible-ai-infrastructure,
  in its RSS feed): a National Community Compact for future owned-and-operated
  campuses plus a Compute Campus Policy Blueprint. Reports (Channel Insider,
  Nov 6) paraphrase it as covering full electricity and incremental
  infrastructure costs, a water plan per campus, no NDAs with public officials,
  a local compact per campus and annual public reporting. No outlet read this
  run quotes it verbatim; openai.com and web.archive.org (snapshot
  20261111022221) both block this environment. Needs a browser read, then
  company-level Claims (energy, water, engagement) and likely a
  `company_plan` Policy beside openai-company-plan-stargate-community-2026.
  (2026-12-24) Partly resolved: WebFetch read the page (Nov 5 2026); added
  Claims `openai-community-compact-energy-full-cost-2026` and
  `openai-community-compact-local-compact-2026`. Still open: the water-plan,
  NDA and financial-assurance sentences (too long for the fetch tool to quote
  whole; need a browser read) and the `company_plan` Policy (curated).

#### company:prologis
- (2026-11-22) Project Steel is already tracked as `prologis-yorkville-il`; the "never tracked"
  lead below is stale. Project Mila (Trenton OH) added as `prologis-trenton-oh`. Elections record
  `trenton-oh-issue17-2026` still says the threshold needs the charter text; WCPO (Nov 16) states
  25 MW. prologis.com returns 403 to fetches.
- (2026-11-09) Yorkville IL 'Project Steel' (550 acres, 16 buildings): WSPY's page does not name Prologis; Baxtel reports council approval 2026-03-24 and a May 2026 lawsuit. Needs a city or Prologis source. Allen Township PA: Lehigh Valley Public Media returned 403.
- **medium (2026-11-04 source audit):** Recheck `prologis-coweta-engagement-witt-codes-2025`, `prologis-coweta-engagement-witt-execute-2025`, `prologis-coweta-infrastructure-mason-lines-2025`. The live source probe did not match the stored excerpt; this needs source review, not automatic rewriting. See [election refresh audit](notes/specs/ELECTION_2026.md#source-audit).
- "Project Steel", Yorkville IL (540 ac, 24 buildings, $40M development
  agreement approved Mar 24 2026, first phase summer 2027): never tracked.
- "Responsible Data Center Development Commitments" (Aug 10 2026):
  company-wide. Not fetched yet.

#### company:qts
- (2026-12-26) q.com "How QTS Data Centers Affect the Grid" (Nov 30) has QTS's energy VP on "why those costs are borne by QTS, not ratepayers". Read the full piece before adding a company-level claim.
- (2026-12-26) qts-bessemer-al: search results say the neighbors' rezoning lawsuit was dismissed June 22, 2026; needs a citable local report.
- (2026-12-04) qts-fayetteville-ga: Baxtel (aggregator, not citable) says the Fayetteville
  GA council took up a QTS Eastwood development agreement Oct 1, 2026 with ~9 acres
  for a fire station. Confirm on The Citizen or city minutes; q.com page 403s.
- **high (2026-11-16 daily refresh): first-paint budget blocks every new claim.** `test_payload_sizes_under_budget` caps companies.json + claims.json at 256 KB; main sat 183 bytes under it, so the run's three verified claims below were held back. Owner decision: raise the cap (claims.json is already deferred off first paint on most landings) or trim. Once unblocked, apply the held claims filed under site:qts-salem-twp-pa, site:qts-eagle-mountain-ut and company:oracle.
- (2026-11-09) q.com/data-centers lists 24 campuses not in the seed (Ashburn 1-3 and Moran, Atlanta 1, Chicago, Colorado Springs, Fort Worth, Hillsboro 1-3, Irving, Miami, Piscataway, Sacramento, San Antonio, Santa Clara, Suwanee 1; in development: Augusta GA, Bessemer AL, Howard County TX, New Albany 1-2 OH, Phoenix 2-4 AZ). Not added: the page gives no announcement year, which Project requires, and calls none of them operational. Source each year before adding.
- **medium (2026-11-07):** The full 49-location roster is inventoried in the
  [roster ledger](notes/refresh/2026-11-07/roster-dispositions.json). Resolve
  original announcement dates and current phases for held locations before
  turning each listing into a project record.
- The $250M Texas water pledge (Aug 31) and $1B Global Water Stewardship
  Pledge (Sept 9) are company- or state-wide, with no site to attach.
- Prince William Digital Gateway cancellation: see decision 5.

#### company:wonder-valley
- (2026-11-19) BEAR referendum lawsuit (1st District Court, filed June 3,
  2026): outcome not found; MIDA said July 29 it had paused action. Check the
  court ruling and MIDA board agendas. **medium**
- Honest gaps: community_grants, education.

### Sites

#### site:google-sand-springs-ok
- (2026-11-30) Unread: a separate rezoning lawsuit by Protect Sand Springs
  Alliance, and Land Legacy's late-March 2026 Osage County suit (KRMG
  2026-03-26) say the land was never eligible for development. Tulsa Flyer
  2026-04-03 covers a recall demand. Status stays `announced` (developer says
  construction begins in 2027). Read these and add CommunityResponses with
  their filing dates.
- (2026-12-01) Osage Mineral Council review outcome (OK Energy Today, Feb 2026, not fetched); the Feb 3 council rezoning vote and the city's PILOT / incentive agreement text are not yet on a fetched page.
- (2026-10-19 validation) Rezoning is in Osage County per Public Radio Tulsa; notes say Tulsa/Creek
  border. → Fix location text.

#### site:google-new-florence-mo
- (2026-11-17) `serving_utility` still null. Ameren's own page
  (https://www.ameren.com/resource-center/google, JS-rendered, not
  probe-verifiable) says "The new data center in New Florence will be subject
  to Ameren Missouri's Powering Missouri Growth Plan." That implies Ameren
  Missouri serves it but does not say "served by"; find a statement that does
  before setting the field. Search found no 2026 groundbreaking, lawsuit or
  zoning action for this site after the June 8 tax-incentive vote. **low**

#### International records held for an operator company (2026-10-19)
- Verified but unshipped, because `Project.company_slug` needs a registered
  operator: Mayo Data Hub Killala (IE), Campus IA Fouju (FR; MGX / Bpifrance
  / Mistral / NVIDIA), Inzai Chiba (JP; Colt DCS Japan), and, with no
  operator named at all, Abbots Langley (GB) and Muan Oryong (KR). Each
  comes with its responses. Add the operator (owner rule: international
  operators become companies), then ship. Research is in
  `notes/specs/international/wave2/`. **medium**

#### Claims and responses held after the 2026-10-19 link check
- Resolved 2026-10-19 (reval pass): QTS Dane County claims and
  `aws-water-positive-2030` repointed and re-quoted; `resp-google-lima-epa-hearing-negative`
  re-sourced to WDTN. Still open on Lima: WDTN calls the applicant "an unnamed
  company" (Project BOSC; reported as Bistrozzi LLC), so the Google attribution
  on project `google-lima-oh` is unconfirmed. PFAS/VOC and "health" wording
  were cut because no fetched page has them. **medium**
- Removed 2026-10-19 (reval pass), no supporting page found after a targeted
  search: `resp-meta-prineville-positive` (Crook County press-release URL
  redirects to the county homepage; nothing equivalent found), moratorium
  `boise-id-2026-05` (homepage-only citation; two searches found no Boise
  action). The AWS Pennsylvania and xAI/Tom's Hardware links were replaced,
  not removed. Re-add Boise only with the city's ordinance.
- Figures on `google-mesa-az`, `ms-quincy-wa`, `ms-goodyear-az` that no
  fetched source states (Mesa 187 ac / 400 MW / 2019 year; Quincy 270 ac and
  the "flagship" framing; Goodyear 300 ac / 480 MW) were left in place but
  are unverified; Mesa investment was corrected to the $600M groundbreaking
  figure and Quincy/Goodyear investment and jobs were nulled. Find Mesa's
  2019 council agenda (DCD reports $1bn, 187 ac) and Microsoft's own Quincy/
  Goodyear figures. **medium**
- Meta info-sheet claims (Prineville, Newton, Richland, Huntsville) now cite
  Wayback copies of the 2024-25 sheets; the current sheets differ ($2B+
  Georgia, $5.6M+ Newton schools, $5.7M+ Prineville, $4.5M+ Huntsville, 220 MW
  Oregon). Re-capture current figures as new dated claims, don't overwrite.
  **medium**
- `aws-infrastructure-pa-2024`: the announcement was June 9, 2025 (PA Governor
  release), not 2024; the id keeps "2024". The quote is now David Zapolsky's.
- Georgia PSC rule decision date corrected to 2025-01-23 (the PSC release
  says "Thursday", dated January 23); the dead fact-sheet link was dropped.
- `new-hampshire-state-2026-04`: the "moved" gc.nh.gov billText URL in the
  first reval list pointed at SB520; the record now cites the HB1265 bill
  status page (id=1685).
- Cleveland extended through 2027-01-29, Athens-Clarke lifted 2026-04-07
  (earlier text said April 8), Kiowa extended to 18 months per the
  2026-09-24 minutes; find Kiowa's written extension resolution and
  Cleveland's ordinance number. **medium**
- Removed 2026-10-19 because no page, live or archived, contains their
  words: google-economic-impact-reports, google-grants-for-good,
  meta-stem-education, meta-engagement-dialogue, ms-pledge-2024,
  ms-community-investment-wi (the $50M was Microsoft's land price, not a
  community investment), sb-energy-community-grants-cba (the $40M fund is
  described only in NVIDIA's release, not SB Energy's words). Re-add only
  with a fetched first-party quote.


#### site:amazon-shreveport-la
- Held at `pledge_only`. Keith Klein's "Amazon pays its own way" (KTBS, Aug
  18 2026) is investment-wide, with no electricity-cost content. Upgrade to
  `affirmed` if Amazon publishes a site-specific power-cost statement (its
  Wharton and Pecos County posts are the model).
- (2026-12-08) Local approvals: the Shreveport City Council approved the
  Resilient Technology Park permit over the Metropolitan Planning Commission's
  Dec 3 rejection, and a Caddo Parish judge dismissed the challenge (Business
  Report, Apr 21 2026, https://www.businessreport.com/?p=271795, no vote or
  ruling date given). Find the council vote date (city minutes) and the
  ruling date before adding CommunityResponses. Search summaries also cite a
  2.8 million sq ft facility; not on a fetched page.

#### site:amazon-montgomery-city-mo
- Preserve Montgomery County, LLC sued Montgomery County and the Missouri
  Department of Economic Development on Feb 17, 2026, alleging 10 Sunshine Law
  violations tied to a data center approval (ABC17:
  https://abc17news.com/news/top-stories/2026/02/17/lawsuit-filed-to-stop-montgomery-county-data-center/).
  The article names no company. Find a source that ties the suit to this site,
  or to `google-new-florence-mo`, before recording it. A record sat on the
  Google site citing an article that never mentions the suit; it was removed
  2026-10-08. **medium**
- The $10B figure isn't on the cited aboutamazon.com page, which says only
  "several billion". Re-cite or soften it.
  (2026-12-24) resolved: source_url repointed to the Missouri DED release of
  Jun 15 2026 ("invest $10 billion…", "400 new direct jobs"); status →
  construction from ABC 17 (Oct 22). Open lead: Amazon's Oct 22 expansion near
  Danville (up to 15 buildings, up to 890 acres; land not closed) — add as a
  separate Project only once a filing or approval names it.

#### site:amazon-richmond-county-nc
- (2026-10-19 validation) source_url (DCD) blocked; WSOC Oct 30 2025 says Amazon 'officially
  breaking ground'; WUNC Sep 2026 says under construction. Acreage 800/500
  jobs unverified. → Optionally repoint to WSOC.
  (2026-12-24) resolved: source_url repointed to WSOC (Oct 30 2025, "$10
  billion", "breaking ground"; DCD stays blocked). 800 acres and 500 jobs are
  still on no fetched page (WSOC: "hundreds of job"); find the NC Commerce or
  county incentive document.
- The 1,600 MW figure is diesel backup generation from the permit, not grid
  capacity, so `power_mw` is left null on purpose.

#### site:aws-calvert-cliffs-md
- The "~1.5 GW" figure traces only to dcpulse.com's unsourced estimate.
  Don't use it without a primary source.

#### site:aws-wilmington-oh
- The Planning Commission tabled it twice (Nov 2025, Jan 7 2026) over
  traffic and lighting studies and an unanswered PFAS question. This is a
  CommunityResponse candidate. Separately, reporting suggests no
  benefit-agreement payment amid litigation; the wnewsj.com source 403'd.

#### site:microsoft-el-mirage-az
- (2026-11-25) `claimed_jobs` 763 is the April 2024 fact sheet's projection for all Arizona (El Mirage + Goodyear), not El Mirage alone, and the Greater Phoenix page no longer shows it. The Oct 2025 fact sheet (local.microsoft.com/wp-content/uploads/2025/10/Microsoft-datacenters-in-Arizona.pdf) says ~430 employed across both. Curator: decide whether to null `claimed_jobs` and the at_a_glance jobs line, or add a Goodyear record.

#### site:google-lagrange-ga
- Acreage conflict: 420 ac (notes) vs 270 ac (the original Thor
  Equities/Form8tion purchase). A July DCD headline suggests an expansion.

#### site:google-lenoir-nc
- The 400 jobs figure isn't on the cited page.

#### site:google-mayes-county-ok
- The 800 jobs figure isn't on the cited datacenters.google page.

#### site:google-michigan-city-in
- Jobs: the record says 500; a directly fetched DCD article says "30+".

#### site:google-van-buren-mi
- (2026-12-20) Michigan Advance (Dec 5, https://michiganadvance.com/2026/12/05/google-data-center-developer-eyes-augusta-township-for-another-project/) reports Panattoni, the Van Buren developer, is exploring a data center in Augusta Township (Washtenaw Co.) near the closed Arkona Road Landfill, and the planning commission is weighing a six-month moratorium. Not linked to Google; not fetched this run. Check for an Augusta moratorium vote (state:MI).
- Wayne Co. Executive Warren Evans vetoed the township's May 19, 2026 tax
  exemption (and a related community-benefits agreement) on 2026-09-25,
  calling the approval process "rushed"; commissioners were expected to
  vote to override the veto at their Oct. 1, 2026 meeting. Detroit News and
  Crain's Detroit Business both cover it but 402/403'd on direct fetch this
  run; try again or find an unpaywalled mirror before adding as a
  CommunityResponse (constituency: local_government) + updating
  Project.notes with the outcome.
- The May 19, 2026 township tax exemption (50%/15yr + 36-mo construction
  exemption, $15.4M to the township for capital projects — confirmed via
  bellevilleareaindependent.com) is a candidate for a `benefit_agreement`
  Policy record; not added this run for lack of time to pick the right
  principles.
- MPSC docket U-22058 (contested case, AG pushing 90% min billing demand
  vs. DTE's 80%) had a Sept. 10, 2026 decision target; no order confirming
  a decision was found this run. Check ADMS
  (adms.apps.lara.state.mi.us) or mi-psc.my.site.com for the order once
  issued.
- Van Buren Township's Planning Commission final site-plan vote (delayed
  from Aug. 26) was expected Sept. 23 or Oct. 14, 2026; not confirmed this
  run.

#### site:meta-prineville-or

- **Dead `source_url` (2026-10-05).** `https://datacenters.atmeta.com/location/prineville/` returns 404. Needs Meta's current Prineville page; no guessed URL. Permits/ratepayer/Crook County school-tax items not checked.

#### site:meta-newton-ga
- (2026-12-06) Figures resolved from Meta's Sept 2026 info sheet
  (https://datacenters.atmeta.com/wp-content/uploads/2026/09/Meta_s-Stanton-Springs-Data-Center.pdf,
  reached via `datacenters.atmeta.com/asset/stanton-springs-data-center-info-sheet/`):
  $2B+ in Georgia, 400 ops jobs; 1,120 MW is renewable projects, so `power_mw`
  cleared. Still open: acreage (416) has no source; campus power demand not
  stated anywhere fetched; Newton County / Stanton Springs JDA permits not checked.
  Candidate water Claim from the April 2026 page ("Meta partners with Newton
  County Water and Sewerage Authority to secure 100% of the water used at our
  Stanton Springs Data Center. We do not utilize groundwater in our operations.")
  still not added. The probe cannot read this PDF in the cloud container
  (no PDFKit); quotes were checked with pdftotext.
- Tip for other Meta sites with dead `/location/` URLs (Prineville etc.): the
  `page-sitemap`/`fbdc-reusable-asset-sitemap.xml` on datacenters.atmeta.com lists
  `/asset/<site>-data-center-info-sheet/` pages that redirect to current PDFs.

#### site:microsoft-boydton-va
- $2B and 250 jobs aren't on the cited local.microsoft.com page.
- (2026-11-23) Re-fetched: the cited 10-year blog still carries the 55+
  projects, free Wi-Fi and ChangeX lines, but no $2B or 250-jobs figure.
  Microsoft's Oct 2025 Virginia fact sheet
  (local.microsoft.com/wp-content/uploads/2025/10/Microsoft-datacenters-in-Virginia.pdf)
  may hold a sourced Mecklenburg figure (search summary: ~1,180 employees
  statewide). DCD reported a June 4, 2026 Mecklenburg expansion filing;
  details not read.

#### site:google-ellis-county-tx
- (2026-11-24) 540 acres is not on the cited location page. Trackers list
  further Midlothian buildings (e.g. "Building 3", 95 MW) and a Red Oak
  campus expansion; find a Google or Ellis County primary source before
  adding.

#### site:microsoft-san-antonio-tx
- (2026-11-24) $1.5B, 2,892 peak construction jobs and the 2007 start are
  not on the cited Greater San Antonio page. Microsoft's June 2026
  economic-impact PDF (local.microsoft.com/wp-content/uploads/2026/06/Economic-Impact_SanAntonioTX_FY26Q4.pdf)
  says "Construction since 2016" and "Operations since 2019", and 635
  Microsoft direct jobs in 2025; curator to decide whether to restate the
  figures. TDLR TABS2026009879 lists a Microsoft project at 5150 Rodgers Rd
  (work 2026-04-06 to 2026-10-09, per search summary; not read).

#### site:microsoft-fayetteville-ga
- No first-party community quote yet. Only architecture quotes exist
  (Russinovich, Speirs). One outlet places the site in South Fulton near
  Palmetto; AJC and three trackers say Fayette County.

#### site:ms-mt-pleasant-wi
- `claimed_investment_usd` ($7B) is a curator-computed total. It needs a
  citable URL for the Sept 2025 $4B second-facility announcement.

#### site:oracle-dona-ana-nm
- (2026-11-24) Air permit: Dec 7 hearing vacated, no new date; rescheduled
  after NMED's Air Quality Bureau recommendation (ABQ Journal, Nov 6).
- (2026-10-19 validation) Abq Journal (Sep 2026): 26% complete, 'current energy plan would still be
  fueled by natural gas' vs notes 'Bloom fuel-cell-powered'. Crypto
  Briefing (single trade outlet) reports project 'reportedly being
  mothballed'; unconfirmed. Force-majeure notice seen only in search
  summary. → Human review: energy wording; verify mothballing/force
  majeure on primary sources before adding updates.
- New Mexico regulators rejected a 17-mile gas pipeline that would have fed
  Project Jupiter (week of 2026-07-20). This is a regulator
  CommunityResponse candidate, pending a primary source.

#### site:qts-aurora-co
- (2026-11-28) Notes now separate the 160 MW Gun Club Road site from QTS's
  200 MW Colorado plan, and cite acreage/buildings/MW to the Colorado Sun
  (Oct 2023). Unsourced construction-progress and "4x DIA" lines dropped.
- QTS's 98-generator air-permit modification (CPR, July 2026; cpr.org 403'd)
  still not verified. Check the CDPHE APCD permit record for an issued or
  denied decision.

#### site:qts-dane-county-wi
- Jobs conflict: "450 permanent" (filing stage) vs "up to 5,000 trade jobs"
  ($12B announcement). `claimed_jobs` is left empty pending a call.
- (2026-12-03) Site marked `withdrawn` (QTS pulled the plan Jan 28 2026, WKOW).
  If QTS revives the Vienna land via another municipality, add a new record.

#### site:wonder-valley-box-elder-ut
- (2026-10-19 validation) power_mw 3000 (phase 1, from county approval per notes) vs own source
  (PRN) '7.5 gigawatts per campus'. → Notes attribute 3 GW to the May 4
  county approval; leave, but consider stating both.
- The auto-derived At-a-glance lines truncate an O'Leary marketing quote.
  Write a curator `at_a_glance` override.

---

#### site:amazon-caddo-parish-la
- (2026-10-19 validation) Shares one combined $12B figure with amazon-bossier-parish-la
  (KSLA/Opportunity Louisiana cite $12B across both parish campuses); the
  two records double-count it. Neither source gives a per-site split. →
  Keep the combined figure on one record and null it on the other, or note
  it as combined; needs a curator decision.

#### site:amazon-bossier-parish-la
- (2026-10-19 validation) Double-counts the combined $12B with amazon-caddo-parish-la;
  'construction' status unconfirmed (KSLA Feb 2026 says construction
  'expected to begin imminently'). → Dedupe the $12B; re-check status
  against a later source.

#### site:coreweave-ellendale-nd
- (2026-10-19 validation) power_mw 150 is the added lease; own source says 400 MW across three
  leases. → Decide whether power_mw should be the site total (400).

#### site:ms-goodyear-az
- (2026-12-21) Microsoft reportedly bought a further ~100 acres in Goodyear for over $130M (closed May 29, 2026 per Vizzda; CoStar Jun 8, 2026; Connect CRE, https://www.connectcre.com/stories/microsoft-adds-to-goodyear-data-center-property-locations/, 403 to fetchers). Find a fetchable county deed record or local story before adding a dated note. **low**
- (2026-10-19 validation) source_url 404; project page covers Goodyear+El Mirage jointly; record's
  250 jobs/$1B/300 ac/480 MW unsupported by fetched pages. → Find
  Goodyear-specific source.

#### site:ms-quincy-wa
- (2026-10-19 validation) source_url 404; none of 600 jobs/270 ac/$4B supported by fetched project
  page. → Find Quincy-specific source.

#### site:google-wilbarger-tx
- (2026-12-01) TDLR TABS2026025297 'Rise 2A' at FM 2897 S, Vernon (owner Platon Investments LLC, $500,000,000, 3/31/2026-3/31/2028). DCD (403) links Google to two $500M Vernon filings; confirm the entity link before citing. The 50-jobs figure is not on Google's post.

#### site:google-haskell-tx
- (2026-10-19 validation) source_url 404; replacement KTXS (Nov 2025) says Google 'prepares to
  build', so 'construction underway' is unverified by any fetched page. →
  Verify construction via TDLR/abatement filing before keeping status.

#### site:aws-new-carlisle-in
- (2026-10-19 validation) source_url 404; live Amazon page describes $15B/2.4 GW/1,100+ jobs for
  Northern Indiana vs record's $11B/2,200 MW/1,000 jobs. → Re-scope record
  to the $15B plan or keep 2024 figures with a different source.

#### site:google-mesa-az
- (2026-10-19 validation) source_url 404; GPEC project page says $600M (2023 groundbreaking) vs
  record $1.2B. → Check whether $1.2B is multi-phase; find supporting
  source.

#### site:google-the-dalles-or
- (2026-10-19 validation) Oregon page says 2006 vs announced_year 2005; $7B is
  Oregon-wide. → Fix announced_year only with a source that dates the
  announcement (the page and the Nov 19 2026 blog date the 2006 opening).
  (2026-12-19: source_url is live again; 404 resolved.) $1.8B / 200 jobs still
  need a site-scoped source.

#### federal:ferc
- (2026-12-23) FERC's Dec 17, 2026 open meeting (Sunshine notice, 91 FR 82776, https://www.govinfo.gov/content/pkg/FR-2026-12-15/html/2026-25455.htm) also listed SPP items ER26-3720-001 and ER26-2638-002; check whether either is SPP's High Impact Large Load protocol. No RM26-4 / EL26-67 large-load show-cause order was on the agenda. ferc.gov news pages return 403 to scripts and WebFetch; ferc.gov/sites/default/files order PDFs are fetchable. **medium**

#### site:amazon-canton-ms
- (2026-12-23) Mississippi Today (June 9, 2026, https://mississippitoday.org/2026/06/09/amazon-data-centers-mississippi/) reportedly says five buildings are operational at Canton; the page 403s to scripts and WebFetch. If confirmed, the `construction` status may need curating (operational with expansion under way). A Baxtel listing cites a Dec 11 KBRA report of a $1.42B Blackstone purchase of four Canton buildings; aggregator only, find KBRA or press. **low**

#### site:amazon-clinton-ms
- (2026-10-19 validation) Record's source (aboutamazon release) does not state the $1B Clinton
  figure or 100 jobs; OurTupelo/Mississippi Today (Jun 9 2026) does for
  jobs. Status 'announced' despite ribbon-cutting and 1,500 peak
  construction workers. → Consider repointing source_url to OurTupelo and
  re-checking status.
  (2026-12-24) resolved: source_url repointed to the City of Clinton's June 9
  page (states the $1B and "at least 100" jobs; "AWS is repurposing the former
  Delphi plant"), status → construction, ratepayer `pledge_only`. Open: no
  operations date, MW or air-permit filing found.

#### site:microsoft-cheyenne-wy
- (2026-10-19 validation) Existing 2026-07-14 annexation update: yourwyominglink says 'late Monday
  night' (July 13) while publishing July 14. → Re-date existing update to
  2026-07-13 if confirmed.

#### site:google-council-bluffs-ia
- (2026-12-17) Nonpareil (Oct 21 2026), "Council Bluffs flags millions in potential lost revenue from Google's fee cap": the city says property-tax exemptions for Google's development may have run beyond the approved terms. Bot-paywalled (tollbit redirect); fetch it or the council agenda item before recording a local_government CommunityResponse. Google Southlands (construction site, WOWT Aug 4 2026) is not a tracked project. **medium**

#### site:crusoe-warrenton-mo
- (2026-12-17) Warren County Record (Oct 15 2026) reports neighbor Laura Schaefer told the Board of Aldermen about stormwater runoff, pond damage, a downed fence and noise, and that Crusoe "has yet to remediate damage"; a CommunityResponse candidate (resident, named). Also: the promised mid-November end-user announcement (reported Meta) not yet found on a fetched page. **medium**

#### site:crusoe-sweetwater-tx
- (2026-10-19 validation) No independent corroboration of Crusoe at the Sweetwater site found; KTXS
  names Crusoe Energy Systems. → Verify company attribution.

#### site:crusoe-abilene-tx
- (2026-10-19 validation) Mid-2026 completion date has passed; status 'construction' needs current
  source. claimed_jobs uses 5,600 daily construction workers, not a jobs
  total. → Re-check status; label jobs.

#### site:google-armstrong-tx
- (2026-10-19 validation) Source replaced with Crusoe release, which names Crusoe as developer and
  does not state 1,300 acres; notes say 'Crusoe assisting with site
  preparation'. → Find an acreage source; reword developer note.

#### site:google-west-memphis-ar
- (2026-10-19 validation) acreage 1178 (Project Pyramid filing per notes) vs KAIT8 1,100 acres;
  Google blog source does not state acreage/jobs. → Curator to reconcile.

#### site:qts-manassas-va
- (2026-12-05) Resolved: notes now cite WTOP (Dec 13, 2023 approval, roughly 2,100 acres) and FOX 5 DC
  (appeals withdrawn July 2, 2026). The Nov 2022 vote was the comprehensive-plan amendment (Virginia
  Mercury, 403 to scripts); the PWDG outcome is not yet a CommunityResponse.

#### site:prologis-san-jose-ca
- (2026-12-05) San Jose special use permit file SP26-016 (city data-center projects page 403s to scripts):
  record the Planning Director hearing date and decision when posted; CEC SPPE docket 26-SPPE-02 is
  Under Review. `offtaker: "Prologis"` names the developer, not a tenant; curator to clear it.

#### site:qts-clinton-ia
- (2026-11-19) Investment corrected to $10B (IPR July 16; WVIK June 10). Notes
  still carry the Clinton Herald's ~3,400 ac / M5 wording; WVIK says "nearly
  1,000 acres" and other outlets 1,100. Acreage left null until a city filing
  or QTS site plan states it. Clinton data center ordinance: Plan Commission
  recommended Aug 5, council to consider Aug 11 (WVIK Aug 9); outcome not yet
  fetched — check council minutes. **low**

#### site:meta-montgomery-al
- (2026-11-19) Expansion now sourced in notes (AL Reporter Sept 24, 2025).
  `claimed_jobs` 1,100 mixes 100 operating + 1,000 construction; AL Reporter
  says 1,500+ at peak. Decide whether claimed_jobs should be the 100
  operating figure. **low**

#### site:meta-kuna-id
- (2026-12-12) Resolved: `source_url` now the Sept 2026 "Kuna, we are online" post
  (>$1.2B, 1,600 peak construction). `claimed_jobs` 1,700 still adds the 2022
  post's "approximately 100 jobs"; Meta has not restated an operational figure.

#### site:sb-energy-piketon-oh
- (2026-12-15) OPSB case number for PORTS-Pike Energy Center I (up to 1.7 GW gas plant) not found; FOX19 (Dec 10) says the board holds another hearing in January. Pike County's proposed development agreement (est. $3.3B county revenue over 15 years, Herald-Dispatch) needs a dated county vote or release before a Policy (`benefit_agreement`) record; pikecountyohcommissioners.gov news page did not render to the fetcher.
- (2026-10-19 validation) DOE page: 189-acre initial phase, 10,000 construction + 2,000+ permanent
  jobs vs record 2,700 ac, 37,500 jobs. → Reconcile scopes (SB Energy
  full-campus vs DOE phase 1).

#### site:aws-cumberland-pa
- (2026-12-16) Resolved: the record already scopes $20B / 1,250 jobs as Pennsylvania-wide (claimed_investment_usd null).

#### site:microsoft-new-albany-oh
- (2026-11-14) Site-level investment unknown (the $1B is three-campus; DCD's $420M New Albany figure was 403 to fetch). → Cite a fetchable source for the $420M / 245,000 sq ft / ~200 ac figures.

#### site:meta-eagle-mountain-ut
- (2026-10-19 validation) $3B is Meta's total Utah investment per Utah Business. → Scope the figure.

#### site:oracle-abilene-tx
- (2026-10-19 validation) gpu_count 450,000 vs Network World ~400,000 GB200. → Reconcile. (2026-12-03) Network World re-fetched: "approximately 400,000"; the
  450,000 figure is DCD's (403 to WebFetch). Needs a fetchable 450,000 source or a
  change to 400,000 with field_evidence updated.
- (2026-12-03) KTTZ/KACU Sept 4 2026 (https://radio.kttz.org/2026-09-04/panel-tackles-persistent-concerns-around-abilenes-ai-boom):
  Abilene Chamber panel on the region's data centers; Taylor County Judge Phil
  Crowley on abatements, resident Molly Cedillo's "No More Backroom Data Center
  Deals" sign. Regional, not site-specific; possible CommunityResponse if tied
  to Stargate.

#### site:qts-east-windsor-nj
- (2026-12-03) Planning board outcome on the second building is unconfirmed:
  NJ101.5 (May 1 2026) says a third hearing was set; only Baxtel (aggregator)
  reports a May 2026 approval. Find township minutes or TAPinto coverage, then
  add a `vote` update and set status. DCD source_url 403s to WebFetch.

#### site:qts-blakely-ga
- (2026-10-19 validation) QTS page: 'concept stage', no start date, 1,400 MW vs notes' July 2026
  construction timeline. → Verify timeline; check status.

#### site:meta-lebanon-in
- (2026-11-11) Notes say Meta committed "$45M for public roads"; the cited Meta release
  (about.fb.com, Feb 11 2026) names roads among infrastructure improvements but gives no road
  dollar figure. Find the source for $45M or remove it from notes and `at_a_glance`. Notes also
  call Lebanon "Meta's first solo IN campus", but coverage mentions an $800M Meta Jeffersonville
  IN data center. Verify and reword. **medium**

#### site:meta-el-paso-tx
- (2026-10-19 validation) ICN describes the 366 MW gas facility as powering the data center, not
  'backup via 813 generators'. → Reword notes after verification.

#### site:crusoe-goodnight-tx
- (2026-10-19 validation) Building 4 due March 2027 vs notes' Feb 2027 go-live window. → Update
  notes.

#### site:aws-boling-tx
- (2026-12-08) Resolved the 2026-10-19 start-date lead: TDLR lists Buildings
  A-D at start 8/1/2026 and the later Buildings E, F, G, J, K at 9/1/2026;
  both are now in notes. Open: KPRC (Sept 10 2026, search summary only) says
  construction is underway on nearly 3,000 acres and cites $10B for 13
  buildings. Fetch KPRC or a county page before moving status to
  `construction`.

#### site:google-botetourt-va
- (2026-11-19) Botetourt EDA–Google Performance Agreement (June 20, 2025;
  land at $45k/acre, business personal property tax grant, expedited
  review). Candidate `benefit_agreement` Policy once the agreement text is
  fetched from the county FOIA portal. Notes' "up to 8 million gallons per
  day" predates Google's July 22 air-cooling announcement for building 1;
  find a current water figure. **low**

#### site:aws-ridgeland-ms
- (2026-11-19) Notes now quote Amazon's wording. Lead: MFP reports a private
  Amazon–Ridgeland water agreement that could allow more than the stated
  93M gal/yr; find the agreement (city council minutes) — possible Policy
  record. **low**

#### site:microsoft-heath-oh
- (2026-10-19 validation) Own page: vertical-construction timeline 'has not yet been determined' vs
  notes 'completion early 2028'. → Verify.

#### site:google-lea-county-nm
- (2026-10-19 validation) Quote wording in notes differs from Google page ('While discussions are
  ongoing'). → Fix quote.
- (2026-12-10) Albuquerque Journal headline "AG opens inquiry into Google's data
  center in Lea County" (https://www.abqjournal.com/news/ag-opens-inquiry-into-googles-data-center-in-lea-county/3168116)
  seen in search only; fetch it and the AG's own release before adding a
  `regulator` response. Also open: the New Mexico State Board of Finance review
  of the county land sale, and the signed community benefits agreement the
  Nov 19 IRB is subject to (a `benefit_agreement` Policy once signed). Status
  stays `announced` until Google states a final decision.

#### site:microsoft-douglasville-ga
- (2026-11-20) announced_year corrected to 2021: the cited Azure blog is dated February 11, 2021 and quotes Douglasville's welcome. The notes' "announced 2023, $1.8B", 160 acres and 216 MW / 144 MW are not on that page; find the source for each (county DRI or Douglas County development authority) or trim.

#### site:crusoe-springfield-oh
- (2026-11-29) Notes fixed to "did not return a request for comment"; investment
  set to $444.5M from the state's Exhibit I scope of work. Lead: Springfield
  City Commission Ordinance No. 26-189 (July 14, 2026), a six-month moratorium
  on "High-Density Computing Facilities", appears in a Dayton Daily News legal
  notice (classifieds.daytondailynews.com, 403 this run). Not tracked as a
  moratorium; fetch the city's own legislation page before adding. Would end
  about Jan 2027.
- (2026-11-29) Not Ohio, same name: Springfield, MO City Council's 120-day
  "administrative delay" (KY3, June 29, 2026) was extended Monday Nov 16, 2026:
  "the city will not consider any data center plans until after Feb. 24,
  2027" (ky3.com/2026/11/17/springfield-city-council-extends-data-center-moratorium/).
  Untracked; the original vote date and tally aren't in either KY3 story, so
  it can't be recorded as enacted yet. Find the council's bill/minutes.

#### site:microsoft-west-des-moines-ia
- (2026-11-15) The Business Record source (May 22 2024) confirms Ruthenium's location and "more than $6 billion", but not the record's 600 jobs, "largest US deployment" or ~70M gallons/yr water figures. Find each one's source or trim. Jan 2026 lead: council approved the fifth Ginger East building's site plan with zero-water cooling (Axios Jan 16 2026, 403 to scripts; techstrong.it is too vague to cite). Read Axios in a browser or the WDM council minutes.

#### site:coreweave-hammond-in
- (2026-10-29) 'Up to $4M' a year is sourced to Inside Indiana Business (Jun 10, 2025, Mayor McDermott), recorded in notes. The Claim/at_a_glance still cite the city page; the city page names no amount. NIPSCO agreement status unconfirmed in 2026.

#### site:amazon-boardman-or
- (2026-11-26) Morrow County files ACM-155-25 / AZM-156-25 (Threemile
  Canyon Farms plan and zoning map amendment for the exascale campus): April 29,
  2025 Planning Commission minutes list the action as "Approved"
  (https://www.morrowcountyor.gov/sites/default/files/fileattachments/planning_commission/meeting/16917/pc_minutes_04292025_.pdf,
  search snippet, not read) and a June 18 Board of Commissioners agenda carries
  the same files. Find the board's adoption vote, and a readable source tying the
  parcel to Amazon, before adding a CommunityResponse. GeekWire now loads via
  WebFetch (read this run; estimates added to notes, power_mw left null as an
  estimate, not an Amazon figure).
- (2026-10-29) Search snippets (DCD citing The Oregonian) say Morrow County planning documents show up to 1 GW / 20 buildings / ~4M sq ft, and AWS told GeekWire "development plans are not final." GeekWire and DCD both 403 to WebFetch, so none of it was read this run. Needs a fetchable outlet (Oregonian, East Oregonian) or Morrow County planning record before recording power_mw.
- (2026-11-12) Primary county record found: Morrow County hosts Mackenzie's
  application narrative for Threemile Canyon Farms, LLC (dated Jan 27, 2025,
  revised Mar 12, 2025): plan/zoning amendments and Goal 3/11/14 exceptions
  that "will allow Exascale Data Center Campus siting on 1,298 acres located
  west of the Boardman Airport and east of Sixmile Creek"
  (https://www.morrowcountyor.gov/sites/default/files/fileattachments/planning_commission/page/16917/mackenzie_application_narrative.pdf).
  It predates the sale and never names Amazon, so tying it to this record
  needs a readable source that Amazon bought the Threemile parcel (GeekWire
  still 403s). dailytidings.com carries the 1 GW / 20 buildings / Port of
  Morrow 35M gal figures but reads as a rewrite site ("Credit:
  Canonicalized"), so it was not cited. Also: the county's adoption decision
  on that application would be the next record to find.

#### site:qts-cedar-rapids-ia
- (2026-10-19 validation) 2,000 jobs vs 30 high-tech jobs in source; 1,050 MW/$1.75B unverified. →
  Label job categories.

#### site:coreweave-lancaster-pa
- (2026-10-19 validation) Page says 600+ construction and 75+ operational jobs; record 775. → Fine
  as sum; confirm.

#### site:google-franklin-furnace-oh
- (2026-10-19 validation) Later coverage (search only) says 792 acres/1.7M sq ft vs record 500,000
  sq ft. → Verify.

#### site:google-pine-island-mn
- (2026-10-19 validation) Validator could not find the existing 2026-10-11 MPR 'on pause' item; TRO
  (May 22) added as update. No 'paused' status exists. → Confirm TRO still
  in force.


#### country:GB — United Kingdom
- (2026-10-21) Nscale Loughton: Microsoft
  termination added from Data Center Knowledge (Oct 19). The UK Power Networks
  'early to mid-2030s' timeline is DCK's citation of The Guardian; fetch the
  Guardian piece to confirm. Epping Forest: Capacity (Jul 6, 2026) reports
  permission granted "last month" (added as a news update 2026-11-18); find
  the council's decision notice for the exact date and reference. Nscale's US
  Monarch (WV) record is not mentioned in the DCK piece.

#### country:CA — Canada
- (2026-12-08) Québec R-4333-2026 (tarif CD): the Régie docket page (French
  only, https://www.regie-energie.qc.ca/fr/participants/dossiers/R-4333-2026)
  lists the Dec 7 hearing transcript (A-0059, Volume 7) and a Dec 2 calendar
  (A-0056) for hearings Dec 7–18, 2026; A-0057 (Dec 4) maintains the
  calendar. No decision on the rate yet. (2026-12-09) `next_milestone_date`
  moved to Dec 18 from The Canadian Press (CP24, Dec 7: "The hearing is set to
  continue through Dec. 18"). Still open: record the decision, and its date
  once announced, from an English page.
  (2026-12-19) Docket page: last items are the Dec 17 hearing transcript
  (A-0074, Volume 14) and opening protocol (A-0073, Dec 18); no decision
  (D-2026-…) on the rate filed. Régie offices closed Dec 23–Jan 3.
  (2026-12-20) BNN Bloomberg / Canadian Press, Dec 15: Hydro-Québec's closing argument "opened the last week of a hearing"; no decision date announced.
  (2026-12-25) Régie letter A-0075 (Dec 22, French only) says it has taken the file under deliberation, with a start date of Dec 17, 2026. No decision date given; needs an English source or a curated translation before the record changes.
  (2026-12-21) Docket still "En cours": HQD argumentation (B-0131) and intervenor argument plans filed Dec 15; transcripts through Dec 17; no merits decision and no deliberation date on the page. Unit parked 14 days; needs an English report of the decision.

#### company:xai
- **low (2026-11-20, resolves the 2026-11-04 audit lead):** `xai-engagement-fabric-mayo` is on the Action News 5 page, but the outlet's transcription of Mayo's statement spells the company "xAl" (lowercase L) and capitalizes "As", so probe MISSes on two characters. Decide whether to store the quote exactly as transcribed or keep the corrected spelling with a note. Not changed unattended.
- (2026-11-20) Two more Southaven buildings ('Gun Range', 'Spam', Tulane Road; WSMV Nov 6 2026) recorded in `xai-southaven-ms` notes. Each could become its own Project once a permit or county filing gives figures.

#### state:VA
- (2026-11-11, 2026 pass) AWS Potomac Church Tech Center, Stafford County: under construction; supervisors approved a proffer amendment 4-2 on Aug. 18, 2026 with a $10M road contribution (Potomac Local, https://www.potomaclocal.com/?p=252620, probe HIT). Not added: announcement year unknown (aggregators say first applied 2023). **medium**
- (2026-11-11, 2026 pass) Crossroads Technology Campus, Spotsylvania County (555 acres, AWS): Planning Commission recommended the special-use permit 4-2 (WJLA); board vote and date not found, and it may not be the Cosner campus. **low**
- (2026-11-11, 2026 pass) Microsoft AVC 22, Mecklenburg County (~490 acres): no primary source found. **low**
- (2026-11-11, 2026 pass) Virginia statewide moratorium bills prefiled for the January 2027 session (e.g. SB 843): Virginia Mercury returned 403; confirm on lis.virginia.gov before adding. **medium**

#### state:TX
- (2026-11-11, 2026 pass) QTS Howard County campus near Big Spring (q.com/?p=5029, probe HIT; listed 'In Consideration'): announcement year not established, so not added. **low**
- (2026-11-11, 2026 pass) Crusoe Jayton spur campus (Kent County): trade press only; fetch the Kent County hearing notice. **low**

#### state:IN

#### state:ME
- (2026-11-15) Wiscasset: replace the expired municipal results-page URL with a durable clerk’s return before treating the November vote as certified. The ordinance text independently establishes the study and publication requirements. **medium**
- (2026-11-11, 2026 pass) Gorham town council passed a six-month data center moratorium 7-0 (Gorham Times, https://www.gorhamtimes.com/town-council-meeting-june-2/, probe HIT) but the page gives no year; a later extension is reported (newscentermaine). Confirm year and extension. **medium**

#### state:MA
- (2026-11-11, 2026 pass) Leominster: one-year data center and battery storage moratorium, 8-0, in effect to July 31, 2027 (Fire Engineering syndication of MassLive; 403 to probe). Find the MassLive or city original. **medium**

#### state:KS
- (2026-11-11, 2026 pass) Ottawa 10-year ban (ottawa-ks-2026-11) is from unofficial election-night results; confirm the Franklin County canvass. Consider adding the measure to elections.json. **medium**

#### state:ID
- (2026-11-11, 2026 pass) Boise moratorium (boise-id-2026-11) had a council hearing on Nov. 10, 2026; record the outcome. **high**

#### state:OK
- (2026-11-11, 2026 pass) Oklahoma City moratorium extension: only the mayor's request for six more months found, no council vote. Edmond's Ordinance 4091 ends Dec. 31, 2026; check for an extension. **medium**

#### state:SC
- (2026-11-11, 2026 pass) Sumter County reported taking a step toward rescinding its moratorium (WIS); not confirmed. **low**

#### state:NY
- (2026-11-11, 2026 pass) Hamburg town board moratorium (Spectrum News headline): no page found. **low**

#### state:IA
- (2026-12-26) Clinton: a newsletter (Randy Evans, Substack) says the council gave final approval to a data center ordinance Nov 24, 2026, with a complaint about the Oct 27 first reading before the Iowa Public Information Board. Confirm with city minutes, then add a Policy (`local_ordinance`).
- (2026-12-26) Manchester (`manchester-ia-2026-12`): length of the Dec 14 moratorium is not stated by KMCH; needs council minutes.
- (2026-11-21) Untracked county moratoriums surfaced in search, not yet verified: Iowa County (12 months, July 2026 minutes at iowacounty.iowa.gov/files/meetings/2026-07-31_minutes_3935.pdf), Sioux County (Dakota News Now, June 30), Shelby and Ida counties. Each needs its vote date from minutes or a local article. No state legislation or IUB large-load docket checked this pass. **medium**
- (2026-11-11, 2026 pass) Marshalltown extension (KCCI) and Ida County ordinance (Storm Lake Radio): not verified. **low**

## 4. Product and UX

- **Show the archived copy beside each source (2026-12-19).** `docs/data/source_archive.json` now carries every cited URL with its first-cited date and, where one exists, a Wayback snapshot. The views don't read it yet: add an "Archived copy" link (with the snapshot date) next to source links, lazy-loaded with the evidence companions, and save the remaining pending pages in `--save` batches.
- **Field-level evidence model (2026-11-28).** Compact Community benefits
  and clearer plan names are implemented. C remains an owner decision:
  (1) evidence metadata beside existing fields, (2) typed figures/quoted terms,
  or (3) shared append-only observations. See the follow-up audit for tradeoffs.
  Plain dated review notes keep current uncertainty visible without selecting
  the full provenance model. No scores or blanket verified badges.


- **Querétaro evidence follow-up (2026-10-14).** The planning guide attributes
  the 2023 assessment's estimated generator emissions and a registry image (concession
  855979, 25,000 m³/year, aquifer 2203). Authenticate the live registry entry,
  matching municipal denominator/year, generator permit and runtime records
  before publishing facility-use figures or a violation finding. Confirm any
  Microsoft–Ascenty tenancy independently; proximity is insufficient. **medium**

From the 2026-09-25 cross-device audit (phone 390, tablet 820, laptop 1366,
desktop 1920). Performance is healthy everywhere: on Slow 4G with 4x CPU,
FCP is 0.86 s, LCP ≤ 1.4 s and TBT is ~0. The problems below are layout and
navigation.

- ~~**Phone tab bar hides most of the site.**~~ Done 2026-10-08: the bar
  wraps to two rows of short labels at ≤960px (interaction-cost UAT).
- **Moratorium end dates on Home "Coming up".** Removed 2026-10-08 (Codex
  on #63): `duration_months` is often a rounded "45 days" or "through Oct
  16", so start + N months invented deadlines. Add an explicit, curated
  `ends_on` date to Moratorium, backfill it from each record's own source,
  then list end dates again. The refresh queue's derived end-date follow-ups
  have the same rounding problem. **medium**
- **Moratoriums directory has no search.** On a phone, an older record is
  many swipes down the table. Add a jurisdiction/bill search like Sites'
  `#f-q`, then add a task for an older record to `tools/interaction_cost.py`.
  **medium**
- **The Pledge scorecard is 4 swipes in on a phone.** Consider a jump link
  or putting the scorecard before Coverage. Measure before and after.
  **low**
- **Benefit Agreements: tag the rest.** 28 records carry feature tags.
  Re-check each untagged agreement's source for the nine terms, and add the
  Michigan HB 6137-style "permit or hookup gated on a CBA" as a 10th feature
  only with a BACKLOG migration. **medium**
- ~~**Landing redesign.**~~ Implemented 2026-11-21: Explore / Compare / Plans / Updates, unified search and explicit place grouping, sourced term comparison, material change history, and the owner-approved restrained visual system.
- **Stat tiles stack raggedly on phone.** Content-sized tiles (`flex: 0 1
  auto`) wrap into rows of 1, 1, 1, 2, 1, taking about 1.3 screens before
  any content. Use a two-column grid under ~600 px. **medium**
- **"Upcoming docket dates" can show past dates.** Between a milestone
  passing and the routine re-checking it (due the next day), Home lists a
  date that is already over. Filter out past dates, or label them "awaiting
  outcome". **low**
- **Very long pages on phone.** Moratoriums runs 25 screens, Tariffs 17.5,
  The Pledge 13.4. Collapse directories by default under 600 px, or
  paginate. **medium**
- **Tiny targets on The Pledge.** 214 targets under 24 px on phone (state
  strip cells, row source links, the concern checkbox at 13 px). Tariff
  filters and moratorium level toggles are also under 24 px tall. **medium**
- **"323 organizations" on Home vs "346 signatories" on The Pledge.** The 23
  governors are the difference, and the Coverage header should say so.
  **low**
- **Contested-site timelines: thin sites.** v5 researched all 59 contested sites;
  14 still have no typed events (nothing verifiable found), only their
  community responses on the timeline. Same method: Haiku per site, probe
  gate, per-event date check. **medium**
- **Announced upcoming dates are thin.** No verified future hearing/vote
  dates turned up for any contested site. Agendas (county/city .gov) are
  where they live; a per-site agenda check would make "Next date first"
  sorting useful. **medium**
- **Companies › Commitments: a "first-party figure" check.** Depth counts a
  claim as Specific when it has a `metric`; a curator pass should confirm
  each metric's number is in the quote itself. **low**
- **Map clustering on Sites** is still open (Northern Virginia). **medium**
- **State totals table:** add a policy-count column (`coverage.json` already
  has it). **low**
- **Per-principle "what's missing" view:** which of the 9 principles each
  state has no record for. **low**
- **Per-utility panel** (`#utility/<slug>`: tariffs, rate cases, served sites,
  roster row). **low**
- **Framework-evolution timeline** per company, using `Claim.published_at`.
  **low**
- **Pattern synthesis overlay:** about 10 recurring lessons (NDAs, cost
  shifts, water draw, turbines, housing, annexation…) with the sites where
  each surfaced. **low**
- **National-context panel on The Pledge** for findings that aren't about
  one site (Brookings enforcement gap, PJM capacity share). **low**
- **Desktop CLS 0.07–0.10** on Home and Sites as numbers and cards fill in.
  Reserve their space. **low**
- **Phone header is 145 px** because the title wraps to two lines. **low**
- Matrix-cell deep link; "what's new since your last visit" badge;
  capture-history view; phone bottom sheet for project detail; density
  toggle for long lists; accordion memory; `tariff-coverage-count` shows the
  constant 17. **low**
- PDF exports still use the pre-2026-08-24 look (display serif, red chrome).
  **low**

---

## 5. Performance and engineering

- **From the 2026-12-20 code review, not yet built** (report:
  project files `reviews/2026-12-20-expert-code-review.md`). **medium**
  - Evidence rules: `Claim.statement` and `Policy.key_terms` still accept
    `unmatched`/`unreadable` evidence (34 claims, 136 policy fields), and
    `Moratorium` has no `field_evidence`. Needs a curator read of each before
    the schema can require a match; then make Moratorium an `_EvidenceRecord`.
  - Table rows use `tr role="button"` (moratoriums, tariffs, policies), which
    hides row/column semantics from screen readers. Put a real link in the
    first cell; update the e2e selectors that use `tr[role=button]`.
  - ARIA: view sections are `role="tabpanel"` labelled by links that aren't
    tabs; `aria-live` on two dialogs; subtabs lack Home/End; four separate
    document-level Escape listeners. One dispatcher, drop the roles.
  - Search boxes on Moratoriums, roster and scorecard re-render per
    keystroke; e2e tests wait fixed times after `fill`, so debounce together
    with retrying `expect` assertions (49 `wait_for_timeout` in test_views).
  - Fetch URLs from data with a body-size cap; quote the URL in
    `check_links.py`'s Wayback query; require https in `HttpUrl` fields.
  - Hashed lock file for CI dependencies (installed pytest 9 is already
    outside `pytest<9`).
  - e2e that iterates `LEGACY_HASHES` and one record per `RECORD_ROUTES` kind.
- **DONE 2026-12-18 (`tests/e2e/test_first_paint_requests.py`): first-paint test observes real requests.** `test_perf_budget.py`
  sums a hand-written `FIRST_PAINT` list, so pulling a payload back into boot
  fails nothing. Record requests in Playwright up to the first render and
  fail on any payload not in the allowed set (PR #62 review). **medium**
- **e2e: one context fixture.** ~8 tests build their own `browser.new_context`
  and miss the autouse fast-fail timeouts and tile stub; move both into a
  shared context fixture and import `E2E_WAIT` from conftest. **low**
- **Code-split `app.js`.** It is 85 KB gzipped and loads whole on every
  view. **medium**
- **Home builds the Pledge view's DOM** (7.5K nodes at load) because both
  share `loadRatepayerView()`. Render only what's visible. **low**
- **DONE (ceiling is 0 since #137, `test_nu_validator_errors_do_not_grow`; the check skips offline): 22 W3C validation errors.** 11× `role` on `<th>`, 4× `aria-label` on a
  bare `<div>` (silently ignored by screen readers), 3× `role=dialog` on
  `<aside>`, and 1× empty `<thead>` row. Wire the validator into a test so
  the count only goes down. **medium**
- **`key_reasons` ↔ CSS parity test.** Assert that every reason value has a
  `.badge-reason-<value>` rule. This bug shape has shipped three times.
  **medium**
- **`.rp-card-details` summaries wrap a `<div>`,** which is non-conforming.
  Fix the markup, then widen `test_summaries_contain_only_conforming_children`.
  **low**
- **DONE 2026-12-18 (`.github/workflows/link-check.yml`, weekly, report-only; advisory feed not scanned, re-check before bumping versions): link checking on a schedule.** `check_links.py` exists but had no CI;
  the daily routine checks only the records it touches. **low**
- **Re-check the `<details>` display trap on WebKit/Firefox** if e2e ever
  runs there. **low**
- **The Microsoft Datacenter Community Pledge connector** would be the first
  real v2 connector. **low**
- **Source snapshots:** Wayback captures of quoted company pages at each
  capture. **low**

---

## 6. Data model and schema

- **Remaining evidence review (2026-11-28).** Follow-up covered all 127
  readable quote misses, 135 unreadable quotations and 178 flagged numeric
  fields. Ten quotes were corrected; three extraction issues were confirmed;
  one field's citation was corrected. Two alternate-resource quotations need
  field ownership under C. There remain 111 unmatched quotations, 135 without
  readable automated text, and 165 unresolved numeric fields. Original values,
  URLs and per-item evidence needs are retained in
  [the follow-up ledger](notes/refresh/2026-11-28/FOLLOWUP.md). Public records
  carry dated limitations; don't silently turn missing evidence into a grade.
  A reachable page or a number match alone does not establish scope. **high**
- **Direct company-summary citations (2026-11-28).** Twenty-one profiles have
  no direct citation row, although they may link to sourced claims. Establish
  which source supports each summary before treating that text as verified.
  See `records.csv` in the audit ledger. **medium**

- **v7 (2026-11-16) migrated the tariff element taxonomy** from the Jan 2025
  LBL brief's 17 elements to the Aug 2026 update's 18 elements + 12
  sub-elements (four practice groups). All 29 tariffs were re-read and every
  credited element quotes its source. Next migration only if LBL publishes
  another update. **done**
- **Old single-purpose link fields** (`Policy.related_moratorium_id`,
  `related_project_ids`, `RateCase.related_tariff_id`) still exist beside the
  v7 `related: list[RecordRef]`. links.json reads both. Migrate them into
  `related` and delete the old fields once nothing else reads them. **low**
- **18 tariff element quotes are unchecked by script** (bot walls on ICC,
  Texas PUC, DCD, Axios, SELC, Fresh Energy pages). Spot-check in a browser.
  The list is `notes/specs/v7_work/probe_B.txt` (BLOCKED lines). **medium**
- **Seed tariffs whose identity rests on the 2025 LBL brief alone:**
  `entergy-mississippi-large-power-rate` (no 30 MW schedule on Entergy's
  current index) and `black-hills-large-power-contract-service` (current
  tariff uses 5,000 kW, not 35 MW). Find the docket orders or retire the
  records. **medium**

- **`Moratorium.resources` is an untyped `list[dict]`.** Type it as
  `SourceResource`, like tariffs, policies and rate cases. The renderer
  assumes `url` and `title` exist. **medium**
- **No `rejected` rate case exists,** so that badge never renders against
  real data. Find a genuine one; don't fabricate one. **low**
- **A 9th theme, noise / land use.** This needs a migration plus frontend
  parity (see CLAUDE.md > Theme taxonomy). **low**
- **`duration_description` phrasing varies** ("1 year" / "One year" / "12
  months"). Normalize it, or split out a short `duration_label`. **low**
- **`diesel_backup_mw`,** if backup generation should be tracked apart from
  `power_mw` (see site:amazon-richmond-county-nc). **low**
- **v6 vocabulary migrations (2026-10-19, owner-approved, done):** policy
  instrument `government_framework`, principle `heat_reuse` (labelled as
  mainly international), scopes `national` / `supranational`, moratorium
  `jurisdiction_type: national` and `formality` (formal / administrative /
  de_facto). US records were reviewed: none needed re-tagging, and every
  existing default is the US value. Re-check whether any US state "strategy"
  filed as `legislation` is really a `government_framework`. **low**
- **No `withdrawn`/`cancelled` project status.** `aws-calvert-cliffs-md`
  (withdrawn Aug 4, 2026) still reads "announced" with a note. Add a status
  plus frontend handling; decide whether withdrawn sites stay in the
  ratepayer cohort. **medium**
- **8 minimal-data projects** are served by at-a-glance auto-derivation. Add
  overrides when they gain disclosable facts. **low**

---

## 7. Watch list (not addable yet)

Each item has the trigger that would make it addable.

- **Amentum, Savannah River Site SC (1 GW, DOE selection 2026-07-20).** Gate
  2 fails: its quotes cover capability, not the community. Re-check after
  the lease is signed.
- **Aligned Data Centers "Project Phoenix", Shippingport PA** (2 GW,
  groundbreaking Sept 17). Does Aligned publish community-impact framing?
- **Global AI, Weld County CO** (up to 1 GW, approved Sept 9): borderline on
  gate 1.
- **Equinix, Digital Realty:** corporate ESG only, with no per-site community
  framework.
- **DOE Oak Ridge and INL:** energy.gov still names only the Portsmouth /
  SoftBank partnership.
- **GIC/Macquarie "Theseus Infrastructure" (Anthropic):** no site disclosed.
- **Halcyon large-load tariff tracker:** 218 tariffs behind a contact form.
  It's a work-list, not a source.
- **International sites** (Dublin; Uruguay water): out of scope until v2.

### Held international records (2026-10-19, verified but not shipped)

Wave 4 round 3 (`notes/specs/international/wave4/gb_r3.json`, `se_fi_gr_r3.json`), no tracked operator, so held:
- **GB planning appeals with no named operator:** Abbots Langley, Bedmond Road (SoS grant 12 May 2025, ref APP/P1940/W/24/3346061; developer Greystoke Land, 96 MW per the Council's case); Woodlands Park landfill, Iver (Council refusal 25 Jun 2024, SoS grant 9 Jul 2025, APP/N0410/W/24/3347353; Greystoke/Altrad); Court Lane, Iver (SoS grant 6 Dec 2024, APP/N0410/W/24/3337981; Affinius Capital, 140 MW reserved, no operator named); DC01 UK, Elstree (Hertsmere outline approval, The Register 24 Jan 2025, secondary only; Equinix sale unverified). The earlier "AWS Iver" judicial-review label is not supported by the Court Lane letter and was not shipped. Sources are in the round-3 file.
- **FI Lahti Kujala** (ecogrid.energy / Peab, city news 25 Aug 2026, permit application filed): untracked operator.
- **SE atNorth SWE02 Stockholm** (30 MW, go-live Q4 2027, atNorth release 29 Jan 2026): atNorth HQ unverified. **SE Vertical Data, Sollefteå** (release 11 Sep 2026): untracked operator, the 500 MW grid figure is the company's characterisation.
- **GR ADMIE Agios Stefanos 130 MW:** stored only as a Greece context fact (the regulator freeze); ADMIE is a grid operator, not a developer.

Leads from `deep_ie_gb_eu_nordics_gr_ar_sg.json` (2026-10-19), none shipped:
- **IE Meta Community Action Grants, Meath 2027 round** (open 14 Sep to 19 Oct 2026; over EUR 4.8m to 186 projects since 2019): reported by Meath PPN quoting Meta. Needs Meta's own grants page before a Claim.
- **IE Microsoft / Fortum Espoo-Kirkkonummi heat pumps** (waste-heat deliveries "next year", Aug 2026 press): needs a Fortum or Microsoft primary.
- **IE AWS Tallaght build date**: DCD reports a groundbreaking that conflicts with the 2023 opening. Resolve from SDCC or Codema before adding a timeline.
- **IE AWS grid connection**: trade press (2025) says EirGrid called AWS ineligible. Check EirGrid's DCCOPP v3 constrained-area list first.
- **GB Culham AI Growth Zone** (UKAEA, Oxfordshire; 100 MW rising to 500 MW; Find a Tender 005218-2025): operator not tracked; needs a decision on whether a government project record is allowed.
- **GB Google Waltham Cross heat re-routing offer**: not in The Register article; find Google's own statement before a Claim.
- **SE Microsoft Gavle/Sandviken**: no 2026 district-heating item found. **GR** Microsoft Attica and Dromeus/APTO Spata: nothing new. **AR** Stargate Argentina, **SG** green data centre roadmap, **EU** EED: nothing new this pass.

Researched and probe-verified in `notes/specs/international/wave2/deep_au_ca_sg_cl_ar_se_fi_gr.json`,
held because the operator is not a tracked company (add the company first;
international-only operators are allowed per the v6 owner decision, but HQ and
slug need confirming):
- **atNorth** (SE SWE02 Kista 30 MW project, Stockholm mayor welcome response,
  heat-reuse claim; FI Espoo Kesko heat-reuse and Caruna infrastructure claims).
  atNorth's HQ was not verified in wave 2.
- **Dromeus Capital-APTO, Spata GR** (80 MW project plus the municipal-council
  and Council of State residents responses, newmoney.gr, 2025-11-24).
- **Synapse Real Estate Corp., Olds AB** (1,400 MW gas plant denied by the AUC,
  Decision 30732-D01-2026, 2026-08-18; AUC news release PDF). The AUC says it is
  not a view on data centres as such.
- **Régie R-4333-2026 intervenor response** (AQCIE/CIFQ information request,
  2026-05-22, 5 MW threshold could be split into 4.9 MW subsidiaries). Not
  shipped: a `CommunityResponse` needs a `project_id` and the case has no site.
  Candidate home if the schema ever allows a rate-case-attached response.

Held from `notes/specs/international/wave2/deep_jp_kr_in_gb_fr_ie.json` (leads, not shipped):
- **JP METI/ANRE data-centre notice** (data_center2026.html): data-centre items in
  periodic reports from FY2026 submissions, PUE 1.3 or lower for new data centres
  from FY2029. HTTP 403 to WebFetch, so the quote could not be probed. National
  policy candidate once a fetchable copy exists.
- **JP Akita City AI data centre** (up to 500 MW, Shulman Advisory, Aug 2026) and
  **NTT Data Inzai/Shiroi, Chiba** (about 250 MW, secondary). Developers not tracked.
- **JP Utsunomiya solicitation schedule**: application and preferred-bidder dates
  come from secondary reports only; read section V.2 of the solicitation PDF
  before adding a timeline entry.
- **KR dedicated AI data-centre electricity rate** (Ministry of Climate, Energy and
  Environment, 2026-06-29, via asiae). Ministry release not found.
- **KR Google / LG Uplus domestic data centre** (March 2026, secondary only) and
  **Microsoft third Busan AI data centre** (local news, status unconfirmed).
- **GB Section 35 directions**: Dartford New Barn Road (CSE52 Ltd, up to 300 MW,
  2026-07-02) and Wapseys Wood (Buckinghamshire). Developers not tracked.
- **GB UK NSIP commencement date** (8 Jan 2026 per secondary sources): not verified
  on legislation.gov.uk, so left out. The NSIP-route sentence is on
  `gb-ai-growth-zones-2025`.
- **IE Naas appeals** to An Coimisiún Pleanála on a permitted 38.69 ha data centre
  (Aug 2025). Developer not confirmed as tracked.
- **FR Orange / Morrison JV** (EUR 3bn, 400 MW, exclusivity 2026-07-27). Neither tracked.
- **FR Ozans-Châteauroux**: add a CommunityResponse once the CNDP pre-consultation
  reports.

- India leads (2026-10-19, notes/specs/international/wave3/india_deep3.json): Bhogapuram/Vizianagaram farmers' protest (7 Oct 2026, Deccan Chronicle) — no tracked site; Telangana DEF investigation on land assignment for Microsoft/Amazon sites (Scroll/Rest of World) — spans two untracked sites; Mahul/Mumbai water concerns on the state green data-centre parks (Land Conflict Watch). Each needs a tracked project before it can ship as a response. State policy PDFs (TN, MH, TG, AP) unreachable.

### Follow-up 85 claim-quote pass: removed claims, leads (2026-10-19)

Removed because no first-party quote is on the cited page (re-source from a primary page if one exists):
- xAI Memphis (Chamber URL no longer contains them; x.ai/memphis/our-commitment returns 403 to scripted fetches, so unverified): jobs 500, tax $100M, $80M wastewater facility, substations $35M + $20M, "no grid power in emergencies". Re-read x.ai's page in a browser.
- Google Franklin Furnace (WSAZ): reporter paraphrase of Chadwick, no quotation marks. Ratepayer assessment moved to pledge_only. Lead: the May 2026 information-fair Q&A or a Google blog post with a direct quote.
- Reporter paraphrases: Amazon Clinton water/jobs (SuperTalk), Loudoun $150k grants, New Carlisle $7M roads, Wonder Valley O'Leary jobs. Meta Lebanon energy sentence is unattributed announcement text (Peterson not credited).
- Google: 24/7 CFE 2030 goal, 120% water replenishment target (not on current sustainability pages; check snapshots), Oklahoma Porat quotes (no direct quotes on page). Amazon "100% renewable in 2023" (page now reports 2025). CoreWeave Polaris Forge renewable, Hammond "$4M" impact payment, Lordstown "$3B". Oracle "100,000 jobs" was Trump's remark, not Ellison's. Crusoe Abilene jobs (literal quote has no jobs content).
Re-attributed: Oracle Port Washington energy quote is Peter Hoeschele (OpenAI), not Altman.
Wayback-pinned (live pages have drifted; add new dated claims): Google Oregon/Iowa/Virginia, Meta Richland construction/operational jobs.

- Re-source from Wayback (snapshot near 2026-05-14): google-247-cfe-2030 (sustainability.google/operating-sustainably) and google-water-replenish-120 (sustainability.google/commitments/water). Both targets are absent from Google's live pages as of 2026-10-19, so the claims were removed; restore them as dated captures if a snapshot carries the sentence.

### 2026-11-06 — map coverage follow-ups

- Verify which Springhill Township, PA enacted the tracked restriction before
  adding its boundary; Fayette and Greene counties both have a same-name township.
- Source public coordinates for the named laboratory satellites and additional
  DOE/NNSA assets listed in Map → Sources and location coverage. The 17 lab
  organizations and 16 EM map entries are represented; this is not a real-property
  inventory. Do not geocode a guessed development parcel.
- Add further DOE grid/project announcements only with dated primary sources
  and verified site associations; current six records are selected coverage.

### 2026-11-06 — framework source gaps

The 250-record moratorium / 137-record framework comparison added four verified
frameworks. Further permanent-rule leads need ordinance text and scope checks:
Hawaii, Jackson County FL, Marshall County IN, Meridian Township MI, Monterey
Park CA, Smithfield, St Charles, Washington Township MI, Longmont CO, Coachella
CA and Woodford County KY. A moratorium record alone does not establish a full
framework or its current legal scope. These remain leads, not new policy rows.
Confirm Fayetteville's formal ordinance identifier from the instrument itself;
the city FAQ prints 26-0-12, while the older moratorium uses 26-O-12.

### 2026-11-06 — remaining field gaps

- Verify original approval/enactment dates for Huntsville's Meta agreement,
  Raleigh's existing special-use provisions and Doña Ana's Jupiter financing.
  The checked city announcements, FAQ and current project hub do not establish
  those instrument dates. Keep Alaska's introduction distinct from its failure.
- Frameworks has 17 records without a stored instrument date after this pass;
  some are evergreen company plans. Do not substitute capture dates.
- Moratoriums has 86 records without curated reason tags. These now render
  an explicit placeholder; the absence is not a finding of no concerns.
  Curate only reasons supported by each record's source. Unnumbered local
  actions and proposals without enactment dates are not automatically gaps.

### C1 field evidence (approved and implemented, 2026-11-28)

Optional value-bound evidence beside existing fields: statuses `supported` / `unverified`; bases `source_review`, `text_match`, `number_match`, `unreadable`, `unmatched`. Only source review can support a field. Automatic matches retain an explicit limitation. Per-dataset evidence companions keep payloads lazy; UI panels, CSV companions and PDF appendices expose scope, units and separate dates. C2/C3 remain options for a later migration.

## 2026-11-28 — remaining primary evidence and scope work

- Continue the unverified fields in `docs/data/field_sources.csv`, starting
  with the remaining large capital, power and jobs estimates. The 39-field
  priority review records blocked/missing primary sources and exact scope
  limits in `notes/refresh/2026-11-28/priority-numerics-review.json`.
- Obtain the original Synapse Mississippi study and underlying public utility
  agreement before making any site-specific cost-allocation finding. Do not
  reinstate Clinton/Ridgeland failure assessments from regional reporting.
- Implemented 2026-11-29: separate electrical, IT and generation capacity,
  with phase/stage/qualifier metadata. Legacy capacities stay unclassified;
  mixed capacity totals were replaced with counts of electrical disclosures.
- Implemented 2026-11-29: four duplicate groups consolidated into canonical
  statements with five stable aliases. Source and linkage reviews are separate;
  Mississippi and Cheyenne site applicability remain explicit gaps.


## 2026-11-29 — next primary-source checks

- Obtain the original Tembo/Jupiter Star site filing before assigning Google's
  702 MW Wyoming fuel-cell development to that campus. The primary Google
  announcement does not name Tembo or Switchgrass; the generation field is null.
- Follow the Project Eco (San Diego County, 500 MW proposal) and Nexus Hubbard
  filing leads in `notes/refresh/2026-11-29/site-news-review.json`. No primary
  planning record was obtained; neither is recorded as a committed project.
- Drax's additional 500 MW is an ambition under a strategic partnership, subject
  to consents and commercial decisions. Review the planning application and
  tenant/FID announcements before changing its stage or treating it as contracted
  campus capacity. The source's >£20B includes chips; it is not campus capex.
- Continue the large legacy/unclassified values in the capacity review ledger;
  unreadable, regional and unspecified-capacity sources remain unverified.

## 2026-11-30 — International deep dive: deferred

Full audit in `notes/intl-audit-2026-11-30/` (policies, sites, gaps, ui).
Shipped in the same PR: Kakao Ansan operational, KR AIDC Act dates, NITI to
proposed, Finland tense, Jeju English source, AWS Querétaro water figure, three
Amazon India quotes made contiguous, three stances to mixed, field names out
of site notes, country rules newest first, "Date not stated", stat row first.

- **New records (English sources):** done 2026-12-18: CN Green DC Action
  Plan, GB data centres as Critical National Infrastructure, TW Taipower 5 MW
  suspension (CN, TW and `zh` added to the registries). Done 2026-12-19: DE EnEfG section 11 (gesetze-im-internet.de, machine translation) and BR Redata (Law 15.504/2026, Ministry of Finance page; `DE` and `de` added to the registries). Still to add: TH BOI rules (June 2026 Royal Gazette notification; only law-firm summaries found, and they disagree on the renewable requirement and the approval pause). Leads: NL, ES, IT, KE, AU, NO, MY (see gaps.md).
- **Held, non-English evidence only:** KR grid impact assessment in force
  16 Nov 2026 (75-point capital-region pass mark); BR Pecém public civil
  action 10 Sep 2026. (AR Super RIGI half-sanction done 2026-12-18, Spanish
  press as a resource.)
- **Alberta:** done 2026-12-18. The regulation record cites
  alberta.ca/datacentres/index (load-reduction sentence); the allocation
  record cites the AESO Large Load Projects page.
- **Weak sources:** SG DC-CFA pilot (EDB/IMDA release) and Seoul district heads
  (English) swapped 2026-12-18. `sg-green-data-centre-roadmap-2024` moved 2026-12-19 to IMDA's own roadmap PDF (probe.py cannot read that PDF; quotes checked with pdftotext). Still on press or non-government pages:
  `se-stockholm-data-parks` (the initiative's own site; Stockholm Exergi's heat-recovery page does not name it), the `in-*` state records, `kr-*` MOUs.
- **Stances:** resolved 2026-12-18: Guardian record names the farmer,
  moratorium-demand and Huechuraba tribunal records set to mixed.
- **UI (2026-12-18: record deep links, `#ratecase/` and `#moratorium/` routes and the level chip + filter shipped; the rest stays open):** one line for sparse countries in
  place of empty sections; a country filter on Sites; EU rules out of a
  member's card count.
- **Refresh queue:** most `country:*` units have never been reviewed.

## Sourcing pass, 2026-12-22 (PR 209)

- **Quotes (168 unmatched or unreadable on 12-22 morning, 129 after):** 14 restamped (the words are on the page), WA EO 25-05, Prologis plan, Dona Ana CBA, Idaho H0911 and Alaska SB 250 key terms replaced with the primary text's own words (`notes/refresh/2026-12-22-quote-fixes*.json`, applied with `scripts/apply_quote_fixes.py`). Bill PDFs carry line numbers and hyphenated line breaks, so a key term is a fragment inside one line; copy from the second, unnumbered copy where the PDF has one. Of the 125 still open after the last restamp: 66 are on pages that refuse scripted fetches (33 policies, 19 elections, 12 claims, 2 international; needs a browser read), 51 fetch fine but the wording is not on the page (44 policies, 4 elections, 2 international, 1 claim: mostly paraphrased key terms cited to bill-status pages), 1 is partial and 7 are non-text fields. The paraphrases need the primary text read: for which the bill text still has to be read: OH HB 15, ID H0897, AR HB 1444 (Act 548 text is at arkleg.state.ar.us/Home/FTPDocument?path=%2FACTS%2F2025R%2FPublic%2FACT548.pdf and shows struck text, so the $100M and $2B figures need checking against the engrossed version), MT HB 424, IN HEA 1210, St. Louis 72181, Cincinnati IDC-89, Huntsville, NM SB 235, LA Act 730. NC EO 23 key_terms[1] is on the page but the PDF extraction drops a letter ("orth Carolina"); leave it.
- **Figures backed only by news (109):** all 109 run through `scripts/figure_candidates.py` on 2026-12-22 against their cited sources. Result: 48 have only sources that fail to fetch (bot walls, the proxy), 42 fetched with no match, 17 match only on a third-party page, and 2 first-party-looking hits are other sites' figures (q.com's Clinton page shows Cedar Rapids's $10B; wisconsinwatch and planetdetroit are press). None gained a first-party source, so none was filled (pass-1 rule). Spot reads of Microsoft Mount Pleasant and Crusoe Abilene found press figures that disagree (Abilene: about 57 permanent per the city planning report, 400 per the county, 1,500 to 9,000 construction). Next step is a browser read of the 48 blocked pages and a search for each operator's own site page.
- **Held records:** Seminole and Kickapoo need their own posts (Facebook), which scripted fetches cannot read and which need the owner's signed-in browser. Thailand BOI: the Royal Gazette text was not found; law-firm summaries disagree on the approval pause and the renewable requirement. Korea and India state records: official texts are Korean-language PDFs or unreachable; no adequate English source.
- **Archive:** `scripts/archive_sources.py --lookup 120 --workers 6` run in batches; pending rows fell from 671 to the figure in `source_archive.json`.

### Follow-up, 2026-12-22 (second PR)
- Bill and order text now quoted for VA EO 22, St. Louis 72181, Cincinnati IDC 89, Huntsville, ID H0897 and H0911, AK SB 250, NM SB 235 (the source is now the bill), AR Act 548, OH HB 15 (enrolled), IN HEA 1210 (Indiana DOR synopsis), LA Act 730 (history line). Dropped as unsupported by the text: NM SB 235's Project Jupiter motive, OH HB 15's Certified Territory exemption, utility-ownership bar and effective date (the enrolled text has none of them; the policy's own `date` is still 2025-08-14 and unchecked). OH and NM summaries were edited to match.
- Still paraphrased: MT HB 424 (legislature site unreachable through the proxy), LA Act 730 key_terms[0] (eligibility thresholds; needs the enrolled text), the Hermantown Google claim, NH governor and two election-result statements. NC EO 23 stays as is (PDF extraction drops a letter).
- Archive: Wayback lookups found no existing snapshot for the last 312 pending pages; Save Page Now failed on 20 of 25 tries (news sites refuse it) and the loop was stopped. Retry later or archive by hand.
- UI: Tribal level shows only on Moratoriums and resets to All when you leave. The Moratorium Trends toggle (All/Federal/State/Local) has no Tribal button; add one if tribal records grow past one.

## Browser pass, 2026-12-23 (third PR)

Pages that refuse scripted fetches were read in Pranava's Chrome (Claude in
Chrome: `get_page_text`, or `javascript_tool` with a normalised
`textContent.includes`). Decisions are in `notes/refresh/2026-12-23-browser-fixes-*.json`;
`apply_quote_fixes.py` takes `"browser_checked": true` for words confirmed that way.

- **Done:** Raleigh UDO FAQ, Memphis mayor's order, Fayetteville GA (the answer is
  at `/m/faq?cat=46`, not on the cited page's collapsed list), NY EO 62 (three
  paraphrased terms made verbatim), CA AB 1577, Talen, Axios (OpenAI, Polis, Sanders),
  Blackstone, Real Estate NJ, AJC (the quotes sit in the page's embedded JSON, not
  the visible body, so use `textContent`), the Texas candidate pages, NHPR, Google
  Hermantown (now Minnesota Power's own press release, which the city posts),
  Montana HB 424 (enrolled text from the legislature's API:
  `bearbeta.legmt.gov/docs/v1/documents/getBillText?legislatureOrdinal=69&sessionOrdinal=20251&billType=HB&billNumber=424`,
  readable from the sandbox) and Wisconsin AB 840 (the passed text is Assembly
  Substitute Amendment 1, which carries the 100 MW / 20 GWh threshold the
  introduced bill lacks).
- **Tallies moved:** Trenton OH, El Dorado KS, Boulder City NV and Alhambra CA
  county pages now show later counts than the November snapshots; the records
  carry the new counts with the old ones in `notes`.
- **Not on the cited page (read in the browser):** the two xAI Mayo claims
  (`xai-southaven-*-mayo-2026`) are absent from the Mississippi Today article and
  from a web search; the Daily Memphian profile is paywalled. They stay flagged.
- **Still unreadable:** the Kentucky EO 2026-494 PDF is a Xerox scan with no text
  layer (5 key terms need a human transcription); Chrome's PDF viewer exposes no
  text for the PDFs (Licking and Ashtabula OH results, Maine town returns, PA PUC,
  NV PUC), so those need a different route (download, OCR, or the clerk's HTML).
  x.ai/memphis now redirects to spacex.com.
- **Left alone:** Facebook posts (Seminole, Kickapoo) need a signed-in account;
  TH, KR, IN have no adequate official English text.

### OCR pass and retries, 2026-12-23
- Scanned PDFs the sandbox can download are OCR'd with tesseract (`pdftoppm -r 200`
  then `tesseract --psm 6`) and checked by eye; `apply_quote_fixes.py` takes
  `"ocr_checked": true` and writes that into the field's limitation. Done: KY EO
  2026-494 (5 terms, now verbatim), Clearfield UT, Hazle Township, Sabattus ME
  (read from the image), 10 NV PUC tariff quotes. The NV `aggregation_rules`
  quote and the two Ohio BOE result PDFs (403 from the sandbox) remain.
- Retried with no change: Thailand BOI (only law-firm notes, which still
  disagree; no boi.go.th or Royal Gazette text found), Korea (no English official
  text from MOTIE), India (the UP policy is already in the dataset), the 312
  unarchived pages (Wayback resets every connection from the sandbox today).
