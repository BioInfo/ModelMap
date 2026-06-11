#!/usr/bin/env python3
"""ModelMap LLM triage layer (hybrid, grounded).

Design contract (see project CLAUDE.md): the LLM NEVER decides a method class,
license, or capability. It does exactly two bounded jobs:

  Stage 1 (parse): map a free-text query -> structured intent using ONLY the
    ontology's controlled vocabulary (have/want tokens, organism, named tools).
  Stage 2 (explain): write a grounded answer using ONLY the deterministic
    engine's verdict + the named cards' own fields.

The verdict itself (recommended class, wrong-tool mismatches, candidate models)
comes entirely from scripts/triage.py (the auditable rule layer). So the model
can rephrase and route, but it cannot invent a class or flip a license.

LLM calls route through any OpenAI-compatible chat endpoint (a LiteLLM gateway,
OpenRouter, a local server). Configure it with env vars or a gitignored `local.env`
(see `.env.example`). Reasoners need max_tokens>=4000 (they null out below ~2000).

Usage:
  python3 scripts/triage_llm.py "I have a human promoter FASTA and want to predict expression"
  python3 scripts/triage_llm.py --parse-only "is DNABERT-2 the right tool for a GWAS?"
  python3 scripts/triage_llm.py --no-llm-explain "..."   # stage-1 parse + deterministic verdict only
"""
from __future__ import annotations
import argparse, json, os, subprocess, sys, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import triage as engine  # noqa: E402


def _load_local_env() -> None:
    """Load KEY=VALUE lines from a gitignored local config into os.environ, without
    overriding values already set. Keeps deployment-specific endpoints (gateway IP,
    key, pass entry) out of the tracked source. Looks at project `local.env` first,
    then `~/.config/modelmap/gateway.env`."""
    for p in (ROOT / "local.env", Path.home() / ".config" / "modelmap" / "gateway.env"):
        try:
            for line in p.read_text().splitlines():
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())
        except FileNotFoundError:
            continue


_load_local_env()

GATEWAY = os.environ.get("MODELMAP_GATEWAY", "").rstrip("/")
MODEL = os.environ.get("MODELMAP_LLM_MODEL", "MiniMax-M3")
# Reasoner floor: below ~2000 the reasoning trace eats the budget and content
# comes back null/empty. 4000 is the safe default.
MAX_TOKENS = int(os.environ.get("MODELMAP_LLM_MAX_TOKENS", "4000"))


def _get_key() -> str:
    k = os.environ.get("MODELMAP_LLM_KEY")
    if k:
        return k
    # Optional: fetch from a password manager if the caller names an entry.
    entry = os.environ.get("MODELMAP_PASS_ENTRY")
    if entry:
        try:
            out = subprocess.run(
                ["pass", entry], capture_output=True, text=True, timeout=10
            )
            if out.returncode == 0 and out.stdout.strip():
                return out.stdout.strip().splitlines()[0]
        except Exception:
            pass
    sys.exit("No LLM key: set MODELMAP_LLM_KEY (or MODELMAP_PASS_ENTRY). See .env.example")


def _chat(messages, temperature=0.0, max_tokens=MAX_TOKENS) -> str:
    if not GATEWAY:
        sys.exit("No LLM endpoint: set MODELMAP_GATEWAY (an OpenAI-compatible base URL). See .env.example")
    body = json.dumps({
        "model": MODEL,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "messages": messages,
    }).encode()
    req = urllib.request.Request(
        f"{GATEWAY}/v1/chat/completions",
        data=body,
        headers={"Authorization": f"Bearer {_get_key()}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            d = json.loads(r.read())
    except urllib.error.HTTPError as e:
        sys.exit(f"gateway HTTP {e.code}: {e.read().decode()[:300]}")
    except Exception as e:
        sys.exit(f"LLM endpoint call failed: {e} (check MODELMAP_GATEWAY is reachable)")
    return (d["choices"][0]["message"].get("content") or "").strip()


def _extract_json(text: str):
    """Pull the first JSON object out of a model reply, tolerating fences/prose."""
    s = text.strip()
    if s.startswith("```"):
        s = s.split("```", 2)[1] if "```" in s[3:] else s
        s = s.lstrip("json").lstrip()
    start = s.find("{")
    if start == -1:
        raise ValueError(f"no JSON object in model reply: {text[:200]!r}")
    depth = 0
    for i in range(start, len(s)):
        if s[i] == "{":
            depth += 1
        elif s[i] == "}":
            depth -= 1
            if depth == 0:
                return json.loads(s[start:i + 1])
    raise ValueError(f"unterminated JSON in model reply: {text[:200]!r}")


# ---- vocab from the ontology + cards (the controlled set the LLM may use) ----

def build_vocab():
    classes, use_cases = engine.load_ontology()
    cards = engine.load_cards()
    have, want = set(), set()
    for uc in use_cases:
        have |= set(uc.get("have", []))
        want |= set(uc.get("want", []))
    tools = []
    for c in cards.values():
        tools.append({
            "id": c["id"],
            "name": c["name"],
            "aliases": c.get("aliases", []),
        })
    return {
        "have_vocab": sorted(have),
        "want_vocab": sorted(want),
        "organisms_seen": sorted({
            str(o).lower()
            for c in cards.values()
            for o in (c.get("organism_coverage") or [])
        }),
        "tools": tools,
    }


PARSE_SYSTEM = (
    "You are the intent parser for ModelMap, a genomic-AI model triage tool. "
    "Map the user's free-text question into a strict JSON object. You MUST only "
    "use tokens from the provided controlled vocabulary; never invent tokens. "
    "Output ONLY JSON, no prose.\n\n"
    "Schema:\n"
    "{\n"
    '  "have": [<subset of have_vocab>],\n'
    '  "want": [<subset of want_vocab>],\n'
    '  "organism": <string or null>,\n'
    '  "candidate_tools": [<tool id or exact name/alias the user named, else []>],\n'
    '  "constraints": {"commercial_use": <bool>, "clinical_use": <bool>},\n'
    '  "interpretation": "<one sentence restating the user need, no recommendations>"\n'
    "}\n"
    "Rules: if the user names specific tools/models, list them in candidate_tools "
    "(verbatim as they wrote them). Put compare_models / choose_benchmark in 'want' ONLY "
    "when the user is explicitly asking which benchmark to use or how to compare models. "
    "A question like 'is TOOL right for TASK?' means want=[the TASK's output] with the tool "
    "in candidate_tools; it is NOT a benchmark request. Do NOT recommend a class or a model "
    "here; that is decided downstream. If you cannot map a field, use [] or null."
)

EXPLAIN_SYSTEM = (
    "You are the explainer for ModelMap. You are given (a) the user's question, "
    "(b) the deterministic engine's verdict, and (c) the relevant cards' own fields. "
    "Write a short, direct answer (3-6 sentences) for a wet-lab researcher.\n\n"
    "HARD CONSTRAINTS:\n"
    "- Use ONLY facts present in the provided JSON. Do NOT introduce any method "
    "class, model, license, or capability not in that JSON.\n"
    "- The recommended class and any wrong-tool verdict are already decided by the "
    "engine; restate them, do not change them.\n"
    "- If a field is flagged unreviewed/low-confidence (unreviewed_fields, or "
    "commercial_use_status 'unclear'), say it is unverified, never present it as settled.\n"
    "- Always include the research-use-only caveat.\n"
    "- No markdown headers. Plain prose. No invented numbers."
)


def parse_intent(query: str) -> dict:
    vocab = build_vocab()
    msg = [
        {"role": "system", "content": PARSE_SYSTEM},
        {"role": "user", "content": json.dumps({"query": query, "controlled_vocabulary": vocab})},
    ]
    raw = _chat(msg)
    intent = _extract_json(raw)
    # sanitize: drop any token the model invented despite instructions
    intent["have"] = [h for h in intent.get("have", []) if h in vocab["have_vocab"]]
    intent["want"] = [w for w in intent.get("want", []) if w in vocab["want_vocab"]]
    intent.setdefault("candidate_tools", [])
    intent.setdefault("constraints", {})
    intent.setdefault("organism", None)
    return intent


def run_engine(intent: dict) -> dict:
    have, want = intent.get("have", []), intent.get("want", [])
    organism = intent.get("organism")
    constraints = intent.get("constraints", {}) or {}
    tools = intent.get("candidate_tools", []) or []
    verdict = engine.triage(have=have, want=want, organism=organism, constraints=constraints)
    wrong = engine.wrong_tool_check(tools, have=have, want=want) if tools else None
    return {"triage": verdict, "wrong_tool": wrong}


def _relevant_cards(verdict: dict) -> dict:
    """Trim cards to the ones the engine actually surfaced, for grounding."""
    cards = engine.load_cards()
    ids = set()
    for c in (verdict.get("triage", {}).get("candidate_models") or []):
        ids.add(c["id"])
    keep = {}
    for cid in ids:
        c = cards.get(cid, {})
        keep[cid] = {
            k: c.get(k) for k in (
                "name", "model_class", "plain_language_summary", "best_for",
                "not_for", "wrong_tool_warning", "commercial_use_status",
                "clinical_use_status", "field_confidence",
            )
        }
    return keep


def explain(query: str, result: dict) -> str:
    payload = {
        "question": query,
        "engine_verdict": result,
        "cards": _relevant_cards(result),
    }
    msg = [
        {"role": "system", "content": EXPLAIN_SYSTEM},
        {"role": "user", "content": json.dumps(payload)},
    ]
    return _chat(msg)


def triage_nl(query: str, do_explain=True) -> dict:
    intent = parse_intent(query)
    result = run_engine(intent)
    out = {"query": query, "intent": intent, **result}
    if do_explain:
        out["answer"] = explain(query, result)
    return out


def main():
    ap = argparse.ArgumentParser(description="ModelMap natural-language triage (hybrid LLM + rules)")
    ap.add_argument("query", nargs="+", help="free-text question")
    ap.add_argument("--parse-only", action="store_true", help="stage-1 intent JSON only (no engine, no explain)")
    ap.add_argument("--no-llm-explain", action="store_true", help="parse + deterministic verdict, skip the explanation call")
    ap.add_argument("--json", action="store_true", help="full JSON output")
    a = ap.parse_args()
    q = " ".join(a.query)

    if a.parse_only:
        print(json.dumps(parse_intent(q), indent=2))
        return

    out = triage_nl(q, do_explain=not a.no_llm_explain)
    if a.json or a.no_llm_explain:
        print(json.dumps(out, indent=2))
        return

    # human-readable
    t = out["triage"]
    print(f"\nQ: {q}\n")
    if t.get("recommended_class"):
        print(f"Recommended class: {t.get('recommended_class_label')} ({t['recommended_class']})")
    cands = t.get("candidate_models") or []
    if cands:
        print("Candidates: " + ", ".join(f"{c['name']} [{c['fit']}]" for c in cands))
    wt = out.get("wrong_tool")
    if wt and wt.get("mismatches"):
        print("\nWrong-tool flags:")
        for m in wt["mismatches"]:
            print(f"  - {m['tool']}: {m['reason']}")
    print("\n" + out.get("answer", "").strip())
    print("\n(Research-use only. Deterministic verdict from the rule engine; LLM rephrasing grounded in cards.)")


if __name__ == "__main__":
    main()
