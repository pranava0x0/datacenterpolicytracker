#!/usr/bin/env python3
"""Replace stored quotations with the cited page's exact words.

Input: a JSON list of decisions (see notes/refresh/2026-12-19/quote-fixes.json).
Each decision:
  id            record id (claims, policies, tariffs, elections, international…)
  path          field inside the record: "statement", "key_terms[2]",
                "measures[0].evidence.statement", ...
  new           the replacement text, copied from the page (required unless
                action is "restamp")
  url           the page that holds `new` (default: the record's source_url,
                or the field's existing evidence source)
  title         optional source title when `url` changes the citation
  ocr_checked   true when the PDF is a scan and the words were read from its OCR text (tesseract) and checked by eye
  browser_checked  true when the page blocks scripts and the words were
                confirmed on the live page in a real browser (skips the fetch)
  action        "replace" (default), "drop" (remove a key term that the page
                does not support and that no exact sentence can replace), or
                "restamp" (the stored words already match; refresh evidence)

Every `new` (and every restamped value) MUST be on the fetched page: each
clause is checked with scripts/probe.py's own matcher, so this script and the
evidence gate cannot disagree. A decision whose words are not on the page
stops the run before anything is written.

For each changed field the record's field_evidence entry is rewritten as an
automatic text match (never "supported": that needs a curator's scope/unit),
and the November 28 "Original wording retained pending evidence review"
sentence is removed from the record's notes once none of its quotes still
miss. Run `python3 refresh.py` afterwards. Idempotent.

    python3 scripts/apply_quote_fixes.py notes/refresh/2026-12-19/quote-fixes.json
    python3 scripts/apply_quote_fixes.py FILE --dry-run
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"
sys.path.insert(0, str(ROOT / "scripts"))
import probe  # noqa: E402

LIMITATION = "The words match the source text. Scope and meaning have not been checked."
NOV28 = re.compile(r"\s*Source check, November 28, 2026: [^.]*\. Original wording retained pending evidence review\.")
NOTE_FIELDS = ("review_note", "summary", "notes")
_PAGES: dict[str, str] = {}
REF_KEYS = {"kind", "id", "note", "label", "relation", "title", "url"}  # cross-references, not records


def page_text(url: str) -> str:
    if url not in _PAGES:
        status, _final, text = probe.fetch(url)
        if status != 200 or text == probe.PDF_UNREADABLE:
            raise SystemExit(f"cannot read {url} (status {status})")
        _PAGES[url] = text
    return _PAGES[url]


def on_page(url: str, words: str) -> list[str]:
    """Clauses of `words` that are NOT on the page (empty list = all present)."""
    text = page_text(url)
    return [c for c in probe.clauses(words) if not probe.find(text, c)]


def parts(path: str) -> list:
    return [int(p) if p.isdigit() else p for p in re.findall(r"[A-Za-z_]\w*|\d+", path)]


def get(node, path):
    for p in parts(path):
        node = node[p]
    return node


def put(node, path, value):
    ps = parts(path)
    for p in ps[:-1]:
        node = node[p]
    if value is _DROP:
        del node[ps[-1]]
    else:
        node[ps[-1]] = value


_DROP = object()


def find_record(payloads: dict, rid: str):
    hits = []

    def walk(node, fname):
        if isinstance(node, dict):
            if node.get("id") == rid and not set(node) <= REF_KEYS:
                hits.append((fname, node))
                return  # a record's own links can repeat its id
            for v in node.values():
                walk(v, fname)
        elif isinstance(node, list):
            for v in node:
                walk(v, fname)

    for fname, payload in payloads.items():
        walk(payload, fname)
    if len(hits) != 1:
        raise SystemExit(f"{rid}: expected one record, found {len(hits)}")
    return hits[0]


def reindex_evidence(rec: dict, dropped: str) -> None:
    """After key_terms[i] is removed, shift key_terms[j>i] evidence down one."""
    fe = rec.get("field_evidence") or {}
    m = re.fullmatch(r"(.*)\[(\d+)\]", dropped)
    if not m:
        fe.pop(dropped, None)
        return
    base, idx = m.group(1), int(m.group(2))
    fe.pop(dropped, None)
    moved = {}
    for key in list(fe):
        km = re.fullmatch(re.escape(base) + r"\[(\d+)\]", key)
        if km and int(km.group(1)) > idx:
            moved[f"{base}[{int(km.group(1)) - 1}]"] = fe.pop(key)
    fe.update(moved)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("decisions")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--checked-at", default=dt.date.today().isoformat())
    args = ap.parse_args(argv)

    decisions = json.loads(Path(args.decisions).read_text(encoding="utf-8"))
    payloads = {p.name: json.loads(p.read_text(encoding="utf-8")) for p in sorted(SEED.glob("*.json"))}

    # Verify every decision before writing anything.
    problems = []
    for d in decisions:
        _f, rec = find_record(payloads, d["id"])
        ev = (rec.get("field_evidence") or {}).get(d["path"]) or {}
        d["_url"] = d.get("url") or ((ev.get("sources") or [{}])[0].get("url")) or rec.get("source_url")
        action = d.get("action", "replace")
        words = d.get("new") if action == "replace" else (get(rec, d["path"]) if action == "restamp" else None)
        if words is None:
            continue
        # browser_checked: the page refuses scripted fetches, so the words were
        # confirmed on the live page in a person's own browser (innerText
        # includes, whitespace/quote-normalised) before they were put here.
        missing = [] if (d.get("browser_checked") or d.get("ocr_checked")) else on_page(d["_url"], words)
        if missing:
            problems.append(f'{d["id"]} {d["path"]}: not on {d["_url"]}: {missing}')
    if problems:
        print("\n".join(problems))
        return 1

    touched = {}
    # Drops go last and in reverse index order so earlier indexes stay valid.
    order = sorted(decisions, key=lambda d: (d.get("action") == "drop", -int((re.findall(r"\d+", d["path"]) or [0])[-1])))
    for d in order:
        fname, rec = find_record(payloads, d["id"])
        touched[d["id"]] = (fname, rec)
        action = d.get("action", "replace")
        fe = rec.setdefault("field_evidence", {}) if rec.get("field_evidence") is not None or action != "drop" else None
        if action == "drop":
            put(rec, d["path"], _DROP)
            reindex_evidence(rec, d["path"])
            continue
        if action == "replace":
            put(rec, d["path"], d["new"])
        value = get(rec, d["path"])
        old = (rec.get("field_evidence") or {}).get(d["path"]) or {}
        old_src = (old.get("sources") or [{}])[0]
        title = d.get("title") or (old_src.get("title") if old_src.get("url") == d["_url"] else None)
        if title is None and d["_url"] == rec.get("source_url"):
            title = rec.get("source_title")
        if fe is not None and (old or "field_evidence" in rec):
            fe[d["path"]] = {
                "value": value, "status": "unverified", "basis": "text_match",
                "scope": None, "unit": None, "source_unit": None, "currency": None,
                "job_category": None, "as_of": None, "event_date": None,
                "checked_at": args.checked_at,
                "limitation": (LIMITATION + " Read from OCR of a scanned PDF (no text layer) and checked by eye.") if d.get("ocr_checked") else LIMITATION,
                "sources": [{"url": d["_url"], "title": title, "quote": value,
                             "published_at": old_src.get("published_at") if old_src.get("url") == d["_url"] else None}],
            }
        if d.get("source_url_change"):
            rec["source_url"] = d["_url"]
            if d.get("title"):
                rec["source_title"] = d["title"]

    # Untouched fields of the same record whose stored words are now on their
    # page (a fixed extractor, a page that loads again) get the same restamp.
    for rid, (fname, rec) in touched.items():
        for path, ev in (rec.get("field_evidence") or {}).items():
            if ev.get("basis") not in ("unmatched", "unreadable") or not isinstance(ev.get("value"), str):
                continue
            url = (ev.get("sources") or [{}])[0].get("url") or rec.get("source_url")
            try:
                if on_page(url, ev["value"]):
                    continue
            except SystemExit:
                continue
            src = dict((ev.get("sources") or [{}])[0])
            src.update(url=url, quote=ev["value"])
            ev.update(status="unverified", basis="text_match", checked_at=args.checked_at,
                      limitation=LIMITATION, sources=[src])

    # Strip the stale November 28 note where every quote of the record now passes.
    for rid, (fname, rec) in touched.items():
        fe = rec.get("field_evidence") or {}
        if any(e.get("basis") in ("unmatched", "unreadable") for e in fe.values()):
            continue
        for key in NOTE_FIELDS:
            if isinstance(rec.get(key), str) and NOV28.search(rec[key]):
                cleaned = NOV28.sub("", rec[key]).strip()
                if cleaned:
                    rec[key] = cleaned
                else:
                    del rec[key]
        print(f"updated {fname}:{rid}")

    if args.dry_run:
        print("dry run: nothing written")
        return 0
    for fname in sorted({fname for fname, _rec in touched.values()}):
        payload, path = payloads[fname], SEED / fname
        new = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
        if new != path.read_text(encoding="utf-8"):
            path.write_text(new, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
