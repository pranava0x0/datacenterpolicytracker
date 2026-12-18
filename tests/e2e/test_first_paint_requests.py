"""First paint observed, not assumed.

tests/test_perf_budget.py sums a hand-written FIRST_PAINT list, so pulling a
payload back into boot would fail nothing there. This records every request a
cold Home makes up to the first render and fails on any payload outside that
list, so the list and the page cannot drift apart (BACKLOG section 5).
"""

from __future__ import annotations

import sys
from urllib.parse import urlparse

import pytest

from .conftest import ROOT

sys.path.insert(0, str(ROOT / "tests"))
import test_perf_budget as budget  # noqa: E402


def _record_home_requests(page, base_url, hash_=""):
    seen: list[str] = []
    page.on("request", lambda r: seen.append(urlparse(r.url).path.lstrip("/") or "index.html"))
    page.goto(f"{base_url}/{hash_}")
    page.wait_for_selector('[data-count-for="pledge"]')
    page.wait_for_load_state("networkidle")
    return seen


def test_cold_home_fetches_only_the_first_paint_set(page, base_url):
    seen = _record_home_requests(page, base_url)
    payloads = {p for p in seen if p.startswith("data/")}
    allowed = {p for p in budget.FIRST_PAINT if p.startswith("data/")}
    assert payloads == allowed, f"unexpected: {sorted(payloads - allowed)}; missing: {sorted(allowed - payloads)}"


def test_cold_home_does_not_touch_deferred_or_lazy_payloads(page, base_url):
    seen = set(_record_home_requests(page, base_url))
    pulled = [p for p in budget.DEFERRED + budget.LAZY_ONLY if p in seen]
    assert not pulled, f"made eager: {pulled}"


def test_cold_home_request_count_within_budget(page, base_url):
    seen = _record_home_requests(page, base_url)
    first_party = [p for p in seen if p.startswith("data/") or p in {"index.html"} or p.split("?")[0].endswith((".js", ".css"))]
    assert len(set(first_party)) <= budget.MAX_FIRST_PAINT_REQUESTS, sorted(set(first_party))
