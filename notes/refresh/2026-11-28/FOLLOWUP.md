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
C1 below assigns those sources to the individual terms.

Of 178 flagged numeric fields, **13 are supported** by source context and
**165 remain unresolved**. The supported figures include stated currencies,
multi-site complexes and prospective capacity; support does not mean realized
spending or operating load. No numeric replacement was justified. Unresolved
figures retain their original values and dated limitations in project notes.
The Project Sail investment and power checks received a supplemental manual
read; the report concerns a proposed campus as of May 22, 2025.

Public records carry dated limitations in their existing summaries/notes.
Claims have an optional free-form `review_note`, displayed beside the quote,
source and relevant summaries. These interim notes remain alongside C1 metadata below and do not change curated stance,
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
| **C1: evidence beside existing fields** | Add optional per-field evidence: exact source/quote, site or regional scope, unit/job category, source date, check date and limitation. Bind it to the stated value; identify quoted terms stably. | Smallest migration; preserves current fields and consumers. Selected and implemented below. |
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

## C1 implemented — field evidence

All **1,607 audited quotation fields** and **366 numeric fields** now have
value-bound evidence: **1,973 entries across 1,024 records**. Fifteen reviewed
quotations and thirteen numeric fields are supported by the cited source;
**1,945 fields remain explicitly unverified**. An automatic text or number
match establishes neither scope nor meaning. Argentina's secondary legal
paraphrase stays unverified; Piketon's separate funding source belongs only to
its funding term. These are field checks, not grades for entire records.

Each entry records its current value, review status/basis, scope, canonical
unit, source unit, currency, job category, as-of period, event date, check date,
limitation, and source URLs/excerpts/publication dates. Missing information
shows **Not stated** in the UI and CSV and `null` in companion JSON. A source
publication date is never filled from an event or capture date. The Project
Sail article's independently confirmed publication date is May 22, 2025.

Open **Field sources** on a record or quotation to inspect and export it.
The collapsed label also shows its unverified-field count.
Existing CSV exports retain their columns and add evidence JSON where the
rows show individual fields; adjacent **Field sources CSV** buttons provide
readable rows for the exported cohort. PDF reading copies include a field
source appendix with printable URLs. The footer links the complete
[`field_sources.csv`](../../../docs/data/field_sources.csv). Per-dataset
`*.evidence.json` companions carry structured evidence and load with their
view; the main JSON payloads and Home's first paint stay unchanged.

Schema validation rejects stale values and reordered terms. The browser
downgrades mismatched cached evidence to unverified instead of applying an
old review to a new value. The historical backfill refuses to overwrite later
value or metadata edits. Check metadata creates no news events; original
capture dates and curated judgments remain intact.

Implementation: `schema.py`, `refresh.py`, `docs/field-evidence.js`, and
`scripts/backfill_field_evidence.py`. Coverage and migration fingerprints:
[`field-evidence-summary.json`](field-evidence-summary.json).

Validation: 625 unit checks and the full 473-case browser suite passed. After
containing the record-tab overflow on narrow screens, all 18 focused source
and navigation checks passed at phone and desktop sizes. Standalone preview
verification passes; 88 seed/generated files are byte-identical on a repeat
backfill, refresh and preview build. C1 does not change existing values or
turn lexical matches into supported fields.

Fresh C1 interaction measurements remain mobile 116→116, tablet 83→83 and
desktop 79→79; all default/expanded paths complete, with one map-load retry.
No budgets changed. The complete CSV ledger also downloads from the portable
offline preview without a network request.

Large PDF ledgers render in bounded canvas chunks and append to one PDF,
preventing the full source appendix from exceeding browser canvas limits.
A real 30-claim export produced a 22-page PDF; a regression check confirms
that the complete 409-claim appendix retains every field across bounded
chunks. The final source/export browser checks pass independently.
