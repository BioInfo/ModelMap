# 11 — Source Notes and Verification Ledger

## Purpose

This document separates grounded source-backed ideas from claims that need verification before publication.

## High-confidence sources and concepts

### GENEB

Source:

- https://arxiv.org/abs/2606.04525
- https://arxiv.org/html/2606.04525v1

High-confidence concepts:

- GENEB addresses difficulty comparing genomic models.
- It evaluates genomic foundation model embeddings across many tasks/model families.
- It emphasizes task-dependent ranking and instability.
- It argues against relying only on model scale or aggregate leaderboards.

Needs direct extraction before publication:

- exact number of models/tasks/categories if not citing directly from paper
- exact Spearman correlation table
- exact SSM-vs-Transformer task differential table
- exact random seed protocol and logistic-regression parameters

### OmniGenBench / GFMBench

Sources:

- https://arxiv.org/abs/2505.14402
- https://arxiv.org/abs/2410.01784
- https://www.researchgate.net/publication/400979703_GFMBench-API_A_Standardized_Interface_for_Benchmarking_Genomic_Foundation_Models

High-confidence concepts:

- Modular benchmarking platforms are emerging for GFMs.
- Unified loaders/wrappers are important.
- These systems are benchmark infrastructure, not full routine-researcher decision products.

Needs verification:

- exact count of supported models
- exact API/base-class design
- exact one-command benchmarking claims
- GFMBench-API details from primary repository or paper

### DART-Eval

High-confidence concepts:

- Regulatory DNA benchmark.
- Evaluates DNA language models in zero-shot/probed/fine-tuned settings.
- Useful for noncoding regulatory tasks.

Needs verification:

- exact model list
- exact task list
- exact conclusion wording about ab initio models and counterfactual variant effect scoring

### DNALONGBENCH

High-confidence concepts:

- Long-context genomics benchmark.
- Long context does not automatically solve long-range genomic regulation.

Needs verification:

- exact five tasks
- exact 1 Mbp claim
- exact Akita/Caduceus-PS/HyenaDNA contact-map numbers
- exact bin size and Pearson correlation values

### DGEB

High-confidence concepts:

- Diverse biological sequence embedding benchmark.
- Taxonomic coverage matters.
- Good source for cross-domain embedding lessons.

Needs verification:

- exact phyla count
- exact dataset count
- exact six task names
- exact Archaea performance-saturation claims

### BioImage.IO

Sources:

- https://bioimage.io/
- https://github.com/bioimage-io/spec-bioimage-io

High-confidence concepts:

- Model resource descriptors are useful.
- YAML-based model metadata and validation can improve interoperability.
- BioImage.IO is a strong analog for biological model registries.

Needs verification:

- exact spec field differences between 0.4.x and 0.5.x before publishing a detailed migration table
- exact CLI commands and dynamic validation behavior

### OpenEBench

Source:

- https://openebench.bsc.es/

High-confidence concepts:

- ELIXIR-associated benchmarking and technical monitoring platform.
- Useful governance analogy for bioinformatics benchmarking.

### AlphaGenome

Source:

- https://deepmind.google/discover/blog/alphagenome-ai-for-better-understanding-the-genome/

High-confidence concepts:

- Example of sequence-to-function/variant-impact model.
- API preview / access constraints matter.
- Clinical-use caveats matter.
- Supports need for license/API/commercial-use metadata.

Needs verification:

- current access status as of publication date
- terms of use and commercial restrictions
- whether weights are available

### Enformer

Source:

- https://www.nature.com/articles/s41592-021-01252-x

High-confidence concepts:

- Canonical sequence-to-function model.
- Useful anchor for regulatory prediction category.
- Should not be conflated with statistical genetics engines.

### Statistical genetics engines

Sources to use:

- PLINK official docs
- REGENIE official docs
- BOLT-LMM official docs
- SAIGE official docs

High-confidence concept:

- These tools operate on genotype/phenotype/covariate matrices for association or related statistical genetics tasks.
- They are not DNA language models.

Needs verification:

- exact current feature descriptions and license details

## Claims from Gemini that require caution

### GENEB numerical tables

Gemini supplied detailed tables for:

- parameter-count Spearman correlations by task
- SSM-vs-Transformer performance differentials

Action:

- Preserve internally.
- Verify directly from GENEB paper before external publication.
- Do not present in public docs without citation and exact extraction.

### BGCs-Bench

Gemini supplied detailed dataset sizes and MiBiG v4.0 claims.

Action:

- Search and verify primary source.
- If valid, add as benchmark card.
- If not, keep as research lead only.

### mRNABench

Gemini supplied details about 79 subtasks, leakage-aware splits, and Orthrus.

Action:

- Verify primary source.
- Add RNA/transcriptomic benchmark card only after confirmation.

### GeneBench agent benchmark

Gemini described two different “GeneBench” tools:

1. agentic quantitative biology benchmark
2. genetic programming benchmark-complexity evolution tool

It also included model performance numbers for GPT-5.5, GPT-5.4, Claude Opus 4.7, Gemini 3.1 Pro, etc.

Action:

- Treat as unverified.
- Do not publish these numbers.
- Separate from GFM Atlas unless building agent-evaluation module.
- Search primary source if this becomes relevant.

### BT-474 and fusion detection section

Gemini included a detailed oncology pipeline discussion.

Action:

- Likely outside MVP scope.
- Use as reminder that enterprise clinical genomics workflows are complex.
- Do not include in public GFM Atlas MVP except as future enterprise context.

### Biosecurity and Executive Orders

Gemini mentioned:

- Pathogen Security Executive Order May 5, 2025.
- Frontier AI Executive Order November 24, 2025.

Action:

- Verify with official sources before publication.
- Current research found a May 5, 2025 White House biological research EO is real in broad terms.
- Current research also found a June 2026 voluntary AI cybersecurity/pre-release testing EO, not necessarily the November 2025 one Gemini described.
- Do not publish exact policy claims without updated legal review.

### Monetization platforms

Gemini cited Schematic, Stigg, Revenera.

Action:

- Useful for future SaaS architecture.
- Not core MVP.
- Do not prematurely implement billing.

## Publication guardrails

Before publishing external-facing research:

1. Verify every numeric claim.
2. Prefer primary sources.
3. Label date accessed.
4. Avoid uncited policy/legal claims.
5. Avoid clinical/regulatory conclusions without expert review.
6. Distinguish “research preview” from “commercially available.”
7. Distinguish “weights available” from “API available.”
8. Distinguish “paper claims” from “Atlas-verified.”
