<div align="center">

<img src="assets/modelmap-logo.png" alt="ModelMap" width="660">

### The decision layer for genomic AI models

**Key out your task to the right method class before you rank a single model.**

[![Live demo](https://img.shields.io/badge/demo-modelmap.vercel.app-2563eb?style=flat-square)](https://modelmap.vercel.app)
[![Code: PolyForm Noncommercial](https://img.shields.io/badge/code-PolyForm%20Noncommercial-0d9488?style=flat-square)](LICENSE)
[![Atlas: proprietary compilation](https://img.shields.io/badge/atlas-proprietary%20compilation-db2777?style=flat-square)](DATA-LICENSE.md)
![Research-use only](https://img.shields.io/badge/research--use-only-ea580c?style=flat-square)

</div>

---

Most genomic-AI tooling starts with a leaderboard. A wet-lab researcher rarely needs one. They need to know which *class* of computational problem they have, which *class* of tool solves it, and which tools to avoid because they answer a different question entirely. ModelMap is that translation layer.

Its signature move is **wrong-tool detection**: catching the category error before it costs a month. Ask *"BOLT-LMM or DNABERT-2 for my GWAS?"* and most catalogs hand you a comparison table. ModelMap tells you a DNA language model and a statistical-genetics engine are not the same class of object, flags DNABERT-2 as the wrong tool for that task, and points you at the class that actually fits.

```
$ triage.py wrongtool --want gwas_association --tools "DNABERT-2,REGENIE"
✕ wrong tool: DNABERT-2
  what you reached for → DNA language model (learns sequence representations)
  what this task needs → statistical genetics engine (tests variant–trait association)
  good fit: REGENIE
```

<div align="center">
<img src="assets/modelmap-screenshot.png" alt="ModelMap keying out a GWAS task: routes to a statistical-genetics engine and flags DNABERT-2 as the wrong class" width="900">
<br><sub>Keying out a GWAS: ModelMap routes to a statistical-genetics engine and flags DNABERT-2 as the wrong class for the task.</sub>
</div>

## What it answers

- What class of computational problem am I solving?
- What class of model or tool do I need for it?
- Which tools are credible for my organism, modality, task, and license constraint?
- Which tools should I avoid because they solve a different class of problem?
- What evidence and license sit behind each one?

## Three ways to use it

1. **Key out my task**: a have / want wizard that runs the deterministic engine in your browser and returns a method class, candidate tools, and a wrong-tool check. No account, no key.
2. **Ask in plain English**: free text gets parsed into the same controlled vocabulary, the deterministic engine decides the class, and a model rephrases the verdict. The model never picks the class. This mode is **bring-your-own-key** (below).
3. **Browse the class map**: the whole atlas laid open by method class, with each card's summary, wrong-tool warning, license, and sources.

## Bring your own model

The "Ask" mode runs on **your** OpenRouter account, not ours. Click *Connect OpenRouter*, authorize through a standard PKCE OAuth flow, and pick any model you want. Your key is stored only in your browser and calls OpenRouter directly. ModelMap never sees it, never proxies it, and runs no shared key. The public app holds no spend surface, and you choose the model and pay for your own usage.

## How it stays honest

ModelMap is hybrid by design. The deterministic rule engine is the auditable half: it cannot hallucinate a class, a license, or a capability. The LLM layer only parses free text into the controlled vocabulary and rephrases the engine's verdict.

Every card carries a `field_confidence`. Facts auto-publish; any judgment field marked low confidence renders as **unreviewed** in every output and is never presented as settled. License status is verified against a primary source before a card is promoted, so a non-commercial tool never renders as commercially `allowed`.

This is a **dated snapshot of curated public information, not a live service or a warranty.** Licenses and model terms change. Verify against the primary source before relying on a field for a real decision.

## Run it locally

The engine and atlas:

```bash
uv venv .venv && uv pip install --python .venv/bin/python pyyaml jsonschema
.venv/bin/python scripts/triage.py --demo      # triage + wrong-tool on canonical cases
.venv/bin/python scripts/validate.py           # validate all cards + ontology
.venv/bin/python scripts/build_exports.py      # regenerate exports/atlas.json
```

The web app:

```bash
cd web && npm install && npm run dev           # http://localhost:3418
```

## Repository layout

```text
data/          source of truth (YAML): ontology, model/benchmark/dataset cards
scripts/       triage engine, validator, exporters, ingestion loop
web/           the wizard-first app (Next.js)
exports/       generated atlas.json (the agent/notebook pack)
docs/          product thesis, schema, roadmap, risk premortem
```

## License

ModelMap is **source-available, free for noncommercial use**. Not OSI open-source, because the license restricts commercial use to keep a commercial route open.

- **Code** (engine, scripts, schemas, web app): [PolyForm Noncommercial 1.0.0](LICENSE). Free for any noncommercial use. Commercial use needs a separate license.
- **Atlas data** (the curated cards and ontology under `data/` and `exports/`): proprietary compilation, all rights reserved. The underlying facts are public and sourced; the curation, classification, and written analysis are not. See [`DATA-LICENSE.md`](DATA-LICENSE.md).

Commercial licensing (enterprise API, private registries, internal commercial use) is available separately. Contact the maintainer.

## Contributing

Corrections to a card's facts or license are the most welcome contribution there is. See [`CONTRIBUTING.md`](CONTRIBUTING.md). Research-use only, not clinical, regulatory, or biosecurity guidance.
