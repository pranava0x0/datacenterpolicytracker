# Site figures, pass 2 (2026-12-19)

The "refuses scripted fetches" Meta info sheets were not blocked: `curl -L` on the
`/asset/<name>/` URL redirects to `datacenters.atmeta.com/wp-content/uploads/.../Meta_s-<City>-Data-Center.pdf`,
and `pdftotext` reads the stat block (investment, operational jobs, skilled trade workers).
Decisions: `decisions-meta-info-sheets.json`; applied with `scripts/apply_field_evidence.py`.

## Batch 1 — Meta info sheets (16 sites)
- Investment supported for all 16, kept as stated ("$1.5B+" is a floor; `value_as_stated`).
- Operational jobs supported (job_category operational; "~100" and "100+" kept as stated).
- Correction: meta-mesa-az $1.0B -> $1.2B (sheet says "$1.2B").
- "Skilled trade workers on site at peak construction" is a headcount at peak, not a construction-jobs total; not stored.
- Sheet labels read "in <state>" for some; scope says it is that site's own info sheet.

## Read in browser, no figure stated (no change needed)
- Microsoft local pages (Heath, Hebron, Arizona/El Mirage+Goodyear, Central Washington/Quincy): no investment, MW or jobs text.
- QTS Richmond permitting dashboard and q.com/data-centers/richmond-5: no figures.
- Falls Township (Amazon): $20B is Pennsylvania-wide; "1,250 jobs" is the plan across campuses.

## Batches 2-4 (see decisions-*.json)
- Summed totals found: Meta and QTS pages give construction and permanent/operational jobs separately; 12 records had added them. Split into construction_jobs/operational_jobs, claimed_jobs null with the reason.
- Wrong figures corrected from first-party pages: meta-mesa-az, meta-montgomery-al (was Huntsville's $1.5B), meta-eagle-mountain-ut, meta-los-lunas-nm, qts-cedar-rapids-ia.
- Left unverified: the other 109 unresolved fields. Value matches there are third-party only (DCD, Deseret, Wisconsin Watch, local papers) or absent. Not used for fills (pass-1 rule).
- Possible next pass, not done: other summed job totals at non-Meta/QTS sites (ms-mt-pleasant-wi 2,300, microsoft-pecos-tx 6,000, crusoe-abilene-tx 5,600, aws-new-carlisle-in, openai-saline-mi 2,500) have no first-party page stating a split in the sources cited; check the operators' own pages. Also qts-clinton-ia's $10B is Cedar Rapids's figure on QTS's Clinton page.
- Quotations: see quote-recheck.md.
