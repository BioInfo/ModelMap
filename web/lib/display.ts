// Display helpers: humanize controlled-vocab tokens and assign each method class a
// stable, saturated categorical color. The class-color scale IS the visual identity —
// one hue per computational object, used as bold section tabs and floods the way a
// printed taxonomic key color-codes its sections. Not one brand accent.

export function humanize(token: string): string {
  const fixed: Record<string, string> = {
    fasta_sequence: "a FASTA sequence",
    dna_sequence: "a raw DNA sequence",
    genomic_interval: "a genomic interval (coordinates)",
    vcf_variants: "variants (VCF)",
    genotype_matrix: "a genotype matrix",
    phenotype_table: "a phenotype table",
    covariate_table: "a covariate table",
    single_cell_matrix: "a single-cell matrix",
    expression_matrix: "an expression matrix",
    protein_sequence: "a protein sequence",
    paper_or_model_name: "a paper or model name",
    model_checkpoint: "a model checkpoint",
    benchmark_dataset: "a benchmark dataset",
    expression_prediction: "expression / activity prediction",
    regulatory_activity_prediction: "regulatory activity prediction",
    variant_effect_score: "variant-effect scores",
    regulatory_impact: "regulatory impact of variants",
    gwas_association: "GWAS associations",
    heritability_estimation: "heritability estimates",
    genotype_phenotype_association: "genotype/phenotype associations",
    cell_type_annotation: "cell-type annotations",
    perturbation_prediction: "perturbation predictions",
    embedding: "sequence embeddings",
    fine_tune_backbone: "a fine-tuning backbone",
    compare_models: "a model comparison",
    choose_benchmark: "a benchmark to evaluate models",
  };
  if (fixed[token]) return fixed[token];
  return token.replace(/_/g, " ");
}

// One saturated color per method class — a categorical scientific scale (think a
// pathway diagram or phylogenetic chart), tuned to read as bold solid tabs on a paper base.
export const CLASS_COLOR: Record<string, string> = {
  dna_language_model: "#2563eb", // blue
  sequence_to_function_predictor: "#0d9488", // teal
  variant_effect_predictor: "#ea580c", // orange
  statistical_genetics_engine: "#7c3aed", // violet
  single_cell_foundation_model: "#db2777", // magenta
  generative_sequence_model: "#dc2626", // red (carries the safety surface)
  protein_language_model: "#0891b2", // cyan
  benchmark_suite: "#475569", // slate
  dataset_resource: "#a16207", // ochre
};
export const classColor = (cid: string): string => CLASS_COLOR[cid] || "#475569";
