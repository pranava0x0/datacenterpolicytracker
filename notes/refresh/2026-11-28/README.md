# November 28, 2026 accuracy and evidence audit

The approved accuracy fixes are committed on `vibe/tracker-accuracy-audit`.
This audit records checks and unresolved evidence separately. A successful HTTP
request or a lexical match does not establish a field's scope or legal meaning.

## Changes verified and corrected

- Removed statewide investment totals from Mayes County and Los Lunas site
  investment fields; retained the scope and dated observations.
- Restored Warren County's November 20, 2025 announcement and its $150,000
  fund commitment. The resulting pre-pledge cohort exclusion is deterministic;
  the prior assessment is archived, rather than silently discarded.
- Cited Meta's current Los Lunas fact sheet and distinguished operating jobs
  from peak construction jobs in the visible summary.
- Put Bloomington and Hillsboro's current extensions first; recorded
  Minneapolis's November 21 end so it is excluded from the in-force count.
- Repaired offline Plans and United States place destinations.
- Preserved each international site's stored update source in its record and
  the Updates feed. Farciennes has November 27 reporting and both news URLs in
  the research ledger; its underlying halt date remains unknown. Its original
  permit-filing citation remains visible. No new legal status was assigned.

See [corrections.jsonl](corrections.jsonl), the two prior-observation files,
[news-leads.json](news-leads.json), and [option1-review.json](option1-review.json).

## Full URL and quote pass

All 2,112 originally approved URLs plus eight added citations/news URLs were
freshly attempted: **2,120 unique URLs**. Existing cache entries supplied
baseline fingerprints, never a substitute for a fresh request.

| Automated result | Unique URLs |
| --- | ---: |
| Readable | 1,842 |
| Redirected and readable | 3 |
| Blocked or unreadable | 274 |
| Host DNS failure | 1 |

The checker labels the DNS failure `dead`, but no HTTP 404/410 was confirmed.
The New Mexico legislature PDF and both script-blocked Farciennes reports were
read through the web tool; those additional checks are recorded in
[manual-source-checks.json](manual-source-checks.json). Redirects remain leads
for review, rather than silently replaced source URLs.

Every current citation row has a completed attempt: **3,547 rows**, with no
unchecked citation rows. The enumeration now includes tariff provisions on
their own URLs, country context under ISO country identifiers, and the Power
Costs brief's nested citations. Project updates retain their own source URLs.

Of **1,607 quoted statements**, 1,345 matched extracted source text, 127 need
review, and 135 lacked readable automated evidence. Misses can reflect a changed
page, extraction, language or an inaccurate quotation; they are not automatically
classified as false. The 127 misses comprise 97 policy, 16 claim, seven
international and seven election checks. Source fingerprint changes also include
extraction and page furniture; they are not a count of changed facts.

The numeric worklist covers 366 populated site fields, including non-US money
in its stated currency: 188 numbers occurred in cited text, 158 were absent from
readable extracted text, and 20 had unreadable citations. This is only a lexical
screen. Occurrence does not verify scope, unit, job category, date or currency;
non-English numeric formats can cause misses. No currency or MVA conversion
was inferred.

## Missing or unassessed data

These are completeness counts, not findings that a source contains a missing
value. A year-only announcement is not evidence of an exact calendar day.

| Collection | Records | Unpopulated fields |
| --- | ---: | --- |
| US projects | 196 | 96 investment; 125 jobs; 125 exact announcement dates |
| International projects | 73 | 47 investment; 65 jobs; 46 exact announcement dates |
| Moratoriums | 363 | 46 enactment dates; 192 curated reason tags |

There are 164 records without a readable automated citation, including 21
company profiles without a direct citation row. Linked claims may provide
evidence, but they do not certify every sentence in a company's summary.
Unknown figures and unassessed judgments remain explicit.

## Traceability and method

- [source-urls.txt](source-urls.txt): complete distinct URL inventory.
- [fetch-attempts.jsonl](fetch-attempts.jsonl): fresh request results and timestamps.
- [url-results.json](url-results.json): URL classification and final destinations.
- [citations.csv](citations.csv): record → source → quote-check mapping.
- [records.csv](records.csv): record citation coverage.
- [project-number-signals.csv](project-number-signals.csv): numeric review leads.
- [source-audit.json](source-audit.json): unmatched clauses and access worklists.
- [audit-summary.json](audit-summary.json): totals, limitations and validation.

The initial sweep used 16 host workers, serial requests per host with 1.5-second
spacing, exponential backoff on HTTP 429, and a 60-second wall bound per fetch
and extraction process. Its duration was 336 seconds; three supplemental URLs
were checked afterward. Source text stays in the ignored local cache; this
directory commits metadata and evidence worklists, not copied source pages.
`python scripts/revalidate.py --cached --json /tmp/source-audit.json` rebuilds the core
report when that local cache is present. Without `--cached`, it fetches current
citations again. It does not acknowledge fingerprint changes automatically.

## Validation and UX choices

606 unit tests and 463 browser tests passed. Refresh and preview regeneration
were byte-identical on repeat. Plans works in hosted, portable and native/file
previews, including editable downloads. Interaction totals stayed 99 on mobile,
72 on tablet and 74 on desktop; no budget was raised. The final international
record was checked at 390×844 and 1366×900 without horizontal overflow.

The broader UX choices are in BACKLOG §4: compact the Community benefits
opening; clarify the two kinds of plans; or introduce field-level evidence
scope/date details. They remain owner choices after this accuracy work.
