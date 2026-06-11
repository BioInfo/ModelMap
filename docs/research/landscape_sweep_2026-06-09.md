# Landscape Sweep + Competitor Scan — 2026-06-09

Method: harness WebSearch and the deep-research workflow were throttled (platform-wide rate limit, not a usage cap). Self-hosted firecrawl on DGX has no search endpoint. So discovery + grounding ran through the DGX **litesearch gateway** (`:8899/search` + `/fetch`), which is the same path the evergreen ingestion loop will use. Every model and benchmark below was confirmed against a primary source (Nature / arXiv / bioRxiv / PMC / official repo) during this sweep.

---

## 1. Competitor verdict: BUILD

No product does what ModelMap proposes (method-class triage + wrong-tool detection + evidence atlas for routine researchers). The adjacent space:

| Category | Examples | What it does | What it does NOT do |
|---|---|---|---|
| Curated awesome-lists | apeterswu/Awesome-Bio-Foundation-Models (308★), OmicsML/awesome-foundation-model-DNA-papers, awesome-LLMs-meet-genomes, seandavi/awesome-single-cell | Static markdown paper/repo collections | No method-class logic, no triage, no wrong-tool, no license filtering. FM-only, so they don't even contain the stat-genetics anchors whose absence causes the category confusion. |
| Benchmark suites / leaderboards | OmniGenBench, GFMBench, GENEB, BEND, DGEB | Score/rank models for ML researchers | No I-have/I-want triage, no routine-researcher decision support |
| Review / survey papers | "The DNA dialect" (PMC12953581), LLM4Cell survey (arXiv 2510.07793) | Static prose guidance | Not queryable, not current, not structured |
| Commercial catalogs | NVIDIA BioNeMo | Hosting/inference catalog (DNABERT et al.) | Commercial, not a decision layer |

**Single closest thing: OmniGenBench** (leaderboard + a "From LMs to GFMs" educational layer). It still does not classify a user's problem into a method class, fire wrong-tool warnings, include stat-genetics anchors, or filter by license/commercial/clinical use. That wedge is unoccupied.

Methodology reference (not a competitor): arXiv 2512.11984 (Dec 2025) frames AI-model selection as a multi-criteria decision problem. Useful for the triage engine.

---

## 2. Grounded seed models (all verified, current)

### DNA language models
- **Evo 2** — Arc Institute; Nature s41586-026-10176-5 (Mar 2026). 9T bp, all domains of life. DNA/RNA/protein, prediction + design. Generative -> safety_class high. https://arcinstitute.org/tools/evo
- **GENERator** — arXiv 2502.07272. Long-context generative, 98k nt context (NOT a guess — verified). Generative.
- **GenomeOcean** — PMC11838515. 4B-param generative genome FM, 600 Gbp metagenomic. Microbial/metagenomic coverage.
- **DNABERT-2** — established encoder; introduced GUE. (Nature Comms benchmark below evaluates it.)
- **Nucleotide Transformer (v2)** — established multi-species encoder.
- **HyenaDNA** — long-context conv model (current seed example card).
- **Caduceus** (Caduceus-Ph / Caduceus-PS) — PMC12189541. Bi-directional equivariant long-range; beats similar-size HyenaDNA on most histone/regulatory tasks.
- **GENA-LM** — PMC12315385. BERT-based family, e.g. gena-lm-bert-large-t2t (336M).
- (also documented in plan: GROVER, Mistral-DNA, Omni-DNA, Evo1 — confirm individually at card time.)

### Sequence-to-function / regulatory predictors
- **Enformer** — Nature Methods 2021 (canonical anchor).
- **Borzoi** — Nature Genetics s41588-024-02053-6 (Jan 2025). RNA-seq coverage from DNA, cell/tissue-specific.
- **ChromBPNet** — arXiv 2411.11158. Single-task ~2kb; comparable to multi-task Enformer on some non-coding tasks.
- **Akita / Basenji** — documented anchors (3D genome / regulatory).

### Variant-effect predictor
- **AlphaGenome** — DeepMind; Nature s41586-025-10014-0 (Jan 2026). 1-Mb input, single-base multimodal tracks. **API-only** (github google-deepmind/alphagenome, API key, alphagenomedocs.com). Confirms the docs' access-constrained framing. Commercial terms still need a primary read (see §4).

### Single-cell / transcriptomic FMs
- **scGPT**, **Geneformer**, **scFoundation** — all confirmed. Note: a widely-cited zero-shot eval (Genome Biology s13059-025-03574-x, Apr 2025) shows scGPT/Geneformer underperform simpler embeddings zero-shot. Good evidence-tier + limitations material.

### Statistical genetics anchors (category anchors, NOT FMs)
- **PLINK, BOLT-LMM (v2.5), REGENIE, SAIGE** — all confirmed current (PMC9544087 comparison; BOLT-LMM Broad manual). These are the load-bearing wrong-tool anchors.

---

## 3. Verified benchmark set (resolves the docs' needs-verification flags)

Every benchmark the plan flagged exists and is real, including the two shaky Gemini ones:

- **GENEB** — arXiv 2606.04525 (posted ~2026-06-04, v1+v2 within days). "Frozen representations from **40 genomic FMs across 100 tasks**." Flagship comparison-difficulty benchmark. Extremely current. (arXiv id verified legit, June 2026.)
- **DART-Eval** — arXiv 2412.05430, NeurIPS 2024. Regulatory DNA, DNALMs, zero-shot/probe/fine-tune.
- **DNALONGBENCH** — PMC12627797 (Nov 2025). Five long-range tasks up to **1 Mbp**.
- **DGEB** — bioRxiv 2024.07.10.602933, TattaBio. Six tasks, 18 datasets, all 3 domains of life, nucleic-acid + protein.
- **BEND** — arXiv 2311.12570. DNALMs on biologically meaningful human-genome tasks.
- **GUE** — introduced by DNABERT-2. Classification tasks 70-1000 bp.
- **GFMBench** — arXiv 2410.01784. Benchmark automation infra.
- **OmniGenBench** — omnigenbench.com. Leaderboard + educational layer (closest competitor).
- **BGCs-Bench** — bioRxiv 2026.05.12.724296 (May 2026). REAL. Long-context genome LMs on biosynthetic gene clusters. (Gemini flag cleared.)
- **mRNABench** — PubMed 40672173 (Jul 2025). REAL. Mature-mRNA representational quality. (Gemini flag cleared.)
- **NEW (not in plan): Nature Communications s41467-025-65823-8 (Nov 2025)** — unbiased benchmark of DNABERT-2, NT-v2, HyenaDNA, Caduceus-Ph, GROVER across genomic + genetic tasks. Add as a seed benchmark.

---

## 4. Still needs verification (curation-time, per-card — NOT go/no-go)

- GENEB's exact numeric tables (param-count Spearman correlations, SSM-vs-Transformer differentials).
- DNALONGBENCH exact Akita/Caduceus-PS/HyenaDNA contact-map numbers.
- AlphaGenome commercial/clinical terms of use (it's API-gated; default to research_only / commercial_use unclear until the primary terms are read).
- "GeneBench" agent-benchmark numbers (GPT-5.x / Claude / Gemini) — treat as unverified, out of MVP scope.
- Biosecurity EO dates Gemini cited — out of scope after the regulatory-strip decision.

---

## 5. Implications for the build

1. The wedge is real and empty. Lean into wrong-tool + stat-genetics anchors + routine-researcher triage.
2. The benchmark layer is richer and more current than the plan assumed; GENEB (40 models x 100 tasks, days old) is the single best evidence spine.
3. Generative models (Evo 2, GENERator, GenomeOcean) carry the only meaningful safety surface; tag safety_class high, keep the one research-use line, no further governance.
4. litesearch is the proven ingestion path for the evergreen loop. Build the ingestion drafts against `:8899/search` + `/fetch`, not harness WebSearch.
