"""Every cited URL is listed with the day it was first cited; snapshots are real."""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))
import revalidate  # noqa: E402
from schema import SourceArchive  # noqa: E402

PUBLISHED = ROOT / "docs" / "data" / "source_archive.json"


def test_published_archive_lists_every_cited_url_with_a_date():
    published = json.loads(PUBLISHED.read_text(encoding="utf-8"))
    rows = {row["url"]: row for row in published["sources"]}
    cited = {row["url"] for row in revalidate.enumerate_sources()}
    assert cited <= set(rows), sorted(cited - set(rows))[:5]
    assert all(row["first_cited_at"] for row in rows.values())


def test_archived_rows_need_a_real_snapshot():
    with pytest.raises(ValueError):
        SourceArchive(url="https://example.com/a", first_cited_at="2026-01-01", status="archived")
    with pytest.raises(ValueError):
        SourceArchive(url="https://example.com/a", first_cited_at="2026-01-01", status="archived",
                      wayback_url="https://example.org/copy", snapshot_at="2026-01-02T00:00:00Z")
    with pytest.raises(ValueError):
        SourceArchive(url="https://example.com/a", first_cited_at="2026-01-01", status="pending",
                      wayback_url="https://web.archive.org/web/20260102000000/https://example.com/a")
    ok = SourceArchive(url="https://example.com/a", first_cited_at="2026-01-01", status="archived",
                       wayback_url="https://web.archive.org/web/20260102000000/https://example.com/a",
                       snapshot_at="2026-01-02T00:00:00Z")
    assert ok.status == "archived"
