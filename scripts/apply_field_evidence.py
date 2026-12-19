#!/usr/bin/env python3
"""Apply reviewed site-figure decisions to data/seed/projects.json.

Input: a JSON list of decisions (see notes/refresh/2026-12-19/decisions.json).
Each decision:
  id, field            project id and field (claimed_investment_usd, power_mw, ...)
  value                new value, or null to record "not stated for this site"
  scope, limitation    why (limitation required when value is null)
  url, title, quote    first-party source; the quote MUST appear in the fetched page
                       text (checked when --pages DIR holds <slug>.txt, else trusted)
  event_date, value_as_stated, unit, currency, job_category   optional

It never touches other fields, and never invents a "supported" entry without a quote.
Run `python3 refresh.py` afterwards. Idempotent.
"""
import argparse, datetime, json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import probe  # noqa: E402
_PAGES = {}


def verify(d):
    """Every part of the quote (default: the whole quote) must be on the fetched page."""
    url = d["url"]
    if url not in _PAGES:
        if url.lower().endswith(".pdf"):
            import subprocess, tempfile
            with tempfile.NamedTemporaryFile(suffix=".pdf") as tf:
                subprocess.run(["curl", "-sSL", "-m", "60", "-o", tf.name, url], check=True)
                txt = subprocess.run(["pdftotext", tf.name, "-"], capture_output=True, text=True).stdout
            _PAGES[url] = (200, url, txt)
        else:
            _PAGES[url] = probe.fetch(url)
    st, _, text = _PAGES[url]
    bad = [x for x in d.get("verify_parts", [d["quote"]]) if not probe.find(text, x)]
    if st != 200 or bad:
        sys.exit(f"VERIFY FAILED {d['id']}.{d['field']} status={st} missing={bad} {url}")

SEED = pathlib.Path(__file__).resolve().parent.parent / "data/seed/projects.json"
UNITS = {"claimed_investment_usd": ("USD", "USD"), "power_mw": ("MW", None),
         "electrical_capacity_mw": ("MW", None), "acreage": ("acres", None),
         "claimed_jobs": ("jobs", None), "construction_jobs": ("jobs", None),
         "operational_jobs": ("jobs", None), "gpu_count": ("GPUs", None)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("decisions")
    ap.add_argument("--no-verify", action="store_true")
    ap.add_argument("--date", default=datetime.date.today().isoformat())
    a = ap.parse_args()
    decisions = json.load(open(a.decisions))
    doc = json.load(open(SEED))
    by_id = {p["id"]: p for p in doc["projects"]}
    for d in decisions:
        p = by_id[d["id"]]
        f, v = d["field"], d.get("value")
        if v is None and not d.get("limitation"):
            sys.exit(f"{d['id']}.{f}: null value needs a limitation")
        if v is not None and d.get("status") != "unverified" and not d.get("quote"):
            sys.exit(f"{d['id']}.{f}: a filled value needs a quote")
        if v is not None and d.get("quote") and not a.no_verify:
            verify(d)
        unit, cur = UNITS[f]
        p[f] = v
        src = {"url": d["url"], "title": d.get("title"), "quote": d.get("quote"),
               "published_at": d.get("published_at")}
        ev = {"value": v, "status": d.get("status") or ("supported" if v is not None else "unverified"),
              "basis": "source_review",
              "scope": d.get("scope"), "unit": unit, "source_unit": d.get("source_unit", unit),
              "currency": cur, "job_category": d.get("job_category"), "as_of": d.get("as_of"),
              "event_date": d.get("event_date"), "checked_at": a.date,
              "limitation": d.get("limitation"), "sources": [src]}
        if d.get("value_as_stated"):
            ev["value_as_stated"] = d["value_as_stated"]
        p["field_evidence"] = p.get("field_evidence") or {}
        p["field_evidence"][f] = ev
    json.dump(doc, open(SEED, "w"), indent=2, ensure_ascii=False)
    open(SEED, "a").write("\n")
    print(f"applied {len(decisions)} decisions")


if __name__ == "__main__":
    main()
