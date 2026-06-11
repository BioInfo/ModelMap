#!/usr/bin/env python3
"""Build agent-readable exports from the YAML source of truth.

Writes exports/{models,benchmarks,datasets,ontology,atlas}.json. atlas.json is
the single bundle to drop into a Claude Project / Custom GPT knowledge pack.

Run: .venv/bin/python scripts/build_exports.py
"""
from __future__ import annotations
import json
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "exports"

def load_dir(sub):
    d = DATA / sub
    return [yaml.safe_load(open(p)) for p in sorted(d.glob("*.yaml"))] if d.exists() else []

def main():
    OUT.mkdir(exist_ok=True)
    models = load_dir("models")
    benchmarks = load_dir("benchmarks")
    datasets = load_dir("datasets")
    ontology = {
        "classes": yaml.safe_load(open(DATA / "ontology" / "classes.yaml"))["classes"],
        "use_cases": yaml.safe_load(open(DATA / "ontology" / "use_cases.yaml"))["use_cases"],
    }
    bundles = {
        "models.json": models,
        "benchmarks.json": benchmarks,
        "datasets.json": datasets,
        "ontology.json": ontology,
    }
    atlas = {
        "version": "0.1.0",
        "generated_for": "agent grounding (Claude Project / Custom GPT / MCP)",
        "disclaimer": "Research-use only. Not clinical guidance. Unreviewed judgment fields are flagged per card.",
        "counts": {"models": len(models), "benchmarks": len(benchmarks), "datasets": len(datasets)},
        "ontology": ontology,
        "models": models,
        "benchmarks": benchmarks,
        "datasets": datasets,
    }
    bundles["atlas.json"] = atlas
    for name, obj in bundles.items():
        (OUT / name).write_text(json.dumps(obj, indent=2))
    print(f"wrote {len(bundles)} exports to {OUT.relative_to(ROOT)}/  "
          f"({len(models)} models, {len(benchmarks)} benchmarks, {len(datasets)} datasets)")

if __name__ == "__main__":
    main()
