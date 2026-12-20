#!/usr/bin/env python3
"""Keep a dated Wayback Machine copy of every cited source.

Pages change and vanish; a record's quote is only as good as the page it came
from. This keeps data/seed/source_archive.json: one row per cited URL with the
day the project first cited it (the earliest captured_at of the records that
cite it) and, where the Internet Archive has one, a snapshot link.

    python3 scripts/archive_sources.py --sync            # add new URLs as pending; no network
    python3 scripts/archive_sources.py --lookup 200      # find existing snapshots for 200 pending URLs
    python3 scripts/archive_sources.py --lookup 50 --save  # ...and ask the archive to save those it lacks

--lookup prefers the snapshot closest to the day the page was first cited
(the archive's availability API), so the link shows the page as the project
read it, not as it reads today. --save uses the public Save Page Now endpoint;
it is slow (one save every ~6 s) and the archive refuses some sites. Nothing
here edits a curated record, and a wayback_url is only ever one the archive
returned. Run `python3 refresh.py` afterwards to publish docs/data/source_archive.json.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import logging
import sys
import time
from pathlib import Path
from typing import Iterator, Optional

import requests

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import refresh  # noqa: E402
import revalidate  # noqa: E402

ARCHIVE = refresh.SEED_DIR / "source_archive.json"
AVAILABLE = "https://archive.org/wayback/available"
SAVE = "https://web.archive.org/save/"
UA = "datacenterpolicytracker-archiver/1.0 (+https://github.com/pranava0x0/datacenterpolicytracker)"
# Hosts the archive will not serve or that hold nothing worth a snapshot.
EXCLUDED_HOSTS = ("web.archive.org", "archive.org", "archive.ph", "localhost")
log = logging.getLogger("archive_sources")


def _dates(node, inherited: Optional[str] = None) -> Iterator[tuple[str, str]]:
    """(url, captured_at) for every URL in a record, using the nearest captured_at."""
    if isinstance(node, dict):
        here = node.get("captured_at") or inherited
        for key, value in node.items():
            if isinstance(value, str) and value.startswith(("http://", "https://")) and here:
                yield value, here
            else:
                yield from _dates(value, here)
    elif isinstance(node, list):
        for item in node:
            yield from _dates(item, inherited)


def cited_urls() -> dict[str, str]:
    """url -> earliest capture date, over every source a refresh validates."""
    first: dict[str, str] = {}
    rows = {row["url"] for row in revalidate.enumerate_sources()}
    for name in refresh.PAYLOAD_FILES:
        payload = json.loads((refresh.SEED_DIR / f"{name}.json").read_text(encoding="utf-8"))
        fallback = payload.get("generated_at") if isinstance(payload, dict) else None
        for url, day in _dates(payload, fallback):
            if url in rows and (url not in first or day < first[url]):
                first[url] = str(day)[:10]
    return first


def load() -> dict:
    if ARCHIVE.exists():
        return json.loads(ARCHIVE.read_text(encoding="utf-8"))
    return {"generated_at": dt.date.today().isoformat(), "sources": []}


def save(doc: dict) -> None:
    doc["sources"].sort(key=lambda s: s["url"])
    doc["generated_at"] = dt.date.today().isoformat()
    ARCHIVE.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync(doc: dict) -> int:
    """Add newly cited URLs as pending, update first-cited dates, drop uncited ones."""
    cited = cited_urls()
    by_url = {s["url"]: s for s in doc["sources"]}
    added = 0
    for url, day in cited.items():
        row = by_url.get(url)
        if row is None:
            host = url.split("/")[2] if url.count("/") >= 2 else ""
            excluded = any(host == h or host.endswith("." + h) for h in EXCLUDED_HOSTS)
            by_url[url] = {"url": url, "first_cited_at": day,
                           "status": "excluded" if excluded else "pending",
                           **({"note": "Already an archive link."} if excluded else {})}
            added += 1
        elif day < row["first_cited_at"]:
            row["first_cited_at"] = day
    doc["sources"] = [row for url, row in by_url.items() if url in cited]
    return added


def _snapshot(resp_json: dict) -> Optional[tuple[str, str]]:
    snap = (resp_json.get("archived_snapshots") or {}).get("closest") or {}
    if snap.get("available") and str(snap.get("status", "200")).startswith(("2", "3")):
        url = snap["url"].replace("http://web.archive.org", "https://web.archive.org")
        return url, snap["timestamp"]
    return None


def lookup(row: dict, session: requests.Session, do_save: bool, today: str) -> None:
    ts = row["first_cited_at"].replace("-", "")
    for attempt in range(4):
        try:
            r = session.get(AVAILABLE, params={"url": row["url"], "timestamp": ts}, timeout=60)
            if r.status_code == 429:
                time.sleep(30 * (attempt + 1))  # the archive rate-limits bursts
                continue
            r.raise_for_status()
            found = _snapshot(r.json())
            break
        except (requests.RequestException, ValueError) as exc:
            row.update(checked_at=today, note=f"Archive lookup failed: {type(exc).__name__}.")
            return
    else:
        # Never record "no snapshot" when the archive did not answer.
        row.update(checked_at=today, note="Archive lookup rate-limited; retry later.")
        return
    if not found and do_save:
        try:
            s = session.get(SAVE + row["url"], timeout=120, allow_redirects=False)
            loc = s.headers.get("Content-Location") or s.headers.get("Location") or ""
            if "/web/" in loc:
                stamp = loc.split("/web/")[1].split("/")[0]
                found = (f"https://web.archive.org/web/{stamp}/{row['url']}", stamp)
            time.sleep(6)
        except requests.RequestException as exc:
            row.update(checked_at=today, status="failed", note=f"Save failed: {type(exc).__name__}.")
            return
    row["checked_at"] = today
    if found:
        url, stamp = found
        row.update(status="archived", wayback_url=url,
                   snapshot_at=dt.datetime.strptime(stamp[:14], "%Y%m%d%H%M%S").isoformat() + "Z")
        row.pop("note", None)
    else:
        row.update(status="pending", note="No snapshot found." + ("" if do_save else " Not yet saved."))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--sync", action="store_true", help="add new cited URLs as pending (no network)")
    ap.add_argument("--lookup", type=int, default=0, help="look up snapshots for N pending URLs")
    ap.add_argument("--save", action="store_true", help="with --lookup, ask the archive to save missing pages")
    ap.add_argument("--delay", type=float, default=1.0)
    ap.add_argument("--workers", type=int, default=4, help="parallel lookups (not saves)")
    args = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(message)s")

    doc = load()
    added = sync(doc)
    log.info("%d cited URLs, %d new", len(doc["sources"]), added)
    if args.lookup:
        today = dt.date.today().isoformat()
        session = requests.Session()
        session.headers["User-Agent"] = UA
        todo = [s for s in doc["sources"] if s["status"] in ("pending", "failed")]
        todo.sort(key=lambda s: (s.get("checked_at") or "", s["first_cited_at"]))
        from concurrent.futures import ThreadPoolExecutor

        def work(row):
            lookup(row, session, args.save, today)
            time.sleep(args.delay)
            return row

        # The availability API answers slowly (seconds per URL) but tolerates a
        # few parallel callers; --save stays serial, as Save Page Now asks.
        workers = 1 if args.save else max(1, args.workers)
        with ThreadPoolExecutor(max_workers=workers) as pool:
            for i, row in enumerate(pool.map(work, todo[: args.lookup]), 1):
                log.info("%s %s", row["status"], row["url"])
                if i % 25 == 0:
                    save(doc)  # resumable: a cut-off run keeps what it found
    save(doc)
    counts: dict[str, int] = {}
    for s in doc["sources"]:
        counts[s["status"]] = counts.get(s["status"], 0) + 1
    log.info("status: %s", counts)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
