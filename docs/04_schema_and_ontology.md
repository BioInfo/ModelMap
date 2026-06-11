# 04 — Schema and Ontology

## Why ontology is P0

The Atlas succeeds only if it prevents category errors. Routine researchers need to know what kind of computational object they are looking at before they compare scores.

The ontology is not educational decoration. It is the core product logic.

## Top-level object types

```yaml
object_type:
  - model
  - benchmark
  - dataset
  - workflow
  - statistical_tool
  - hosted_api
  - browser_track
  - paper
  - service
```

## Model/tool classes

| Class | Plain-language definition | Typical input | Typical output | Examples |
|---|---|---|---|---|
| `dna_language_model` | Learns representations of raw DNA sequence from large unlabeled genomic text. | FASTA/DNA sequence | embeddings, likelihoods, fine-tunable representations | DNABERT, DNABERT-2, Nucleotide Transformer, HyenaDNA, Caduceus |
| `rna_language_model` | Learns representations of RNA or transcript sequences. | RNA/mRNA sequence | embeddings, sequence scores, task features | mature mRNA models, RNA LMs |
| `sequence_to_function_predictor` | Predicts biological function or assay tracks directly from sequence. | DNA sequence/interval | expression, chromatin, accessibility, regulatory tracks | Enformer, Borzoi, Akita, Basenji, ChromBPNet |
| `variant_effect_predictor` | Scores predicted impact of variants. | variant plus sequence/genomic context | variant-effect score, regulatory impact | AlphaGenome-style, regulatory VEP models |
| `generative_sequence_model` | Generates or edits biological sequences under constraints. | prompt/seed/constraints | candidate sequences | Evo-like generative models |
| `statistical_genetics_engine` | Tests genotype/phenotype associations across populations. | genotype matrix, phenotypes, covariates | p-values, effect sizes, heritability | PLINK, BOLT-LMM, REGENIE, SAIGE |
| `single_cell_foundation_model` | Learns from cell-by-gene matrices or expression profiles. | scRNA-seq/expression matrix | cell embeddings, annotation, perturbation prediction | scGPT, Geneformer |
| `protein_language_model` | Learns representations of amino-acid sequences. | protein sequence | embeddings, structure/function scores | ESM, ProtT5 |
| `multimodal_biology_model` | Integrates multiple modalities such as sequence, expression, images, EHR. | multiple biological data types | integrated prediction/embedding | emerging models |
| `benchmark_suite` | Evaluates models; not itself a model. | models and datasets | scores/rankings | GENEB, DGEB, DART-Eval |
| `dataset_resource` | Provides labels, tracks, annotations, or reference data. | assay/annotation/source data | benchmark labels/reference evidence | ENCODE, GTEx, GUE |
| `workflow_toolkit` | Helps run, fine-tune, evaluate, or manage models. | code/configs/models/data | pipeline outputs | OmniGenBench/GFMBench-style toolkits |

## Input types

```yaml
input_type:
  - fasta_sequence
  - dna_sequence
  - rna_sequence
  - protein_sequence
  - vcf_variants
  - genotype_matrix
  - phenotype_table
  - covariate_table
  - expression_matrix
  - single_cell_matrix
  - genomic_interval
  - assay_track
  - text_prompt
  - model_checkpoint
  - benchmark_dataset
```

## Output types

```yaml
output_type:
  - embedding
  - likelihood
  - classification_score
  - regulatory_track
  - expression_prediction
  - chromatin_prediction
  - variant_effect_score
  - association_statistics
  - generated_sequence
  - benchmark_score
  - annotation
  - visualization
  - model_report
```

## Task families

```yaml
task_family:
  - promoter_prediction
  - enhancer_prediction
  - enhancer_target_linking
  - transcription_factor_binding
  - chromatin_accessibility
  - histone_modification
  - dna_methylation
  - splice_site_prediction
  - lncRNA_identification
  - coding_non_coding_classification
  - species_classification
  - virus_phage_detection
  - variant_effect_prediction
  - eQTL_prediction
  - gene_expression_prediction
  - 3d_genome_prediction
  - transcription_initiation
  - regulatory_sequence_design
  - gwas_association
  - heritability_estimation
  - cell_type_annotation
  - perturbation_prediction
  - retrieval
  - clustering
  - evolutionary_distance
```

## Evidence tiers

```yaml
evidence_tier:
  - gold_independently_reproduced
  - silver_code_weights_available
  - bronze_paper_reported
  - gray_demo_or_blog
  - red_flag_unclear_or_high_risk
```

## License status

```yaml
license_status:
  - open_commercial
  - open_noncommercial
  - research_only
  - api_only
  - proprietary
  - unclear
  - unavailable
```

## Clinical-use status

```yaml
clinical_use_status:
  - not_for_clinical_use
  - research_only
  - clinical_decision_support_review_required
  - validated_clinical_tool
  - unknown
```

For MVP, default should be `research_only` or `not_for_clinical_use` unless evidence says otherwise.

## Commercial-use status

```yaml
commercial_use_status:
  - allowed
  - restricted
  - prohibited
  - unclear
```

## Safety class

```yaml
safety_class:
  - low_embedding_or_classification
  - medium_variant_or_function_prediction
  - high_generative_sequence_design
  - high_pathogen_related
  - unknown
```

## Required model-card fields

```yaml
id: hyena_dna
name: HyenaDNA
aliases: []
object_type: model
model_class: dna_language_model
plain_language_summary: >
  A DNA sequence language model designed for long-context genomic sequence modeling.
best_for:
  - long DNA sequence embeddings
  - representation learning
not_for:
  - cohort-level GWAS association testing
  - direct clinical diagnosis
input_types:
  - fasta_sequence
  - dna_sequence
output_types:
  - embedding
  - likelihood
organism_coverage:
  - human
  - multi_species_if_verified
max_context_bp: null
architecture: null
tokenization: null
parameter_count: null
license:
  code: unknown
  weights: unknown
commercial_use_status: unclear
clinical_use_status: not_for_clinical_use
weights_available: unknown
code_available: unknown
paper_url: null
repo_url: null
hf_url: null
evidence_summary: []
limitations: []
wrong_tool_warning: >
  This is a sequence language model, not a statistical genetics tool.
```

## Wrong-tool warning field

This is a signature product primitive.

Examples:

### Statistical genetics engine warning

```yaml
wrong_tool_warning: >
  This tool is designed for cohort-level genotype-phenotype association testing.
  It does not read raw DNA sequence grammar and should not be used to predict
  promoter activity from a single sequence.
```

### DNA language model warning

```yaml
wrong_tool_warning: >
  This model produces sequence representations or likelihoods. It may require
  fine-tuning or a downstream classifier for your biological task. It is not a
  validated clinical variant-interpretation system.
```

### Sequence-to-function predictor warning

```yaml
wrong_tool_warning: >
  This model predicts specific biological assay outputs from sequence. It is
  not designed for population-level GWAS association analysis.
```

## Use-case mapping object

```yaml
use_case_id: promoter_activity_prediction
user_has:
  - fasta_sequence
  - dna_sequence
user_wants:
  - expression_prediction
  - regulatory_activity_prediction
recommended_classes:
  - sequence_to_function_predictor
secondary_classes:
  - dna_language_model
avoid_classes:
  - statistical_genetics_engine
required_questions:
  - organism
  - sequence_length_bp
  - tissue_or_cell_type
  - zero_shot_or_fine_tuning
plain_language_guidance: >
  You have raw DNA sequence and want functional prediction. Start with
  sequence-to-function regulatory models. DNA language models may be useful if
  you need embeddings or plan to fine-tune on your own labels.
```

## Benchmark-result schema philosophy

A benchmark result is not just a score. It is a claim with context.

Required dimensions:

- who reported it
- what model version
- what dataset version
- what split
- what preprocessing
- what metric
- what evaluation regime
- whether code/weights/data are available
- whether independently reproduced
- caveats

## Dataset schema philosophy

Dataset registry is P0 because leakage cannot be reasoned about without dataset lineage.

Track:

- source
- version
- organism
- modality
- sequence similarity splits
- homology-aware splits
- benchmark usage
- known overlap with pretraining corpora
- licensing
- data access restrictions

## BioImage.IO lessons to reuse

BioImage.IO shows that model ecosystems need:

- resource description files
- machine-readable metadata
- standard input/output descriptors
- example tensors
- validation tools
- uploader identity
- versioning
- links to weights and dependencies
- reproducibility checks

The Atlas should reuse the spirit, not blindly copy every field.

## Explanation fields

Every object should have:

```yaml
plain_language_summary: string
expert_summary: string
best_for: list[string]
not_for: list[string]
common_confusions: list[string]
wrong_tool_warning: string
```

This enables LLMs to answer correctly without inventing explanations.

## Primary/secondary class

Some models span categories. Support:

```yaml
primary_class: dna_language_model
secondary_classes:
  - generative_sequence_model
```

Avoid forcing one label when a model legitimately serves multiple roles.

## Ontology governance

- Ontology changes require versioned proposals.
- Breaking enum changes require migration scripts.
- Community disputes should be handled with issue templates.
- Labs can request reclassification but must provide evidence.
- Each class definition should have examples and counterexamples.
