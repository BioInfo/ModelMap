# Genomic AI Atlas Documentation Pack

**Working product name:** Genomic AI Atlas  
**Alternative names:** Genome Model Atlas, GenomeFM Atlas, BioFoundation Atlas, ModelMap Genomics  
**Positioning line:** **The decision layer for genomic AI models.**

## What this pack is

This folder turns the brainstorming, research, pre-mortem work, and Gemini notes into a portable project-document set for building a community-facing **Genomic Foundation Model Atlas**.

The product is not just a leaderboard. The core thesis is:

> Routine researchers do not first need “the best model.” They need a trusted translation layer that tells them what class of computational method they need, which models are credible for that class, what evidence supports them, and what not to misuse.

The Atlas should become a structured, continuously updated, agent-readable knowledge layer connecting:

- messy papers
- Hugging Face repositories
- GitHub repos
- benchmark suites
- model cards
- dataset descriptions
- licenses
- compute requirements
- biological use cases
- LLM/chatbot interfaces
- routine researcher workflows

## Document map

| File | Purpose |
|---|---|
| `01_research_landscape.md` | Research synthesis across genomics benchmarks, adjacent domains, mature benchmark ecosystems, and known source gaps. |
| `02_prd.md` | Product requirements document draft. |
| `03_architecture.md` | Technical architecture for ingestion, validation, knowledge store, API, UI, and agent access. |
| `04_schema_and_ontology.md` | Rosetta Stone taxonomy, controlled vocabulary, schema philosophy, and core data objects. |
| `05_mvp_feature_specs.md` | Detailed MVP feature specifications and acceptance criteria. |
| `06_risk_premortem.md` | Exhaustive pre-mortem, failure modes, mitigations, and safety/regulatory boundaries. |
| `07_governance_and_community.md` | Governance model, evidence review, contribution workflow, incentives, and sustainability. |
| `08_business_and_monetization.md` | Monetization and data-product strategy, including DaaS/API/enterprise options. |
| `09_roadmap_backlog.md` | Build sequence, backlog, milestones, and open research questions. |
| `10_agent_api_and_prompting.md` | API endpoints, agent behaviors, prompt patterns, and LLM integration strategy. |
| `11_source_notes_and_verification.md` | Source notes, claims that need verification, and publication guardrails. |
| `schemas/` | Draft JSON/OpenAPI schemas. |
| `examples/` | Example model card, triage output, and user scenarios. |

## Source-quality note

This pack preserves the important ideas from the chat and Gemini research, but it separates **product insight** from **publication-grade factual claims**.

Some Gemini-provided numerical tables and policy claims are included as **needs verification** before external publication. The docs intentionally mark these rather than silently converting them into settled facts.

Key examples requiring verification before publishing:

- exact GENEB correlation and SSM-vs-Transformer numerical tables
- exact DNALONGBENCH contact-map numbers
- BGCs-Bench and mRNABench detailed dataset claims
- “GeneBench” agent benchmark claims and GPT-5.5/Gemini/Claude numbers
- “Frontier AI Executive Order, November 24, 2025” wording/date
- GFMBench-API implementation details from non-primary sources

## Core product thesis

The Atlas should be:

1. **A Rosetta Stone** that classifies computational objects correctly.
2. **A model/tool/dataset/benchmark registry** with structured metadata.
3. **An evidence layer** that separates paper claims from reproduced results.
4. **A guided decision interface** for routine researchers.
5. **An agent-readable API** that ChatGPT, Claude, Gemini, internal pharma agents, and notebooks can query.
6. **A community-governed substrate**, not just a static list.

## First build recommendation

Start GitHub-first:

1. Define schemas.
2. Populate 15-25 high-signal entries manually.
3. Build the `I Have / I Want` triage flow.
4. Add wrong-tool detection.
5. Export JSON/YAML for LLM projects and notebooks.
6. Add lightweight web UI only after the ontology and schema prove useful.
