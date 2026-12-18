"""WCAG 2.2 SC 2.5.8: every control is at least 24 x 24 CSS px, except links
inside a sentence. Uses the same measurement as tools/target_audit.py, so the
tool and the gate cannot drift. Phone width, every top-level view."""

from __future__ import annotations

import sys

import pytest

from .conftest import ROOT

sys.path.insert(0, str(ROOT / "tools"))
import target_audit  # noqa: E402

HASHES = ["overview", "ratepayer", "moratoriums", "policies", "benefits", "tariffs", "elections",
          "comparison", "explorer", "world"]


@pytest.mark.parametrize("view", HASHES)
def test_no_undersized_targets(page, base_url, view):
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(f"{base_url}/#{view}")
    page.wait_for_load_state("networkidle")
    small = page.evaluate(target_audit.JS, target_audit.MIN)
    assert not small, small[:6]
