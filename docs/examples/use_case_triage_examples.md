# Use-Case Triage Examples

## Example 1: Promoter sequence

User:

> I have a 5kb human promoter sequence and want to know if it drives expression.

Atlas triage:

- Primary class: sequence-to-function predictor
- Secondary class: DNA language model for embeddings/fine-tuning
- Avoid: statistical genetics engine
- Ask: tissue/cell type, zero-shot vs fine-tuning, commercial-use needs

## Example 2: GWAS

User:

> I have genotypes and case/control disease status for 50,000 people.

Atlas triage:

- Primary class: statistical genetics engine
- Avoid: DNA language model as primary method
- Ask: phenotype definition, ancestry, covariates, relatedness, QC, imputation format

## Example 3: Plant regulatory sequence

User:

> I have 2,000 plant enhancer candidates and 200 labels.

Atlas triage:

- Primary class: sequence-to-function predictor or DNA language model fine-tuning
- Ask: plant species, sequence length, assay type, label quality
- Warn: human/mammalian-only models may not transfer well

## Example 4: Model comparison

User:

> What is the best genomic foundation model?

Atlas triage:

- No universal best model.
- Ask: task, organism, modality, input length, zero-shot/fine-tuning, compute, license.
- Offer task-specific benchmark filters.

## Example 5: Commercial drug discovery

User:

> Which models can I use commercially?

Atlas triage:

- Filter by commercial-use status.
- Treat unclear licenses as restricted until verified.
- Distinguish code license, weight license, data license, and API terms.
