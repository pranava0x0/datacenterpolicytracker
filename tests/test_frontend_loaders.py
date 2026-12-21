"""Static checks on docs/app.js loaders (2026-12-20 code review).

A memoized loader that keeps a rejected promise breaks its view until reload
after one network blip. Derived from app.js itself: every `let _xPromise`
must be cleared somewhere (`_xPromise = null` beyond its declaration)."""

from __future__ import annotations

import re
from pathlib import Path

APP_JS = Path(__file__).resolve().parent.parent / "docs" / "app.js"


def test_every_memoized_loader_forgets_a_failed_promise() -> None:
    js = APP_JS.read_text(encoding="utf-8")
    names = re.findall(r"^let (_[A-Za-z]+Promise) = null;", js, re.M)
    assert len(names) >= 10
    stuck = [n for n in names if len(re.findall(rf"\b{n} = null\b", js)) < 2]
    assert not stuck, f"loaders that keep a rejected promise: {stuck}"


def test_map_tooltip_escapes_every_value() -> None:
    js = APP_JS.read_text(encoding="utf-8")
    block = js[js.index("let tooltip = "): js.index("marker.bindTooltip(tooltip")]
    raw = [m for m in re.findall(r"\$\{([^}]*)\}", block) if m.startswith("p.") ]
    assert not raw, f"unescaped tooltip values: {raw}"
