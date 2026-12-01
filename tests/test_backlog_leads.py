"""backlog_leads returns every BACKLOG section for a unit, not only the first."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import refresh_queue  # noqa: E402


def test_every_section_for_a_unit_is_returned():
    text = (
        "### Sites\n\n"
        "#### site:a-site\n- first lead\n\n"
        "#### site:other\n- not this one\n\n"
        "### Later batch\n\n"
        "#### site:a-site\n- second lead\n"
    )
    leads = refresh_queue._leads_in(text, "site:a-site")
    assert "first lead" in leads and "second lead" in leads
    assert "not this one" not in leads


def test_unit_key_is_not_a_prefix_match():
    text = "#### state:OK — Oklahoma\n- ok lead\n\n#### state:OKX\n- other\n"
    assert refresh_queue._leads_in(text, "state:OK") == "- ok lead"
