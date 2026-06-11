# 06 — Risk and Pre-Mortem

## Executive pre-mortem

The Atlas fails if it becomes a static awesome-list, a misleading leaderboard, a hallucination amplifier for LLMs, or an unmaintained side project.

It succeeds if it becomes a trusted structured layer: ontology, evidence, provenance, and decision support.

## Top failure modes

| Failure mode | Probability | Impact | Why it happens | Mitigation |
|---|---:|---:|---|---|
| Becomes another awesome-list | High | High | Easy to add papers, hard to normalize evidence | Schema-first, no unstructured entries |
| Leaderboard obsession | High | High | Users love rankings | Task-first UI, no global score by default |
| Category confusion persists | Medium | High | Taxonomy not prominent enough | Homepage guided intake, wrong-tool checker |
| Benchmark misalignment | High | High | Benchmarks may not map to real biology | Use-case cards, expert review, benchmark caveats |
| Data leakage | High | High | Genomic datasets overlap and homology leaks | Dataset registry, split metadata, leakage flags |
| Maintenance burden | High | High | New models appear constantly | GitHub workflow, automated drafts, human review |
| Vendor/lab gaming | Medium | High | Model developers optimize for visibility | evidence tiers, reproduced vs self-reported labels |
| Scope creep | High | Medium | DNA/RNA/protein/single-cell/stat genetics all pull in | Explicit scope tiers and object classes |
| License errors | High | High | Code/weights/data/API licenses differ | Separate license fields, conservative default |
| LLM displacement | Medium | Medium | Users ask ChatGPT directly | Make LLMs query the Atlas |
| Trust collapse from wrong recs | Medium | High | Triage overconfident | show confidence, rationale, caveats |
| Clinical/regulatory creep | Medium | High | Users ask patient-specific questions | research-only boundary, no PHI MVP |
| Biosecurity misuse | Low/Medium | High | Generative sequence models can be sensitive | safety classification, restricted content policy |
| Fragmentation | Medium | Medium | Multiple benchmark platforms compete | integrate rather than replace; cite sources |
| Funding/sustainability failure | Medium | High | Community projects need upkeep | public core + enterprise/API path |

## Scientific risks

### 1. Benchmark instability

GENEB-style findings indicate rankings vary by task family and data regime. A single aggregate leaderboard can mislead users.

Mitigation:

- task-specific filters
- no default global rank
- show model variability across tasks
- show evidence tier next to score
- allow “recommended for X, not for Y”

### 2. Scale-performance myth

Parameter count may not correlate reliably with genomic task performance.

Mitigation:

- track parameter count but do not use it as recommendation proxy
- highlight task-aligned pretraining, architecture, and context length
- include specialist baselines

### 3. Specialist models outperform GFMs

For regulatory and long-range genomic tasks, specialized models may beat general foundation models.

Mitigation:

- include Enformer/Borzoi/Akita/ChromBPNet/Basenji-style models
- recommend method class before model
- compare GFMs against specialist baselines where relevant

### 4. Dataset leakage and homology

Sequence similarity can inflate performance if train/test splits are naive.

Mitigation:

- dataset registry
- split-strategy fields
- homology-aware split flags
- known pretraining overlap fields
- leakage-risk labels

### 5. Model-version ambiguity

Different checkpoints, tokenizers, and preprocessing can change results.

Mitigation:

- model version fields
- checkpoint hash if available
- tokenizer version
- source commit
- benchmark run ID

## Product risks

### Awesome-list trap

If entries are just markdown snippets, the product loses value.

Mitigation:

- required structured fields
- validation CI
- evidence tiers
- use-case mappings
- API exports

### Education separated from product

If explanations live only in blog posts, routine researchers will not read them.

Mitigation:

- embed Rosetta Stone fields into every card
- guided intake as homepage
- tooltips and warnings in schema/API

### Expert users reject “novice” UX

Mitigation:

- expert search and API
- downloadable data
- table filters
- raw YAML access

### Overconfident recommendations

Mitigation:

- confidence levels
- missing-info questions
- “what would change this answer” field
- evidence caveats
- unknown explicitly labeled

## Technical risks

### Automated ingestion hallucination

LLM extraction agents may invent fields.

Mitigation:

- draft-only status
- source-backed field requirement
- reviewer approval
- extraction confidence per field
- links to supporting snippets

### Schema too rigid

Mitigation:

- primary and secondary classes
- extension fields
- versioned schema migration
- unknown allowed for some fields

### Schema too loose

Mitigation:

- controlled enums for critical fields
- required fields
- validation tests
- governance rules

### Compute benchmarking explosion

Mitigation:

- MVP uses reported/estimated compute metadata
- measured compute is P1/P2
- credit-based execution later
- do not promise full reruns initially

## Governance risks

### Contributor incentives weak

Mitigation:

- citation credit
- contributor profiles
- DOI/versioned releases
- badges for model cards
- benchmark submission visibility

### Lab/vendor capture

Mitigation:

- COI disclosure
- self-reported vs reproduced distinction
- independent reviewer roles
- transparent review history

### Taxonomy disputes

Mitigation:

- ontology proposal process
- versioned decisions
- primary/secondary labels
- appeal workflow

## Commercial risks

### Hugging Face or Papers With Code copies it

Mitigation:

- focus on curated biological ontology
- evidence confidence and wrong-tool detection
- community trust
- API integrations
- dataset leakage metadata
- enterprise governance layer

### ChatGPT replaces UI

Mitigation:

- make ChatGPT a consumer
- provide API and custom GPT data packs
- build canonical structured data
- preserve provenance

### No willingness to pay

Mitigation:

- public free core
- enterprise private registry
- paid API
- compliance/license reports
- internal model governance dashboards
- curated evidence reviews

## Regulatory and safety risks

### HIPAA/PHI

MVP should avoid patient-specific data. If patient genomic data is used later, HIPAA-like controls and organizational data governance become relevant.

### FDA CDS / medical device boundary

MVP should not provide clinical treatment recommendations. It should provide research-oriented model metadata and educational decision support.

If the product analyzes patient genotype and makes clinical recommendations without transparent rationale and clinician review, regulatory burden may increase.

### Biosecurity

High-risk features:

- generative pathogen design
- gain-of-function optimization
- evasion of DNA synthesis screening
- operational wet-lab protocols for dangerous agents

MVP should not support these. Generative models should have safety metadata and warnings.

## Permitted, restricted, prohibited

### Permitted in MVP

- public model metadata
- public benchmark metadata
- public dataset metadata
- educational explanations
- method-class triage
- wrong-tool detection
- research-use recommendations with caveats
- links to papers/repos/model cards
- license/commercial-use filtering

### Restricted / requires extra review

- generative sequence-design models
- pathogen-related models
- clinical/diagnostic claims
- human genomic data uploads
- proprietary or controlled datasets
- recommendations for translational/clinical use
- model outputs interpreted as patient-specific evidence

### Prohibited in MVP

- patient-specific clinical diagnosis
- treatment recommendations
- pathogen design or optimization
- instructions to evade synthesis screening
- storage of PHI
- claims of regulatory validation without evidence
- uncaveated “best model” global ranking

## Kill criteria

Consider pausing or pivoting if:

- users only use it as a paper list
- ontology is ignored
- entries cannot be maintained
- no external contributors after public launch
- recommendations are repeatedly judged misleading
- license errors occur
- benchmark claims cannot be verified
- scope expands beyond maintainability

## Resilience criteria

Continue if:

- researchers use wrong-tool checker
- LLM answers improve when grounded in Atlas
- community submits corrections
- model developers request inclusion
- experts agree with triage outputs
- enterprise users ask for private version/API
