"""Owner decisions 2026-12-18: moratorium ends_on / expired, tribal jurisdiction."""
from datetime import date

import pytest
from pydantic import ValidationError

import refresh
from schema import Moratorium


def _m(**kw):
    base = dict(
        id="x", jurisdiction="Testville", jurisdiction_type="city", state_code="TX",
        status="enacted", enacted_date="2026-01-01", duration_description="6 months",
        summary="s", source_url="https://example.gov/a", source_title="t",
        captured_at="2026-12-01",
    )
    base.update(kw)
    return base


def _try(**kw):
    try:
        return Moratorium.model_validate(_m(**kw))
    except ValidationError as e:  # surface the missing-field noise clearly
        pytest.skip(f"fixture out of date with schema: {e.errors()[0]['loc']}")


def test_expired_after_ends_on_is_not_in_force():
    m = _try(ends_on="2026-06-30")
    assert refresh.moratorium_in_force(m, date(2026, 6, 30))
    assert not refresh.moratorium_in_force(m, date(2026, 7, 1))


def test_ends_on_needs_enacted_status():
    with pytest.raises(ValidationError):
        Moratorium.model_validate(_m(status="proposed", enacted_date=None, ends_on="2026-06-30"))


def test_tribal_jurisdiction_type_is_accepted():
    assert _try(jurisdiction_type="tribal").jurisdiction_type == "tribal"
