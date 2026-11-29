#!/usr/bin/env python3
"""Backfill C1 field evidence from the November 28 local audit artifacts.

This is intentionally an offline, deterministic migration.  It does not fetch,
change a curated value, or turn a lexical match into a substantive judgment.
Run from the repository root after schema.py has the C1 models:

    .venv/bin/python scripts/backfill_field_evidence.py

It updates only the seed records that support ``field_evidence`` and writes a
small, reproducible summary for the audit folder.
"""

from __future__ import annotations

import csv
import hashlib
import json
import logging
import re
from collections import Counter
from pathlib import Path
from typing import Any, Iterator


ROOT = Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"
AUDIT = ROOT / "notes" / "refresh" / "2026-11-28"
CHECKED_AT = "2026-11-28"
log = logging.getLogger(__name__)
AUTOMATED_LIMITATION = (
    "The words match the source text. Scope and meaning have not been checked."
)
PUBLIC_LIMITATIONS = {
    "No readable automated source text.":
        "The source text could not be read. This quotation remains unverified.",
    "No complete verbatim support found in cached primary; nearest excerpt is a lead, not proof.":
        "The complete quotation was not found in the source text checked. The excerpt below does not verify it.",
}
REVIEWED_NOTES = {
    "Clean cached source support; see replacement or extraction-format note.":
        "The quotation was checked against the cited source.",
    "No complete verbatim support found in cached primary; nearest excerpt is a lead, not proof.":
        "The quotation was corrected to match the cited source.",
    "Parent read the AJC report through the web tool; proposed campus scope and source date are explicit.":
        "The cited report describes a proposed campus.",
}

# These are the only reviewed quote fields eligible for ``supported``.  The
# scope language comes from the corrected field and its review context rather
# than from a project's incidental association.  A quote may be exact without
# proving a wider site, cohort, or legal effect.
REVIEWED_QUOTE_SCOPES = {
    ("claims", "meta-energy-renewable-match", "statement"): "Meta annual electricity use across its operations",
    ("claims", "openai-stargate-jobs", "statement"): "Stargate infrastructure, not a single announced site",
    ("claims", "oracle-stargate-participation", "statement"): "Stargate initial equity funders",
    ("claims", "openai-lordstown-oh-stargate-jobs", "statement"): "The five announced Stargate sites collectively; not Lordstown alone",
    ("claims", "openai-lordstown-oh-altman-quote", "statement"): "Stargate compute build-out",
    ("claims", "xai-engagement-fabric-mayo", "statement"): "xAI's stated relationship with its host community",
    ("claims", "openai-water-stargate-community-2026", "statement"): "Stargate Community's local-community examples",
    ("claims", "openai-abilene-academy-education-2026", "statement"): "First Stargate community OpenAI Academy in Abilene, Texas",
    ("claims", "openai-milam-county-energy-brockman-2026", "statement"): "OpenAI and SB Energy data-center partnership",
    ("claims", "openai-saline-mi-jobs-2500", "statement"): "The Barn / Stargate Michigan employment estimate",
    ("claims", "openai-saline-mi-community-grant-10m", "statement"): "Saline Recreation Center improvements in Stargate Michigan",
    ("claims", "openai-effingham-flexible-demand-2026", "statement"): "OpenAI's Georgia Power demand-response agreement",
    ("policies", "piketon-oh-sb-energy-openai-community-benefits-2026", "key_terms[2]"): "Piketon, Ohio community-benefits fund",
    ("policies", "tn-pc961-2026", "key_terms[1]"): "Tennessee Public Chapter 961 independent-power provision",
    ("races", "sc-governor-2026", "outgoing.evidence.statement"): "South Carolina's 2026 governor race outgoing-governor evidence",
}
MANUALLY_CONFIRMED_PUBLICATION_DATES = {
    # manual-source-checks.json records this report's date explicitly.
    "https://www.ajc.com/news/2025/05/a-new-group-steps-in-to-develop-17b-project-sail-data-center-near-atlanta/": "2025-05-22",
}


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, value: Any) -> None:
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def path_get(record: dict[str, Any], path: str) -> Any:
    node: Any = record
    for part in re.findall(r"[A-Za-z_]\w*|\d+", path):
        node = node[int(part)] if isinstance(node, list) else node[part]
    return node


def source_for(record: dict[str, Any], url: str, quote: str | None = None) -> dict[str, Any]:
    """Do not promote a record title to an alternate source's title."""
    return {
        "url": url,
        "title": record.get("source_title") if url == record.get("source_url") else None,
        "quote": quote,
        "published_at": MANUALLY_CONFIRMED_PUBLICATION_DATES.get(url),
    }


def evidence(
    value: Any,
    *,
    status: str,
    basis: str,
    sources: list[dict[str, Any]],
    scope: str | None = None,
    unit: str | None = None,
    source_unit: str | None = None,
    currency: str | None = None,
    job_category: str | None = None,
    as_of: str | None = None,
    limitation: str | None = None,
) -> dict[str, Any]:
    return {
        "value": value,
        "status": status,
        "basis": basis,
        "scope": scope,
        "unit": unit,
        "source_unit": source_unit,
        "currency": currency,
        "job_category": job_category,
        "as_of": as_of,
        "event_date": None,
        "checked_at": CHECKED_AT,
        "limitation": limitation,
        "sources": sources,
    }


def quote_fields(collection: str, record: dict[str, Any]) -> Iterator[tuple[str, str, str]]:
    """Yield audited quotation field paths with their owning URL.

    This mirrors revalidate's quote-bearing records, but yields paths suitable
    for C1's snapshot validator.  It deliberately never walks field_evidence.
    """
    if collection in {"claims", "calendar"} and isinstance(record.get("statement"), str):
        yield "statement", record["source_url"], record["statement"]
    elif collection == "policies":
        for i, term in enumerate(record.get("key_terms") or []):
            if isinstance(term, str):
                yield f"key_terms[{i}]", record["source_url"], term
    elif collection == "tariffs":
        for key, parameter in (record.get("parameters") or {}).items():
            if isinstance(parameter, dict) and isinstance(parameter.get("verbatim"), str):
                yield (
                    f"parameters.{key}.verbatim",
                    parameter.get("source_url") or record["source_url"],
                    parameter["verbatim"],
                )
    elif collection == "countries":
        for i, context in enumerate(record.get("context") or []):
            if isinstance(context, dict) and isinstance(context.get("verbatim"), str):
                yield f"context[{i}].verbatim", context["source_url"], context["verbatim"]
    elif collection in {"races", "measures"}:
        def walk(node: Any, path: str) -> Iterator[tuple[str, str, str]]:
            if isinstance(node, dict):
                if isinstance(node.get("statement"), str) and isinstance(node.get("source_url"), str):
                    yield f"{path}.statement" if path else "statement", node["source_url"], node["statement"]
                for key, value in node.items():
                    if key != "field_evidence":
                        yield from walk(value, f"{path}.{key}" if path else key)
            elif isinstance(node, list):
                for i, value in enumerate(node):
                    yield from walk(value, f"{path}[{i}]")
        yield from walk(record, "")


def records(payloads: dict[str, Any]) -> Iterator[tuple[str, str, dict[str, Any]]]:
    """Only models that now inherit C1's evidence mixin are eligible."""
    for filename, collections in {
        "claims": ("claims",), "projects": ("projects",), "policies": ("policies",),
        "tariffs": ("tariffs",), "international": ("countries", "claims", "projects", "policies"),
        "elections": ("races", "measures", "calendar"),
    }.items():
        payload = payloads[filename]
        for collection in collections:
            values = [payload[collection]] if collection == "calendar" else payload.get(collection, [])
            for record in values:
                yield filename, collection, record


def record_key(record: dict[str, Any]) -> str:
    """C1 countries are keyed by ISO code; the other supported records use id."""
    return record.get("id") or record.get("code") or "calendar"


def numeric_unit(field: str, record: dict[str, Any]) -> tuple[str | None, str | None]:
    if field in {"power_mw", "load_mw", "capacity_mw"}:
        return "MW", None
    if field in {"power_mva", "capacity_mva", "import_capacity_mva"}:
        return "MVA", None
    if field == "gpu_count":
        return "GPUs", None
    if isinstance(record.get(field), dict) and record[field].get("currency"):
        return record[field]["currency"], record[field]["currency"]
    if field == "acreage":
        return "acres", None
    if "jobs" in field:
        return "jobs", None
    if "investment" in field or field.endswith("_usd"):
        currency = record.get("claimed_investment_currency") or ("USD" if field.endswith("_usd") else None)
        return currency, currency
    return None, None


def source_unit_from_as_stated(as_stated: str | None, canonical: str | None) -> str | None:
    if not as_stated:
        return None
    lower = as_stated.lower()
    if "gigawatt" in lower or re.search(r"\b\d+(?:\.\d+)?\s*gw\b", lower):
        return "GW"
    if "megawatt" in lower or re.search(r"\b\d+(?:\.\d+)?\s*mw\b", lower):
        return "MW"
    if canonical in {"USD", "EUR", "INR"}:
        return canonical
    return None


def snapshot_digest(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


def migration_inputs(payloads: dict[str, Any], numeric_signals: list[dict]) -> list:
    quotes = [(dataset, collection, record_key(record), path, url, quote)
              for dataset, collection, record in records(payloads)
              for path, url, quote in quote_fields(collection, record)]
    by_id = {(dataset, record_key(record)): record for dataset, collection, record in records(payloads) if collection == "projects"}
    numbers = [(row["dataset"], row["record_id"], row["field"], path_get(by_id[(row["dataset"], row["record_id"])], row["field"])) for row in numeric_signals]
    return [quotes, numbers]


def main() -> None:
    payloads = {name: load_json(SEED / f"{name}.json") for name in (
        "claims", "projects", "policies", "tariffs", "international", "elections"
    )}
    review = load_json(AUDIT / "quote-review.json")
    numeric_review = load_json(AUDIT / "numeric-review.json")
    numeric_signals = list(csv.DictReader((AUDIT / "project-number-signals.csv").open(encoding="utf-8")))

    summary_path = AUDIT / "field-evidence-summary.json"
    previous = load_json(summary_path) if summary_path.exists() else {}
    input_digest = snapshot_digest(migration_inputs(payloads, numeric_signals))
    prior_metadata = snapshot_digest([(dataset, collection, record_key(record), record.get("field_evidence"))
                                     for dataset, collection, record in records(payloads) if record.get("field_evidence")])
    if previous.get("input_sha256") and previous["input_sha256"] != input_digest:
        raise ValueError("Historical audit inputs changed; review the new values instead of rerunning this migration.")
    if previous.get("metadata_sha256") and previous["metadata_sha256"] != prior_metadata:
        raise ValueError("Field evidence was edited after this migration; preserve and review those edits.")

    # The quote ledger uses dataset kinds, while international shares its nested
    # collection names.  IDs are globally unique among C1 record types here.
    by_collection_id = {(collection, record_key(rec)): rec for _, collection, rec in records(payloads)}

    reviewed_quotes: dict[tuple[str, str, str], dict[str, Any]] = {}
    for item in review["dispositions"] + review["unreadable_quotes"]:
        for path in item["original_field_paths"]:
            reviewed_quotes[(item["list"], item["id"], path)] = item

    # This script owns generated C1 entries.  Starting fresh makes a deleted or
    # reordered audited field fail closed instead of retaining stale evidence;
    # records with no audited fields keep the optional property absent.
    for _, _, record in records(payloads):
        record.pop("field_evidence", None)

    # The manual ledger contains only misses and unreadable quotations.
    # Its complement is the baseline audit's automatic matches, not new checks.
    with (AUDIT / "citations.csv").open(encoding="utf-8") as source:
        baseline_matches = sum(int(row.get("quotes_matched") or 0) for row in csv.DictReader(source))
    automatic_matches = 0
    counts: Counter[str] = Counter()
    for _, collection, record in records(payloads):
        # Election statements are found by recursively walking the record.
        # Materialize first: attaching field_evidence must not mutate that walk.
        for path, url, quote in list(quote_fields(collection, record)):
            field_evidence = record.setdefault("field_evidence", {})
            item = reviewed_quotes.get((collection, record_key(record), path))
            if item is None:
                automatic_matches += 1
                field_evidence[path] = evidence(
                    quote, status="unverified", basis="text_match",
                    sources=[source_for(record, url, quote)], limitation=AUTOMATED_LIMITATION,
                )
                counts["quote_text_match_unverified"] += 1
                continue
            disposition = item["disposition"]
            reviewed_scope = REVIEWED_QUOTE_SCOPES.get((collection, record_key(record), path))
            if (disposition in {"exact_quote_correction", "verified_extraction_or_format", "verified_alternate_source"}
                    and reviewed_scope):
                supporting_url = item.get("alternate_supporting_url") or url
                # A resource URL owns only its own field.  Never attach the
                # primary-page cache excerpt as if it came from that resource.
                excerpt = quote if item.get("alternate_supporting_url") else (
                    item.get("replacement") or item.get("nearest_cached_excerpt") or quote
                )
                field_evidence[path] = evidence(
                    quote, status="supported", basis="source_review",
                    scope=reviewed_scope,
                    unit="text", sources=[source_for(record, supporting_url, excerpt)],
                    limitation=item.get("scope_correction") or REVIEWED_NOTES.get(item.get("reason"), item.get("reason")),
                )
                counts["quote_supported"] += 1
            else:
                unreadable = item.get("reason", "").startswith("No readable") or "unreadable" in item.get("reason", "").lower()
                alternate_without_scope = disposition == "verified_alternate_source"
                evidence_url = item.get("alternate_supporting_url") if alternate_without_scope else url
                field_evidence[path] = evidence(
                    quote, status="unverified", basis="unreadable" if unreadable else "text_match" if alternate_without_scope else "unmatched",
                    sources=[source_for(record, evidence_url, quote if alternate_without_scope else item.get("nearest_cached_excerpt") or None)],
                    limitation=(
                        "This quotation is from a news report. The law’s wording and scope remain unverified."
                        if alternate_without_scope else PUBLIC_LIMITATIONS.get(item.get("reason"), item.get("reason")) or "The quotation has not been verified against its source."
                    ),
                )
                counts["quote_unreadable" if unreadable else "quote_text_match_unverified" if alternate_without_scope else "quote_unmatched"] += 1

    if automatic_matches != baseline_matches:
        raise ValueError("Quotation coverage differs from the original audit; review the changed fields.")

    numeric_review_by_key = {(x["dataset"], x["record_id"], x["field"]): x for x in numeric_review["dispositions"]}
    for signal in numeric_signals:
        collection = "projects"
        record = by_collection_id.get((collection, signal["record_id"]))
        if record is None:
            raise ValueError(f"numeric audit record missing: {signal['record_id']}")
        field = signal["field"]
        value = path_get(record, field)
        reviewed = numeric_review_by_key.get((signal["dataset"], signal["record_id"], field))
        unit, currency = numeric_unit(field, record)
        urls = json.loads(signal["matching_urls"] or "[]")
        if reviewed and reviewed["disposition"] == "verified":
            detail = reviewed["evidence"]
            canonical = detail["unit"]
            field_evidence = evidence(
                value, status="supported", basis="source_review",
                scope=detail["scope"], unit=canonical,
                source_unit=source_unit_from_as_stated(detail.get("as_stated"), canonical),
                currency=detail.get("currency"), job_category=detail.get("job_category"),
                as_of=detail.get("as_of"), limitation=REVIEWED_NOTES.get(reviewed["reason"], reviewed["reason"]),
                sources=[source_for(record, detail["url"], detail["verbatim_excerpt"])],
            )
            counts["numeric_supported"] += 1
        else:
            basis = {
                "number_present_in_cited_text": "number_match",
                "citations_unreadable": "unreadable",
            }.get(signal["signal"], "unmatched")
            source_urls = urls or [record["source_url"]]
            field_evidence = evidence(
                value, status="unverified", basis=basis,
                unit=unit, currency=currency,
                sources=[source_for(record, source_url) for source_url in source_urls],
                limitation={
                    "number_match": "The number appears in the source text. Its scope, units, job category and date have not been checked." if "jobs" in field else "The number appears in the source text. Its scope, units and date have not been checked.",
                    "unmatched": "The number was not found in the source text checked. Scope, units and date remain unverified.",
                    "unreadable": "The source text could not be read. This figure remains unverified.",
                }[basis],
            )
            counts[f"numeric_{basis}_unverified"] += 1
        record.setdefault("field_evidence", {})[field] = field_evidence

    for name, payload in payloads.items():
        write_json(SEED / f"{name}.json", payload)

    summary = {
        "audit_date": CHECKED_AT,
        "input_sha256": input_digest,
        "metadata_sha256": snapshot_digest([(dataset, collection, record_key(record), record.get("field_evidence"))
                                            for dataset, collection, record in records(payloads) if record.get("field_evidence")]),
        "method": "Deterministic local-only backfill from quote-review.json, numeric-review.json, and project-number-signals.csv; no fetches.",
        "counts": dict(sorted(counts.items())),
        "records_with_field_evidence": sum(1 for _, _, r in records(payloads) if r.get("field_evidence")),
        "field_evidence_entries": sum(len(r.get("field_evidence", {})) for _, _, r in records(payloads)),
        "current_c1_quote_fields": sum(1 for _, collection, record in records(payloads) for _ in quote_fields(collection, record)),
        "revalidation_quote_checks": 1607,
        "quote_field_delta_explanation": (
            "All 1,607 revalidation quote checks have field evidence, including elections.calendar.statement."
        ),
        "limitations": [
            "Automated textual and numeric lexical hits remain unverified.",
            "Only manually reviewed fields are marked supported.",
            "Source publication and event dates remain null unless independently recorded in the review artifacts.",
        ],
    }
    write_json(AUDIT / "field-evidence-summary.json", summary)
    log.info("field evidence backfill: %s", json.dumps(summary, sort_keys=True))


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    main()
