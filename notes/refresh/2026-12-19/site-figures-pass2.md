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
