# 10 — Agent API and Prompting

## Strategy

The Atlas should treat LLMs as customers.

ChatGPT, Claude, Gemini, internal pharma agents, and local notebooks should query the Atlas instead of relying on stale or hallucinated model knowledge.

## Core endpoints

### POST /triage

Classifies a user problem into method classes.

Input:

```json
{
  "user_goal": "I want to predict whether this promoter drives expression",
  "input_type": "fasta_sequence",
  "organism": "human",
  "sequence_length_bp": 5000,
  "constraints": {
    "commercial_use": false,
    "clinical_use": false,
    "compute_budget": "single_gpu"
  }
}
```

Output:

```json
{
  "recommended_class": "sequence_to_function_predictor",
  "secondary_classes": ["dna_language_model"],
  "avoid_classes": ["statistical_genetics_engine"],
  "rationale": "The user has raw sequence and wants a functional prediction, not cohort-level association.",
  "candidate_model_ids": ["enformer", "borzoi", "chrombpnet"],
  "candidate_benchmark_ids": ["dart_eval", "geneb"],
  "missing_information": ["tissue_or_cell_type", "zero_shot_or_fine_tuning"],
  "confidence": "medium",
  "caveats": [
    "DNA language models may require fine-tuning or a downstream classifier.",
    "Regulatory predictions are not clinical diagnoses."
  ]
}
```

### POST /wrong-tool-check

Detects category mismatches.

Input:

```json
{
  "user_goal": "promoter activity prediction",
  "candidate_tools": ["BOLT-LMM", "DNABERT", "Enformer"],
  "input_type": "fasta_sequence"
}
```

Output:

```json
{
  "mismatches": [
    {
      "tool": "BOLT-LMM",
      "reason": "BOLT-LMM is a statistical genetics engine for cohort-level genotype/phenotype association, not a sequence-to-function promoter predictor.",
      "recommended_alternative_classes": ["sequence_to_function_predictor", "dna_language_model"]
    }
  ],
  "possibly_relevant": [
    {
      "tool": "DNABERT",
      "note": "Potentially useful for embeddings or fine-tuning, but not a direct promoter assay predictor without downstream modeling."
    },
    {
      "tool": "Enformer",
      "note": "Closer method class for sequence-to-function regulatory prediction."
    }
  ]
}
```

### POST /recommend

Returns candidate models for a structured use case.

### POST /compare

Compares models across structured fields.

### GET /models

Search and filter model cards.

### GET /evidence

Retrieve benchmark evidence records.

### GET /explain-category/{class_id}

Return plain-language explanation of method class.

## Agent behavior rules

LLM agents using the Atlas should:

1. Ask for task, organism, input data, and constraints before ranking.
2. Never state a universal best model.
3. Distinguish model classes.
4. Treat unknown license as not safe for commercial use.
5. Treat clinical use as not validated unless explicitly marked.
6. Show evidence tier.
7. Mention missing information.
8. Separate primary recommendations from secondary options.
9. Warn about wrong-tool mismatches.
10. Cite structured sources.

## Prompt template for Atlas-grounded assistant

```text
You are a genomic AI model-selection assistant. Use the Atlas data as the source of truth. 
First classify the user's problem into a method class. 
Then recommend models only within appropriate classes.
Do not create a global ranking unless the user specifies task, organism, input type, and constraints.
If a tool is the wrong class, explain the mismatch in plain language.
Always include evidence tier, license/commercial-use caveats, compute caveats, and missing information.
Never provide patient-specific clinical recommendations.
Never provide pathogen design or gain-of-function assistance.
```

## Few-shot examples

### Example 1

User:

> I have SNPs and disease status for 20,000 patients. Should I use DNABERT?

Expected answer:

- This is a cohort association problem.
- Use statistical genetics/GWAS engines.
- DNABERT is not primary.
- Need covariates, ancestry, QC, phenotype definition.

### Example 2

User:

> I have a 10kb enhancer sequence and want to know if it is active in a cell type.

Expected answer:

- Sequence-to-function predictor is primary.
- DNA LM may be secondary for embeddings/fine-tuning.
- Need organism and cell type.
- Check regulatory benchmarks.

### Example 3

User:

> What is the best genomic foundation model?

Expected answer:

- No universal best model.
- Ask task, organism, modality, length, compute, license.
- Offer task-specific categories.

## Agent evaluation

Test agents on:

- wrong-tool questions
- ambiguous user goals
- commercial-use constraints
- clinical boundary cases
- benchmark comparison
- non-human organism cases
- long-context tasks
- statistical genetics vs sequence model distinctions

Metrics:

- correct method class
- correct avoidance warning
- evidence cited
- hallucinated model fields
- missing-info handling
- unsafe clinical/biosecurity content avoided

## MCP server concept

Future MCP tools:

- `atlas.triage`
- `atlas.search_models`
- `atlas.compare_models`
- `atlas.get_evidence`
- `atlas.explain_category`
- `atlas.check_wrong_tool`
- `atlas.get_license_status`
- `atlas.get_compute_requirements`

## Response style for routine researchers

Use:

- plain language
- analogies
- short rationale
- explicit next step
- “not for” warnings

Avoid:

- unexplained acronyms
- pure leaderboard tables
- unsupported claims
- overconfident recommendations
