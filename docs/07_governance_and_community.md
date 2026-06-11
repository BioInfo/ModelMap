# 07 — Governance and Community

## Governance goal

Build trust through transparent evidence standards, versioned metadata, community review, and conflict-of-interest handling.

## Recommended model

Start as a **source-available**, maintainer-led project: the engine, scripts, and schemas
are public under a noncommercial license (PolyForm Noncommercial 1.0.0), and the curated
atlas stays a proprietary compilation (see `DATA-LICENSE.md`). Source-available, not
OSI-open-source: the field-of-use restriction is deliberate, because the curation is the
asset and the commercial route (see `08_business_and_monetization.md`) depends on keeping
it. This is the dual-license model: community uses it free for noncommercial work,
enterprises license commercially.

Possible future structures:

1. **Independent open-source project**
   - fastest start
   - low overhead
   - depends on founder energy

2. **Academic/community consortium**
   - stronger scientific legitimacy
   - slower decision-making

3. **ELIXIR/OpenEBench-style community**
   - high trust in bioinformatics
   - requires institutional support

4. **MLCommons-style working group**
   - strong benchmarking credibility
   - heavier governance

5. **Public core plus enterprise SaaS**
   - sustainable funding
   - risk of perceived commercial bias

Recommended path:

- Phase 1: source-available GitHub project (PolyForm-NC code + proprietary atlas)
- Phase 2: advisory group
- Phase 3: community review board
- Phase 4: foundation/consortium or public-core/company hybrid

## Roles

### Maintainer

- approves schema changes
- merges reviewed entries
- manages releases
- resolves disputes

### Scientific reviewer

- reviews biological task fit
- checks organism/modality claims
- flags benchmark mismatch

### Technical reviewer

- reviews model metadata
- checks code/weights/API availability
- validates compute fields if possible

### Evidence reviewer

- assigns evidence tiers
- checks benchmark provenance
- distinguishes reproduced from self-reported results

### Safety/regulatory reviewer

- flags clinical/biosecurity concerns
- reviews generative/pathogen-related entries

### Contributor

- submits model cards, benchmark cards, dataset cards, corrections

## Contribution workflow

```text
Issue or PR created
  |
  v
Schema validation
  |
  v
Automated source checks
  |
  v
Reviewer assignment
  |
  v
Evidence-tier assignment
  |
  v
Maintainer approval
  |
  v
Published in next release
```

## Required PR templates

### Model card PR

- What model/tool is being added?
- What class is it?
- What source supports each key field?
- Are code/weights available?
- What license applies to code?
- What license applies to weights?
- Any known clinical/commercial restrictions?
- Any known safety concerns?
- What benchmarks support it?

### Benchmark result PR

- What model version?
- What benchmark?
- What dataset?
- What split/protocol?
- What metric?
- Who ran it?
- Is code available?
- Is result reproduced?
- What caveats?

### Dataset card PR

- What dataset?
- What organism(s)?
- What modality?
- What version?
- What license?
- What split strategy?
- Where used as benchmark?
- Any known leakage/overlap concerns?

## Evidence policy

### Gold

Independently reproduced with documented code, dataset version, model version, and protocol.

### Silver

Code/weights/data available and benchmark result is plausible, but not independently reproduced by Atlas maintainers or third party.

### Bronze

Paper-reported or preprint-reported result only.

### Gray

Blog/demo/model-card claim without complete protocol.

### Red flag

Missing source, unclear split, possible leakage, misleading claim, unclear license, or safety concern.

## Conflict-of-interest policy

Contributors must disclose:

- model developer affiliation
- vendor affiliation
- benchmark organizer affiliation
- financial interest
- paid consulting relationship

Self-submissions are allowed but labeled as self-submitted until independently reviewed.

## Correction policy

Corrections should be easy.

- public issue template
- severity classification
- correction release notes
- audit trail
- visible timestamp
- old versions preserved

Severity:

- S1: safety/regulatory/licensing error
- S2: misleading recommendation or evidence tier
- S3: incorrect metadata
- S4: typo/minor clarification

## Versioning

Use semantic-ish data releases:

- `v0.1.0`: initial schema and seed cards
- `v0.2.0`: added dataset registry
- `v1.0.0`: stable public schema/API

Every release includes:

- changed entries
- new entries
- deprecated entries
- schema changes
- known unresolved issues

## Incentives

Researchers and model developers need reasons to contribute.

Possible incentives:

- citation-ready model pages
- DOI via Zenodo for data releases
- contributor credit
- badges:
  - Schema Complete
  - Evidence Reviewed
  - Reproduced
  - Commercial Use Clear
  - Compute Verified
- paper appendix references
- benchmark submission visibility

## Advisory group

Potential advisory categories:

- genomic ML
- statistical genetics
- regulatory genomics
- transcriptomics/single-cell
- bioinformatics benchmarking
- model governance
- biosecurity
- pharma translational science

## Sustainability options

### Public funding/grants

Pros:

- trust
- community orientation

Cons:

- slow
- uncertain

### Industry sponsorship

Pros:

- resources
- adoption

Cons:

- bias concerns

### Enterprise API/private registry

Pros:

- sustainability
- strong customer need

Cons:

- risk of commercial capture

### Hybrid

Recommended:

- open public registry
- paid enterprise tooling
- transparent governance
- sponsor disclosure
