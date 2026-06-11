#!/usr/bin/env python3
"""Inline exports/atlas.json into viewer/app.html -> viewer/modelmap.html.

The output is fully self-contained (atlas data embedded as window.ATLAS), so it
opens by double-click via file:// with no server and no CORS. Never hand-edit
viewer/modelmap.html; edit viewer/app.html (the template) and rebuild.

Run: .venv/bin/python scripts/build_viewer.py
"""
from __future__ import annotations
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "viewer" / "app.html"
ATLAS = ROOT / "exports" / "atlas.json"
OUT = ROOT / "viewer" / "modelmap.html"
MARKER = "/*__ATLAS_JSON__*/"


def main():
    if not ATLAS.exists():
        raise SystemExit("exports/atlas.json missing — run scripts/build_exports.py first")
    atlas = json.loads(ATLAS.read_text())
    tpl = TEMPLATE.read_text()
    if MARKER not in tpl:
        raise SystemExit(f"marker {MARKER} not found in {TEMPLATE}")
    # json.dumps is safe to embed in a <script> as long as we neutralize </
    blob = json.dumps(atlas, ensure_ascii=False).replace("</", "<\\/")
    out = tpl.replace(MARKER, f"window.ATLAS = {blob};")
    OUT.write_text(out)
    kb = OUT.stat().st_size / 1024
    print(f"wrote {OUT.relative_to(ROOT)} ({kb:.0f} KB, self-contained — open by double-click)")


if __name__ == "__main__":
    main()
