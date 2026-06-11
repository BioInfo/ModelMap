# 03 — Technical Architecture

## Architecture goal

Build a structured, continuously updated, validated biological AI knowledge layer that supports:

- a web directory
- guided triage
- model comparison
- evidence review
- LLM/agent querying
- notebook/API integration
- community contribution
- future benchmarking execution

## System overview

```text
Raw Sources
  arXiv / bioRxiv / medRxiv
  Hugging Face
  GitHub
  Papers With Code
  benchmark websites
  model docs
  community PRs
        |
        v
Ingestion Layer
  source monitor
  scraper/fetcher
  LLM extraction agent
  citation/provenance collector
        |
        v
Validation Layer
  schema validation
  license validation
  object-class validation
  benchmark normalization checks
  leakage-risk checks
  reviewer dashboard
        |
        v
Knowledge Layer
  model registry
  benchmark registry
  dataset registry
  evidence records
  ontology
  use-case mapping
  audit log
        |
        v
Access Layer
  static web app
  guided intake
  comparison UI
  JSON/YAML/CSV exports
  REST API
  Custom GPT/Claude/Gemini knowledge pack
  future MCP server
```

## Repo-first MVP architecture

Start as a GitHub-native data product.

```text
genomic-ai-atlas/
  README.md
  data/
    models/
      hyena_dna.yaml
      dnabert2.yaml
      enformer.yaml
      plink.yaml
    benchmarks/
      geneb.yaml
      dart_eval.yaml
    datasets/
      encode.yaml
      gue.yaml
    evidence/
      geneb_hyena_promoter.yaml
  schemas/
    model_card.schema.json
    benchmark_result.schema.json
    dataset.schema.json
    evidence.schema.json
  docs/
    ontology.md
    contribution_guide.md
    evidence_policy.md
  scripts/
    validate.py
    build_static_exports.py
    ingest_hf.py
    ingest_arxiv.py
  site/
    lightweight web UI
```

Why GitHub-first:

- immediate transparency
- version history
- PR-based community workflow
- low infrastructure burden
- easy citation and reuse
- simple export to LLM projects
- durable even before SaaS layer exists

## Data objects

### Model/tool card

Represents a model, statistical tool, hosted API, workflow, or other computational object.

### Benchmark card

Represents a benchmark suite or evaluation framework.

### Dataset card

Represents datasets used to train, benchmark, or evaluate.

### Evidence record

Links a model to a task/dataset/benchmark/protocol/score/source.

### Use-case card

Maps routine researcher intent to method classes and candidate tools.

### Ontology entry

Defines model classes, input types, output types, task families, and warning rules.

## Ingestion layer

### Sources

- arXiv API
- bioRxiv/medRxiv
- Hugging Face model hub
- Hugging Face papers
- GitHub search
- Papers With Code
- benchmark websites
- Google Scholar/Semantic Scholar later
- manual PRs

### Search terms

Initial terms:

- genomic foundation model
- DNA language model
- genome language model
- nucleotide transformer
- RNA foundation model
- regulatory sequence model
- sequence-to-function model
- variant effect prediction model
- genomic benchmark
- DNA embedding benchmark
- transcriptomic foundation model
- single-cell foundation model

### Extraction

LLM extraction agents can populate draft YAML fields:

- model name
- aliases
- model class
- input/output types
- organism coverage
- architecture
- tokenizer
- sequence length
- parameter count
- training corpus
- license
- code/weights availability
- benchmark claims
- limitations
- safety notes
- source links

Important: LLM extraction should never publish directly. It creates draft entries with uncertainty markers.

### Ingestion states

```text
discovered -> extracted -> schema_valid -> human_review -> approved -> published -> stale -> archived
```

## Validation layer

### Static validation

- JSON Schema validation
- required field completeness
- controlled enum validation
- URL format checking
- duplicate ID detection
- source URL presence
- license enum validity
- object-class consistency

### Semantic validation

- Does object class match description?
- Does input type match model class?
- Is the claimed context length source-backed?
- Is the benchmark result linked to a dataset?
- Is the evidence tier consistent with source type?
- Is commercial use inferred too aggressively?
- Are clinical claims present?

### Dynamic validation, future

Inspired by BioImage.IO:

- Can model load?
- Can tokenizer run?
- Can sample input produce sample output?
- Is embedding shape known?
- Does a reference inference pass?
- Does CPU smoke test run for small models?

Dynamic validation is P1/P2 because many models are large or API-only.

## Knowledge layer

### Storage options

MVP:

- YAML files as source of truth
- build step generates JSON
- static site reads JSON

P1:

- Postgres for query/API
- object storage for artifacts
- vector index for semantic search over explanations/sources
- provenance graph

P2:

- data warehouse
- benchmark result lake
- run artifacts
- notebooks and reproducibility capsules

## Access layer

### Web directory

Views:

- model cards
- benchmark cards
- dataset cards
- use-case recommender
- wrong-tool checker
- comparison table
- evidence explorer
- license/commercial-use filter
- compute filter

### Guided intake

Homepage should lead with the wizard, not the leaderboard.

### API

REST endpoints:

- `GET /models`
- `GET /models/{id}`
- `GET /benchmarks`
- `GET /datasets`
- `POST /triage`
- `POST /wrong-tool-check`
- `POST /recommend`
- `POST /compare`
- `GET /evidence`
- `GET /explain-category/{id}`

### Static exports

- `atlas.json`
- `models.json`
- `benchmarks.json`
- `datasets.json`
- `evidence.json`
- `ontology.json`
- `atlas.yaml`
- CSV exports

### Agent integration

- Custom GPT knowledge upload
- Claude Project docs
- Gemini Gem docs
- MCP server later
- Python package later

## API design principles

Every response must include:

- recommendation
- rationale
- evidence references
- caveats
- confidence
- not-for warnings
- source provenance
- date/version

Example triage output:

```json
{
  "recommended_class": "sequence_to_function_predictor",
  "secondary_class": "dna_language_model_for_fine_tuning",
  "avoid": ["statistical_genetics_engine"],
  "rationale": "The user has a raw promoter sequence and wants functional prediction, not cohort-level association.",
  "recommended_next_questions": [
    "Which organism?",
    "Which tissue or cell type?",
    "Do you need zero-shot prediction or do you have labels for fine-tuning?"
  ],
  "confidence": "medium",
  "evidence_level": "ontology_rule"
}
```

## Suggested tech stack

### MVP

- GitHub repository
- YAML/JSON source data
- JSON Schema
- Python validation scripts
- GitHub Actions
- MkDocs or Docusaurus for docs
- Next.js/Vercel or Streamlit for UI
- FastAPI only if API needed early
- SQLite/DuckDB for local search if needed

### P1

- FastAPI
- Postgres
- SQLAlchemy or Prisma
- OpenSearch/Meilisearch for faceted search
- object storage for artifacts
- simple reviewer dashboard
- background jobs with Celery/RQ or GitHub Actions

### P2

- Kubernetes for benchmark execution
- GPU job scheduler
- artifact registry
- workflow engine
- hosted notebook examples
- enterprise auth
- entitlement/billing sidecar

## Security and compliance

### MVP

Avoid collecting or processing human genomic data.

The Atlas should store public model metadata, benchmark metadata, and source references only.

### Enterprise/P1+

If user uploads data or runs inference:

- data classification
- encryption at rest/in transit
- PHI controls if applicable
- audit logs
- user identity and access control
- tenant isolation
- deletion guarantees
- non-retention mode
- clinical-use disclaimers

## Regulatory posture

MVP should be framed as:

- research tool
- educational decision support
- model metadata registry
- not clinical diagnostic software
- not patient-specific medical decision software
- no autonomous clinical recommendations

If the product later ingests patient genotypes and recommends clinical actions, FDA CDS and medical-device boundaries become relevant.

## Biosecurity posture

MVP should:

- avoid generating pathogen sequences
- avoid optimizing pathogenicity/transmissibility
- avoid operational wet-lab protocols for harmful agents
- include safety metadata for generative models
- flag pathogen/synthetic biology models for extra review
- track sequence-generation capability separately from embedding/prediction

## Monetization architecture, future

Use entitlements only after product-market validation.

Possible components:

- free public registry
- paid API tier
- enterprise private registry
- internal model governance dashboards
- compute benchmarking credits
- curated evidence reports
- compliance/license review reports

For compute-heavy features, use credit ledger rather than unlimited flat subscription.

## Deployment sequence

1. GitHub registry + schemas
2. Static JSON export
3. Guided intake prototype
4. Static web directory
5. API wrapper
6. Community PR workflow
7. Automated ingestion drafts
8. Review dashboard
9. Enterprise/API tier
10. Benchmark execution integration
