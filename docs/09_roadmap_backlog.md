# 09 — Roadmap and Backlog

## Near-term build queue (live, 2026-06-11)

The phase plan below is the original framing. Most of Phase 0-3 has shipped: the public app
(`modelmap.vercel.app`, source-available repo), the wizard + wrong-tool checker + atlas browse,
the grounded LLM "Ask" layer (BYOK OpenRouter), the evergreen ingestion loop, and shareable
verdict permalinks with dynamic OG cards.

The two items below shipped (local, build green, browser-verified 2026-06-11) — **held for the
next publish.** Remaining queue then drops to: coverage push toward ~50 cards via the ingestion
loop, SEO model/comparison pages, a report-an-error triage surface.

1. **DONE 2026-06-11 — "To narrow further" is live + clickable (UI + engine).** The
   `missing_information` line is now a registry of real controls (`NarrowFurther` in
   `ModelMapApp.tsx`), rendered ONLY when a question maps to a backing field:
   - **organism** → canonical quick-picks (`organismQuickPicks`) derived from the candidate pool's
     `organism_coverage`; clicking sets the organism filter and stays in sync with the text input.
     A smarter `organismMatches` (synonyms human↔homo sapiens, mouse↔mus musculus, pan-species
     passthrough) replaced the old exact-array match so "human" actually matches the messy strings.
   - **sequence length** → a "longest sequence" bucket selector (`LENGTH_NEEDS`) against
     `max_context_bp`; drops only models with a KNOWN context below the need (unknown-context models
     are kept, never disqualified on missing data). Rendered only when a candidate declares a context.
   - **downstream task** → an honest "↳ change what you want" affordance (jumps to step 2), since no
     model-card field filters it — not a faked filter.
   - Every other question (phenotype, ancestry, covariates, assay type, …) renders as plain
     "ModelMap can't filter on it" considerations prose, never a dead control. Verified: the GWAS
     use case shows zero controls + the considerations line; the embeddings use case shows all three.

2. **DONE 2026-06-11 — candidates rank by an honest composite, not atlas order (engine).**
   `rankCandidates` in `engine.ts` scores every candidate from fields that EXIST (no invented
   numeric scores) and attaches an auditable `rank_basis` surfaced under each row:
   - **fit** dominates (primary class >> secondary).
   - **explicit benchmark evaluation** → the real within-class differentiator and the only benchmark
     claim we surface: a model in a relevant benchmark's `models_evaluated` gets a boost + an
     "evaluated on …" basis chip (class-color). Class-level `model_classes_evaluated` coverage only
     nudges cross-class score, never surfaced as a per-model claim (it doesn't name the model).
   - **trust** → `reviewed` boost; minus per low-confidence field; status shown when not reviewed.
   - **fit overlap** (`best_for` ↔ want keyword overlap) and **commercial** (`allowed` boost when the
     constraint is on, status shown otherwise) round it out.
   Verified: for "DNA sequence → embeddings", the 4 reviewed + Nat-Commun-2025-evaluated DNA-LMs sort
   to the top, then GROVER (evaluated but `needs_verification`), then reviewed-only DNA-LMs, then the
   secondary-fit seq2func models — order legible from the per-row basis.

## Phase 0: Definition and validation

Duration: 1-2 weeks

Deliverables:

- finalize ontology v0.1
- finalize schemas v0.1
- choose project name
- create GitHub repo
- write README, contribution guide, evidence policy
- select seed entries
- define 25 test scenarios

Exit criteria:

- schema validates
- taxonomy feels intuitive to 3-5 target users
- seed list approved

## Phase 1: GitHub-native registry

Duration: 2-4 weeks

Deliverables:

- 25 model/tool cards
- 10 benchmark cards
- 10 dataset cards
- static JSON export
- CI validation
- source/provenance ledger
- wrong-tool warning fields

Exit criteria:

- all seed cards pass validation
- at least 10 wrong-tool cases work manually
- Custom GPT/Claude Project can answer from docs

## Phase 2: Guided intake prototype

Duration: 2-3 weeks

Deliverables:

- `I Have / I Want` wizard
- triage rules
- use-case cards
- wrong-tool checker
- simple Streamlit/Next.js prototype
- side-by-side comparison table

Exit criteria:

- 25 test scenarios pass
- 5 researchers complete guided intake
- outputs judged useful by experts

## Phase 3: Public web directory

Duration: 3-6 weeks

Deliverables:

- public website
- faceted filters
- model cards
- benchmark cards
- dataset cards
- evidence badges
- license/commercial-use filter
- compute filter

Exit criteria:

- public launch
- GitHub issues enabled
- first external correction
- first external contribution

## Phase 4: Automated ingestion drafts

Duration: 4-8 weeks

Deliverables:

- arXiv/HF/GitHub monitors
- LLM extraction agent
- draft-card generator
- field-level confidence
- reviewer dashboard or PR bot

Exit criteria:

- agent creates valid draft cards
- human review time decreases
- no auto-published hallucinated claims

## Phase 5: API and agent integrations

Duration: 4-8 weeks

Deliverables:

- hosted API
- OpenAPI docs
- MCP server prototype
- Python client
- Custom GPT/Claude/Gemini templates
- API auth/rate limits

Exit criteria:

- agents can call `/triage`
- recommendations include evidence/caveats
- API users provide feedback

## Phase 6: Enterprise/private layer

Duration: later

Deliverables:

- org workspaces
- private model cards
- private benchmark records
- SSO
- audit logs
- private annotations
- export controls
- entitlements

Exit criteria:

- paying pilot customer
- internal pharma use case validated

## Backlog by area

### Ontology

- add model-class hierarchy
- add secondary classes
- add task-family mappings
- add confidence logic
- add examples/counterexamples

### Data

- expand to 100 model/tool cards
- add source snippets
- add dataset lineage
- add benchmark importers
- add version hashes

### UI

- guided intake
- wrong-tool checker
- compare table
- evidence explorer
- license filter
- compute filter
- glossary/tooltips

### API

- triage
- recommend
- compare
- explain
- evidence
- model search
- dataset search

### Evaluation

- scenario test suite
- expert review rubric
- LLM answer comparison
- recommendation accuracy
- hallucination rate

### Governance

- contribution guide
- reviewer guide
- COI policy
- evidence policy
- ontology change process
- release cadence

## First 30 days

### Week 1

- finalize name
- create repo
- draft schema
- draft ontology
- pick seed entries

### Week 2

- create 10 model cards
- create 5 benchmark cards
- create 5 dataset cards
- create validation script
- write contribution guide

### Week 3

- create guided-intake rules
- implement wrong-tool examples
- create static JSON export
- build Custom GPT/Claude Project test

### Week 4

- create lightweight web UI
- run user tests
- publish v0.1
- invite reviewers/contributors

## Open research questions

1. Which benchmark suites are most credible and active?
2. Which exact GENEB numerical claims should be extracted and verified?
3. What is the right boundary between DNA, RNA, protein, single-cell, and statistical genetics?
4. How should commercial-use status be inferred when code and weights have different licenses?
5. Can leakage risk be approximated automatically from dataset metadata?
6. What minimum compute metadata is useful without running benchmarks?
7. Which models should be included as P0 anchors?
8. How should API responses cite sources?
9. Should the public product include proprietary/API-only models?
10. How to prevent leaderboard gaming?
