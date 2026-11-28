# Approved navigation changes and evidence follow-up

This follows the [original audit](README.md), preserving its November 28
baseline and all original values/URLs. It does not certify every fact.

## Interface

One top navigation surface replaces the page-level tab strips. Its disclosure
menus retain all existing routes; primary destinations are real links.
Community plans and County/state drafts are distinct. Agreement totals are
compact, and agreement metadata follows the title.

At 390px, the first agreement moved from y=694 to y=398; on
desktop, y=443 to y=358. The narrower top row exposes more Home
content, but later destinations require horizontal swipes. Default interaction
totals changed mobile 99→116, tablet 72→83, desktop 74→79. Submenu taps are
counted. The county/state draft and agreement-term paths shortened. See
`uat.md` for the measured trade and changed budgets.

## Every flagged item has a disposition

| Original quote checks | Follow-up |
| --- | ---: |
| Corrected against exact source wording | 10 |
| Confirmed extraction/format differences | 3 |
| Corrected a field's source URL | 1 |
| Supported by a separate resource; field ownership awaits C | 2 |
| Readable source did not establish the quotation | 111 |
| Source text could not be rechecked automatically | 135 |
| **Total** | **262** |

The ten corrections include paraphrased subjects, omitted qualifying words,
and altered sentences. The 25,000-job Stargate estimate spans the announced
sites; its incorrect Lordstown association and operational-job metric were
removed. Original text and values remain in `corrections.jsonl`.

South Carolina's outgoing-governor evidence now uses the result report that
names the outgoing governor; the race and result sources were not replaced.
The Piketon and Argentina records contain terms supported by different
resources. A whole-record source swap would misattribute other terms, so
those source relationships remain explicit pending C.

Of 178 flagged numeric fields, **13 are supported** by source context and
**165 remain unresolved**. The supported figures include stated currencies,
multi-site complexes and prospective capacity; support does not mean realized
spending or operating load. No numeric replacement was justified. Unresolved
figures retain their original values and dated limitations in project notes.
The Project Sail investment and power checks received a supplemental manual
read; the report concerns a proposed campus as of May 22, 2025.

Public records carry dated limitations in their existing summaries/notes.
Claims have an optional free-form `review_note`, displayed beside the quote,
source and relevant summaries. This interim note does not implement the
structured provenance model below, and does not change curated stance,
delivery, tariff-element or pledge assessments. Wording corrections retain
their original capture dates: a correction is not a new announcement.

- [quote-review.json](quote-review.json): all 127 readable misses and 135
  unreadable checks, original field paths, source excerpts and dispositions.
- [numeric-review.json](numeric-review.json): all 178 fields, old values,
  source URLs, scope/unit evidence or the specific evidence still needed.
- [followup-source-audit.json](followup-source-audit.json): 116 remaining raw
  matcher misses: 111 unresolved, three extraction differences and two
  quotations whose source is a separate resource.
- [corrections.jsonl](corrections.jsonl): before values, applied corrections,
  and explicit review limitations.
- [manual-source-checks.json](manual-source-checks.json): supplemental reads.

## Data-model options for C

| Option | Structure | Tradeoff |
| --- | --- | --- |
| **C1: evidence beside existing fields** | Add optional per-field evidence: exact source/quote, site or regional scope, unit/job category, source date, check date and limitation. Bind it to the stated value; identify quoted terms stably. | Smallest migration; preserves current fields and consumers. Recommended first. |
| **C2: typed figures and quoted terms** | Replace bare figures with reported-value objects, and strings with source-owned terms. Separate operating/construction jobs, planned/operating capacity, currencies and as-of dates. | Stronger consistency; broader schema, renderer and export migration. |
| **C3: shared observations** | Append-only observation records connect values and terms to records and source versions; the public view selects the current observation. | Best history and shared-source traceability; largest migration and editing workflow. |

All three must separate a report's publication date, the underlying event date
and the check date. A working link or lexical hit alone cannot establish field
support. Missing evidence means unassessed or unverified, never an inferred
stance, delivery assessment, trust score or blanket verified badge.

Validation: 606 unit checks passed. The full browser run passed 468 of 469
cases; after the plan-anchor correction, all 29 navigation/plan checks and all
four interaction-budget checks passed. Repeat generation was byte-identical
across 40 files. Mobile and desktop screenshots show one navigation row, no
page-level tab strips and no page overflow.
