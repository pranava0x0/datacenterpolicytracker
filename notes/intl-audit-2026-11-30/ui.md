# International actions: UI/UX audit (2026-11-30)

Method: docs/ served locally, Playwright at 390x844 (m-) and 1366x900 (d-). Screenshots in
/private/tmp/claude-501/intl-audit/shots/ (m-/d- prefix; `-full` = full page). Scripts: shoot.py, taps.py.
No repo file edited. No horizontal overflow on any view or country page at either size (scrollWidth - innerWidth = 0 everywhere).
Console errors: none.

Paths below are relative to the worktree root; app.js = docs/app.js, index.html = docs/index.html.

## Findings, ranked by reader impact

### 1. Foreign site, rule and search results land on the country page, not the record. [inconsistency / bug]
- Home search for "Grange Castle" returns a result whose href is `#country/IE` (civicHref, app.js:11365-11367). `#site/<id>` and `#policy/<id>` for a non-US id also resolve to the country page (app.js:1130-1143, "openCountry(rec.country)") and do not scroll to, open or highlight the record. Pauses and rate cases abroad have no record route at all (RECORD_ROUTES has no international branch for them, app.js:998-1006; the branch at 1130 handles only site and policy).
- Contrast: US records open their own detail (`#site/..`, `#moratorium/..`). The reader who searched a named site abroad lands on a page of 5-23 records and must find it.
- Cards carry `data-id` (app.js:10931, 10974) but no `id` attribute (probe: li.id is empty), so no fragment can target them.
- Fix: openCountry(code, {focusId}) that opens the matching `<details>`, adds `aria-current`/a highlight, and scrolls it into view; make civicHref and the record route pass the id; add `#pause/` and `#ratecase/` routes for international ids; give each card `id="rec-<id>"`; add a "Copy link" like the US detail panels. Shots: d-world-site-expanded.png, d-country-IE-full.png.

### 2. Country page: national, subnational and EU records are mixed in one unsorted list, with no level marker. [inconsistency / improvement]
- Data already carries `scope` (national 28, state 15, city 10, supranational 3). Government actions maps it to Federal/State/Local through `govLevel` (app.js:872-879), but that map has no `national` key, and the international view never shows the level at all. On South Korea, a province MOU (Gangwon State), a Seoul district order (Geumcheon-gu) and a national Act sit in one list; the level is only readable by parsing the place string "Geumcheon-gu (Seoul), Seoul, South Korea". See d-country-KR.png.
- EU rules appear in three inconsistent ways: as their own "European Union" country card (3 records), as "EU rules that apply here" at the foot of each member's page (app.js:11235, so Ireland's card count of 16 includes them), and in the Rules tab filed under "European Union". There is no way to see "national only".
- Fix: show the level as a chip on every card using the Government-actions vocabulary (National / State or province / Local / EU-wide), in the cba-kind slot; group the country page's rules as National, then Subnational, then the existing "EU rules that apply here" subhead. Add `national` to GOV_LEVELS display (see 3).

### 3. Rules pane has no level filter; it is the one place Government actions' All/Federal/State/Local would carry over. [inconsistency / improvement]
- Government actions has `#gov-level` (index.html:73-78; setGovLevel, app.js:883) in its section row. International actions has Country / Principle / Status selects only (index.html:1651-1667) and no level control. `#gov-level` is not shown on #world (probe: not visible).
- Recommended: yes, add a level filter to the Rules pane, but with international vocabulary: All / National / State or province / Local / EU-wide, derived from `scope`, as a segmented control in the same position as `#gov-level` (not a fourth select). Reuse the Government control's markup and `aria-pressed` pattern so it reads as one idea; the label differs because "Federal" is wrong for most countries ("National" covers federal states like IN, CA, AU, whose `state` records are the provincial level). Also apply it to Sites (a site has no level; skip) and to the country page sections via the grouping in finding 2.
- Count after filtering already exists in `world-instruments-meta`; keep it.
- Code: worldInstruments/renderWorldInstruments (app.js:11053, 11069), add `x.r.scope` for policy and `jurisdiction_type` for pauses, `jurisdiction_level` for rate cases (data: the one pause is Singapore, jurisdiction_type national; the one rate case is Canada, jurisdiction_level state).

### 4. The tab does not open on its own top line; the stat row sits at the bottom, below the list and below the fold. [bug against AGENTS.md]
- AGENTS.md: "Every tab opens on its own top line (a stat row or a status sentence) before any control." On Countries, the order is heading, search field, 24 cards, then the stat row (index.html:1676, `#world-stats`). On mobile it is 3+ screens down (m-world-countries.png, m-world-countries-full.png); the Rules and Sites panes show no stats at all in the first screen.
- The same global strip also appears under every country page ("24 Countries, plus EU rules / 56 Rules ..." on Kenya, shot m-country-KE.png), where it describes the world, not Kenya. It is outside `#world-panes`, so it is not hidden when a country opens.
- Fix: move `#world-stats` above the subtabs (as Moratoriums does, d-gov-moratoriums-reference.png) and hide it with `#world-panes` when a country page is open (or replace it on country pages with that country's counts, which already exist in countWords).

### 5. Counts disagree across the three places they appear. [bug]
- Subtab pill: Countries 24, Rules 58, Sites 74. Tiles: "24 Countries, plus EU rules", "56 Rules and programmes", 1 Pauses, 1 Rate cases, 74 Sites. Task brief and data say 25 incl. EU. The Rules pill (58) is policies + 1 pause + 1 rate case (`worldInstruments`, app.js:11053), but the tile for policies is 56; a reader sees 58 and 56 side by side. The pane title is "Rules" yet contains a pause and a rate case. The label "Countries, plus EU rules" is a figure plus a hedge; it is the kind of qualifier AGENTS.md allows only when it changes understanding, but it also does not tell the reader the EU card is the 25th card in the list (24 countries, 25 cards).
- Country cards: "Ireland 16 records" includes 3 EU rules that are not Ireland's own (app.js:10897-10908 via intlRecordsFor); the card for the EU says 3.
- Fix: tile "58 Rules and pauses" or rename the pane "Rules and cases" consistently; show "25 Countries and the EU" or count the EU on its card consistently; leave EU rules out of a member's card count or say "+3 EU".

### 6. Sparse country pages (Kenya, EU) render empty headings as a stack of "Nothing recorded yet." [improvement / over-explaining]
- Kenya (m-country-KE.png): five section headings, four of which read "Nothing recorded yet." The page is 1 site plus 1 curated fact hidden behind "Background and sources". Sections are forced to render at app.js:11217-11230 ("honest absence" comment). The intent is right; the effect is a screen of empty headings, and it reads as noise against "no over-explaining".
- The empty-state wording also does not say what was checked ("not yet reviewed" versus "none exists"); `last_reviewed` (2026-10) is in the data and unused.
- Fix: replace the empty sections with one line under the title: "No rules, pauses or rate cases recorded. Reviewed Oct 2026." (use `c.last_reviewed`), and render only the sections that have records; keep the explicit "Not stated" for the missing regulator ("Regulators: Not stated" is absent today for KE, which has 0 regulators; the row is silently omitted at app.js:11251).

### 7. Country page chrome: the primary nav and subnav scroll out of view, Back is the only control, and an unknown code fails silently. [bug / improvement]
- openCountry does `scrollIntoView({block: "start"})` (app.js:11273) and `#world-country` replaces the pane. At 390 and 1366 the page opens with "← All countries" at the very top and no tab bar (m-country-IN.png, d-country-KR.png); the current section is not visible until the reader scrolls up.
- `#country/ZZ` (and any unknown code) silently falls back to `#world`/Countries, with no message (probe: hash becomes `#world`, panes shown). Lower-case `#country/in` works.
- Fix: scroll to the country title rather than the panel top, or keep the header in view (sticky subnav); show "No country with code ZZ" above the list on a bad code.

### 8. The record card is not as informative closed as open; the closed card hides the status line the Government tabs show. [improvement]
- Cards are closed `<details>`; closed shows title, status chip, kind and place/date. This is good and compact. But the date is missing silently for the 16 undated policies (Geumcheon-gu shows only the place; no "Date not stated"), contrary to "explicit unknowns" (app.js:10937: `p.date ? formatAsOf(p.date) : null`). Sites show a year, not "Announced 2024"; the chip text "Announced" followed by "2024" is fine.
- Fix: add "Date not stated" to cba-facts when `p.date` is absent (policy card, app.js:10937; pause card 10966 likewise).

### 9. Sites abroad cannot be found without scanning 74 cards. [improvement]
- Sites subtab (index.html:1671-1673) has no country filter, no status filter, no search, no sort indicator (m-world-sites.png). The Rules pane has Country, Principle, Status; Sites has nothing. The primary "Sites" tab (US Explorer) does not include international sites at all (probe: "Grange Castle" absent from #explorer), and there is no cross-link either way.
- Fix: add the same Country select and a text search to the Sites subpane (reuse `#world-country-filter` populate code at app.js:11146); add a one-line link from the Explorer ("Sites outside the US: 74") to `#world/sites`.

### 10. Site notes leak schema vocabulary. [bug (content)]
- The expanded Google Grange Castle card says "announced_year is the year of that refusal ..." (m-world-site-expanded.png; record ie-google-grange-castle `notes` in data/seed). Field names are internal. Rewrite in seed as "Listed under 2024, the year of the refusal." Also the same source link (Newstalk) appears twice in one site (once under the site, once under the response), and the site updates list shows the date and an unlabelled text line.
- Fix: seed data edit plus a lint in tests that rejects `_year`, `_url`, `_slug` inside `notes`.

### 11. Site records are not linked to their country's policies. [improvement]
- Policies have `related: []` for all 56 policies (probe: none non-empty); sites carry no `policy_ids`. A site card never says "this site falls under the Irish CRU Large Energy Users decision"; the only join is the country (page-level). The EU rules apply to members through `applies_to` only.
- Fix (small): on a site card, render a "Rules in <country>" line linking to `#country/XX` anchored at the Rules section; on a country page, tag each site with the national rule it is subject to only when the curator supplies `related` (do not infer, per "judgments are curated").

### 12. Rules sort order differs between the Rules pane and the country page. [inconsistency]
- Rules pane: newest first by date (`worldInstruments` sorts descending). Country page: raw seed order (KR dates read Sep 2026, none, May 2026, Dec 2024, Mar 2023, Jul 2026, Aug 2026, Aug 2026, Jun 2025; probe in taps.py). The "newest policy" for a country is therefore not the first card.
- Fix: sort `rs.policies` by date descending, undated last, in intlRecordsFor (app.js:10890-10905).

### 13. Translation labelling and sourcing are good; small gaps. [improvement]
- Non-English quotes carry `lang`, the original text, and a labelled translation block (`quoteBlock`, app.js:10841-10855); 0 non-English policies or claims lack a translation (data probe). `sourceLine` adds " · in Korean". Every card ends with a visible source link; "Field sources · N unverified fields" is a visible footnote (m-country-KR-expanded-quote.png). Gap: the source language note appears only after the title of the link, and the quote's language is not named next to the quote itself; add "Korean original" above the blockquote (one short label) so the translation label has a counterpart.
- English summaries are shown above the verbatim key terms; per AGENTS.md "quote, don't paraphrase" is satisfied for key_terms.

### 14. Heading and sub-line hygiene. [improvement, minor]
- The `<h2>International actions` repeats the primary tab label exactly (index.html:1622), as the other views do (Moratoriums); acceptable. No eyebrows found on #world or country pages. No stacked sub-lines except the country page's muted count line under the name ("9 rules · 5 sites · 3 company statements"), which is a fact line and fine.
- Country cards show "5 records" under the name, a small stacked sub-line; consider "5" with a unit beside it, per "a figure's unit sits beside it".

## Comparison with Government actions
- Government has one level control (All/Federal/State/Local) in the subnav row, applied across moratoriums, laws, agreements, tariffs, rate cases and elections (`govLevel`, app.js:872). International has no equivalent, `govLevel` ignores `national`, and nothing says which of the 56 rules are national, provincial, municipal or EU-wide except the place text.
- Government tabs open on a stat row, then controls (d-gov-moratoriums-reference.png). International puts the stat row last (finding 4).
- Government records have their own URLs and detail panels; international records only have the country URL (finding 1).
- So: yes, give Rules a level control in the same row position with international wording (finding 3); and show the same level chip on country-page cards so national, subnational and EU read the same in both places.

## Tap and scroll counts, cold Home to target (mobile 390x844 / desktop 1366x900)
Method: same as `world_country` in tools/interaction_cost.py (tab tap, card tap, see record). The primary nav now has "International actions" as a direct tab (nav row scrolls sideways on mobile; "International actions" is partly cut off at the edge in m-world-countries.png, so 1 side-swipe may be needed on a cold phone).
- Country page (e.g. Ireland): 2 taps (International actions, country card). 3 with a swipe on mobile if the tab is off-screen.
- A country's newest policy (via the country page): 2 taps, then scan, because the list is unsorted (finding 12), and 1 tap to open the card for its quote: 3 taps plus up to 1 screen of scrolling (policies are at the top). Via the Rules pane: 2 taps (tab, Rules), then 1 country select (tap plus option = 2 actions) = 4 actions; the first card is then the newest overall for that country. The unsorted country page is thus the worse path today.
- A site abroad: via country page: 2 taps + 1.1 screens (Ireland) / 2.1 screens (India) / 2.7 screens (South Korea) of scrolling on mobile (0.9 / 1.7 / 1.9 on desktop) + 1 tap to open = 3 taps + 1-3 swipes. Via Sites subtab: 2 taps then no filter; Grange Castle is 1st card by luck, a site later in the list is up to ~74 cards. Via Home search ("Grange Castle"): 1 typed query + 1 tap on the result = 2 actions, but it lands on the Ireland country page (finding 1), so add 1-2 swipes and 1 tap to open: 4-5 actions in total.

## Passing checks
- Mobile overflow: none on #world (3 subtabs), IN, KR, KE, EU.
- Deep links: `#country/IN|KR|KE|EU` work on cold load; `#country/in` normalises; `#world/sites` etc. retain subtab. Back from a list-opened country returns to `#world` and the list; a deep-linked country's "← All countries" closes in place to `#world`; Back from a country to another view and forward both restore correctly (dbg2.py).
- No eyebrows; status colours carry status only; every card has a visible source link; non-English quotes carry labelled translations.
