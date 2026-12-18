# Site figures, pass 1 (plan piece F) — 2026-12-18

Method: each site's cited page fetched with `scripts/probe.py` (HTTP 200, text searched for $ and MW/GW
figures); every quote in the data was asserted present in the fetched page before writing. Judgments by hand.

## Changed (data/seed/projects.json, via `field_evidence`)

- **Filled, supported (2):** meta-los-lunas-nm $2B ("nearly $2 billion", Meta post); google-montgomery-county-tn $600M
  (State of Tennessee 2015-12-22 announcement).
- **Recorded as not stated for the site (unverified, null, with the scope reason) — investment:** Google OH x3 (state $20B),
  NE x3 (state $15B), Douglas GA, Henderson and Storey NV (one $6B state figure), Loudoun VA, Mayes OK, Texas x4
  (red-oak, ellis, haskell, wilbarger: $40B Texas package), armstrong-tx, botetourt-va ($14M is land, not capex),
  microsoft-new-albany-oh ($1B initial covers three Ohio campuses), amazon-bossier-parish-la ($12B is joint with Caddo,
  held on the Caddo record), aws-cumberland-pa ($20B is Pennsylvania-wide).
- **Capacity:** 16 Google sites whose cited page was read in full and states no MW figure: `power_mw` null with evidence.

## Corrections to the earlier lead notes (PR 188)

Verified against the live pages: amazon-canton-ms and aws-loudoun-va already carry null evidence. The Salem Township
page ($2.7B spent) is Luzerne County, not Cumberland, so it is not used for aws-cumberland-pa.

## Left for the next pass

Sites whose pages refuse scripted fetches or returned no figure text: Meta info-sheet PDFs and several datacenters.atmeta.com
posts (status 0), fallstwp.com, dorchestercountysc.gov (403), 10tv.com (403), permits.performance.gov (403), x.ai/blog/colossus
(404, record URL needs a fix), Microsoft local.microsoft.com pages (no figure in text). Not reached: coreweave x2, crusoe
x3, goodman-lax01, microsoft Heath/Hebron/Douglasville/Fayetteville/El Mirage/La Porte/Quincy, nscale x2, openai-abilene,
prologis-trenton, qts x4, xai-memphis, amazon-falls-twp, meta capacity rows. Third-party-only figures (DCD, news) were
not used for fills.

## Batch 2 (same day)

- **Filled, supported:** coreweave-muskogee-ok "$4 billion+" (Port Muskogee executive director, quoted in Core Scientific's release; recorded as a floor).
- **Recorded as not stated (investment):** nscale-madison-nc and nscale-ward-county-tx (loan ceilings are financing, not investment), coreweave-ellendale-nd (lease revenue only), crusoe-abilene-microsoft-tx, ms-goodyear-az, qts-manassas-va, goodman-lax01-vernon-ca, prologis-trenton-oh (spend to date), crusoe-warrenton-mo (per-phase equipment cost from a local official), qts-aurora-co.
- Still unreached or blocked: Microsoft local.microsoft.com pages (no figure text), microsoft-la-porte, qts-bessemer, qts-richmond (403), xai-memphis (source URL 404), amazon-falls-twp (fetch fails), Meta capacity rows (info-sheet PDFs refuse fetches).
