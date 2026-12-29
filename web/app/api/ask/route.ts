// Free-text triage: the LLM does exactly two bounded jobs — parse free text into the
// controlled vocabulary, then rephrase the engine's verdict. It never decides a class,
// license, or capability. The deterministic engine (lib/engine) produces the verdict.
// Mirrors scripts/triage_llm.py. Routes through any OpenAI-compatible gateway set via
// MODELMAP_GATEWAY. This server route is the local/dev fallback; the public app uses the
// client-side bring-your-own-key path (lib/openrouter.ts + lib/ask.ts) instead.
import { NextRequest, NextResponse } from "next/server";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  CARDS,
  HAVE_VOCAB,
  WANT_VOCAB,
  ORGANISMS,
  ALL_CARDS,
  triage,
  wrongToolCheck,
  classLabel,
  type Candidate,
} from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Local config merge: process.env wins, then a gitignored project `local.env`, then
// `~/.config/modelmap/gateway.env` (the launchd-safe path on a headless host). This keeps
// every deployment value (endpoint, key, model) out of the tracked source. See .env.example.
function localConfig(): Record<string, string> {
  const cfg: Record<string, string> = {};
  const files = [
    join(process.cwd(), "..", "local.env"),
    join(process.cwd(), "local.env"),
    join(homedir(), ".config", "modelmap", "gateway.env"),
  ];
  for (const f of files) {
    try {
      for (const line of readFileSync(f, "utf8").split("\n")) {
        const s = line.trim();
        if (!s || s.startsWith("#") || !s.includes("=")) continue;
        const i = s.indexOf("=");
        const k = s.slice(0, i).trim();
        if (!(k in cfg)) cfg[k] = s.slice(i + 1).trim();
      }
    } catch {
      /* file absent */
    }
  }
  return cfg;
}
const CFG = localConfig();
const get = (k: string) => process.env[k] || CFG[k] || "";

const GATEWAY = get("MODELMAP_GATEWAY").replace(/\/$/, "");
const MODEL = get("MODELMAP_LLM_MODEL") || "MiniMax-M3";
const MAX_TOKENS = parseInt(get("MODELMAP_LLM_MAX_TOKENS") || "4000", 10);

// Key resolution: env / local config file -> optional `pass` entry. No key ships in source.
function getKey(): string | null {
  const k = get("MODELMAP_LLM_KEY");
  if (k) return k.trim();
  const entry = get("MODELMAP_PASS_ENTRY");
  if (entry) {
    try {
      const out = execFileSync("pass", [entry], { timeout: 10000, encoding: "utf8" });
      if (out.trim()) return out.trim().split("\n")[0];
    } catch {
      /* pass not available / locked */
    }
  }
  return null;
}

type Msg = { role: string; content: string };
async function chat(messages: Msg[], key: string, temperature = 0.0): Promise<string> {
  const r = await fetch(`${GATEWAY}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, temperature, messages }),
    signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) throw new Error(`gateway HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const d = await r.json();
  return (d?.choices?.[0]?.message?.content || "").trim();
}

function extractJson(text: string): Record<string, unknown> {
  let s = text.trim();
  if (s.startsWith("```")) {
    const parts = s.split("```");
    s = (parts[1] || s).replace(/^json/i, "").trim();
  }
  const start = s.indexOf("{");
  if (start === -1) throw new Error("no JSON object in model reply");
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}" && --depth === 0) return JSON.parse(s.slice(start, i + 1));
  }
  throw new Error("unterminated JSON in model reply");
}

const PARSE_SYSTEM =
  "You are the intent parser for ModelMap, a genomic-AI model triage tool. " +
  "Map the user's free-text question into a strict JSON object. You MUST only use tokens " +
  "from the provided controlled vocabulary; never invent tokens. Output ONLY JSON, no prose.\n\n" +
  "Schema:\n{\n" +
  '  "have": [<subset of have_vocab>],\n' +
  '  "want": [<subset of want_vocab>],\n' +
  '  "organism": <string or null>,\n' +
  '  "candidate_tools": [<tool id or exact name/alias the user named, else []>],\n' +
  '  "constraints": {"commercial_use": <bool>, "clinical_use": <bool>},\n' +
  '  "interpretation": "<one sentence restating the user need, no recommendations>"\n}\n' +
  "Rules: if the user names specific tools/models, list them in candidate_tools (verbatim). " +
  "Put compare_models / choose_benchmark in 'want' ONLY when the user is explicitly asking which " +
  "benchmark to use or how to compare models. A question like 'is TOOL right for TASK?' means want=[the TASK's output] " +
  "with the tool in candidate_tools; it is NOT a benchmark request. " +
  "Do NOT recommend a class or model here; that is decided downstream. If you cannot map a field, use [] or null.";

const EXPLAIN_SYSTEM =
  "You are the explainer for ModelMap. You are given (a) the user's question, (b) the deterministic " +
  "engine's verdict, and (c) the relevant cards' own fields. Write a short, direct answer (3-6 sentences) " +
  "for a wet-lab researcher.\n\nHARD CONSTRAINTS:\n" +
  "- Use ONLY facts present in the provided JSON. Do NOT introduce any method class, model, license, or capability not in that JSON.\n" +
  "- The recommended class and any wrong-tool verdict are already decided by the engine; restate them, do not change them.\n" +
  "- If a field is flagged unreviewed/low-confidence (unreviewed_fields, or commercial_use_status 'unclear'), say it is unverified, never present it as settled.\n" +
  "- Always include the research-use-only caveat.\n" +
  "- No markdown headers. Plain prose. No invented numbers.";

function buildVocab() {
  return {
    have_vocab: HAVE_VOCAB,
    want_vocab: WANT_VOCAB,
    organisms_seen: ORGANISMS,
    tools: ALL_CARDS.map((c) => ({ id: c.id, name: c.name, aliases: c.aliases || [] })),
  };
}

function relevantCards(cands: Candidate[]) {
  const keep: Record<string, unknown> = {};
  for (const cand of cands) {
    const c = CARDS[cand.id];
    if (!c) continue;
    keep[cand.id] = {
      name: c.name,
      model_class: c.model_class,
      plain_language_summary: c.plain_language_summary,
      best_for: c.best_for,
      not_for: c.not_for,
      wrong_tool_warning: c.wrong_tool_warning,
      commercial_use_status: c.commercial_use_status,
      clinical_use_status: c.clinical_use_status,
      field_confidence: c.field_confidence,
    };
  }
  return keep;
}

export async function POST(req: NextRequest) {
  let query: unknown;
  try {
    ({ query } = await req.json());
  } catch {
    return NextResponse.json({ error: "expected JSON body { query }" }, { status: 400 });
  }
  if (typeof query !== "string" || !query.trim())
    return NextResponse.json({ error: "empty query" }, { status: 400 });

  if (!GATEWAY)
    return NextResponse.json(
      { error: "no gateway configured (this server route is the local/dev fallback; set MODELMAP_GATEWAY, or use the in-app Connect OpenRouter flow)" },
      { status: 503 }
    );
  const key = getKey();
  if (!key)
    return NextResponse.json(
      { error: "no gateway key (set MODELMAP_LLM_KEY or ~/.config/modelmap/gateway.env)" },
      { status: 503 }
    );

  try {
    // Stage 1: parse free text -> controlled intent, then sanitize invented tokens.
    const vocab = buildVocab();
    const raw = await chat(
      [
        { role: "system", content: PARSE_SYSTEM },
        { role: "user", content: JSON.stringify({ query, controlled_vocabulary: vocab }) },
      ],
      key
    );
    const intent = extractJson(raw) as {
      have?: string[];
      want?: string[];
      organism?: string | null;
      candidate_tools?: string[];
      constraints?: { commercial_use?: boolean; clinical_use?: boolean };
      interpretation?: string;
    };
    const have = (intent.have || []).filter((h) => HAVE_VOCAB.includes(h));
    const want = (intent.want || []).filter((w) => WANT_VOCAB.includes(w));
    const tools = intent.candidate_tools || [];
    const commercial = !!intent.constraints?.commercial_use;
    const organism = intent.organism || null;

    // Stage 2 (engine): the deterministic verdict — the part that cannot hallucinate.
    const verdict = triage(have, want, organism, commercial);
    const wrong = tools.length ? wrongToolCheck(tools, have, want) : null;

    // Stage 3 (explain): grounded rephrasing.
    let answer = "";
    const payload = {
      question: query,
      engine_verdict: { triage: verdict, wrong_tool: wrong },
      cards: relevantCards(verdict?.candidate_models || []),
    };
    try {
      answer = await chat(
        [
          { role: "system", content: EXPLAIN_SYSTEM },
          { role: "user", content: JSON.stringify(payload) },
        ],
        key
      );
    } catch {
      // The engine verdict still stands if the explanation call fails; surface it bare.
      answer =
        "(The recommendation below is from the deterministic engine; the written explanation could not be generated this time.)";
    }

    return NextResponse.json({
      query,
      intent: { have, want, organism, candidate_tools: tools, commercial, interpretation: intent.interpretation },
      triage: verdict,
      wrong_tool: wrong,
      recommended_class_label: verdict?.recommended_class
        ? classLabel(verdict.recommended_class)
        : null,
      answer,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: `gateway call failed: ${msg} (check MODELMAP_GATEWAY is reachable)` },
      { status: 502 }
    );
  }
}
