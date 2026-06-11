# 01 — Research Landscape

## Executive summary

The genomic foundation model ecosystem is fragmented across papers, model repositories, benchmark suites, and narrow leaderboards. Several serious benchmarking efforts exist, but the field lacks a canonical **decision layer** that helps routine researchers select the right class of computational method and credible models for a specific biological task.

The opportunity is not to build “another leaderboard.” The opportunity is to build a structured, maintained, provenance-aware **Genomic AI Atlas** that maps:

- user inputs
- biological goals
- organism and modality
- sequence/context length
- model/tool class
- benchmark evidence
- dataset provenance
- license and compute constraints
- evidence confidence
- safety/regulatory boundaries

## The real user problem

A routine researcher often does not know whether they need:

- a DNA language model
- a sequence-to-function predictor
- a regulatory variant-effect model
- a statistical genetics tool
- a single-cell/transcriptomic foundation model
- a benchmark suite
- a dataset/track resource
- a workflow toolkit

They may ask:

> “Should I use BOLT-LMM, DNABERT, Enformer, AlphaGenome, or REGENIE for my promoter project?”

This is not just a ranking question. It is a **category-error detection problem**.

## Existing genomics resources

### GENEB

**URL:** https://arxiv.org/abs/2606.04525  
**Title:** GENEB: Why Genomic Models Are Hard to Compare

GENEB is one of the closest existing efforts to an MTEB-like benchmark for genomic foundation model embeddings. It evaluates frozen representations from many genomic foundation models across many DNA classification tasks and functional categories.

Important product implications:

- Cross-model comparison is currently difficult due to incompatible preprocessing, protocols, and narrow task claims.
- Aggregate rankings are unstable.
- Model performance varies strongly by task category.
- Few-shot and full-data regimes can rank models differently.
- Bigger models are not reliably better.
- Pretraining alignment and architecture can matter more than parameter count.
- A useful product must be task-first, not leaderboard-first.

Gemini provided detailed correlation and architecture-differential tables attributed to GENEB. These are valuable but should be verified directly from the paper before publication.

#### Product lesson

Use GENEB as a benchmark evidence source, not as the whole product. The Atlas should ingest GENEB results and contextualize them by task, organism, modality, and evidence confidence.

### OmniGenBench / GFMBench

**OmniGenBench URL:** https://arxiv.org/abs/2505.14402  
**GFMBench URL:** https://arxiv.org/abs/2410.01784

OmniGenBench and GFMBench-style efforts aim to standardize benchmarking for genomic foundation models by creating modular interfaces, benchmark suites, and model wrappers.

Important implications:

- Reproducible benchmarking requires decoupling model-specific tokenization/loading from downstream task execution.
- A unified model-loader API reduces integration burden.
- Benchmark execution is engineering-heavy.
- A full Atlas should eventually interoperate with, not duplicate, these benchmarking platforms.

#### Product lesson

Do not start by re-running every benchmark. Start by cataloging benchmark evidence and wrapping existing benchmark outputs. Add execution later.

### DART-Eval

DART-Eval focuses on regulatory DNA and evaluates DNA language models across zero-shot, linear probing, and fine-tuning settings.

Key lesson:

- General DNA language models may capture broad genomic features but can underperform specialized supervised models on complex, single-nucleotide-resolution regulatory tasks.
- The Atlas must not imply that a GFM is automatically the right tool for every genomic task.
- Specialized ab initio models and regulatory predictors should be included as comparison anchors.

### DNALONGBENCH

DNALONGBENCH evaluates long-context genomic tasks such as enhancer-target interactions, eQTLs, 3D genome organization, regulatory sequence activity, and transcription initiation signals.

Key lesson:

- Long context length alone is not sufficient.
- Specialized models may outperform foundation models on physically structured long-range tasks.
- Context-window metadata is necessary but insufficient; the Atlas should track demonstrated task performance.

Gemini provided a specific claim comparing Akita, Caduceus-PS, and HyenaDNA on 409,600 bp contact-map prediction. Treat this as important but verify before publication.

### DGEB

DGEB, the Diverse Genomic Embedding Benchmark, evaluates biological sequence models across nucleic acid and protein modalities and across diverse taxa.

Key lesson:

- Taxonomic coverage matters.
- Model performance can saturate or degrade on underrepresented lineages.
- Organism coverage and pretraining corpus metadata should be P0 schema fields.

### BGCs-Bench

Gemini described BGCs-Bench as a long-sequence benchmark for biosynthetic gene clusters derived from MiBiG v4.0, including 131k and 66k datasets and nucleotide-level annotation.

Status:

- Useful idea.
- Needs source verification before external publication.
- If verified, it reinforces the importance of long-context, layer-selection, and microbial/metabolic-domain coverage.

### mRNABench

Gemini described mRNABench as a mature mRNA embedding benchmark across transcript stability, translational efficiency, localization, and post-transcriptional regulation, with leakage-aware splitting strategies.

Status:

- Useful idea.
- Needs source verification before external publication.
- If verified, it reinforces that RNA/transcriptomic models need separate task categories and evaluation methods.

### OpenEBench

**URL:** https://openebench.bsc.es/  
OpenEBench is the ELIXIR benchmarking and technical monitoring platform for bioinformatics tools, web servers, and workflows.

Key lesson:

- Mature bioinformatics benchmarking has governance and infrastructure patterns.
- The Atlas can learn from OpenEBench’s separation of communities, tools, metrics, and benchmarking events.

### BioImage.IO Model Zoo

**URL:** https://bioimage.io/  
**Spec:** https://github.com/bioimage-io/spec-bioimage-io

BioImage.IO is a mature adjacent biological AI ecosystem. It uses structured resource description files, model metadata, packaging expectations, validation, and tool interoperability.

Key lessons:

- Metadata standards matter as much as model performance.
- YAML/JSON resource descriptors can make models interoperable.
- Static and dynamic validation improve trust.
- Example inputs/outputs and test tensors are powerful for reproducibility.
- The Atlas should adopt a similar resource-description philosophy for genomic AI objects.

### AlphaGenome

**URL:** https://deepmind.google/discover/blog/alphagenome-ai-for-better-understanding-the-genome/

AlphaGenome is an example of a highly capable, likely high-demand, but access-constrained sequence-to-function/variant-effect model.

Key lessons:

- Some important models may be API-only, non-commercial, or not fully open.
- The Atlas must distinguish open weights, hosted APIs, paper-only models, and proprietary services.
- Usage constraints are not a side field; they are a key part of recommendation.

### Enformer

**URL:** https://www.nature.com/articles/s41592-021-01252-x

Enformer is a canonical sequence-to-function regulatory model for predicting gene expression and regulatory activity from sequence with long-range interactions.

Key lessons:

- Foundation models should be compared against specialized regulatory models where appropriate.
- Some user questions should route to Enformer/Borzoi/Akita/Basenji-like models, not DNA language models.

### Statistical genetics engines: PLINK, REGENIE, BOLT-LMM, SAIGE

These are not genomic foundation models, but they must appear in the Atlas as **category anchors** because routine researchers conflate them with AI models.

Key lesson:

- PLINK/REGENIE/BOLT-LMM are for cohort-level genotype/phenotype association, not sequence grammar or promoter prediction.
- The Atlas should include them enough to prevent wrong-tool recommendations.
- They should be classified as statistical genetics engines, not GFMs.

## Mature-domain analogs

### MTEB

MTEB is useful because it created a task taxonomy, standardized evaluation, leaderboard submission pathway, and community vocabulary for embedding models.

Lessons for the Atlas:

- Use task families, not one global score.
- Make submission easy.
- Use standardized metadata.
- Expose machine-readable results.

### HELM

HELM’s contribution was multidimensional evaluation beyond accuracy.

Lessons:

- Evaluate genomic models across many axes:
  - biological task
  - robustness
  - calibration
  - efficiency
  - organism transfer
  - interpretability
  - leakage risk
  - safety constraints
  - licensing
  - reproducibility

### Chatbot Arena / LMArena

Pairwise human preference works for conversational quality but does not transfer directly to biological truth.

Lessons:

- A public crowd arena is not sufficient for genomics.
- An expert review arena could help evaluate interpretability, biological plausibility, or model-card quality.
- Provenance and expert review matter more than open preference votes.

### MLPerf / MLCommons

MLPerf provides standardized system-level measurement.

Lessons:

- Compute cost and throughput must be tracked.
- Useful fields:
  - inference VRAM
  - fine-tuning VRAM
  - embedding throughput
  - max batch size
  - sequence length scaling
  - CPU fallback
  - cloud cost estimate
  - reproducible environment

### Papers With Code

Papers With Code excels at linking papers, tasks, datasets, code, and leaderboards.

Lessons:

- The Atlas should link papers, code, weights, benchmark records, datasets, and use cases.
- However, a GFM Atlas needs deeper biological ontology and wrong-tool detection than generic paper-task leaderboards.

### Hugging Face

Hugging Face is the likely distribution layer for many models.

Lessons:

- Do not compete with HF as model hosting.
- Build metadata, evidence, recommender, and safety layers around HF.
- Pull HF model cards, but do not trust them as complete or normalized.

## Why ChatGPT/Gemini/Claude do not replace the Atlas

LLMs can answer many questions, but generic LLMs lack:

- canonical structured data
- current model metadata
- benchmark normalization
- explicit evidence tiers
- reproducible provenance
- license reconciliation
- dataset leakage flags
- organism/task ontology
- audit trails
- community review
- stable API semantics

The Atlas should treat LLMs as customers and interfaces. The product is the trusted substrate that agents query.

## Main research conclusion

The field needs a product with the following properties:

1. **Ontology-first:** classify the computational object before ranking it.
2. **Evidence-aware:** separate reproduced evidence from paper claims.
3. **Task-specific:** avoid universal rankings.
4. **Biologically grounded:** organism, modality, context length, assay alignment, and data regime matter.
5. **Agent-readable:** designed for LLMs and notebooks from day one.
6. **Community-governed:** corrections, versioning, and submissions must be built in.
