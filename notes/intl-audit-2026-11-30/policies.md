# International policies audit (2026-11-30)
Method: every source_url fetched with curl (browser UA; PDFs via scripts/pdftext.js PDFKit); every key_terms string normalised and substring-matched against fetched text (script: /private/tmp/claude-501/intl-audit/check.py, output check_out.txt). Status searches for the 18 proposed via WebSearch + WebFetch of government/primary pages.
Liveness: all 58 source_urls returned HTTP 200 (none dead, none blocked). Note: ca-ab pages are JS-shell (see below).
Quote check result: 53 of 56 policies pass every key_terms string verbatim (after whitespace/quote normalisation). Misses: fi-datacentre-electricity-tax-2026, ar-super-rigi-2026 (3rd term), ca-ab-data-centre-regulation-2026, ca-ab-aeso-interim-allocation.

## STATUS CHANGES (proposed -> later stage)

### kr-grid-impact-assessment-2024  (status change; also stale threshold/scoring)
- Record: proposed; summary "re-notified draft rules ... technical, non-technical and policy items ... pass mark 70 of 100 ... stays proposed". Source: kharn.kr (industry trade press, Korean) = weak source.
- Evidence: Korean government press release, https://m.korea.kr/briefing/pressReleaseView.do?newsId=156789255 (fetched 2026-11-30, Ministry of Climate, Energy and Environment 기후에너지환경부, formerly MOTIE for energy).
  Quote: "'전력계통영향평가 제도 운영에 관한 규정' 고시 11월 16일 시행"
  Quote: "수도권 입지 데이터센터는 통과점수를 75점으로 차등 부여하여 분산 유도"
  Quote: "수도권 데이터센터 점수 상향(70점→75점)"
- Caveat: Korean-language source; rule says change records only from English sources. Search coverage (etnews 20261113000210, Korean) says weighting is now 55 technical / 45 non-technical, differing from the record's 60/20/20. Need an English official page before editing.
- Proposed edit: status proposed -> in_effect (effective 2026-11-16, notice issued by MCEE), replace summary threshold with 70 (general) / 75 (capital region), drop "re-notified draft" wording and the 60/20/20 weighting; replace source with the ministry notice/press release. Hold until an English version or curator override.

### kr-ai-datacenter-special-act-2026  (status refinement)
- Record: proposed, "in force around February 2027 ... no 'enacted, not yet in force' status".
- Evidence: https://www.mt.co.kr/en/tech/2026/09/09/2026090910103788638 (English, Money Today, fetched).
  Quote: "The AIDC Special Act, promulgated on June 9, will take effect on March 10, 2027."
  (shinkim.com/eng/media/newsletter/3270 still says "scheduled to take effect in February 2027" - older.)
- Proposed edit: summary: "promulgated 9 June 2026; takes effect 10 March 2027" (replace the February 2027 date); keep as not-yet-operative (or enacted-not-in-force if a vocabulary value is added). Source is Korean daum.net aggregator (v.daum.net) - weak; the English Money Today page above is a better citation, still press not government. Ideally the MSIT English release.

### ar-super-rigi-2026  (status refinement + weak source + quote miss)
- Record: "sent to the Chamber of Deputies ... later stages were not verified". Source is dplnews.com (trade aggregator).
- Evidence: https://www.diariouno.com.ar/politica/diputados-aprobo-el-super-rigi-el-proyecto-atraer-megainversiones-tecnologicas-n1569247 (fetched; Spanish, press, 2026-06-25).
  Quote: "La Cámara de Diputados de la Nación otorgó media sanción al proyecto de ley que establece el denominado Súper RIGI"
  Quote: "130 votos a favor, 106 en contra y siete abstenciones"
  Quote: "pasa ahora formalmente a la consideración de las comisiones de la Cámara de Senadores"
  Search coverage (iprofesional 2/9/2026): Senate committee dictamen stalled; changes accepted would send it back to Diputados. No Senate floor vote found. Government source (hcdn.gob.ar / senado.gob.ar expediente) not fetched.
- Quote miss: key_terms[2] "La primera obliga a las empresas que instalen centros de datos a construir sus propias subestaciones eléctricas" is not on the dplnews page (the record admits it is supported by the eldiarioar resource). Move this term's source to the resource or drop.
- Proposed edit: add "Chamber of Deputies gave half-sanction 24-25 June 2026 (130-106, 7 abstentions)" to summary; still proposed. Replace dplnews.com with the official bill page (hcdn.gob.ar) and source_lang es.

### gr-draft-grid-connection-bill-2026  (status change candidate, unverified from primary)
- Record: draft bill; source balkangreenenergynews.com (trade press).
- Evidence: search results (greekcitytimes 2026-11-11, iefimerida) say the wider electricity-market bill reached full parliament in November 2026 and the minister said data-centre compensatory fee would rise; no passage found; greekcitytimes returned HTTP 403 to WebFetch. No primary (hellenicparliament.gr / ministry) page fetched.
- Proposed edit: none yet; flag as likely "tabled in parliament" - recheck on hellenicparliament.gr. Source remains aggregator/trade press (weak).


### br-pecem-consultation-recommendation  (status change: escalated to lawsuit)
- Record: recommendation of 19 May 2026 to Semace; "The recipients had 30 days to respond"; instrument government_framework. Source mpf.mp.br (first-party, Portuguese; live, quotes match).
- Evidence: https://www.mpf.mp.br/o-mpf/unidades/pr-ce/noticias/mpf-e-dpu-vao-a-justica-para-impedir-operacao-de-data-center-no-complexo-do-pecem-em-caucaia-ce (fetched; dated 10/09/2026 09:59; Portuguese).
  Quote: "O Ministério Público Federal (MPF) e a Defensoria Pública da União (DPU) entraram com uma ação civil pública"
  Quote: "que a Semace não emita a licença de operação nem qualquer outro ato que autorize o funcionamento do data center"
- Proposed edit: append to summary "On 10 September 2026 MPF and DPU filed a public civil action asking that Semace not issue the operating licence"; consider a second resource URL. Source is Portuguese (rule: English sources only) so hold or curator-approve.

## QUOTE MISSES / DRIFT

### ca-ab-data-centre-regulation-2026  (quote miss; page rewritten)
- URL live (HTTP 200) but https://www.alberta.ca/datacentres/grid now reads (full page text, curl + WebFetch): "Data centres must show they will not put grid reliability at risk before the Alberta Electric System Operator (AESO) approves a connection." ... "Through the Utilities Statutes Amendment Act, 2025, projects that bring their own power supply are prioritized."
- Not on page: "The Data Centre Regulation (June 2026) directs the AESO to prioritize projects tethered to dedicated new generation or storage." No mention of the Data Centre Regulation at all.
- Proposed edit: replace key_terms[0] with the verbatim "projects that bring their own power supply are prioritized" and re-attribute to the Utilities Statutes Amendment Act, 2025 (the page gives no actor); or find the alberta.ca/AESO page that carries the original sentence (the page was altered since capture; archive check advised). Keep flagged unverified.

### ca-ab-aeso-interim-allocation  (2 quote misses; same page)
- Same URL as above. Neither "set an interim limit of 1,200 megawatts" nor "now fully allocated" (nor 19,565 MW) appears on the fetched page.
- Proposed edit: cite the AESO's own page (aeso.ca) with the 1,200 MW interim limit text after fetching it; otherwise remove the record or mark not verifiable. Also duplicates the source of ca-ab-data-centre-regulation-2026.

### fi-datacentre-electricity-tax-2026  (quote miss, trivial tense; Finnish source)
- URL live: https://www.vero.fi/yritykset-ja-yhteisot/verot-ja-maksut/valmisteverotus/sahkovero/
- Page now says (past tense): "Datakeskuksissa käytetty sähkö siirrettiin I-veroluokkaan 1.7.2026."  Record quotes "siirretään" (present tense, as captured before 1 July 2026 took effect... page since edited).
- Proposed edit: key_terms[0] -> "Datakeskuksissa käytetty sähkö siirrettiin I-veroluokkaan 1.7.2026." ; summary "is moved" -> "was moved on 1 July 2026". Non-English source; page has no English version found.

### in-niti-dc-evaluation-framework-2026  (overstated status + weak source)
- Record: status in_effect for a framework that, per its own summary and key term, "proposes that States link data centre approvals ..."; summary admits "guidance for States, not a new national approval rule" and the NITI document was not read. Source gktoday.in (aggregator).
- Proposed edit: status in_effect -> proposed (or keep out of in_effect vocabulary: guidance); source -> niti.gov.in publication.

## WEAK SOURCE (no wrong fact found; quote present)
All live HTTP 200 and key_terms found verbatim, but source is press/aggregator/homepage where a first-party page should exist:
- se-stockholm-data-parks: homepage-only citation (https://stockholmdataparks.com/, company/initiative site; ~1.8k chars). Cite a City of Stockholm or Stockholm Exergi page.
- sg-green-data-centre-roadmap-2024: law-firm commentary (mayerbrown.com). Replace with IMDA's Green DC Roadmap page/press release.
- sg-dc-cfa-pilot-2022: w.media trade press as source_url; the EDB/IMDA release (same PDF used by the moratorium record) is already listed as a resource: swap them.
- kr-seoul-district-heads-residential-zone-2026: heraldk.com Korean. English source available and fetched: https://view.asiae.co.kr/en/article/2026081307284684694 - quote: "was unanimously approved" at the 203rd regular meeting of the Association of District Mayors of Seoul (12 Aug 2026); uses "second and third-class general residential zones" (record's "Type 2 and Type 3" wording differs). Still press. Status: no ordinance passed per search (Seoul city "more cautious"); stays proposed.
- kr-jdc-jeju-public-ai-dc-2026: Korean fnnews. English version fetched: https://en.fnnews.com/news/202608310632465621 - "We are reviewing a 30 MW capacity for the center." / "The project will cost 392.1 billion won, and completion is targeted for the second half of 2028." / "We are also talking with SK Group and KT Corporation, and SK in particular has approached us first." / "If residents raise concerns, the agency plans to explain the need for the project and seek consultation." Switch source_url and source_lang to the English page. No SK/KT selection found; a 10 Sept report says Jeju Province plans a 40 MW class centre (not fetched).
- kr-geumcheon-gu-200m-consent-2026 (hankyung, Korean): English alternative exists, https://en.sedaily.com/society/2026/07/01/geumcheon-district-chief-makes-data-center-rules-his-first (surfaced in search, not fetched).
- kr-changwon-defense-ai-dc-investment-2026 (segye, Korean), kr-busan-egis-ai-dc-mou-2025 (twig24, Korean), kr-gangwon-kepco-mou-2026 (en.fnnews news, MOU only): press only, no government page.
- in-maharashtra-green-dc-parks-amendment-2026: whalesbook.com (stock-news site). Search found GR dated 9 June 2026 and cabinet sub-committee 22 April 2026 per press; cite the GR itself.
- in-ka-sustainable-dc-policy-2026-2031 (thenewsminute), in-up-gnida-dc-plot-scheme-2023-06 (indiainfrahub), in-up-yeida-sector28-allotment-2023-11 (outlookbusiness): press; the UP policy PDF (uplc.up.gov.in) shows first-party is available for the state.
- in-mh-dc-policy-proposed-2026-09 (freepressjournal) : press only. No cabinet approval of a new data-centre policy found (only the green parks GR amendment and an AI Policy 2026); still proposed; no change.
- in-cea-dc-grid-committee-2026-10 (knnindia): the only source; no CEA order found on cea.nic.in via search. Still proposed/unconfirmed; weak.
- Non-English sources on which records rest (rule: English only): fr-idf-siting-strategy-2026, ca-qc-large-load-authorization, se-datorhallar-energy-tax-2023, fi-datacentre-electricity-tax-2026, ar-rigi-ley-27742, ar-super-rigi-2026, fr-senate-data-centre-siting-bill-2026, jp-utsunomiya..., jp-ishikari..., cl-sea-datacenter-criterion-2026, fr-cre-rte-fast-track-400kv-2025, es-aragon-piga x2, no-ekom-data-centre-registration, br-pecem..., all kr-* except gangwon; plus rate case ca-qc-regie-r-4333-2026 (fr; has an English HQ release as a resource). Quotes in all of them match their pages.

## PROPOSED RECORDS CHECKED, NO CHANGE FOUND
- eu-cada-proposal-2026: still proposal. Search (Council/EP docs): no Parliament position; Council WP Telecom read-through 24 Nov 2026; EESC opinion 23 Sep 2026. Page quotes match. Clean.
- eu-dc-rating-scheme-2026: Commission page live, quotes match (consultation 12 weeks; proposal Q2 2027). Clean.
- gb-ofgem-curate-dc-connection-consultation-2026: https://ofgem.gov.uk/press-release/ofgem-acts-free-grid-capacity-tackling-speculative-data-centre-projects (fetched): "The consultation is open until 16 September 2026." and "launched a consultation on plans" (29 July 2026); no decision published yet (expected end of 2026). Note the press release itself does not mention 40 MW; the consultation PDF (the record's source) does and matches. Clean.
- au-aemc-data-centre-advice-2026: record is accurate (advice, not rule). Search says ECMC on 28 July 2026 "welcomed the AEMC's advice and agreed to progress regulatory arrangements" and minister asked for an AEMC rule change on firmed energy; AEMC page returned 403 to WebFetch so not quoted. Optional addition to summary once fetched; no status change.
- fr-senate-data-centre-siting-bill-2026: Senate first reading 25 Mar 2026, sent to Assemblée nationale 26 Mar (no. 2584); no Assemblée vote found (senat.fr, vie-publique via search). Clean.
- es-aragon-piga-microsoft-region-2025: https://www.aragon.es/-/piga-microsoft (fetched; also cited page piga-region-msft) shows only "ORDEN FOM/1520/2025, de 14 de noviembre, por el que se aprueba inicialmente el Plan de Interés General..." No definitive approval. Clean.
- es-aragon-piga-rhodes-calatorao-2025: https://www.aragon.es/-/proyecto-rhodes: "Mediante Orden de 19 de agosto de 2025 ... ha sido aprobado inicialmente el citado Plan de Interés General de Aragón." No definitive approval. Clean.
- jp-utsunomiya-shin-tochigi-dc-solicitation-2026: proposal deadline 19 June 2026 per city documents (search); no selected operator found. Clean.
- kr-power-supply-refusal-5mw-2023: no final-text confirmation found (search only); record already says so. Official ministry page quote matches. Candidate for law.go.kr check; no change.
- kr-seoul..., kr-jdc..., in-mh..., in-cea...: see weak-source section; no change of status.

## LIVENESS
All 58 source_urls: HTTP 200 (curl, browser UA). All 13 `resources` URLs: HTTP 200. Dead 0; blocked 0. Two pages returned 403 to the WebFetch tool only (greekcitytimes, aemc.gov.au market-review page), not tested with curl as sources.
Homepage-only citations: se-stockholm-data-parks only.
Overstated headline words: none found in title/summary/key_terms ("ban"/"moratorium" absent from policies; the moratorium record's "moratorium" word appears only in a W.Media resource title; the record itself uses "pause", matching the EDB release "temporary pause"). Overstated status: in-niti (see above).
Moratorium sg-national-pause-2019: PDF fetched; quote "The Government informed the industry of a temporary pause in the growth of DCs in 2019 and embarked on a review." present. Clean.
Rate case ca-qc-regie-r-4333-2026: docket page live; "Statut En cours", filing 19/02/2026 (B-0001), hearings "du 1er au 9 octobre 2026, du 7 au 11 décembre 2026 et du 15 au 18 décembre 2026" all present. Clean (minor: "expected to take effect in the second half of 2026" is from the HQ press release; hearings now run to 18 Dec 2026, so effective date has likely slipped - optional note).

## SUMMARY TABLE
| id | problem type | proposed edit |
|---|---|---|
| kr-grid-impact-assessment-2024 | status change (in force 2026-11-16, 75-pt capital-region threshold) + weak/non-English source | proposed -> in_effect; new thresholds; MCEE notice (needs English source) |
| kr-ai-datacenter-special-act-2026 | status refinement + weak source (daum) | promulgated 9 Jun 2026, effective 10 Mar 2027; cite English page |
| ar-super-rigi-2026 | status refinement + weak source + quote miss | add Diputados half-sanction 24-25 Jun 2026 (130-106-7); official bill page |
| br-pecem-consultation-recommendation | status change (lawsuit filed 10 Sep 2026) | add public civil action to summary |
| gr-draft-grid-connection-bill-2026 | possible status change (tabled in parliament) + trade-press source | verify on hellenicparliament.gr |
| ca-ab-data-centre-regulation-2026 | quote miss (page rewritten) | replace quote / find source |
| ca-ab-aeso-interim-allocation | quote miss x2 | cite AESO page or remove |
| fi-datacentre-electricity-tax-2026 | quote miss (tense) | "siirrettiin", summary past tense |
| in-niti-dc-evaluation-framework-2026 | overstated status + aggregator | in_effect -> proposed/guidance; niti.gov.in |
| se-stockholm-data-parks | homepage-only citation | cite specific page |
| sg-green-data-centre-roadmap-2024 | weak (law firm) | IMDA source |
| sg-dc-cfa-pilot-2022 | weak (trade press as primary) | swap with EDB PDF resource |
| kr-seoul-district-heads-residential-zone-2026 | weak/non-English | English asiae URL |
| kr-jdc-jeju-public-ai-dc-2026 | non-English | en.fnnews English URL |
| kr-geumcheon-gu-200m-consent-2026, kr-changwon-defense-ai-dc-investment-2026, kr-busan-egis-ai-dc-mou-2025, kr-gangwon-kepco-mou-2026 | weak/non-English press | English/first-party sources |
| in-maharashtra-green-dc-parks-amendment-2026, in-ka-sustainable-dc-policy-2026-2031, in-up-gnida-dc-plot-scheme-2023-06, in-up-yeida-sector28-allotment-2023-11, in-mh-dc-policy-proposed-2026-09, in-cea-dc-grid-committee-2026-10 | weak (press/aggregator) | government GR/order |

Counts: 58 records checked (56 policies + 1 moratorium + 1 rate case). 24 flagged (8 with a substantive edit: 5 status, 3 quote-miss... plus ar-super counted in both; 1 overstated status; 15 weak-source only). 34 checked clean (32 policies + moratorium + rate case; "clean" = live, verbatim quotes present, status unchanged; some rest on non-English sources, noted above).
Fetch budget: ~13 WebFetch + 15 WebSearch + curl sweep of all 71 URLs.
