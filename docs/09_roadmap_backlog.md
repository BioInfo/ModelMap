# 09 — Roadmap and Backlog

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
