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
    # A fixture out of date with the schema must fail, not skip: a skip hid
    # every test here, and a rejection test would pass on the wrong error.
    return Moratorium.model_validate(_m(**kw))


def test_fixture_is_valid():
    _try()


def test_expired_after_ends_on_is_not_in_force():
    m = _try(ends_on="2026-06-30")
    assert refresh.moratorium_in_force(m, date(2026, 6, 30))
    assert not refresh.moratorium_in_force(m, date(2026, 7, 1))


def test_ends_on_needs_enacted_status():
    with pytest.raises(ValidationError, match="only an enacted pause has ends_on"):
        Moratorium.model_validate(_m(status="proposed", enacted_date=None, ends_on="2026-06-30"))


def test_enacted_record_cannot_be_captured_before_enactment():
    with pytest.raises(ValidationError, match="before it was enacted"):
        Moratorium.model_validate(_m(enacted_date="2026-06-02", captured_at="2026-05-01"))
    assert _try(enacted_date="2026-06-02", captured_at="2026-06-02")


def test_tribal_jurisdiction_type_is_accepted():
    assert _try(jurisdiction_type="tribal").jurisdiction_type == "tribal"


def test_calvert_curated_extension_boundary_and_tulsa_conditional_end():
    import json
    from pathlib import Path
    rows = {r['id']: Moratorium.model_validate(r) for r in json.loads(
        (Path(__file__).resolve().parents[1] / 'data/seed/moratoriums.json').read_text())['moratoriums']}
    calvert = rows['calvert-county-md-2026-08']
    assert calvert.ends_on == date(2028, 8, 28)
    assert refresh.moratorium_in_force(calvert, date(2028, 8, 27))
    assert refresh.moratorium_in_force(calvert, date(2028, 8, 28))
    assert not refresh.moratorium_in_force(calvert, date(2028, 8, 29))
    tulsa = rows['tulsa-city-2026-03']
    assert tulsa.ends_on is None  # Agenda/unsigned packet is not a definite adopted endpoint.
    assert 'or sooner' in tulsa.duration_description
