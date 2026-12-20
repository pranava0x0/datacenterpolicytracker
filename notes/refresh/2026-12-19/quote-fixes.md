# Quotation fixes, 2026-12-19

Follow-up to [quote-recheck.md](quote-recheck.md). All 69 quote misses on the 36 listed records were re-fetched today. Decisions are in [quote-fixes.json](quote-fixes.json), applied with `scripts/apply_quote_fixes.py`, which refuses any replacement whose words are not on the fetched page.

## Result

67 of 69 now match their cited page word for word (`probe.find`, the same matcher as the evidence gate). Two remain, both confirmed by reading the document:

- `policies:nc-eo-23-2025` key_terms[1]: the PDF's text layer drops the "N" of "North Carolina Utilities Commission" (both pypdf and pdfminer read "orth"). The rendered page reads "North". Wording kept.
- `elections:wells-me-article5-2026` result: the town clerk's certificate (DocumentCenter/View/8559) is a scanned image with no text layer. Page 2, read as an image, shows "ARTICLE 5 ... YES: 5818 NO: 1282 Blank: 459". Wording kept; evidence stays "unreadable" until it can be OCR'd.

## What changed

- **Checker, not data (12 quotes).** probe.py read PDFs on Linux with a stream parser that split words at font runs ("C o-L ocated", "1 5 years"). It now uses pypdf and pdfminer.six when installed. The FERC Talen order, Duke NC settlement, Oklahoma HB 2992, Wells warrant, Microsoft Mexico PDF and Cochise County notice all match with no data change. probe also drops openai.com's "(opens in a new window)" link label, which split sentences.
- **Paraphrased key terms replaced with the source's sentences** (Texas directives, Saline Township settlement, Loudoun SPEX, OpenAI Stargate Community and Grid Protectors, Turkey TX, Fayette County, Fayetteville Station 93, Oregon committee).
- **Maryland HB 1532**: key terms now quote Chapter 353 itself (mgaleg.maryland.gov Chapters_noln PDF): the specific rate schedule, cost coverage for buildout, registration with the Commission, and the residential-risk intent clause. The Daily Record article moved to resources.
- **Georgia SB 410**: the cited DCD article was about HB 1192 of 2024, a different bill. Source is now the SB 410 bill text on legis.ga.gov; the "failed in the House" term quotes Inside Climate News. "Passed the Senate March 6, 2026" was dropped as a key term: the only sources found (AJC, LegiScan) refuse scripted fetches. The record's date is unchanged.
- **Claims whose cited page never held the quote (re-sourced):** Box Elder "good partner" (now ABC4, Casey Hill's actual words), Linn County $1M per building (now KCRG; the "2% annual escalator" was not found anywhere and is gone), Oracle Saline jobs (now oracle.com), Google Van Buren cost statement (now WKAR quoting Google's blog), OpenAI Saline (the URL now carries the June 2026 groundbreaking post; statement replaced with its cost sentence, and the unsupported 1,400 MW metric removed).
- **Pages that changed since capture:** Meta water page no longer defines "water positive"; xAI's Colossus page now says "SI supercomputer". Statements now quote the current page.
- **Light rewording fixed:** AWS ("direct data center operations"), CoreWeave, Planet Detroit quote marks, Lima x2, Anthropic Colossus, LevelUp, Fairwater (Nadella's words as DCD quotes them), Southaven.

## Still worth a curator's look

- **First-party rule applied (Pranava, 2026-12-19).** Six claims quoted reporters, not companies. Two now quote the company itself: Anthropic's Colossus 1 announcement (anthropic.com) and Meta's LevelUp release (about.fb.com). Four were removed because no company wording could be found: Google Lima infrastructure and Elida schools (only AEDG's and DCD's wording), Google Linn County $1M per building (only KCRG's account of county documents), and Google Van Buren "$1.7 billion" affordability (DTE's figure, not Google's).
- Oklahoma HB 2992's status page needed `&Session=2600`; without it the site shows another session.
- The Internet Archive was offline from this container today, so no Wayback copies were checked for the changed pages.
