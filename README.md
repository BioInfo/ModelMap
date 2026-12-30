<div align="center">

<img src="assets/modelmap-logo.png" alt="ModelMap" width="660">

### Find the right kind of genomic AI model

For researchers who have genomic data and want to know which kind of tool fits the job.

[![Live demo](https://img.shields.io/badge/demo-modelmap.vercel.app-2563eb?style=flat-square)](https://modelmap.vercel.app)
[![Code: PolyForm Noncommercial](https://img.shields.io/badge/code-PolyForm%20Noncommercial-0d9488?style=flat-square)](LICENSE)
[![Atlas: proprietary compilation](https://img.shields.io/badge/atlas-proprietary%20compilation-db2777?style=flat-square)](DATA-LICENSE.md)
![Research-use only](https://img.shields.io/badge/research--use-only-ea580c?style=flat-square)

</div>

---

Say what data you have and what you want to get from it. ModelMap tells you which class of method you need, lists tools in that class, and warns you when a tool answers a different question.

Take *"BOLT-LMM or DNABERT-2 for my GWAS?"*. The two aren't the same kind of tool. BOLT-LMM is a statistical genetics engine, which tests variants against a trait. DNABERT-2 is a DNA language model, which turns sequence into numbers. ModelMap flags DNABERT-2 as the wrong tool for a GWAS and points you to the right class.

You can use it at [modelmap.vercel.app](https://modelmap.vercel.app), or from the command line:

```
$ .venv/bin/python scripts/triage.py wrongtool --want gwas_association --tools "DNABERT-2,REGENIE"
```

It prints JSON. Shortened:

```json
{
  "good_fit": [
    { "tool": "REGENIE", "tool_class": "statistical_genetics_engine" }
  ],
  "mismatches": [
    { "tool": "DNABERT-2", "tool_class": "dna_language_model",
      "recommended_alternative_classes": ["statistical_genetics_engine"] }
  ]
}
```

<div align="center">
<img src="assets/modelmap-screenshot.png" alt="ModelMap result for a GWAS: use a statistical genetics engine, and DNABERT-2 is the wrong tool" width="900">
</div>

## What it answers

- What class of computational problem am I solving?
- What class of model or tool do I need for it?
- Which tools are credible for my organism, modality, task, and license constraint?
- Which tools should I avoid because they solve a different class of problem?
- What evidence and license sit behind each one?

## Three ways to use it

1. **Find a model**: pick what you have and what you want. You get a method class, tools to try, and a warning about wrong ones. It runs in your browser and needs no account.
2. **Ask a question**: type it in your own words. A language model reads the question and words the answer, and fixed rules pick the class. You need an OpenRouter account (see below).
3. **Browse models**: every card by method class, with its summary, wrong-tool warning, license and sources.

## Asking a question

"Ask a question" runs on **your** OpenRouter account. Click *Connect OpenRouter*, sign in there, and pick any model. You pay OpenRouter for what you use. Your key stays in your browser, which calls OpenRouter directly, so ModelMap never sees it.

## Where the answers come from

The class, license and capabilities come from written rules and the cards in `data/`. The language model never decides them.

Each card has a `field_confidence`. A judgment marked low shows as **unreviewed** everywhere. License status is checked against a primary source before a card is promoted.

This is a **dated snapshot of public information, not a live service or a warranty.** Licenses and model terms change. Check the primary source before you rely on a field for a real decision.

## Run it locally

The engine and atlas:

```bash
uv venv .venv && uv pip install --python .venv/bin/python pyyaml jsonschema
.venv/bin/python scripts/triage.py --demo      # a few worked examples
.venv/bin/python scripts/validate.py           # check all cards and the ontology
.venv/bin/python scripts/build_exports.py      # regenerate exports/atlas.json
```

The web app:

```bash
cd web && npm install && npm run dev           # opens on http://localhost:3418
```

## Repository layout

```text
data/          source of truth (YAML): ontology, model/benchmark/dataset cards
scripts/       the rule engine, the validator, and the export and import scripts
web/           the web app (Next.js)
exports/       generated files, for notebooks and agents
docs/          early planning notes and the schemas
```

## License

ModelMap is **source-available, free for noncommercial use**. Not OSI open-source, because the license restricts commercial use to keep a commercial route open.

- **Code** (engine, scripts, schemas, web app): [PolyForm Noncommercial 1.0.0](LICENSE). Free for any noncommercial use. Commercial use needs a separate license.
- **Atlas data** (the curated cards and ontology under `data/` and `exports/`): proprietary compilation, all rights reserved. The underlying facts are public and sourced; the curation, classification, and written analysis are not. See [`DATA-LICENSE.md`](DATA-LICENSE.md).

Commercial licensing (enterprise API, private registries, internal commercial use) is available separately. Contact the maintainer.

## Contributing

If a card's facts or license are wrong, please say so. See [`CONTRIBUTING.md`](CONTRIBUTING.md). Research-use only, not clinical, regulatory, or biosecurity guidance.
