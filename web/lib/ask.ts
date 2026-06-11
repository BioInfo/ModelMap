// Free-text triage, client-side. The LLM does exactly two bounded jobs: parse free
// text into the controlled vocabulary, then rephrase the engine's verdict. It never
// decides a class, license, or capability: the deterministic engine (lib/engine) does.
//
// This is the bring-your-own-key path. It mirrors the server route (app/api/ask) but
// calls OpenRouter with the user's own key + chosen model, so the public app holds no
// shared key. Same trust model, no backend.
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
  type TriageResult,
  type WrongToolResult,
} from "@/lib/engine";
import { chat } from "@/lib/openrouter";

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

export type AskResult = {
  query: string;
  triage: TriageResult | null;
  wrong_tool: WrongToolResult | null;
  answer: string;
  interpretation?: string;
};

// Three stages: parse (LLM) -> verdict (deterministic engine) -> explain (LLM).
// The middle stage is the part that cannot hallucinate.
export async function runAsk(query: string, key: string, model: string): Promise<AskResult> {
  // Stage 1: parse free text -> controlled intent, then sanitize invented tokens.
  const raw = await chat(
    [
      { role: "system", content: PARSE_SYSTEM },
      { role: "user", content: JSON.stringify({ query, controlled_vocabulary: buildVocab() }) },
    ],
    { key, model }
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

  // Stage 2 (engine): the deterministic verdict.
  const verdict = triage(have, want, organism, commercial);
  const wrong = tools.length ? wrongToolCheck(tools, have, want) : null;

  // Stage 3 (explain): grounded rephrasing. The verdict stands even if this call fails.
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
      { key, model }
    );
  } catch {
    answer =
      "(The recommendation below is from the deterministic engine; the written explanation could not be generated this time.)";
  }

  return {
    query,
    triage: verdict,
    wrong_tool: wrong,
    answer,
    interpretation: intent.interpretation,
  };
}

export { classLabel };
