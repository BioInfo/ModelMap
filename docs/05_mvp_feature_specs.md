# 05 — MVP Feature Specifications

## MVP goal

Build a credible, useful, GitHub-first data product that demonstrates the Atlas can answer high-value model-selection questions better than generic search or generic LLMs.

## MVP hypothesis

If the Atlas provides structured model/tool/dataset/benchmark metadata plus a guided “I Have / I Want” triage flow, routine researchers and LLM agents will make fewer category errors and choose more appropriate genomic AI methods.

## P0 feature 1: Rosetta Stone taxonomy

### User story

As a routine researcher, I want to understand what type of computational object I am looking at so I do not compare unrelated tools.

### Requirements

- Classify each object into a controlled method class.
- Display plain-language class explanations.
- Provide examples and non-examples.
- Support primary and secondary classes.
- Expose classes through API.

### Acceptance criteria

- 100% of MVP entries have class labels.
- Each class has plain-language and expert definitions.
- UI never shows a benchmark as if it were a model.
- UI differentiates model, benchmark, dataset, statistical tool, and workflow.

## P0 feature 2: Guided intake

### User story

As a researcher, I want to describe what data I have and what I want to do, and receive method-class guidance.

### Form fields

- What do you have?
- What do you want?
- Organism
- Sequence length
- Tissue/cell type
- Data regime
- Compute budget
- Commercial/clinical constraints

### Output fields

- recommended class
- secondary class
- avoid classes
- candidate models
- candidate benchmarks
- rationale
- caveats
- next questions

### Acceptance criteria

- Handles at least 25 curated scenarios.
- Produces deterministic outputs from ontology rules.
- Includes “not enough information” when needed.
- Provides wrong-tool warnings.

## P0 feature 3: Wrong-tool detection

### Canonical scenarios

1. BOLT-LMM vs DNABERT for promoter prediction.
2. PLINK vs Enformer for sequence function.
3. DNABERT for GWAS.
4. Enformer for case/control association.
5. AlphaGenome for clinical diagnosis.
6. HyenaDNA for direct expression prediction without downstream model.
7. Benchmark suite used as if it were a model.
8. Dataset/track resource used as if it were an inference model.
9. Protein LM used for raw DNA task.
10. Single-cell model used for FASTA-only sequence scoring.

### Acceptance criteria

- API detects candidate method-class mismatch.
- Explanation includes:
  - why it is mismatched
  - what each tool class does
  - what the user likely needs instead
  - caveats

## P0 feature 4: Model/tool registry

### Initial entry target

Minimum: 25 entries.

Recommended MVP mix:

- 10 DNA/genomic language models
- 5 sequence-to-function/regulatory predictors
- 4 statistical genetics anchors
- 3 transcriptomic/single-cell models
- 3 benchmark/workflow resources

### Acceptance criteria

- Required fields pass schema validation.
- License/commercial-use status present, even if `unclear`.
- Clinical-use status present.
- At least one source URL per entry.
- Plain-language summary exists for every entry.

## P0 feature 5: Benchmark registry

### Initial benchmark cards

- GENEB
- OmniGenBench
- GFMBench
- DART-Eval
- DNALONGBENCH
- DGEB
- GUE
- BEND
- Genomic Benchmarks
- OpenEBench as adjacent platform
- BioImage.IO as adjacent model-zoo pattern

### Acceptance criteria

Each benchmark has:

- task families
- organisms
- modalities
- evaluation regimes
- model classes evaluated
- metrics
- input requirements
- output format
- source URL
- limitations

## P0 feature 6: Dataset registry

### Why P0

Without dataset registry, the Atlas cannot reason about:

- leakage
- split strategy
- organism coverage
- modality
- biological relevance
- benchmark comparability
- training/test overlap

### Initial dataset/resources

- ENCODE
- GTEx
- 4D Nucleome
- FANTOM5
- GUE datasets
- BEND datasets
- GENEB task datasets
- DART-Eval datasets
- DNALONGBENCH datasets
- MiBiG/BGC resources if verified

### Acceptance criteria

- Every benchmark result links to a dataset.
- Unknown lineage is explicit.
- Split strategy is tracked.
- Leakage risk is visible.

## P0 feature 7: Evidence confidence labels

### Requirements

Every model and benchmark result gets evidence tier.

### Acceptance criteria

- No score appears without source and evidence tier.
- Reproduced and paper-only claims are visually distinct.
- Unknowns are allowed but visible.

## P0 feature 8: License and usage constraints

### Requirements

Track license separately for:

- code
- model weights
- data
- API
- benchmark datasets

### Acceptance criteria

- User can filter for commercial use.
- Non-commercial/API-only models show warning.
- Ambiguous license is not treated as open.

## P0 feature 9: Compute footprint

### Requirements

Track:

- weight size
- parameter count
- VRAM inference
- VRAM fine-tuning
- sequence-length scaling
- hosted API availability
- CPU feasibility

### Acceptance criteria

- UI supports compute class filters:
  - laptop
  - single GPU
  - multi-GPU
  - API-only
  - unknown

## P0 feature 10: Agent-readable exports/API

### Requirements

- Static JSON exports.
- OpenAPI spec.
- LLM-friendly summaries.
- Provenance and caveats in every recommendation.

### Acceptance criteria

- Custom GPT/Claude Project can answer from static files.
- `/triage` and `/wrong-tool-check` are defined.
- No clinical-use recommendation is returned without disclaimers.

## P0 feature 11: Contribution workflow

### Requirements

- GitHub PR templates.
- JSON Schema validation.
- Evidence-tier checklist.
- Reviewer checklist.
- Versioned release notes.

### Acceptance criteria

- Contributor can add a model card.
- CI catches missing fields.
- Maintainer can assign evidence tier.
- Published data export updates automatically.

## P0 feature 12: Source notes and verification ledger

### Requirements

Track every uncertain claim.

### Acceptance criteria

- `needs_verification` status supported.
- External-facing UI can hide or watermark unverified claims.
- Source notes list unresolved research items.

## P1 features

- automated arXiv/HF/GitHub ingestion
- reviewer dashboard
- faceted web UI
- benchmark result importer
- search index
- MCP server
- Python package
- model smoke tests
- sample notebooks
- enterprise private registry

## P2 features

- benchmark execution harness
- GPU-backed evaluation service
- cost benchmarking
- reproducibility capsules
- organization workspaces
- paid API
- enterprise SSO
- model governance dashboards
- expert review arena
- clinical/regulatory extension, if intentionally pursued

## MVP demo script

### Demo 1: category disambiguation

Input:

> I have a 5kb human promoter sequence. Should I use PLINK, DNABERT, or Enformer?

Expected output:

- PLINK is wrong class.
- DNABERT is possible for embeddings/fine-tuning.
- Enformer/sequence-to-function predictors are closer.
- Ask tissue/cell type and zero-shot vs fine-tune.

### Demo 2: benchmark-aware comparison

Input:

> Which DNA language model should I use for enhancer classification with few labels?

Expected output:

- No universal winner.
- Show GENEB few-shot enhancer tasks if available.
- Show evidence tiers.
- Warn about organism and sequence-length match.

### Demo 3: commercial-use filter

Input:

> I need a model I can use for commercial drug discovery.

Expected output:

- Filter by commercial-use status.
- Exclude/restrict non-commercial/API-only models.
- Show license ambiguity warnings.

### Demo 4: agent substrate

Input from LLM:

```json
{
  "goal": "promoter activity prediction",
  "input_type": "fasta_sequence",
  "organism": "plant",
  "sequence_length_bp": 5000,
  "commercial_use": true
}
```

Expected API output:

- method class
- candidates if known
- evidence caveats
- missing plant-specific evidence warning
- license filters
