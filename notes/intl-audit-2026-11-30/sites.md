# International sites audit (projects/claims/responses) — 2026-11-30

Read-only. Only side effect: `.revalidate_cache/` (gitignored) created by revalidate.py in the worktree.

## A. Announced projects: status changes (backed by fetched page + exact quote)

### kr-kakao-ansan — STATUS CHANGE: announced -> operational
- Evidence: https://www.kakaocorp.com/page/detail/10755?lang=ENG (Kakao press release, 26 Sep 2023)
- Quote: "Kakao's first in-house data center, Kakao Data Center Ansan, has completed construction and is ready for full-scale operation"
- Corroboration (search only, not fetched): Kakao press tour/launch 12 Jun 2024 (DCD "South Korea's Kakao launches data center in Ansan").
- Proposed edit: status `operational`; add update (date 2023-09-26, kind completion) citing the URL above; drop the "that was not checked, so status stays announced" sentence from notes. The 400bn KRW figure is still the 2020 plan, not an outturn cost.

### mx-cloudhq-queretaro — FIGURE CHANGED (not status)
- Search result (intelligentcio, 19 Oct 2026, fetch returned 403, so NOT quotable): CloudHQ raised planned investment to almost US$6 billion, "construction progress ... reviewed" with the state governor.
- Proposed: lead only; needs a fetched English/Spanish page (try Querétaro state govt release) before any edit. Current record (US$4.8bn, 25 Sep 2025) stays correct as "as stated at announcement".

### ar-aws-bahia-blanca — likely stalled, status unprovable
- https://www.cronista.com/infotechnology/it-business/amazon-quiso-invertir-us-800-m-en-la-argentina-pero-se-pincho-a-que-pais-vecino-podrian-mudarse (published 9 Feb 2021): "La inversión prevista por Amazon en Bahía Blanca, hoy en día en revisión, es de US$ 800 millones."
- https://www.iprofesional.com/tecnologia/457187-... (12 Jun 2026): "el proyecto de AWS quedó en pausa" — quoted from SkyOnline's director; the article does NOT name Bahía Blanca. Do not change status. Proposed: add note "Cronista (9 Feb 2021) described the investment as 'en revisión'; no construction or completion source found." Keep `announced`.

### Checked, no change (record already current or no newer evidence)
- ie-google-grange-castle: record already has the 23 Sep 2026 An Coimisiún Pleanála grant (case PL06S.320852). OK. Note the linked response `ie-resp-grange-castle-council-refusal` is a 2024 refusal that was overturned on appeal; consider a pointer in its summary.
- gb-nscale-loughton: record already has council grant (Capacity, 6 Jul 2026) and Microsoft exit (19 Oct 2026). OK.
- ar-stargate-argentina: Chequeado 15 Oct 2026 already recorded; no construction. OK.
- kr-stargate-korea: JoongAng Daily "stuck at starting gate" already the source; OpenAI says update by year-end. No change.
- se-brookfield-strangnas: only Jun 2025 coverage found; no change.
- fi-sesterce-jamsa-kaipola: Oct 2026 announcement; town manager says permits outstanding; no change.
- kr-naver-sejong: Oct 2026 Brookfield US$9bn financing agreement reported (mt.co.kr search hit, not fetched); no groundbreaking found. Record has 1 update; check whether it includes the October financing. No status change.
- in-reliance-vizianagaram: approvals/land allotment only (May 2026); no foundation stone found for this site (the Vizag foundation stones are Google's, Apr 2026). No change.
- ca-google-beauharnois, gr-microsoft-attica: no 2026 status source found. gr-microsoft-attica: Microsoft's own page says "Microsoft is building a datacenter in the Attica region" (search snippet) which may mean the record's `announced` is stale, but no fetched dated page; flag for a fetch of https://local.microsoft.com/communities/emea/greece.
- gb-google-thurrock-arena-essex: application 25/00573/OUT undecided; Thurrock expects ruling early 2027 (aggregator citing Wired 9 Nov 2026; secondary). No change.
- gb-google-waltham-cross: The Register describes it as newly opened; it is not in the announced list (checked: not announced). n/a.


## B. Mechanical pass (scripts/revalidate.py --only international, 271 unique URLs, 378 source rows)
Report JSON: /private/tmp/claude-501/intl-audit/revalidate.json. In-scope lists (projects 107 rows, claims 87, responses 39):
- Dead links in scope: 0. (Only dead: `international.countries` CL https://minciencia.gob.cl redirects to https://minctci.gob.cl:443/ — out of scope, ministry renamed.)
- Changed pages: 0 (first run, no prior fingerprints, so "changed" cannot appear until the next run). Stale statuses: 0. Unchecked: 0.
- Quote misses in scope: 2 claims, both on the AWS Mexico fact sheet PDF (details below). Other 6 misses are countries/policies (alberta.ca/datacentres/grid x4, ambiente.gub.uy PDF, vero.fi) — out of scope but listed in the JSON.
- Blocked (bot wall) in scope: 5 projects + 1 response + 4 claims (below). All URLs: googlecloudpresscorner x2, DCD Farciennes, metacareers Singapore, odense.dk.
- Normalized exact-substring check against cached page text: 79 of 83 claims with cached text match exactly; 4 had no cached text (the blocked Google press-corner claims).

### mx-claim-aws-queretaro-aquestia-water — QUOTE MISMATCH (content, not formatting)
- URL: https://sustainability.aboutamazon.com/aws-sustainability-fact-sheets/aws-fact-sheet-mexico.pdf
- Stored: "Querétaro: In partnership with Aquestia, we installed valves, controllers, and communication equipment in 11 measured districts, benefiting 12,500 people and projecting savings of 130 million liters per year."
- Page (PDF text, fetched today): "Querétaro: In partnership with Aquestia, we installed valves, controllers, and communication equipment in 11 measured districts, expected to save approximately 1 billion liters of water annually."
- "12,500 people" and "130 million liters" appear nowhere in the PDF. Either the fact sheet was revised after capture or the quote was altered.
- Proposed edit: replace the statement with the current wording, or remove if the earlier version cannot be evidenced. Re-check the claim's field_evidence value.

### mx-claim-aws-queretaro-think-big — false miss
- Same PDF. The text layer splits words ("Ama zon"); the sentence is present: "AWS, in collaboration with the State Government and the Municipal Government of Querét aro, launched the Ama zon Think Big Space in 2026". No edit.

### Claims stored as one quote but stitched from non-adjacent sentences (no ellipsis)
1. in-claim-amazon-thane-water — https://www.aboutamazon.in/news/aws/thane-data-centre-amazon
   Stored: "...125 kilolitres per day (KLD). 115 KLD is treated sewage water for landscaping and irrigation, supplied by the Thane Municipal Council (TMC)."
   Page: "...125 kilolitres per day (KLD). Of that, 10 KLD is for basic human needs, including restrooms and drinking water for employees, and 115 KLD is treated sewage water for landscaping and irrigation, supplied by the Thane Municipal Council (TMC)."
   Edit: restore "Of that, 10 KLD is for basic human needs, including restrooms and drinking water for employees, and" (the omission changes the water split), or split into two claims.
2. in-claim-amazon-india-cooling — https://www.aboutamazon.in/news/aws/amazon-data-centre-water-energy-india
   Stored sentence 1 then "We take utmost care to ensure that our data centres do not draw or divert power..." Page sentence 2 is "Very little potable water is used on site for basic human needs... Some water may be used for landscaping or biodiversity maintenance, but..." — the stored sentence 2 is from later in the page.
   Edit: split into two claims, each one contiguous quote.
3. in-claim-amazon-mumbai-education — https://www.aboutamazon.in/news/aws/amazon-data-centre-community-mumbai
   Stored: "...12,000+ public school students annually. Amazon has helped upskill over 230 youth..." Page: "...12,000+ public school students annually through partnerships with Learning Links Foundation and PiJam Foundation. Students have access to hands-on STEM learning..." 
   Edit: split into two claims; keep the partner names.

### Blocked pages checked by hand (WebFetch), both quotes confirmed verbatim
- be-claim-google-st-ghislain-jobs, be-claim-google-st-ghislain-energy (…2025-10-07-Google-Announces-New-EUR5-Billion… page): both HIT. be-resp-st-ghislain-wallonia-government shares this page, not separately re-read (could not locate the VP quote text via fetch tool; summary-only).
- se-claim-google-horndal-jobs, se-claim-google-horndal-fund: both HIT.
- Still not machine-verified: be-google-farciennes (DCD, blocked), sg-meta-tanjong-kling (metacareers.com), dk-meta-odense (odense.dk 2017 press release), be-resp-st-ghislain-wallonia-government (quote text).

## C. Responses: stance review (DESIGN.md rubric, "negative" needs opposition on the record: lawsuit, NOI, formal complaint, denial, residents quoted by name; when in doubt choose mixed)
Responses have no verbatim quote field (summary only). Token overlap of each summary with its cached page was checked: 38 of 39 sources contain the summary's names/figures (lowest: cl-resp-cerrillos-sea-2021 9/15 tokens, source cpichile.org reprint, in-resp-tarluvada 4/5). The 39th (be-resp-st-ghislain-wallonia-government) is blocked.
Counts: 30 negative, 6 positive, 3 mixed. 24 of the 30 negatives are single_source=True and flagged as such.

Stance problems (proposed: change to `mixed`, or reword):
- in-resp-vizag-reel-takedown-restored-2026-09 (negative, journalist) — https://internetfreedom.in/dirty-data-reel-on-googles-vizag-data-centre-back-online-in-india-after-111-day-takedown/ — the summary is a blocking-order timeline; no opposition to the project by a named party. Proposed: mixed, or drop (it is about speech, not the project).
- in-resp-vizag-stop-account-restricted-2026-09 (negative, ngo) — https://thesouthfirst.com/andhrapradesh/hrf-condemns-restriction-of-stop-vizag-data-centers-instagram-account/ — HRF condemns the account restriction, not the project per the summary. Proposed: mixed or reword to say what HRF opposes.
- in-resp-vizag-wall-collapse-2026-09 (negative, journalist) — https://thesouthfirst.com/andhrapradesh/data-center-boundary-wall-collapses-in-simhachalam-doubts-raised-over-environmental-clearances/ — "Residents suspect"; no named resident or formal complaint in the summary; cached text had no attributed speaker. Proposed: mixed.
- in-resp-vizag-clearance-guardian-2026-09 (negative, journalist) — https://thenextweb.com/news/google-india-ai-datacentre-andhra-pradesh-land — second-hand reporting of the Guardian. The page does name a farmer ("One farmer, P Venkat Rao ... 'I am a farmer, without my land I am nothing,' Rao told the Guardian"), so negative is defensible if the summary names him; add the name or use mixed.
- cl-resp-quilicura-quili-ai (negative, ngo) — summary itself says the coordinator's aim was awareness "not to oppose AI" and the action "was not aimed at one operator". Proposed: mixed.
- cl-resp-huechuraba-tribunal (negative, residents) — a tribunal DISMISSED the claim and the page headline is "Justicia ambiental da luz verde al proyecto". The formal claim satisfies "lawsuit filing", but the claimant is unnamed and constituency should be the primary speaker (tribunal = regulator, or the claimant by name). Proposed: name the claimant or set mixed.
- in-resp-vizag-moratorium-demand-2026-10 (negative, ngo) — unnamed "activists" in the summary; the AFP page names farmer Chandala Sadamma. Proposed: name the group/person who demands the moratorium, else mixed.
- gb-resp-waltham-cross-residents-2026 (negative, residents) — The Register quotes unnamed residents ("one resident claiming: 'We haven't had the opportunity to object'"); the project is already built (newly opened). Meets "news report quoting affected residents" only weakly. Low priority; optional mixed.
- ie-resp-grange-castle-council-refusal (negative, local_government, 2024) — valid denial, but the 23 Sep 2026 grant on appeal reversed it; ie-resp-grange-castle-appeal-grant is present. Proposed: add "reversed on appeal 23 Sep 2026" to the refusal summary.
- ie-resp-aws-cruiserath-appeal (negative, ngo) — formal appeal, fine; the Commission still granted permission (stated in summary). OK.
Positive/mixed: no rubric problem found. be-resp-st-ghislain-wallonia-government and in-resp-vizag-state-water-assurance-2026-08-18 are official statements (positive is by rubric "city statement"); OK.

## D. Money stored as USD
- No `claimed_investment_usd` or `value_usd` anywhere in projects/claims/responses (checked all keys, all values null/absent).
- `Money` with currency USD is used 14 times; in 12 the source states USD, which is allowed ("as stated"). Problem records:
  - ca-microsoft-levis — amount 500000000 USD, as_stated "$685 million CAD ($500 million USD)". The source's primary figure is CAD; USD is the parenthetical (and BetaKit's headline uses USD). Proposed: amount 685000000 CAD, keep as_stated (or keep USD only if the source's lead figure is USD; source title says "$500-million USD").  Low severity; judgment call.
  - in-google-visakhapatnam — amount INR 875,200,000,000 with as_stated "Rs 87,520 crore (USD 10 billion)" while source_title says "USD 15 billion" and the Google blog says $15 billion. Not a USD-storage violation, but the as_stated and title conflict; notes explain "site figure" so OK.
  - ar-stargate-argentina as_stated "up to $25 billion" — source is a Spanish-language/English release giving US$; fine.
  - au-microsoft-kemps-creek stored AUD with "$300 million" inferred AUD (currency not printed) — notes disclose inference. OK.
  - Claim metrics (mx-claim-aws-queretaro-investment, -community-fund) use unit USD; statements are in USD. OK.
- Statements/notes mentioning US$ (jp-claim-microsoft-japan-investment "$10 billion", in-claim-microsoft-india-investment "US$17.5 billion") are verbatim quotes, no stored USD field. OK.
- Non-USD records: mx-cloudhq-queretaro "4 mil 800 mdd" is USD (mdd = millones de dólares): OK.

## E. Counts
- Projects 74 (47 announced, 14 construction, 12 operational, 1 withdrawn); claims 87; responses 39 = 200 records.
- Machine checks: 378 source rows over 271 unique URLs; dead 0 in scope; blocked 10 URLs (5 projects, 1 response, 4 claims; 4 claims + Horndal/St Ghislain quotes confirmed by hand).
- Claim quote check: 87 claims; 83 clean (79 exact match + 4 hand-verified on blocked pages); 1 content mismatch (mx-claim-aws-queretaro-aquestia-water); 3 stitched quotes (in-claim-amazon-thane-water, -india-cooling, -mumbai-education). The Think Big claim was a false miss (PDF text-layer spacing).
- Responses: 39; stance problems 7 firm (reel, HRF account, wall collapse, quili-ai, huechuraba, moratorium-demand, clearance-guardian) + 2 soft (waltham-cross, grange-castle refusal note).
- Announced projects searched: 18 (Grange Castle, Loughton, Stargate AR, Stargate KR, Brookfield Strängnäs, Sesterce Jämsä, Beauharnois, Attica, Bahía Blanca, Naver Sejong, Reliance Vizianagaram, CloudHQ, Kakao Ansan, Thurrock, Waltham Cross [not announced]).
- Status changes found with a fetched page + exact quote: 1 (kr-kakao-ansan announced -> operational). Leads without quotable page: mx-cloudhq (investment up to ~US$6bn, Oct 2026), gr-microsoft-attica (possible construction), ar-aws-bahia-blanca (stalled).
- Fetches used: 11 WebFetch + 17 WebSearch; plus 1 probe on the PDF.

## F. Records that could not be machine-verified
be-google-farciennes (DCD blocked), sg-meta-tanjong-kling (metacareers.com), dk-meta-odense (odense.dk), be-resp-st-ghislain-wallonia-government (quote text; page blocked), and 231 field_evidence entries remain unverified by design (only 6 supported). All response summaries are paraphrases with no verbatim to match, so response verification is token-overlap only.
