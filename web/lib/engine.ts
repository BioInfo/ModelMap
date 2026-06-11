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
  max_context_bp?: number | string;
  commercial_use_status?: string;
  clinical_use_status?: string;
  review_status?: string;
  field_confidence?: Record<string, string>;
  paper_url?: string;
  repo_url?: string;
  hf_url?: string;
  // benchmark-card linkage fields (only present on benchmark_suite cards)
  models_evaluated?: string[];
  model_classes_evaluated?: string[];
  task_families?: string[];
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
export const BENCHMARKS: Card[] = A.benchmarks || [];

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

// ---- organism normalization ----
// The raw organism_coverage strings are free text ("homo sapiens", "human (hg38)…",
// "multispecies"), so an exact array-element match misses obvious synonyms. Canonical
// buckets give the "narrow further" control clean quick-picks AND make the filter match
// what a researcher means by "human" without us inventing coverage a card doesn't claim.
type OrgBucket = { id: string; label: string; keywords: string[] };
const ORG_BUCKETS: OrgBucket[] = [
  { id: "human", label: "human", keywords: ["human", "homo sapiens"] },
  { id: "mouse", label: "mouse", keywords: ["mouse", "mus musculus"] },
  { id: "plant", label: "plant", keywords: ["arabidopsis", "brassicale"] },
  { id: "microbial", label: "microbial", keywords: ["microbial", "metagenome", "bacteri"] },
];
// tokens that mean "covers everything" — these cards pass any organism filter.
const ORG_ANY = ["multi_species", "multispecies", "all_domains_of_life", "any", "eukaryote", "pan-species"];

const covCovers = (cov: string[], keywords: string[]): boolean =>
  cov.some((entry) => keywords.some((k) => entry.includes(k)));
const covIsPanspecies = (cov: string[]): boolean => covCovers(cov, ORG_ANY);

// does a card's coverage satisfy a (typed or quick-picked) organism query?
export function organismMatches(coverage: string[] | undefined, q: string): boolean {
  const cov = (coverage || []).map((x) => String(x).toLowerCase());
  if (cov.length === 0) return true; // unstated coverage isn't a disqualifier
  if (covIsPanspecies(cov)) return true;
  const query = q.toLowerCase().trim();
  const bucket = ORG_BUCKETS.find((b) => b.id === query || b.keywords.some((k) => query.includes(k)));
  const keywords = bucket ? bucket.keywords : [query];
  return covCovers(cov, keywords);
}

// canonical organism quick-picks that actually appear in a candidate set — only render a
// control that filters real data (omit a bucket no candidate covers).
export function organismQuickPicks(coverages: (string[] | undefined)[]): { id: string; label: string }[] {
  const present = new Set<string>();
  for (const cov of coverages) {
    const c = (cov || []).map((x) => String(x).toLowerCase());
    if (covIsPanspecies(c)) continue; // pan-species cards don't pin a single bucket
    for (const b of ORG_BUCKETS) if (covCovers(c, b.keywords)) present.add(b.id);
  }
  return ORG_BUCKETS.filter((b) => present.has(b.id)).map((b) => ({ id: b.id, label: b.label }));
}

// ---- sequence-length needs ----
// Model cards carry max_context_bp (the longest input the model accepts). A length need
// drops only models with a KNOWN context below it; a model with no declared context is
// kept (we don't disqualify on missing data). The bp is the upper edge of the bucket =
// the longest sequence you must handle.
export const LENGTH_NEEDS: { id: string; label: string; bp: number }[] = [
  { id: "le1kb", label: "≤ 1 kb", bp: 1000 },
  { id: "to10kb", label: "1–10 kb", bp: 10000 },
  { id: "to100kb", label: "10–100 kb", bp: 100000 },
  { id: "gt100kb", label: "> 100 kb", bp: 500000 },
];
export function contextBp(c: Card): number | null {
  const v = c.max_context_bp;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const n = parseInt(v.replace(/[, _]/g, ""), 10);
    return Number.isNaN(n) ? null : n;
  }
  return null;
}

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
  organism_coverage: string[];
  max_context_bp: number | null;
  // ranking annotations (see rankCandidates) — every field below is field-true, no scores invented
  evaluated_on: string[]; // benchmark names that explicitly list this model in models_evaluated
  rank_basis: string[]; // short, auditable reasons for this row's order
  rank_score: number;
};

function candidates(
  classList: string[],
  fit: "primary" | "secondary",
  organism: string | null,
  commercial: boolean,
  minContextBp: number | null
): Candidate[] {
  const out: Candidate[] = [];
  for (const c of ALL_CARDS) {
    if (!classList.includes(c.model_class)) continue;
    if (organism && !organismMatches(c.organism_coverage, organism)) continue;
    if (minContextBp != null) {
      const cb = contextBp(c);
      if (cb != null && cb < minContextBp) continue; // drop only KNOWN-too-short models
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
      organism_coverage: (c.organism_coverage || []).map((x) => String(x)),
      max_context_bp: contextBp(c),
      evaluated_on: [],
      rank_basis: [],
      rank_score: 0,
    });
  }
  return out;
}

// ---- candidate ranking ----
// Honest composite over fields that EXIST (no numeric leaderboard scores — deferred).
// Visible basis is field-true: primary/secondary fit, explicit benchmark evaluation,
// review status, low-confidence count, commercial fit. best_for↔want keyword overlap and
// class-level benchmark coverage nudge the score (cross-class nuance + tiebreak) but are
// not surfaced as a claim, so nothing on the row overstates what the data says.
function wantKeywordOverlap(card: Card | undefined, want: string[]): number {
  if (!card) return 0;
  const hay = (card.best_for || []).join(" • ").toLowerCase();
  let n = 0;
  for (const w of want) {
    const kws = w.toLowerCase().split(/[^a-z]+/).filter((k: string) => k.length > 3);
    if (kws.some((k: string) => hay.includes(k))) n++;
  }
  return n;
}

function rankCandidates(
  cands: Candidate[],
  recClasses: string[],
  secClasses: string[],
  want: string[],
  commercial: boolean
): Candidate[] {
  // benchmarks relevant to THIS task = those that evaluate one of the task's classes.
  const taskClasses = new Set([...recClasses, ...secClasses]);
  const relevant = BENCHMARKS.filter((b) =>
    (b.model_classes_evaluated || []).some((x) => taskClasses.has(x))
  );

  for (const cand of cands) {
    const card = CARDS[cand.id];
    let score = cand.fit === "primary" ? 1000 : 500; // class fit dominates ordering
    const basis: string[] = [cand.fit === "primary" ? "primary fit" : "secondary fit"];

    // explicit benchmark evaluation — the real within-class differentiator, and the
    // only benchmark claim we surface ("evaluated on …"), because it names this model.
    const evalOn = relevant
      .filter((b) => (b.models_evaluated || []).includes(cand.id))
      .map((b) => b.name);
    cand.evaluated_on = evalOn;
    if (evalOn.length) {
      score += 120;
      basis.push(`evaluated on ${evalOn.map(shortBenchName).join(", ")}`);
    }
    // class-level coverage nudges score across classes only (not surfaced as a per-model claim)
    const classCovered = relevant.filter((b) =>
      (b.model_classes_evaluated || []).includes(cand.model_class)
    ).length;
    score += 2 * classCovered;

    // trust
    const status = card?.review_status || "";
    if (status === "reviewed") {
      score += 50;
      basis.push("reviewed");
    } else if (status) {
      basis.push(status.replace(/_/g, " "));
    }
    score -= 6 * cand.unreviewed_fields.length;

    // fit: best_for ↔ want overlap (score only)
    score += 10 * wantKeywordOverlap(card, want);

    // commercial fit (only when the constraint is on)
    if (commercial) {
      if (cand.commercial_use_status === "allowed") {
        score += 20;
        basis.push("commercial: allowed");
      } else if (cand.commercial_use_status) {
        basis.push(`commercial: ${cand.commercial_use_status}`);
      }
    }

    cand.rank_score = score;
    cand.rank_basis = basis;
  }

  return cands
    .slice()
    .sort((a, b) => b.rank_score - a.rank_score || a.name.localeCompare(b.name));
}

// shorten the one verbose benchmark name so the row stays scannable
function shortBenchName(name: string): string {
  if (name.startsWith("Nature Communications 2025")) return "Nat. Commun. 2025";
  return name;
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

export type TriageOpts = { minContextBp?: number | null };

export function triage(
  have: string[],
  want: string[],
  organism: string | null,
  commercial: boolean,
  opts: TriageOpts = {}
): TriageResult | null {
  const uc = matchUseCase(have, want);
  if (!uc) return null;
  const rec = uc.recommended_classes || [];
  const sec = uc.secondary_classes || [];
  const avoid = uc.avoid_classes || [];
  const minBp = opts.minContextBp ?? null;
  const caveats = ["Recommendations are research-use only, not clinical guidance."];
  if (commercial)
    caveats.push("Commercial filter on: treat 'unclear' licenses as restricted until verified.");
  const raw = candidates(rec, "primary", organism, commercial, minBp).concat(
    candidates(sec, "secondary", organism, commercial, minBp)
  );
  return {
    use_case: uc.id,
    recommended_class: rec[0] || null,
    recommended_class_label: rec[0] ? classLabel(rec[0]) : null,
    secondary_classes: sec,
    avoid_classes: avoid,
    candidate_models: rankCandidates(raw, rec, sec, want, commercial),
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
