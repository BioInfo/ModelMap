#!/usr/bin/env python3
"""ModelMap triage + wrong-tool engine (v0.1, deterministic core).

The hybrid design: this rule layer answers the canonical cases auditably and can
never hallucinate. A future LLM layer handles open-ended queries grounded in the
same cards. This file is the deterministic half.

Usage:
  python3 scripts/triage.py --demo
  python3 scripts/triage.py triage   --have fasta_sequence --want expression_prediction --organism human
  python3 scripts/triage.py wrongtool --want expression_prediction --tools "REGENIE,DNABERT-2,Enformer"
"""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

try:
    import yaml
except ImportError:
    sys.exit("PyYAML required: uv pip install pyyaml  (or pip install pyyaml)")

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

def _load_yaml(p: Path):
    with open(p) as f:
        return yaml.safe_load(f)

def load_ontology():
    classes = _load_yaml(DATA / "ontology" / "classes.yaml")["classes"]
    use_cases = _load_yaml(DATA / "ontology" / "use_cases.yaml")["use_cases"]
    return classes, use_cases

def load_cards():
    cards = {}
    for sub in ("models", "benchmarks", "datasets"):
        d = DATA / sub
        if not d.exists():
            continue
        for p in sorted(d.glob("*.yaml")):
            c = _load_yaml(p)
            cards[c["id"]] = c
    return cards

def class_label(classes, cid):
    return classes.get(cid, {}).get("label", cid)

def unreviewed_fields(card):
    """Judgment fields whose per-card confidence is low -> never present as fact."""
    fc = card.get("field_confidence", {}) or {}
    return [k for k, v in fc.items() if str(v).lower() == "low"]

# ---- use-case matching -------------------------------------------------------

def match_use_case(use_cases, have=None, want=None):
    have = set(have or [])
    want = set(want or [])
    best, best_score = None, 0
    for uc in use_cases:
        score = len(have & set(uc.get("have", []))) + 2 * len(want & set(uc.get("want", [])))
        if score > best_score:
            best, best_score = uc, score
    return best

# ---- triage ------------------------------------------------------------------

def triage(have=None, want=None, organism=None, constraints=None):
    classes, use_cases = load_ontology()
    cards = load_cards()
    constraints = constraints or {}
    uc = match_use_case(use_cases, have, want)
    if not uc:
        return {
            "recommended_class": None,
            "rationale": "Not enough information to classify the problem.",
            "missing_information": ["what data do you have?", "what do you want to produce?"],
            "confidence": "none",
        }
    rec = uc.get("recommended_classes", [])
    sec = uc.get("secondary_classes", [])
    avoid = uc.get("avoid_classes", [])

    def candidates(class_list, fit):
        out = []
        for c in cards.values():
            if c.get("model_class") not in class_list:
                continue
            if organism:
                cov = [str(x).lower() for x in (c.get("organism_coverage") or [])]
                ok = (not cov) or organism.lower() in cov or "multi_species" in cov or "all_domains_of_life" in cov
                if not ok:
                    continue
            if constraints.get("commercial_use") and c.get("commercial_use_status") in ("prohibited",):
                continue
            out.append({
                "id": c["id"], "name": c["name"], "fit": fit,
                "commercial_use_status": c.get("commercial_use_status"),
                "clinical_use_status": c.get("clinical_use_status"),
                "unreviewed_fields": unreviewed_fields(c),
            })
        return out

    caveats = ["Recommendations are research-use only, not clinical guidance."]
    if constraints.get("commercial_use"):
        caveats.append("Commercial filter on: treat 'unclear' licenses as restricted until verified.")

    return {
        "use_case": uc["id"],
        "recommended_class": rec[0] if rec else None,
        "recommended_class_label": class_label(classes, rec[0]) if rec else None,
        "secondary_classes": sec,
        "avoid_classes": avoid,
        "candidate_models": candidates(rec, "primary") + candidates(sec, "secondary"),
        "rationale": uc.get("guidance", "").strip(),
        "missing_information": uc.get("questions", []),
        "caveats": caveats,
        "confidence": "high" if rec else "low",
        "evidence_level": "ontology_rule",
    }

# ---- wrong-tool check --------------------------------------------------------

def resolve_tool(cards, name):
    n = name.strip().lower()
    for c in cards.values():
        names = [c["id"].lower(), c["name"].lower()] + [a.lower() for a in (c.get("aliases") or [])]
        if n in names or n.replace("-", "").replace("_", "") in [x.replace("-", "").replace("_", "") for x in names]:
            return c
    return None

def wrong_tool_check(candidate_tools, have=None, want=None, use_case_id=None):
    classes, use_cases = load_ontology()
    cards = load_cards()
    uc = next((u for u in use_cases if u["id"] == use_case_id), None) if use_case_id else match_use_case(use_cases, have, want)
    if not uc:
        return {"error": "could not determine the intended use case from inputs"}
    rec, sec, avoid = uc.get("recommended_classes", []), uc.get("secondary_classes", []), uc.get("avoid_classes", [])
    rec_label = class_label(classes, rec[0]) if rec else "the appropriate class"
    rec_does = classes.get(rec[0], {}).get("what_it_actually_does", "").strip() if rec else ""

    mismatches, possibly, good = [], [], []
    unknown = []
    for tool in candidate_tools:
        card = resolve_tool(cards, tool)
        if not card:
            unknown.append(tool)
            continue
        cls = card.get("model_class")
        cls_label = class_label(classes, cls)
        cls_does = classes.get(cls, {}).get("what_it_actually_does", "").strip()
        entry = {"tool": card["name"], "tool_class": cls}
        if cls in avoid or (cls not in rec and cls not in sec):
            entry["reason"] = (
                f"{card['name']} is a {cls_label} ({cls_does}). For '{uc['label']}', "
                f"the fitting class is {rec_label} ({rec_does})."
            )
            entry["recommended_alternative_classes"] = rec
            mismatches.append(entry)
        elif cls in sec:
            entry["note"] = f"Potentially useful as a {cls_label}, but not the primary fit (often needs a downstream head)."
            possibly.append(entry)
        else:
            entry["note"] = f"Good fit: {cls_label} matches this use case."
            good.append(entry)
        # judgment caveats from card
        if card.get("clinical_use_status") not in ("validated_clinical_tool",):
            entry.setdefault("caveats", []).append("Not a validated clinical tool.")
        if card.get("commercial_use_status") in ("restricted", "prohibited", "unclear"):
            entry.setdefault("caveats", []).append(f"Commercial use: {card.get('commercial_use_status')} (verify before relying on it).")
        if unreviewed_fields(card):
            entry["unreviewed_fields"] = unreviewed_fields(card)

    return {
        "use_case": uc["id"],
        "good_fit": good,
        "possibly_relevant": possibly,
        "mismatches": mismatches,
        "unknown_tools": unknown,
        "missing_information": uc.get("questions", []),
        "caveats": ["Research-use only. Unreviewed judgment fields are flagged, not presented as settled."],
    }

# ---- CLI ---------------------------------------------------------------------

DEMOS = [
    ("Promoter activity, candidates span 3 classes",
     lambda: wrong_tool_check(["REGENIE", "DNABERT-2", "Enformer"], want=["expression_prediction"])),
    ("Triage: I have a FASTA promoter, want expression (human)",
     lambda: triage(have=["fasta_sequence"], want=["expression_prediction"], organism="human")),
    ("Wrong tool: DNABERT-2 for a GWAS",
     lambda: wrong_tool_check(["DNABERT-2"], want=["gwas_association"])),
    ("Wrong tool: Enformer for single-cell annotation",
     lambda: wrong_tool_check(["Enformer"], want=["cell_type_annotation"])),
    ("Wrong tool: AlphaGenome for clinical diagnosis (commercial)",
     lambda: wrong_tool_check(["AlphaGenome"], want=["variant_effect_score"])),
]

def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd")
    ap.add_argument("--demo", action="store_true")
    t = sub.add_parser("triage")
    t.add_argument("--have", default=""); t.add_argument("--want", default="")
    t.add_argument("--organism", default=None); t.add_argument("--commercial", action="store_true")
    w = sub.add_parser("wrongtool")
    w.add_argument("--have", default=""); w.add_argument("--want", default="")
    w.add_argument("--tools", required=True)
    a = ap.parse_args()

    if a.demo or not a.cmd:
        for title, fn in DEMOS:
            print(f"\n=== {title} ===")
            print(json.dumps(fn(), indent=2))
        return
    if a.cmd == "triage":
        print(json.dumps(triage(
            have=[x for x in a.have.split(",") if x],
            want=[x for x in a.want.split(",") if x],
            organism=a.organism, constraints={"commercial_use": a.commercial}), indent=2))
    elif a.cmd == "wrongtool":
        print(json.dumps(wrong_tool_check(
            [x.strip() for x in a.tools.split(",") if x.strip()],
            have=[x for x in a.have.split(",") if x],
            want=[x for x in a.want.split(",") if x]), indent=2))

if __name__ == "__main__":
    main()
