# Contributing to ModelMap

The most useful thing you can send is a **correction** to a card.

## Report an error

Open a GitHub issue with:

- the card (model, benchmark, or dataset) and the field that's wrong;
- the correct value;
- a **primary source** for it (the paper, the repository `LICENSE`, the model card, the
  official terms page). A primary source is what lets a maintainer promote a field to
  reviewed.

License and method-class errors get fixed first.

## How the data model works

The source of truth is `data/*.yaml`. Never hand-edit `exports/`. Those are generated.

Two kinds of content live in every card, and they are treated differently:

- **Facts** (method class, license, URLs) have a source and are published as they are.
- **Judgment fields** carry a `field_confidence`. Anything marked `low` renders as
  **unreviewed** everywhere and is never presented as settled. A field is only promoted to
  high confidence when a maintainer has checked it against a primary source.

So when you change a value, cite the source for it too.

## Proposing a card or a fix

```bash
uv venv .venv && uv pip install --python .venv/bin/python pyyaml jsonschema
# edit data/<kind>/<card>.yaml
.venv/bin/python scripts/validate.py        # must pass: schema + ontology consistency
.venv/bin/python scripts/build_exports.py   # regenerate exports/
```

`scripts/ingest.py` can draft a new card from live sources; it forces every drafted card to
`review_status: draft` and every judgment field to low confidence. Someone has to review it
before it is published.

Open a pull request with the YAML change and the source links. Keep the research-use-only
scope: no clinical, regulatory, or biosecurity claims.

## Licensing of contributions

By contributing, you agree your contribution to the **code** is licensed under PolyForm
Noncommercial 1.0.0 (see `LICENSE`), and any contribution to the **atlas data** becomes part
of the proprietary ModelMap compilation (see `DATA-LICENSE.md`). If that doesn't work for
you, open an issue and we'll talk before you invest effort.
