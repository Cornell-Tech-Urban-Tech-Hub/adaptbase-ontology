#!/usr/bin/env python3
"""Build ontology/ontology-v1.12.jsonld from v1.11.1.

Run with: uv run scripts/migrations/v1_12_from_v1_11_1.py
Re-runnable: ontology-v1.12.jsonld and versions.json are rebuilt.

v1.12 is one decision (Decision 66, proposed 2026-12-06, not yet taken): a money number is
written in the currency its source uses, with that currency beside it. Six properties named
their currency in their id (`cost_usd`, `total_capex_usd`, …), so a cost in rand, euros or
Canadian dollars had no correct place. Each becomes a number without the suffix plus an
ISO 4217 currency property, the shape FundingAllocation.amount / currency (Decisions 43, 58)
and FundingStream.max_award / max_award_currency already have. No type, relationship or
vocabulary changes.
"""

import json
from copy import deepcopy
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
ONT = REPO / "ontology"
SRC = ONT / "ontology-v1.11.1.jsonld"
DST = ONT / "ontology-v1.12.jsonld"
VERSION = "v1.12"
DATE = "2026-12-06"
UPDATED = "2026-12-06T18:00:00.000Z"

D = "v1.12 (Decision 66)."

UNITS = (
    "A full number in base currency units: apply the scale the source states on the figure or "
    "in its table header ('R3.6 M' → 3600000). Never currency-converted: the currency is the "
    "one the source uses, written in {cur}."
)

# (type, old id, new id, what the number is)
RENAMES = [
    ("Action", "cost_usd", "cost", "Budget allocated or cost estimated for this action."),
    (
        "CapitalProject",
        "total_capex_usd",
        "total_capex",
        "Total capital expenditure across the full project lifecycle.",
    ),
    (
        "CapitalProject",
        "annual_opex_usd",
        "annual_opex",
        "Estimated recurring operations and maintenance cost per year.",
    ),
    (
        "Outcome",
        "monetized_value_usd",
        "monetized_value",
        "Monetary value of the outcome. For co-benefits this is the avoided-cost or "
        "generated-value figure (asset protection, revenue stability, etc.).",
    ),
    (
        "FinancialInstrument",
        "principal_amount_usd",
        "principal_amount",
        "Principal amount of a debt instrument (bond face value, loan principal).",
    ),
    (
        "FinancialInstrument",
        "annual_debt_service_usd",
        "annual_debt_service",
        "Annual debt-service payment.",
    ),
]


def load(p):
    return json.loads(p.read_text())


def dump(p, obj):
    p.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def by_id(items, id):
    return next(x for x in items if x["id"] == id)


def rename(o: dict, type_id: str, old: str, new: str, what: str) -> None:
    t = by_id(o["types"], type_id)
    props = t["properties"]
    cur = f"{new}_currency"
    at = next(i for i, p in enumerate(props) if p["id"] == old)
    props[at : at + 1] = [
        {
            "id": new,
            "type": "number",
            "required": False,
            "note": f"{D} {what} {UNITS.format(cur=cur)} Replaces {old}.",
        },
        {
            "id": cur,
            "type": "string",
            "required": False,
            "note": (
                f"{D} ISO 4217 code for {new}. Set whenever {new} is set. A bare '$' is the "
                "dollar of the document's own country (CAD in a Canadian plan, AUD in an "
                "Australian one)."
            ),
        },
    ]
    said = f"{old} became {new} with {cur}"
    if said not in t["notes"]:
        t["notes"] += (
            f" {D} {said}: the number is written in the currency its source uses, never "
            "converted."
        )


def main() -> None:
    o = deepcopy(load(SRC))
    types, rels = o["types"], o["relationships"]

    for type_id, old, new, what in RENAMES:
        rename(o, type_id, old, new, what)

    md = o["metadata"]
    md["types_count"] = len(types)
    md["relationships_count"] = len(rels)
    md["vocabularies_count"] = len(o["vocabularies"])
    n_pred = len({r["id"] for r in rels})
    summary = (
        f"v1.12 (2026-12-06): money in its own currency (Decision 66). Six properties that "
        f"named US dollars in their id become a number plus an ISO 4217 currency: Action.cost, "
        f"CapitalProject.total_capex and annual_opex, Outcome.monetized_value, "
        f"FinancialInstrument.principal_amount and annual_debt_service. {len(types)} types, "
        f"{len(rels)} relationships, {n_pred} predicate ids."
    )
    md["change_history"] = [h for h in md.get("change_history", []) if not h.startswith("v1.12 ")]
    md["change_history"].insert(0, summary)

    o["version"] = VERSION
    o["updated"] = UPDATED
    o["update_note"] = (
        "v1.12 — one decision (Decision 66, 2026-12-06): a money number is written in the "
        "currency its source uses, with that currency beside it. Six properties that named US "
        "dollars in their id are replaced by a number and an ISO 4217 currency property, the "
        "shape FundingAllocation and FundingStream already have. No type, relationship or "
        "vocabulary is added or removed."
    )
    o["version_notes"] = [n for n in o.get("version_notes", []) if n.get("version") != VERSION]
    changes = [
        {
            "type": "changed",
            "text": (
                f"{t}.{old} → {t}.{new} + {t}.{new}_currency: full base units in the source's "
                "own currency, never converted (Decision 66)"
            ),
        }
        for t, old, new, _ in RENAMES
    ]
    o["version_notes"].insert(
        0,
        {"version": VERSION, "date": DATE, "summary": o["update_note"], "changes": changes},
    )
    dump(DST, o)
    print(f"wrote {DST.name}: {len(types)} types, {len(rels)} edges, {n_pred} predicate ids")
    vs = load(ONT / "versions.json")
    if vs[0]["value"] != VERSION:
        vs.insert(
            0,
            {"path": f"../ontology/ontology-{VERSION}.jsonld", "label": VERSION, "value": VERSION},
        )
        dump(ONT / "versions.json", vs)


if __name__ == "__main__":
    main()
