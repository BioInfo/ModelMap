// Deterministic triage + wrong-tool engine — a faithful TS port of scripts/triage.py.
// The rule layer is the auditable half: it can never hallucinate a class, license,
// or capability. The LLM layer (api/ask) only parses free text into this vocabulary
// and rephrases this engine's verdict; it never decides.
import atlas from "@/data/atlas.json";

// ---- atlas shapes (loose; the source of truth is data/*.yaml -> exports/atlas.json) ----
export type ClassDef = {
  label: string;
  plain?: string;
  best_for?: string[];
  not_for?: string[];
  what_it_actually_does?: string;
  safety_note?: string;
};
export type UseCase = {
  id: string;
  label: string;
  have?: string[];
  want?: string[];
  recommended_classes?: string[];
  secondary_classes?: string[];
  avoid_classes?: string[];
  questions?: string[];
  guidance?: string;
};
export type Card = {
  id: string;
  name: string;
  object_type?: string;
  model_class: string;
  aliases?: string[];
  plain_language_summary?: string;
  best_for?: string[];
  not_for?: string[];
  wrong_tool_warning?: string;
  organism_coverage?: string[];
  commercial_use_status?: string;
  clinical_use_status?: string;
  review_status?: string;
  field_confidence?: Record<string, string>;
  paper_url?: string;
  repo_url?: string;
  hf_url?: string;
};

type Atlas = {
  version: string;
  counts: { models: number; benchmarks: number; datasets: number };
  ontology: { classes: Record<string, ClassDef>; use_cases: UseCase[] };
  models: Card[];
  benchmarks: Card[];
  datasets: Card[];
};

const A = atlas as unknown as Atlas;
export const CLASSES = A.ontology.classes;
export const USE_CASES = A.ontology.use_cases;
export const VERSION = A.version;
export const COUNTS = A.counts;

export const CARDS: Record<string, Card> = {};
for (const kind of ["models", "benchmarks", "datasets"] as const) {
  for (const c of A[kind] || []) CARDS[c.id] = c;
}
export const ALL_CARDS = Object.values(CARDS);

export const classLabel = (cid: string | null | undefined): string =>
  (cid && CLASSES[cid]?.label) || cid || "";
export const classDoes = (cid: string): string =>
  (CLASSES[cid]?.what_it_actually_does || "").trim();

export const unreviewedFields = (c: Card): string[] =>
  Object.entries(c.field_confidence || {})
    .filter(([, v]) => String(v).toLowerCase() === "low")
    .map(([k]) => k);

// ---- controlled vocabulary (front-door selects) ----
export const HAVE_VOCAB = [...new Set(USE_CASES.flatMap((u) => u.have || []))].sort();
export const WANT_VOCAB = [...new Set(USE_CASES.flatMap((u) => u.want || []))].sort();
export const ORGANISMS = [
  ...new Set(
    ALL_CARDS.flatMap((c) => (c.organism_coverage || []).map((x) => String(x).toLowerCase()))
  ),
].sort();

// ---- use-case matching (mirrors match_use_case: want weighted 2x) ----
export function matchUseCase(have: string[], want: string[]): UseCase | null {
  const H = new Set(have);
  const W = new Set(want);
  let best: UseCase | null = null;
  let bestScore = 0;
  for (const uc of USE_CASES) {
    const score =
      (uc.have || []).filter((x) => H.has(x)).length +
      2 * (uc.want || []).filter((x) => W.has(x)).length;
    if (score > bestScore) {
      best = uc;
      bestScore = score;
    }
  }
  return best;
}

export type Candidate = {
  id: string;
  name: string;
  fit: "primary" | "secondary";
  model_class: string;
  commercial_use_status?: string;
  clinical_use_status?: string;
  unreviewed_fields: string[];
};

function candidates(
  classList: string[],
  fit: "primary" | "secondary",
  organism: string | null,
  commercial: boolean
): Candidate[] {
  const out: Candidate[] = [];
  for (const c of ALL_CARDS) {
    if (!classList.includes(c.model_class)) continue;
    if (organism) {
      const cov = (c.organism_coverage || []).map((x) => String(x).toLowerCase());
      const ok =
        cov.length === 0 ||
        cov.includes(organism.toLowerCase()) ||
        cov.includes("multi_species") ||
        cov.includes("all_domains_of_life");
      if (!ok) continue;
    }
    if (commercial && c.commercial_use_status === "prohibited") continue;
    out.push({
      id: c.id,
      name: c.name,
      fit,
      model_class: c.model_class,
      commercial_use_status: c.commercial_use_status,
      clinical_use_status: c.clinical_use_status,
      unreviewed_fields: unreviewedFields(c),
    });
  }
  return out;
}

export type TriageResult = {
  use_case: string | null;
  recommended_class: string | null;
  recommended_class_label: string | null;
  secondary_classes: string[];
  avoid_classes: string[];
  candidate_models: Candidate[];
  rationale: string;
  missing_information: string[];
  caveats: string[];
  confidence: "high" | "low" | "none";
};

export function triage(
  have: string[],
  want: string[],
  organism: string | null,
  commercial: boolean
): TriageResult | null {
  const uc = matchUseCase(have, want);
  if (!uc) return null;
  const rec = uc.recommended_classes || [];
  const sec = uc.secondary_classes || [];
  const avoid = uc.avoid_classes || [];
  const caveats = ["Recommendations are research-use only, not clinical guidance."];
  if (commercial)
    caveats.push("Commercial filter on: treat 'unclear' licenses as restricted until verified.");
  return {
    use_case: uc.id,
    recommended_class: rec[0] || null,
    recommended_class_label: rec[0] ? classLabel(rec[0]) : null,
    secondary_classes: sec,
    avoid_classes: avoid,
    candidate_models: candidates(rec, "primary", organism, commercial).concat(
      candidates(sec, "secondary", organism, commercial)
    ),
    rationale: (uc.guidance || "").trim(),
    missing_information: uc.questions || [],
    caveats,
    confidence: rec.length ? "high" : "low",
  };
}

// ---- wrong-tool check ----
const norm = (s: string) => s.toLowerCase().replace(/[-_ ]/g, "");
export function resolveTool(name: string): Card | null {
  const n = norm(name);
  for (const c of ALL_CARDS) {
    const names = [c.id, c.name, ...(c.aliases || [])].map(norm);
    if (names.includes(n)) return c;
  }
  return null;
}

export type WrongToolEntry = {
  tool: string;
  tool_class: string;
  reason?: string;
  note?: string;
  caveats?: string[];
  unreviewed_fields?: string[];
};
export type WrongToolResult = {
  use_case: string;
  good_fit: WrongToolEntry[];
  possibly_relevant: WrongToolEntry[];
  mismatches: WrongToolEntry[];
  unknown_tools: string[];
};

export function wrongToolCheck(
  tools: string[],
  have: string[],
  want: string[]
): WrongToolResult | null {
  const uc = matchUseCase(have, want);
  if (!uc) return null;
  const rec = uc.recommended_classes || [];
  const sec = uc.secondary_classes || [];
  const avoid = uc.avoid_classes || [];
  const recLabel = rec[0] ? classLabel(rec[0]) : "the appropriate class";
  const recDoes = rec[0] ? classDoes(rec[0]) : "";

  const good: WrongToolEntry[] = [];
  const possibly: WrongToolEntry[] = [];
  const mism: WrongToolEntry[] = [];
  const unknown: string[] = [];

  for (const tool of tools) {
    const c = resolveTool(tool);
    if (!c) {
      unknown.push(tool);
      continue;
    }
    const cls = c.model_class;
    const clsLabel = classLabel(cls);
    const clsDoes = classDoes(cls);
    const entry: WrongToolEntry = { tool: c.name, tool_class: cls };
    if (avoid.includes(cls) || (!rec.includes(cls) && !sec.includes(cls))) {
      entry.reason = `${c.name} is a ${clsLabel} (${clsDoes}). For "${uc.label}", the fitting class is ${recLabel} (${recDoes}).`;
      mism.push(entry);
    } else if (sec.includes(cls)) {
      entry.note = `Potentially useful as a ${clsLabel}, but not the primary fit (often needs a downstream head).`;
      possibly.push(entry);
    } else {
      entry.note = `Good fit: ${clsLabel} matches this use case.`;
      good.push(entry);
    }
    if (c.clinical_use_status !== "validated_clinical_tool")
      (entry.caveats ||= []).push("Not a validated clinical tool.");
    if (["restricted", "prohibited", "unclear"].includes(c.commercial_use_status || ""))
      (entry.caveats ||= []).push(
        `Commercial use: ${c.commercial_use_status} (verify before relying on it).`
      );
    const ur = unreviewedFields(c);
    if (ur.length) entry.unreviewed_fields = ur;
  }
  return {
    use_case: uc.id,
    good_fit: good,
    possibly_relevant: possibly,
    mismatches: mism,
    unknown_tools: unknown,
  };
}
