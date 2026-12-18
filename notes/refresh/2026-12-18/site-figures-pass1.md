# Site figures, pass 1 (plan piece F) — 2026-12-18

No seed data changed. This session's network policy blocks the first-party hosts
(`scripts/probe.py` got 403 from the proxy on aboutamazon.com, crusoe.ai, blog.google,
datacenters.google/atmeta, local.microsoft.com, county sites). Only WebFetch worked, which
returns a model summary, not verbatim text, so nothing can be gated with `probe.py --evidence`.
Findings below are leads for a run with those hosts allowed.

| Site | Field | Lead (WebFetch read of the first-party page, unverified by probe) |
|---|---|---|
| amazon-canton-ms | claimed_investment_usd | aboutamazon.com Mississippi post: "an additional $11 billion investment in Madison County"; no Canton-only figure. Record's $21B county total needs the earlier $10B source; do not fill with $11B. |
| aws-cumberland-pa | claimed_investment_usd | amazoninnovationinpa.com Salem page: "$2.7 billion has already been invested by Amazon in Salem Township" (spent to date, not announced capex); $20B is Pennsylvania-wide; no MW. Leave null. |
| google-armstrong-tx | investment, capacity | Crusoe Armstrong release: none stated for the campus (265.5 MW figures are the adjacent wind farms). Not stated. |
| google-gray-county-tx | claimed_investment_usd | Meitner post: none stated. Not stated. |
| google-morgan-county-in | claimed_investment_usd | datacenters.google Morgan County page: none stated ($10M is a water fund). Not stated. |
| google-wilbarger-tx, crusoe-abilene-microsoft-tx | — | Fetch failed; retry with host access. |

Not yet reached from the plan's list: openai-abilene-tx, google-haskell-tx, google-botetourt-va,
google-chesterfield-va, google-muskogee-county-ok, amazon-bossier-parish-la, aws-caroline-va,
crusoe-goodnight-tx, and the rest of ISSUES.md "Critical Missing Commitment Details".

Next run needs these hosts allowed so `probe.py --evidence` works: aboutamazon.com, crusoe.ai,
blog.google, datacenters.google, datacenters.atmeta.com, local.microsoft.com, openai.com,
county sites, datacenterdynamics.com, virginiabusiness.com.
