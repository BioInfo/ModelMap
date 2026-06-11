#!/usr/bin/env python3
"""ModelMap evergreen ingestion loop.

Drafts a model/benchmark/dataset card from live sources, grounded the same way
the triage LLM layer is grounded: the model EXTRACTS facts from fetched source
text, it never invents a class or a license. The trust model is enforced in
code, not trusted to the prompt:

  - review_status is forced to `draft`
  - every judgment field (model_class, license, commercial/clinical status)
    lands at field_confidence: low and is surfaced as unreviewed until a human
    curation pass promotes it against a primary source
  - sources are rebuilt from the URLs actually fetched this run, stamped with
    today's date_accessed; any source the model invents is discarded

Fetch + search route through a search/fetch gateway that exposes `/search` (SearXNG
JSON) and `/fetch` ({"url":...} -> {text,...}); set its base URL with MODELMAP_SEARCH
(see .env.example). The drafting call reuses triage_llm's OpenAI-compatible client.

Usage:
  # draft a new card by name (auto-resolves paper/repo/HF via litesearch)
  python3 scripts/ingest.py "Evo 2"
  python3 scripts/ingest.py "GPN-MSA" --kind model

  # draft from explicit sources (skip the search step)
  python3 scripts/ingest.py "Evo 2" --url https://github.com/ArcInstitute/evo2 \
                                     --url https://www.biorxiv.org/content/...

  python3 scripts/ingest.py "Evo 2" --dry-run     # print, don't write
  python3 scripts/ingest.py --stale-audit         # which cards are oldest

The drafted card is written to data/<kind>s/<id>.yaml and validated. It is a
DRAFT: read it, fix what the extractor got wrong, then promote field_confidence
during curation (see CONTINUITY 'Next' #2).
"""
from __future__ import annotations
import argparse, datetime, json, re, sys, urllib.request, urllib.error, urllib.parse
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import triage as engine            # noqa: E402  (class/ontology vocab)
from triage_llm import _chat, _extract_json  # noqa: E402  (LLM client + local.env loader)

import os  # noqa: E402
LITESEARCH = os.environ.get("MODELMAP_SEARCH", "").rstrip("/")
TODAY = datetime.date.today().isoformat()

# --- controlled enums lifted straight from the JSON schema (single source) ---
SCHEMA = json.loads((ROOT / "docs" / "schemas" / "model_card.schema.json").read_text())


def _enum(field: str) -> list[str]:
    return SCHEMA["properties"][field].get("enum", [])


MODEL_CLASSES = _enum("model_class")
OBJECT_TYPES = _enum("object_type")
COMMERCIAL = _enum("commercial_use_status")
CLINICAL = _enum("clinical_use_status")
WEIGHTS = _enum("weights_available")
CODE_AVAIL = _enum("code_available")

# judgment fields — never auto-promoted; a human verifies against a primary source
JUDGMENT_FIELDS = ["model_class", "license", "commercial_use_status", "clinical_use_status"]

KIND_DIR = {"model": "models", "benchmark": "benchmarks", "dataset": "datasets"}


# --------------------------------------------------------------------------- #
# search / fetch gateway (set MODELMAP_SEARCH; see .env.example)
# --------------------------------------------------------------------------- #
def _require_search() -> None:
    if not LITESEARCH:
        sys.exit("No search gateway: set MODELMAP_SEARCH (a /search + /fetch base URL). See .env.example")


def _post(path: str, payload: dict, timeout: int = 45) -> dict:
    _require_search()
    req = urllib.request.Request(
        f"{LITESEARCH}{path}",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def search(query: str, timeout: int = 25) -> list[dict]:
    _require_search()
    url = f"{LITESEARCH}/search?q=" + urllib.parse.quote(query)
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            d = json.loads(r.read())
    except Exception as e:
        sys.exit(f"litesearch /search failed: {e} (DGX up + Tailscale connected?)")
    return d.get("results", d if isinstance(d, list) else [])


def fetch(url: str, timeout: int = 45) -> dict:
    try:
        return _post("/fetch", {"url": url}, timeout=timeout)
    except Exception as e:
        return {"url": url, "text": "", "title": "", "status": 0, "ok": False, "error": str(e)}


# --------------------------------------------------------------------------- #
# source resolution
# --------------------------------------------------------------------------- #
def _source_type(url: str) -> str:
    u = url.lower()
    if "github.com" in u or "gitlab.com" in u:
        return "repo"
    if "huggingface.co" in u:
        return "model_hub"
    if any(k in u for k in ("arxiv.org", "biorxiv.org", "medrxiv.org", "nature.com",
                            "doi.org", "/articles/", "ncbi.nlm.nih.gov", "cell.com",
                            "science.org", "oup.com", "/pmc/")):
        return "paper"
    if "/docs" in u or "readthedocs" in u or "documentation" in u:
        return "docs"
    return "web"


def _name_tokens(name: str) -> list[str]:
    # significant tokens of the name (len>=3) for a relevance gate
    return [t for t in re.split(r"[^a-z0-9]+", name.lower()) if len(t) >= 3]


def _relevant(name: str, r: dict) -> bool:
    """Require a name token in the title/url/snippet, else it's a loose match
    (e.g. 'GPN-MSA' grabbing a 'gpn' dotfiles repo). Single-token names skip the
    gate (too sparse to filter on)."""
    toks = _name_tokens(name)
    if len(toks) < 2:
        return True
    hay = (r.get("title", "") + " " + r.get("url", "") + " " + r.get("content", "")).lower()
    return any(t in hay for t in toks)


def resolve_sources(name: str, explicit: list[str], max_auto: int = 4) -> list[str]:
    if explicit:
        return explicit
    seen, urls = set(), []
    # one focused query per source channel; litesearch dedups upstream
    for q in (f"{name} genomic model paper",
              f"{name} github repository",
              f"{name} huggingface"):
        for r in search(q):
            u = (r.get("url") or "").strip()
            if not u or u in seen:
                continue
            # skip obvious noise / aggregators
            if any(b in u.lower() for b in ("reddit.com", "youtube.com", "facebook.com",
                                            "twitter.com", "x.com/", "fordbarn")):
                continue
            if not _relevant(name, r):
                continue
            seen.add(u)
            urls.append(u)
            if len(urls) >= max_auto * 3:
                break
    # prefer a paper + a repo + a hub, then fill
    ranked = sorted(urls, key=lambda u: {"paper": 0, "repo": 1, "model_hub": 2,
                                         "docs": 3, "web": 4}[_source_type(u)])
    return ranked[:max_auto]


# --------------------------------------------------------------------------- #
# drafting
# --------------------------------------------------------------------------- #
DRAFT_SYSTEM = (
    "You are a metadata extractor for ModelMap, a triage atlas of genomic-AI "
    "tools. Given fetched source text about ONE tool/model/benchmark/dataset, "
    "produce a JSON card by EXTRACTING facts that are explicitly present in the "
    "sources. Output ONLY JSON, no prose.\n\n"
    "HARD RULES:\n"
    "- Never invent. If a fact is not stated in the sources, use null or [].\n"
    "- model_class MUST be one of the provided enum ids. Pick the single best "
    "fit from the class definitions; if genuinely unclear, use 'unknown'.\n"
    "- commercial_use_status / clinical_use_status / weights_available / "
    "code_available MUST be from their enums. If a license or terms are not "
    "explicitly stated in the sources, set commercial_use_status to 'unclear' "
    "and clinical_use_status to 'not_for_clinical_use' (conservative default); "
    "do NOT guess a permissive license.\n"
    "- plain_language_summary: 2-3 sentences a wet-lab researcher understands.\n"
    "- best_for / not_for: short task phrases. common_confusions / "
    "wrong_tool_warning: the category error someone makes reaching for this "
    "tool (this is ModelMap's signature; fill it if the sources support it).\n"
    "- Do NOT output sources, review_status, or field_confidence; those are set "
    "by the ingestion code, not by you."
)


def class_defs() -> dict:
    classes = yaml.safe_load((ROOT / "data" / "ontology" / "classes.yaml").read_text())["classes"]
    return {
        cid: {"label": c.get("label"), "plain": (c.get("plain") or "").strip(),
              "what_it_actually_does": (c.get("what_it_actually_does") or "").strip()}
        for cid, c in classes.items()
    }


def draft_card(name: str, kind: str, sources: list[dict]) -> dict:
    corpus = []
    for s in sources:
        txt = (s.get("text") or "")[:6000]
        if not txt.strip():
            continue
        corpus.append({"url": s["url"], "title": s.get("title", ""), "text": txt})
    if not corpus:
        sys.exit("no source text fetched; nothing to extract from (check URLs / litesearch)")

    field_list = [k for k in SCHEMA["properties"] if k not in
                  ("sources", "review_status")]
    payload = {
        "tool_name": name,
        "expected_object_type": "model" if kind == "model" else kind,
        "fields_to_fill": field_list,
        "enums": {
            "model_class": MODEL_CLASSES, "object_type": OBJECT_TYPES,
            "commercial_use_status": COMMERCIAL, "clinical_use_status": CLINICAL,
            "weights_available": WEIGHTS, "code_available": CODE_AVAIL,
        },
        "class_definitions": class_defs(),
        "sources": corpus,
    }
    raw = _chat(
        [{"role": "system", "content": DRAFT_SYSTEM},
         {"role": "user", "content": json.dumps(payload)}],
        max_tokens=6000,
    )
    return _extract_json(raw)


# --------------------------------------------------------------------------- #
# enforce the trust model on whatever the extractor returned
# --------------------------------------------------------------------------- #
def slugify(name: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
    return re.sub(r"_+", "_", s)


def _coerce_enum(val, allowed, fallback):
    return val if val in allowed else fallback


# schema-array fields: the extractor sometimes returns a bare string; normalize
LIST_FIELDS = ["aliases", "secondary_classes", "best_for", "not_for",
               "common_confusions", "input_types", "output_types",
               "organism_coverage", "modality", "evidence_summary",
               "limitations", "safety_notes"]


def _as_list(v):
    if v is None:
        return []
    if isinstance(v, list):
        return [x for x in v if x not in (None, "")]
    return [v]


def finalize(card: dict, name: str, kind: str, src_urls: list[str]) -> dict:
    card.setdefault("id", slugify(name))
    card["id"] = slugify(card["id"])
    card.setdefault("name", name)
    card.setdefault("aliases", [])

    default_obj = "model" if kind == "model" else kind
    card["object_type"] = _coerce_enum(card.get("object_type"), OBJECT_TYPES, default_obj)
    card["model_class"] = _coerce_enum(card.get("model_class"), MODEL_CLASSES, "unknown")
    card["commercial_use_status"] = _coerce_enum(card.get("commercial_use_status"), COMMERCIAL, "unclear")
    card["clinical_use_status"] = _coerce_enum(card.get("clinical_use_status"), CLINICAL, "not_for_clinical_use")
    if "weights_available" in card:
        card["weights_available"] = _coerce_enum(card.get("weights_available"), WEIGHTS, "unknown")
    if "code_available" in card:
        card["code_available"] = _coerce_enum(card.get("code_available"), CODE_AVAIL, "unknown")

    # normalize array-typed fields (extractor may hand back a bare string)
    for f in LIST_FIELDS:
        if f in card:
            card[f] = _as_list(card[f])
    for req in ("best_for", "not_for", "input_types", "output_types"):
        card.setdefault(req, [])
    card.setdefault("plain_language_summary", f"{name} (auto-drafted; summary unverified).")

    # license is a schema object; drop a null/empty one rather than fail validation
    lic = card.get("license")
    if not isinstance(lic, dict) or not lic:
        card.pop("license", None)

    # sources: rebuilt from what we actually fetched, never from the model
    card["sources"] = [
        {"url": u, "source_type": _source_type(u), "date_accessed": TODAY}
        for u in src_urls
    ]

    # trust model, enforced in code
    card["review_status"] = "draft"
    fc = card.get("field_confidence") or {}
    for f in JUDGMENT_FIELDS:
        fc[f] = "low"
    card["field_confidence"] = fc
    card.setdefault("safety_notes", ["research-use model metadata only"])
    return card


# --------------------------------------------------------------------------- #
# ordered YAML dump (readable, schema-ish field order)
# --------------------------------------------------------------------------- #
FIELD_ORDER = ["id", "name", "aliases", "object_type", "model_class",
               "secondary_classes", "plain_language_summary", "expert_summary",
               "best_for", "not_for", "common_confusions", "wrong_tool_warning",
               "input_types", "output_types", "organism_coverage", "modality",
               "max_context_bp", "architecture", "tokenization", "parameter_count",
               "pretraining_corpus", "license", "commercial_use_status",
               "clinical_use_status", "weights_available", "code_available",
               "paper_url", "repo_url", "hf_url", "evidence_summary",
               "limitations", "safety_notes", "sources", "review_status",
               "field_confidence"]


def dump_yaml(card: dict) -> str:
    ordered = {k: card[k] for k in FIELD_ORDER if k in card}
    ordered.update({k: v for k, v in card.items() if k not in ordered})
    return yaml.safe_dump(ordered, sort_keys=False, allow_unicode=True, width=88, default_flow_style=False)


# --------------------------------------------------------------------------- #
# stale audit (the 'what needs refreshing' surface of the loop)
# --------------------------------------------------------------------------- #
def stale_audit() -> None:
    rows = []
    for kind, sub in KIND_DIR.items():
        for p in sorted((ROOT / "data" / sub).glob("*.yaml")):
            c = yaml.safe_load(p.read_text())
            dates = [s.get("date_accessed") for s in (c.get("sources") or []) if s.get("date_accessed")]
            newest = max(dates) if dates else "—"
            rows.append((newest, kind, c.get("id"), c.get("review_status", "?")))
    rows.sort(key=lambda r: r[0])
    print(f"{'newest source':<14} {'kind':<10} {'id':<28} review_status")
    print("-" * 70)
    for newest, kind, cid, rs in rows:
        print(f"{newest:<14} {kind:<10} {str(cid):<28} {rs}")
    print(f"\n{len(rows)} cards. Oldest-sourced are listed first — re-ingest or curate those.")


# --------------------------------------------------------------------------- #
def main() -> None:
    ap = argparse.ArgumentParser(description="ModelMap evergreen ingestion (litesearch-grounded card drafter)")
    ap.add_argument("name", nargs="*", help="tool/model name to draft a card for")
    ap.add_argument("--kind", choices=list(KIND_DIR), default="model")
    ap.add_argument("--url", action="append", default=[], dest="urls",
                    help="explicit source URL(s); repeatable. Skips auto-search.")
    ap.add_argument("--dry-run", action="store_true", help="print the draft, don't write")
    ap.add_argument("--stale-audit", action="store_true", help="list cards by oldest source date")
    a = ap.parse_args()

    if a.stale_audit:
        stale_audit()
        return
    if not a.name:
        ap.error("a tool name is required (or use --stale-audit)")
    name = " ".join(a.name)

    src_urls = resolve_sources(name, a.urls)
    if not src_urls:
        sys.exit(f"no sources resolved for {name!r}; pass --url explicitly")
    print(f"sources for {name!r}:", file=sys.stderr)
    for u in src_urls:
        print(f"  [{_source_type(u)}] {u}", file=sys.stderr)

    fetched = [fetch(u) for u in src_urls]
    ok_urls = [f["url"] for f in fetched if (f.get("text") or "").strip()]
    if not ok_urls:
        sys.exit("every fetch came back empty; check litesearch /fetch")

    card = draft_card(name, a.kind, fetched)
    card = finalize(card, name, a.kind, ok_urls)
    out = dump_yaml(card)

    if a.dry_run:
        print(out)
        print("# DRAFT (dry-run). field_confidence forced low; review before committing.", file=sys.stderr)
        return

    dest = ROOT / "data" / KIND_DIR[a.kind] / f"{card['id']}.yaml"
    if dest.exists():
        print(f"WARNING: {dest.relative_to(ROOT)} exists. Writing to {dest.stem}.new.yaml instead.", file=sys.stderr)
        dest = dest.with_suffix(".new.yaml")
    dest.write_text(out)
    print(f"wrote {dest.relative_to(ROOT)}")
    print(f"  -> review the draft, then: .venv/bin/python scripts/validate.py")
    print(f"  -> facts are drafted; promote field_confidence only with a primary source (curation pass).")


if __name__ == "__main__":
    main()
