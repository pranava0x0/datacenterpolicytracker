"""Touch-target audit: list visible interactive elements smaller than 24x24 CSS px
(WCAG 2.2 SC 2.5.8 minimum) on every view, at phone and desktop widths.

Inline links inside a sentence are exempt by the spec, so anchors whose parent
text is longer than themselves are skipped. Reusable: pass --max to fail CI.

    python3 tools/target_audit.py            # report
    python3 tools/target_audit.py --max 0    # exit 1 if any remain
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import socketserver
import sys
import threading
from collections import Counter
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
MIN = 24
JS = """
(min) => {
  const out = [];
  const sel = 'button, a[href], summary, input:not([type=hidden]), select, textarea, [role=tab], [role=button], [tabindex]:not([tabindex="-1"])';
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || el.closest('[hidden]')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (r.top > document.documentElement.scrollHeight) continue;
    if (r.width >= min && r.height >= min) continue;
    if (el.tagName === 'A' && cs.display === 'inline') {
      const p = el.parentElement;
      if (p && p.textContent.trim().length > el.textContent.trim().length + 8) continue;
    }
    if (el.matches('input[type=checkbox],input[type=radio]') && el.closest('label')) {
      const lr = el.closest('label').getBoundingClientRect();
      if (lr.width >= min && lr.height >= min) continue;
    }
    const id = el.id ? '#' + el.id : '';
    const cls = (el.className && el.className.baseVal === undefined ? String(el.className) : '').trim().split(/\\s+/).slice(0, 2).join('.');
    out.push({sel: el.tagName.toLowerCase() + id + (cls ? '.' + cls : ''), w: Math.round(r.width), h: Math.round(r.height), text: (el.textContent || el.value || '').trim().slice(0, 30)});
  }
  return out;
}
"""


def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DOCS))
    handler.log_message = lambda *a, **k: None  # type: ignore[attr-defined]

    class S(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True

    srv = S(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--max", type=int, default=None)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()
    from playwright.sync_api import sync_playwright

    srv = serve()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    hashes = ["overview", "ratepayer", "moratoriums", "policies", "benefits", "tariffs", "elections",
              "comparison", "explorer", "world"]
    found: Counter = Counter()
    detail: dict = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desktop", {"width": 1366, "height": 900})):
            ctx = b.new_context(viewport=vp)
            page = ctx.new_page()
            for h in hashes:
                page.goto(f"{base}/#{h}")
                page.wait_for_timeout(1500)
                for d in page.query_selector_all("details"):
                    pass
                for item in page.evaluate(JS, MIN):
                    key = (name, h, item["sel"])
                    found[key] += 1
                    detail.setdefault(key, item)
            ctx.close()
        b.close()
    srv.shutdown()
    if args.json:
        print(json.dumps([{"device": k[0], "view": k[1], **detail[k], "count": n} for k, n in found.items()], indent=1))
    else:
        for (dev, view, sel), n in sorted(found.items()):
            d = detail[(dev, view, sel)]
            print(f"{dev:7} {view:12} {sel:55} {d['w']}x{d['h']} x{n} {d['text']!r}")
        print(f"{sum(found.values())} undersized targets in {len(found)} groups")
    if args.max is not None and sum(found.values()) > args.max:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
