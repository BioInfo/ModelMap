# 02 — Product Requirements Document

## Product name

Working name: **Genomic AI Atlas**

## One-line description

A community-maintained decision layer for genomic AI models, benchmarks, datasets, evidence, licenses, and use cases.

## Product thesis

The explosion of genomic foundation models has created model abundance without model clarity. Routine researchers need help identifying the right class of computational method, not merely the highest-ranked model.

The Atlas provides a structured, validated, agent-readable knowledge layer that converts messy scientific artifacts into grounded recommendations.

## Problem statement

Researchers trying to use genomic AI face several blockers:

1. **Category confusion**
   - DNA language models, regulatory predictors, statistical genetics tools, RNA models, single-cell models, benchmark suites, and datasets are often discussed as if they were interchangeable.

2. **Fragmented evidence**
   - Model claims are scattered across papers, repos, Hugging Face cards, supplementary tables, and benchmark leaderboards.

3. **Incompatible evaluation protocols**
   - Different preprocessing, splits, tokenization, context windows, metrics, and fine-tuning settings make comparison difficult.

4. **Leaderboard instability**
   - Performance varies by biological task and data regime.
   - Bigger models are not reliably better.

5. **Poor decision support**
   - A routine researcher may know their biological goal but not the correct computational method class.

6. **LLM hallucination risk**
   - Chatbots can summarize but often lack structured, current, provenance-aware model metadata.

7. **Regulatory/commercial uncertainty**
   - License, clinical-use limitations, commercial restrictions, and safety considerations are often unclear.

## Target users

### Primary persona: routine researcher

Examples:

- wet-lab biologist
- translational scientist
- clinical researcher
- non-ML computational biologist
- PhD/postdoc entering genomic AI

Needs:

- plain-language tool-class explanation
- “I have / I want” triage
- credible first models to try
- warnings about wrong tools
- practical constraints: license, compute, input format, organism

### Secondary persona: computational biologist

Needs:

- structured comparison
- benchmark evidence
- dataset lineage
- task-specific model shortlist
- reproducibility details
- API/notebook access

### Tertiary persona: ML engineer / model developer

Needs:

- model-card submission path
- benchmark result submission
- schema validation
- visibility and citation credit
- comparison against peer models

### Enterprise persona: pharma/biotech AI platform team

Needs:

- commercial-use filtering
- auditability
- evidence grading
- internal agent integration
- compliance flags
- API access
- governance and versioning

## Non-goals for MVP

The first MVP should **not**:

- train new genomic models
- host large model weights
- re-run every benchmark
- become a general bioinformatics tool directory
- provide clinical recommendations
- accept patient-level genomic data
- perform sequence design for pathogens or harmful organisms
- claim regulatory validation
- make a single global “best model” leaderboard

## Core product principles

1. **Disambiguate before recommending**
   - First determine the method class.

2. **No universal winner**
   - Model selection is task-, organism-, modality-, and data-regime-dependent.

3. **Evidence over hype**
   - Separate paper claims from reproduced results.

4. **Structured data first**
   - The database/API is the product. The website is one interface.

5. **LLMs are customers**
   - Make the Atlas queryable by ChatGPT, Claude, Gemini, custom agents, and notebooks.

6. **Warnings are product value**
   - “Do not use this for that” is as important as “use this.”

7. **FAIR by design**
   - Data should be findable, accessible, interoperable, and reusable.

## MVP scope

### P0.1 Rosetta Stone / method-class ontology

Every object must be classified as one of:

- DNA language model
- RNA language model
- sequence-to-function predictor
- generative sequence model
- statistical genetics engine
- single-cell/transcriptomic foundation model
- protein language model
- multimodal biology model
- benchmark suite
- dataset/resource
- workflow/toolkit
- hosted API/service

Acceptance criteria:

- Each entry has `object_type` and `model_class`.
- Each class has a plain-language definition.
- The UI and API expose “best for” and “not for.”
- Wrong-tool warnings exist for known category confusions.

### P0.2 I Have / I Want guided intake

A wizard for routine researchers.

Step 1: What do you have?

- FASTA sequence
- VCF/list of variants
- genotype matrix plus phenotypes
- expression matrix
- genomic interval
- assay track
- paper/repo/model name
- not sure

Step 2: What do you want?

- predict regulatory function
- score variant effects
- find genotype/phenotype associations
- generate embeddings
- fine-tune a model
- design/generate sequence
- compare models
- choose a benchmark
- understand a model class

Step 3: Constraints

- organism
- sequence length
- tissue/cell type
- data size
- zero-shot vs fine-tuning
- compute budget
- commercial use
- clinical/translational use
- interpretability requirement

Output:

- recommended method class
- recommended model families
- models to avoid
- rationale
- evidence caveats
- next actions

### P0.3 Wrong-tool detection

Detect and explain category mismatches.

Example:

> “Should I use BOLT-LMM or DNABERT for promoter prediction?”

Output:

- BOLT-LMM is for cohort-level statistical genetics.
- DNABERT is a sequence language model.
- For promoter activity, consider regulatory sequence-to-function models or fine-tuned DNA language models.
- Ask whether the user has sequence-only data or cohort genotype/phenotype data.

Acceptance criteria:

- At least 20 canonical wrong-tool cases are encoded.
- API endpoint supports free-text user goal and candidate tool names.
- Explanation is plain-language and cites structured fields, not hallucinated text.

### P0.4 Model/tool registry

A structured registry of model/tool cards.

Initial minimum fields:

- id
- name
- aliases
- object_type
- model_class
- plain_language_summary
- best_for
- not_for
- input_types
- output_types
- organism_coverage
- modality
- max_context_bp
- architecture
- tokenizer
- parameter_count
- pretraining_corpus
- license
- weights_available
- code_available
- hosted_api_available
- paper_url
- repo_url
- hf_url
- evidence_summary
- limitations
- safety_notes
- commercial_use_status
- clinical_use_status
- provenance

### P0.5 Benchmark evidence table

A structured table connecting models, tasks, datasets, metrics, and evidence source.

Fields:

- benchmark_id
- model_id
- dataset_id
- task_family
- organism
- modality
- metric
- score
- protocol
- evaluation_regime
- source_type
- source_url
- reproduced_by
- confidence_tier
- caveats

Acceptance criteria:

- Each benchmark result links to model, dataset, and source.
- Paper-reported and third-party-reproduced results are visually distinct.
- The UI does not create global rankings unless filtered by task family.

### P0.6 Dataset registry

This should be P0, not P1, because evidence and leakage cannot be understood without dataset lineage.

Fields:

- dataset_id
- name
- organisms
- modality
- assay type
- task labels
- train/test split details
- homology/sequence-similarity split strategy
- version
- license/access
- source_url
- known_overlap_with_training_data
- leakage_risk
- benchmark_usage

Acceptance criteria:

- Every benchmark result references a dataset.
- Leakage-risk status is visible.
- Unknown split/lineage is labeled as unknown, not assumed safe.

### P0.7 Evidence confidence labels

Tiers:

- **Gold:** independently reproduced under documented protocol.
- **Silver:** code/weights/data available, but not independently reproduced.
- **Bronze:** paper-reported/preprint claim.
- **Gray:** anecdotal/blog/demo only.
- **Red flag:** no code, unclear split, possible leakage, restrictive or unclear license.

Acceptance criteria:

- Every model has a highest available evidence tier.
- Every benchmark result has its own evidence tier.
- UI explains the tier in plain language.

### P0.8 License and usage constraints

MVP must track:

- code license
- weight license
- training data license if known
- API terms
- commercial use allowed
- non-commercial only
- clinical use limitations
- redistribution limitations

Acceptance criteria:

- Commercial-use filtering exists.
- License ambiguity is explicitly labeled.
- Recommendations warn if a model is non-commercial or API-only.

### P0.9 Compute footprint metadata

Fields:

- weight size
- minimum VRAM for inference
- minimum VRAM for fine-tuning
- max sequence length
- throughput estimate if known
- CPU feasibility
- cloud instance examples
- embedding extraction cost estimate

Acceptance criteria:

- Unknown compute fields are permitted but flagged.
- User can filter by “runs on laptop,” “single GPU,” “multi-GPU,” or “API-only.”
- Compute estimates are labeled as measured, reported, or estimated.

### P0.10 Agent-readable API and exports

Endpoints:

- `/triage`
- `/wrong-tool-check`
- `/recommend`
- `/compare`
- `/models`
- `/benchmarks`
- `/datasets`
- `/evidence`
- `/explain-category`

Formats:

- JSON
- YAML
- CSV
- static downloadable registry
- optional MCP server later

Acceptance criteria:

- A Custom GPT/Claude Project can answer from exported data.
- API responses include provenance and caveats.
- API never returns uncaveated clinical recommendations.

### P0.11 Community contribution workflow

GitHub-native initially.

Flow:

1. Contributor opens PR with model card or benchmark result.
2. Schema validation runs.
3. Automated source checks run.
4. Maintainer review.
5. Evidence tier assigned.
6. Release notes updated.
7. Entry published.

Acceptance criteria:

- JSON Schema validation in CI.
- Contribution templates.
- Review checklist.
- Versioned releases.

### P0.12 Source/provenance/audit trail

Every material claim should point to:

- source URL
- source type
- date accessed
- extractor identity
- reviewer identity
- confidence level
- last verified date

## Initial content targets

### DNA/genomic language models

- DNABERT
- DNABERT-2
- Nucleotide Transformer
- HyenaDNA
- Caduceus
- GENA-LM
- Mistral-DNA
- GROVER
- Evo / Evo2
- Omni-DNA
- GenomeOcean

### Sequence-to-function / regulatory predictors

- Enformer
- Borzoi
- Akita
- Basenji / Basenji2
- ChromBPNet
- AlphaGenome-style models

### Statistical genetics anchors

- PLINK
- BOLT-LMM
- REGENIE
- SAIGE

### Single-cell/transcriptomic models

- scGPT
- Geneformer
- Orthrus / mature-mRNA models, if verified
- related transcriptomic FMs

### Benchmarks/evaluation resources

- GENEB
- OmniGenBench
- GFMBench
- DART-Eval
- DNALONGBENCH
- DGEB
- GUE
- BEND
- Genomic Benchmarks
- OpenEBench
- BioImage.IO as adjacent-model-zoo pattern

## Success metrics

### MVP usage

- number of model/tool cards
- number of benchmark records
- number of dataset records
- number of guided-intake completions
- number of wrong-tool detections
- API calls
- GitHub stars/forks
- external citations
- community PRs

### Decision quality

- % of triage outputs judged correct by expert reviewers
- % of recommendations with source-backed evidence
- % of entries with complete license metadata
- % of benchmark records linked to datasets
- reduction in category-error questions after using wizard

### Trust

- correction turnaround time
- number of disputed entries
- evidence-tier coverage
- reproducibility status coverage
- stale-entry rate

## MVP acceptance test scenarios

1. User has 5 kb human promoter sequence and wants expression prediction.
   - Should recommend sequence-to-function/regulatory models.
   - Should not recommend PLINK/REGENIE.
   - Should say DNA LMs may be useful for embeddings/fine-tuning.

2. User has genotype matrix and case/control disease status.
   - Should recommend statistical genetics/GWAS tools.
   - Should not recommend DNABERT as primary method.

3. User has plant regulatory sequences and few labels.
   - Should ask organism and labels.
   - Should recommend multi-species or plant-aware models if available.
   - Should warn if model trained mostly on human/mammal.

4. User asks “best genomic foundation model.”
   - Should refuse universal ranking.
   - Should ask for task, organism, input, and constraints.
   - Should offer task-specific benchmark filters.

5. User wants to use AlphaGenome commercially.
   - Should surface API/license restrictions if current metadata says non-commercial/research preview.
   - Should avoid inventing commercial availability.

6. User asks which benchmark to use for regulatory variants.
   - Should recommend DART-Eval/variant/regulatory benchmarks where appropriate.
   - Should explain zero-shot vs probed vs fine-tuned settings.

## Risks

See `06_risk_premortem.md`.
