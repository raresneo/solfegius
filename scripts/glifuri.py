#!/usr/bin/env python3
"""Semnele de partitură: scoate contururile necesare din fontul Bravura (Steinberg, SIL OFL 1.1)
și le scrie ca trasee SVG în src/lib/glyphs.ts, împreună cu dimensiunile și ancorele din metadatele SMuFL.
Aplicația nu încarcă niciun font la rulare. Vezi docs/LICENTE.md.
Rulare: python3 scripts/glifuri.py   (are nevoie de fonttools)"""
import json, os, sys, urllib.error, urllib.request
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

BASE = "https://raw.githubusercontent.com/steinbergmedia/bravura/master/redist/"
GLYPHS = {
    "gClef": 0xE050, "fClef": 0xE062,
    **{f"timeSig{i}": 0xE080 + i for i in range(10)},
    "noteheadWhole": 0xE0A2, "noteheadHalf": 0xE0A3, "noteheadBlack": 0xE0A4,
    "augmentationDot": 0xE1E7,
    "flag8thUp": 0xE240, "flag8thDown": 0xE241, "flag16thUp": 0xE242, "flag16thDown": 0xE243,
    "accidentalFlat": 0xE260, "accidentalNatural": 0xE261, "accidentalSharp": 0xE262,
    "accidentalDoubleSharp": 0xE263, "accidentalDoubleFlat": 0xE264,
    "restWhole": 0xE4E3, "restHalf": 0xE4E4, "restQuarter": 0xE4E5, "rest8th": 0xE4E6, "rest16th": 0xE4E7,
}

def fetch(names, env):
    """Calea din variabila de mediu, altfel descarcă primul nume care există (metadatele și-au schimbat numele între versiuni)."""
    path = os.environ.get(env)
    if path:
        return path
    err = None
    for name in names:
        path = os.path.join(os.environ.get("TMPDIR", "/tmp"), os.path.basename(name))
        if os.path.exists(path):
            return path
        try:
            urllib.request.urlretrieve(BASE + name, path)
            return path
        except urllib.error.HTTPError as e:
            err = e
    sys.exit(f"nu pot descărca {names}: {err}")

def num(v):
    r = round(float(v), 3)
    return str(int(r)) if r == int(r) else str(r)

def main(out="src/lib/glyphs.ts"):
    font = TTFont(fetch(["otf/Bravura.otf"], "BRAVURA_OTF"))
    meta = json.load(open(fetch(["Bravura.json", "bravura_metadata.json"], "BRAVURA_META"), encoding="utf-8"))
    cmap, gs, upm = font.getBestCmap(), font.getGlyphSet(), font["head"].unitsPerEm
    boxes, anchors, eng = meta.get("glyphBBoxes", {}), meta.get("glyphsWithAnchors", {}), meta.get("engravingDefaults", {})
    rows = []
    for name, cp in GLYPHS.items():
        if cp not in cmap:
            sys.exit(f"lipsește semnul {name} (U+{cp:04X})")
        g = gs[cmap[cp]]
        pen = SVGPathPen(gs, ntos=num)
        g.draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))  # y în jos, ca în SVG
        d = pen.getCommands()
        if not d:
            sys.exit(f"semn gol: {name}")
        b = boxes.get(name)
        if not b:
            sys.exit(f"fără dimensiuni: {name}")
        box = [b["bBoxSW"][0], b["bBoxSW"][1], b["bBoxNE"][0], b["bBoxNE"][1]]
        a = {k: v for k, v in anchors.get(name, {}).items() if k.startswith("stem")}
        row = f'  {name}: {{ d: "{d}", w: {num(g.width / upm * 4)}, box: [{", ".join(num(x) for x in box)}]'
        if a:
            row += ", a: { " + ", ".join(f"{k}: [{num(v[0])}, {num(v[1])}]" for k, v in sorted(a.items())) + " }"
        rows.append(row + " },")
    keys = ["staffLineThickness", "stemThickness", "beamThickness", "legerLineThickness", "legerLineExtension", "thinBarlineThickness", "thickBarlineThickness"]
    missing = [k for k in keys if k not in eng]
    if missing:
        sys.exit("lipsesc din metadate: " + ", ".join(missing))
    text = (
        "// GENERAT de scripts/glifuri.py. Nu edita de mână.\n"
        f"// Contururi derivate din fontul Bravura {meta.get('fontVersion', '')} © Steinberg Media Technologies GmbH,\n"
        "// sub SIL Open Font License 1.1 (docs/LICENTE.md). Rămân sub aceeași licență.\n"
        "// Unități: traseele sunt în unitățile fontului, cu y în jos; w, box și a sunt în spații de portativ, cu y în sus.\n\n"
        "export interface Glyph {\n  /** traseu SVG, originea pe linia de bază a semnului */\n  d: string;\n  /** lățimea de avans */\n  w: number;\n"
        "  /** [stânga, jos, dreapta, sus] */\n  box: [number, number, number, number];\n  /** unde se prinde codița */\n  a?: Record<string, [number, number]>;\n}\n\n"
        f"/** Unități de font într-un spațiu de portativ. */\nexport const UNITS_PER_SPACE = {num(upm / 4)};\n\n"
        "/** Grosimi de gravură, în spații de portativ. */\nexport const ENGRAVING = {\n"
        + "".join(f"  {k}: {num(eng[k])},\n" for k in keys)
        + "} as const;\n\n"
        "export const GLYPHS = {\n" + "\n".join(rows) + "\n} satisfies Record<string, Glyph>;\n\n"
        "export type GlyphName = keyof typeof GLYPHS;\n"
    )
    open(out, "w", encoding="utf-8").write(text)
    print(f"{out}: {len(rows)} semne, {len(text)} caractere")

if __name__ == "__main__":
    main(*sys.argv[1:])
