# 08 — Business and Monetization

## Business thesis

The Atlas can become the trusted data layer between genomic AI research and practical model selection.

The open community registry builds trust and network effects. Monetization can come later from enterprise API access, private registries, governance workflows, evidence reports, and compute-backed benchmarking.

## Why this is not just a website

The valuable asset is structured, curated, versioned, machine-readable biological AI metadata:

- method-class ontology
- model cards
- benchmark evidence
- dataset lineage
- license constraints
- compute footprints
- wrong-tool warnings
- use-case mappings
- audit/provenance

## Customers

### Public/community users

- academic researchers
- students
- postdocs
- wet-lab scientists
- computational biologists

Likely price: free.

### Pharma/biotech platform teams

Needs:

- internal agent grounding
- commercial-use filtering
- model governance
- private annotations
- audit trails
- license review
- internal benchmark records

Possible monetization:

- enterprise API
- private deployment
- private registry
- compliance dashboards

### Model developers/vendors

Needs:

- visibility
- benchmark positioning
- evidence badges
- model-card validation

Possible monetization:

- sponsored but clearly labeled pages
- validation services
- benchmark execution credits
- enhanced analytics

### AI platform companies

Needs:

- structured source for LLM tools
- domain-specific knowledge graph
- grounded answers

Possible monetization:

- API license
- data feed
- MCP server
- custom integration

## Product moat

Not hosting models. Not web search.

Moat comes from:

- curated biological ontology
- wrong-tool detection
- evidence tiers
- dataset leakage metadata
- license normalization
- expert governance
- API designed for agents
- community trust
- historical audit trail

## Competitive landscape

### Hugging Face

Strengths:

- model hosting
- community
- model cards
- downloads

Weaknesses for this use case:

- inconsistent metadata
- weak biological task ontology
- no robust evidence tiers
- little wrong-tool detection
- licensing can be inconsistent

Atlas strategy:

- link to HF, do not replace it
- normalize and add evidence/recommendation layer

### Papers With Code

Strengths:

- papers, tasks, datasets, code

Weaknesses:

- generic task ontology
- not enough biological decision support
- less focus on licensing/compute/safety

Atlas strategy:

- be more biologically specific
- provide routine researcher triage

### Benchmark suites

Strengths:

- rigorous evaluation

Weaknesses:

- narrow scope
- not user-friendly as model selection product
- not full decision layer

Atlas strategy:

- ingest benchmark results
- contextualize them

### ChatGPT/Claude/Gemini

Strengths:

- conversational UX
- broad reasoning
- paper summarization

Weaknesses:

- freshness
- hallucination
- lack of canonical data
- no stable evidence schema
- no versioned audit trail

Atlas strategy:

- be the trusted source these agents query

## Monetization options

### Option 1: Free public registry + paid API

- public website free
- rate-limited API free
- paid high-volume API
- enterprise SLA

### Option 2: Enterprise private registry

Companies can add:

- internal models
- proprietary benchmarks
- internal license reviews
- internal governance decisions
- private notes

### Option 3: Evidence reports

Curated reports:

- “Best models for regulatory variant scoring”
- “Commercially usable DNA language models”
- “Long-context genomic model evidence”
- “Plant genomic AI model landscape”

### Option 4: Benchmark execution credits

Use credits for:

- running standard evaluations
- compute benchmarking
- model smoke tests
- custom benchmark reports

### Option 5: Validation badges

Paid or sponsored validation is risky. If offered, must be firewalled from evidence tier decisions.

## Billing architecture, future

Avoid unlimited flat-rate compute.

Use:

- base subscription
- API usage limits
- credit ledger for compute-heavy jobs
- separate entitlements for features
- organization-level quotas

External entitlement systems such as Stigg/Schematic-like platforms can be evaluated later. Do not build monetization too early.

## Pricing hypotheses

### Academic

- free public use
- optional institutional support
- grant-funded

### Startup

- $200-$1000/month for API/private annotations

### Pharma enterprise

- $25k-$250k/year depending on:
  - private deployment
  - users
  - API volume
  - compliance features
  - support
  - custom curation

### Benchmark services

- per-run or per-report pricing
- credit-based

## Validation experiments

1. Publish seed registry and ask 20 researchers to use it.
2. Test wrong-tool checker against real questions.
3. Build Custom GPT/Claude Project using the data export.
4. Compare generic LLM answer vs Atlas-grounded answer.
5. Ask model developers if they will submit cards.
6. Ask pharma teams if they need private registry/API.
7. Track whether users prefer guided intake or table filters.

## Monetization risks

| Risk | Mitigation |
|---|---|
| Commercialization hurts trust | Keep public core open and governance transparent |
| Vendors pay to influence rankings | Do not sell rankings; disclose sponsors |
| API revenue too small | Enterprise private registry and reports |
| Compute costs exceed revenue | Credit ledger and cost controls |
| Community resists paid features | Keep core data free |
