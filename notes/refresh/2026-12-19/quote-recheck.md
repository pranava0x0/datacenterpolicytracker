# Quotation re-check, 2026-12-19

**Resolved the same day:** see [quote-fixes.md](quote-fixes.md). 67 of the 69 now match; the 2 left are confirmed by reading the PDF.

Whole-seed `scripts/revalidate.py --cached` (1,450 of ~1,630 source URLs fetched before the run was stopped for time) found **67** quote misses, down from 116 on 2026-11-28 (the rest were fixed since). Counts by closeness to the page's nearest sentence: unfetched 22, para 29, mid 9, close 7.

- **close / mid**: extraction differences (PDF spacing, OCR `xAl`, a link label inserted into the page text, a stray quote mark) or a lightly reworded sentence. No data change made; each needs the page's exact wording copied in before it can be marked supported.
- **para**: the stored term is a paraphrase or summary that is not on the cited page (Maryland HB 1532, Loudoun special exception, Texas directives, OpenAI plans, Duke NC tariff terms, several Colossus/Saline claims). The cited page is often a bill-status or news page; the wording sits in the bill or tariff text. Fixing these means reading each primary text, which was not done here.
- **unfetched**: 22 (bot walls or archive.org), need a browser read.

No quotation was edited in this pass: none of the 67 was verified wrong in a way that a correction could be justified without reading the primary text.

## Items

- [close] claims:openai-effingham-flexible-demand-2026 — Our agreement with Georgia Power also includes up to 1,000 megawatts of flexible demand response, freeing up power to help keep air conditio
- [close] policies:openai-company-plan-stargate-community-2026 — In Wisconsin specifically, partners commit to invest a minimum of $175 million in local infrastructure upgrades and water restoration projec
- [close] tariffs:duke-nc-large-load-rate-case-2025 — The minimum initial contract term for ESAs of 100 MW or more will be the greater of (a) 15 years and (b) 10 years plus the load ramp period; Billing demand will not be less than 75% of contract demand for all demand charges in Schedule HLF; Billing demand will not be less than 75% of contract demand for all demand charges in Schedule HLF (+1 more)
- [close] tariffs:ferc-talen-amazon-susquehanna-isa — to increase the amount of Co-Located Load from 300 megawatts (MW) to 480 MW and to make revisions related to the treatment of this Co-Locate
- [mid] claims:coreweave-energy-grid-upgrades-ratepayers — Our commitment is that we pay for the grid connection and infrastructure upgrades each project requires, so those costs are not passed on to
- [mid] claims:microsoft-fairwater-energy-nadella-2026 — Our Fairwater datacenter in Wisconsin is going live, ahead of schedule
- [mid] elections:ok-governor-2026 — Any applicable governing body responsible for reviewing electric supplier rates shall ensure that residential, commercial and industrial cus
- [mid] policies:nc-eo-23-2025 — The Task Force shall submit an annual report on or before February 15 describing Task Force activities, findings, and recommendations to the
- [mid] policies:tx-data-center-audit-permit-directives-2026 — The governor directs projects to bear electrical infrastructure costs, avoid using water needed by communities and report electricity and wa
- [mid] tariffs:duke-nc-large-load-rate-case-2025 — expected load factor shall be determined using the customer's forecasted twelve (12) month rolling average at full operation; The customer will provide advanced funds equal to the estimated total cost of Dedicated Facilities as a contribution in aid of construction ; The customer will provide a deposit in the form of a letter of credit equal to the estimated total cost of transmission network upgrades nec
- [mid] tariffs:ferc-talen-amazon-susquehanna-isa — we find that PJM has not demonstrated that the proposed non-conforming provisions in the Amended ISA are necessary deviations from the pro f
- [para] claims:google-linn-county-community-grants-2026 — Google offered yearly community betterment payments of $1 million for each of the buildings (between two and six) that would make up the Lin
- [para] claims:google-van-buren-mi-energy-pay-costs-2026 — We've agreed to finance the entire 2.7 gigawatts of new power supply through an agreement with DTE to help ensure any costs associated with 
- [para] claims:meta-levelup-education-cbre-2026 — Meta and CBRE announced LevelUp, a multi-year program to recruit and train thousands of US data center fiber technicians for free
- [para] claims:openai-saline-mi-energy-1400mw — The Stargate Michigan campus will operate at 1,400 megawatts of DTE Energy-served capacity, using 100% existing DTE resources supplemented w
- [para] claims:oracle-saline-twp-jobs-related-2026 — The Saline Township project will create more than 2,500 union construction jobs, more than 450 jobs on site, and more than 1,500 jobs county
- [para] claims:wonder-valley-box-elder-ut-engagement-county-partner — It's just going to take some time for the residents of Box Elder to see that we are a good partner
- [para] claims:xai-cochise-townhall-2026 — Our goal is to ensure those most directly impacted have an opportunity to be heard and engaged in the conversation
- [para] claims:xai-memphis-colossus — Colossus is the largest AI supercomputer in the world
- [para] claims:xai-southaven-engagement-turbine-removal — [SpaceXAI has] entered into an agreed order with the Mississippi Department of Environmental Quality establishing a fixed removal timeline f
- [para] elections:wells-me-article5-2026 — This Moratorium shall remain in full force and effect for a period of 180 days from the Date of Applicability
- [para] international:mx-claim-microsoft-queretaro-cooling — se usará agua para el enfriamiento en menos del 15 % del año
- [para] international:mx-claim-microsoft-queretaro-wells — En México, Microsoft adquiere el agua de pozos privados
- [para] policies:loudoun-county-va-data-center-special-exception — Board approval on March 18, 2025 amended the Comprehensive Plan and Zoning Ordinance to replace by-right data-center uses with conditional o; Special-exception approval applies to data-center uses in the Industrial Park (IP), General Industry (GI), and Mineral Resources-Heavy Indus; A separate grandfathering resolution allows certain applications accepted before February 12, 2025 to continue without special-exception app
- [para] policies:md-hb1532-2026 — large-load customers pay for grid infrastructure upgrades; PSC registration requirement; cost-shift protection for residential ratepayers
- [para] policies:openai-company-plan-stargate-community-2026 — Minimizing water use and protecting local ecosystems via closed-loop/low-water cooling; OpenAI Academies established as "the backbone of regional workforce development," first academy launched in Abilene
- [para] policies:openai-grid-protectors-company-plan-2026 — National future-campus demand-flexibility program; Effingham pilot
- [para] policies:or-data-center-advisory-committee-2026 — Public advisory process addressing reliable energy without burdening ratepayers, water resources, land use and local economic benefits; Meetings include opportunities for public comment
- [para] policies:tx-data-center-audit-permit-directives-2026 — The September 21 directive instructs TCEQ to withhold data-center permits while ERCOT and TWDB complete their audits; The announcement calls for TCEQ to report compliance by October 19 and states an intention to seek legislative removal of data-center financ
- [para] tariffs:duke-nc-large-load-rate-case-2025 — Alternative Commission-approved options that accelerate capacity resources on the utility system during the integration of the customer's fu; Interruptibility of 95% of contract load for up to 50 hours per year for the load ramp period plus one year of service; plus (3) 25% of remaining minimum billing demand charges at the customer's annual contract demand under the remaining term of the contract
- [unfetched] claims:anthropic-colossus-1-infrastructure-2026 — Anthropic said the new compute allocation (xAI Colossus 1, over 300 MW, more than 220,000 NVIDIA GPUs) will directly improve capacity for Cl
- [unfetched] claims:aws-water-positive-2030 — That means we'll return more water to communities and the environment than we use in our data center operations
- [unfetched] claims:google-lima-education-2026 — Google will provide $250,000 in annual funding to Elida Local Schools as part of a 15-year tax-abatement offset agreement at the Lima, Ohio 
- [unfetched] claims:google-lima-infrastructure-2026 — $50 million will fund local infrastructure upgrades-roundabouts at Bluelick Road / N Cole Street and SR-115 / N Cole Street-plus a $13.6 mil
- [unfetched] claims:google-van-buren-mi-customer-affordability — The contract with Google is expected to have nearly $1.7 billion in 'positive affordability benefits' for existing customers, according to D
- [unfetched] claims:meta-water-positive-2030 — Becoming water positive means that Meta will return more water than we consume in our operations
- [unfetched] policies:fayette-county-ga-qts-resilience-program-2026 — $14 million for pre-weatherization repairs serving more than 800 eligible homes; Home assessments determine eligibility and improvements
- [unfetched] policies:fayetteville-ga-qts-station93-2026 — $11.5 million QTS contribution plus donated land for permanent Station 93; Groundbreaking October 13, 2026
- [unfetched] policies:ga-sb410-2026 — Would have ended Georgia's sales tax exemption for NEW data centers while preserving it for existing/already-certified facilities; Sponsored by Sen; Passed the Senate March 6, 2026
- [unfetched] policies:saline-township-mi-openai-oracle-settlement-2025 — Consent judgment approved October 1, 2025, after Related Digital sued over the township's September 4/10, 2025 rezoning denial (exclusionary; $4 million farmland preservation trust fund; $2 million community investment fund (+4 more)
- [unfetched] policies:turkey-tx-qts-lancium-community-agreement-2026 — $1.5 million annually through 2032, totaling $10.5 million, for city priorities; Separate one-time water-tower/sewer contribution
