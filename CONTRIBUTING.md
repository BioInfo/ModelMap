# Contributing to ModelMap

The single most valuable contribution is a **correction**. ModelMap's whole premise is that
it gets the method class and the license right. If a card is wrong, that is the thing worth
fixing before anything else.

## Report an error

Open a GitHub issue with:

- the card (model, benchmark, or dataset) and the field that's wrong;
- the correct value;
- a **primary source** for it (the paper, the repository `LICENSE`, the model card, the
  official terms page). A primary source is what lets a maintainer promote a field to
  reviewed.

License errors and method-class errors get priority. A false "commercial use allowed" on a
non-commercial tool is the exact failure ModelMap exists to prevent, so flag those first.

## How the data model works

The source of truth is `data/*.yaml`. Never hand-edit `exports/`. Those are generated.

Two kinds of content live in every card, and they are treated differently:

- **Facts** (method class, license, URLs) are sourced and auto-publish.
- **Judgment fields** carry a `field_confidence`. Anything marked `low` renders as
  **unreviewed** everywhere and is never presented as settled. A field is only promoted to
  high confidence when a maintainer has checked it against a primary source.

So a contribution is not "change the value". It's "change the value **and** cite the source
that justifies the confidence." That discipline is the product.

## Proposing a card or a fix

```bash
uv venv .venv && uv pip install --python .venv/bin/python pyyaml jsonschema
# edit data/<kind>/<card>.yaml
.venv/bin/python scripts/validate.py        # must pass: schema + ontology consistency
.venv/bin/python scripts/build_exports.py   # regenerate exports/
```

`scripts/ingest.py` can draft a new card from live sources; it forces every drafted card to
`review_status: draft` and every judgment field to low confidence, on purpose. A draft is a
starting point for review, not a publishable card.

Open a pull request with the YAML change and the source links. Keep the research-use-only
scope: no clinical, regulatory, or biosecurity claims.

## Licensing of contributions

By contributing, you agree your contribution to the **code** is licensed under PolyForm
Noncommercial 1.0.0 (see `LICENSE`), and any contribution to the **atlas data** becomes part
of the proprietary ModelMap compilation (see `DATA-LICENSE.md`). If that doesn't work for
you, open an issue and we'll talk before you invest effort.
