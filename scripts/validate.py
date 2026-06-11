#!/usr/bin/env python3
"""Validate ModelMap data cards. Model cards -> JSON Schema; benchmarks/datasets
-> minimal required-field checks (their full schemas land in a later phase).

Run: .venv/bin/python scripts/validate.py
Exit non-zero on any failure (CI-ready).
"""
from __future__ import annotations
import json, sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
MODEL_SCHEMA = ROOT / "docs" / "schemas" / "model_card.schema.json"

MIN_BENCHMARK = ["id", "name", "object_type", "model_class", "plain_language_summary", "sources"]
MIN_DATASET = ["id", "name", "object_type", "model_class", "plain_language_summary", "sources"]

def load(p):
    with open(p) as f:
        return yaml.safe_load(f)

def main():
    errors = []
    try:
        from jsonschema import Draft202012Validator
        schema = json.loads(MODEL_SCHEMA.read_text())
        validator = Draft202012Validator(schema)
    except ImportError:
        validator = None
        print("note: jsonschema not installed; falling back to required-field checks for models")

    seen_ids = {}

    def check_required(card, required, path):
        for k in required:
            if k not in card or card[k] in (None, "", []):
                errors.append(f"{path}: missing required field '{k}'")

    for p in sorted((DATA / "models").glob("*.yaml")):
        card = load(p)
        cid = card.get("id")
        if cid in seen_ids:
            errors.append(f"{p.name}: duplicate id '{cid}' (also {seen_ids[cid]})")
        seen_ids[cid] = p.name
        if validator:
            for e in validator.iter_errors(card):
                errors.append(f"{p.name}: {e.message}")
        else:
            check_required(card, [r for r in schema_required()], p.name)

    for p in sorted((DATA / "benchmarks").glob("*.yaml")):
        check_required(load(p), MIN_BENCHMARK, p.name)
    for p in sorted((DATA / "datasets").glob("*.yaml")):
        check_required(load(p), MIN_DATASET, p.name)

    # ontology sanity: every use_case class must exist in classes.yaml
    classes = set(load(DATA / "ontology" / "classes.yaml")["classes"].keys())
    for uc in load(DATA / "ontology" / "use_cases.yaml")["use_cases"]:
        for key in ("recommended_classes", "secondary_classes", "avoid_classes"):
            for c in uc.get(key, []):
                if c not in classes:
                    errors.append(f"use_cases.yaml [{uc['id']}]: unknown class '{c}'")

    n = len(list((DATA / 'models').glob('*.yaml'))) + len(list((DATA / 'benchmarks').glob('*.yaml'))) + len(list((DATA / 'datasets').glob('*.yaml')))
    if errors:
        print(f"FAIL: {len(errors)} issue(s) across {n} cards")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print(f"OK: {n} cards valid, ontology consistent")

def schema_required():
    return json.loads(MODEL_SCHEMA.read_text()).get("required", [])

if __name__ == "__main__":
    main()
