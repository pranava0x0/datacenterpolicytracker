#!/usr/bin/env python3
"""List where each unresolved numeric field's value appears in its cited sources.

Reads notes/refresh/2026-11-28/numeric-review.json (the unresolved dispositions),
skips fields already reviewed in field_evidence on/after --since, fetches every
source URL once (cached under --cache), and writes snippets around figure-shaped
matches. Output is evidence for a human decision, never a verdict: scope (site vs
state vs campus) and unit still need reading. Feed the decisions to
scripts/apply_field_evidence.py.

    python3 scripts/figure_candidates.py --out /tmp/cand.md [--limit N]
"""
import argparse, hashlib, json, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import probe  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent


def patterns(field, v):
    v = float(v)
    out = []
    if field in ("claimed_investment_usd", "claimed_investment"):
        if v >= 1e9:
            b = v / 1e9
            s = f"{b:g}"
            out += [rf"\$\s?{re.escape(s)}\s?(?:billion|bn|B)\b", rf"{re.escape(s)}\s?billion"]
        m = v / 1e6
        out += [rf"\$\s?{re.escape(f'{m:g}')}\s?(?:million|M)\b", rf"\${int(v):,}"]
    elif field in ("claimed_jobs", "construction_jobs", "operational_jobs"):
        n = int(v)
        out += [rf"\b{n:,}\b[^.]{{0,60}}jobs", rf"jobs[^.]{{0,60}}\b{n:,}\b", rf"\b{n:,}\b[^.]{{0,40}}(?:positions|employees|workers)"]
    elif field == "power_mw":
        n = int(v) if v == int(v) else v
        out += [rf"\b{n:,}\s?(?:MW|megawatts?)\b"]
        if v >= 1000:
            out += [rf"\b{v/1000:g}\s?(?:GW|gigawatts?)\b"]
    elif field == "acreage":
        out += [rf"\b{int(v):,}(?:\.\d+)?[\s-]?acres?\b"]
    elif field == "gpu_count":
        out += [rf"\b{int(v):,}\b[^.]{{0,40}}(?:GPU|GPUs|chips|accelerators)", rf"{int(v/1000)}[,\s]?(?:K|000)\b[^.]{{0,30}}GPU"]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--since", default="2026-12-18")
    ap.add_argument("--cache", default="/tmp/figcache")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    cache = pathlib.Path(a.cache); cache.mkdir(exist_ok=True)
    disp = json.load(open(ROOT / "notes/refresh/2026-11-28/numeric-review.json"))["dispositions"]
    proj = {p["id"]: p for p in json.load(open(ROOT / "data/seed/projects.json"))["projects"]}
    items = []
    for d in disp:
        if d["disposition"] != "unresolved" or d["dataset"] != "projects":
            continue
        p = proj.get(d["record_id"])
        if not p or p.get(d["field"]) is None:
            continue
        fe = (p.get("field_evidence") or {}).get(d["field"])
        if fe and (fe["status"] == "supported" or fe["checked_at"] >= a.since):
            continue
        items.append((p, d))
    items.sort(key=lambda t: -(t[0].get("claimed_investment_usd") or 0))
    if a.limit:
        items = items[: a.limit]
    urls = sorted({u for _, d in items for u in d["source_urls"]})

    def get(u):
        f = cache / (hashlib.md5(u.encode()).hexdigest() + ".txt")
        if f.exists():
            return u, f.read_text()
        st, fin, txt = probe.fetch(u)
        f.write_text(f"STATUS {st}\n{txt}")
        return u, f"STATUS {st}\n{txt}"

    with ThreadPoolExecutor(8) as ex:
        pages = dict(ex.map(get, urls))
    lines = []
    for p, d in items:
        f, v = d["field"], p[d["field"]]
        lines.append(f"\n## {p['id']} — {f} = {v}  (record source: {p.get('source_url')})")
        pats = patterns(f, v)
        for u in d["source_urls"]:
            t = pages[u]
            st = t.split("\n", 1)[0]
            hits = []
            for pat in pats:
                for m in re.finditer(pat, t, re.I):
                    s = t[max(0, m.start() - 140): m.end() + 140].replace("\n", " ")
                    hits.append(s)
                    if len(hits) >= 2:
                        break
            lines.append(f"- {u} [{st}]" + ("" if hits else " — no match"))
            for h in hits[:2]:
                lines.append(f"    > …{h}…")
    pathlib.Path(a.out).write_text("\n".join(lines))
    print(f"{len(items)} fields, {len(urls)} urls -> {a.out}")


if __name__ == "__main__":
    main()
