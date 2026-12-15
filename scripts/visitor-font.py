# /// script
# dependencies = ["fonttools==4.69.1", "brotli==1.2.1"]
# ///
"""Rebuild the original display face with `uv run scripts/visitor-font.py`.

Each # is one pixel. Capitals and tabular figures are nine pixels tall.
Lowercase starts two pixels lower unless it has an ascender.
"""

import re
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROWS = {
    "T": "####### ####### ..###.. ..###.. ..###.. ..###.. ..###.. ..###.. ..###..",
    "V": "##...## ##...## ##...## ##...## ##...## .##.##. .##.##. ..###.. ...#...",
    "I": "#### #### .##. .##. .##. .##. .##. #### ####",
    "S": ".#####. ####### ##...## ###.... .#####. ....### ##...## ####### .#####.",
    "O": ".#####. ####### ##...## ##...## ##...## ##...## ##...## ####### .#####.",
    "R": "######. ####### ##...## ##...## ######. #####.. ##.###. ##..### ##...##",
    "a": ".####. ....## .##### ##..## ##..## ##.### .##.##",
    "b": "##.... ##.... ##.##. ###### ###.## ##..## ##..## ###### #####.",
    "e": ".####. ###### ##..## ###### ##.... #####. .####.",
    "f": "..### .#### .##.. ####. ####. .##.. .##.. .##.. .##..",
    "g": ".##.## ###### ##..## ##..## ##..## .##### ....## #####. .###..",
    "h": "##.... ##.... ##.##. ###### ###.## ##..## ##..## ##..## ##..##",
    "i": "## .. ## ## ## ## ## ## ##",
    "k": "##.... ##.... ##..## ##.##. ####.. ####.. #####. ##.### ##..##",
    "m": "###.###. ######## ##.##.## ##.##.## ##.##.## ##.##.## ##.##.##",
    "n": "##.##. ###### ###.## ##..## ##..## ##..## ##..##",
    "o": ".####. ###### ##..## ##..## ##..## ###### .####.",
    "r": "##.## ##### ###.. ##... ##... ##... ##...",
    "s": ".##### #####. ##.... .####. ....## .##### #####.",
    "t": ".##.. .##.. ##### ##### .##.. .##.. .##.. .#### ..###",
    "v": "##..## ##..## ##..## ##..## ##..## .####. ..##..",
    "w": "##....## ##....## ##.##.## ##.##.## ##.##.## ######## .##..##.",
    "y": "##..## ##..## ##..## ##..## ###### .##### ....## #####. .###..",
    "!": "### ### ### ### ### .#. ... ### ###",
    "+": "....... ..###.. ..###.. ####### ####### ..###.. ..###.. ....... .......",
    ",": ".. .. .. .. .. .. .. ## ## .# #.",
    "0": ".#####. ####### ##...## ##...## ##...## ##...## ##...## ####### .#####.",
    "1": "...##.. ..###.. .####.. ..###.. ..###.. ..###.. ..###.. ####### #######",
    "2": ".#####. ####### ##...## .....## ...###. .####.. ###.... ####### #######",
    "3": "######. ####### .....## ....### ..####. ....### .....## ####### ######.",
    "4": "....##. ...###. ..####. .##.##. ##..##. ####### ####### ....##. ....##.",
    "5": "####### ####### ##..... ######. ####### .....## ##...## ####### .#####.",
    "6": "..####. .####.. ##..... ######. ####### ##...## ##...## ####### .#####.",
    "7": "####### ####### ##...## ....##. ...###. ...##.. ..###.. ..##... ..##...",
    "8": ".#####. ####### ##...## ##...## .#####. ##...## ##...## ####### .#####.",
    "9": ".#####. ####### ##...## ##...## ####### .###### .....## ..####. .####..",
}


def glyph(rows, top):
    pen = TTGlyphPen(None)
    for y, row in enumerate(rows):
        for run in re.finditer("#+", row):
            left, right = (50 + x * 100 for x in run.span())
            high = (top - y) * 100
            pen.moveTo((left, high))
            pen.lineTo((right, high))
            pen.lineTo((right, high - 100))
            pen.lineTo((left, high - 100))
            pen.closePath()
    return pen.glyph()


def build():
    face = FontBuilder(1200, isTTF=True)
    mapping = {ord(char): f"uni{ord(char):04X}" for char in ROWS}
    mapping[32] = "space"
    shapes = {".notdef": glyph([], 0), "space": glyph([], 0)}
    metrics = {".notdef": (800, 0), "space": (400, 0)}
    for char, grid in ROWS.items():
        name = mapping[ord(char)]
        rows = grid.split()
        width = len(rows[0])
        assert all(len(row) == width for row in rows), char
        shapes[name] = glyph(rows, 7 if char in "aegmnorsvwy" else 9)
        metrics[name] = ((width + 1) * 100, 50)

    face.setupGlyphOrder(list(shapes))
    face.setupCharacterMap(mapping)
    face.setupGlyf(shapes)
    face.setupHorizontalMetrics(metrics)
    face.setupHorizontalHeader(ascent=1050, descent=-150)
    face.setupNameTable({"familyName": "Visitor", "styleName": "Regular",
                         "fullName": "Visitor Regular", "psName": "Visitor-Regular"})
    face.setupOS2(sTypoAscender=1050, sTypoDescender=-150, usWinAscent=1050,
                  usWinDescent=200, sxHeight=700, sCapHeight=900)
    face.setupPost()
    face.font.flavor = "woff2"
    # Keep rebuilds byte-for-byte reproducible.
    face.font["head"].created = face.font["head"].modified = 3880051200
    face.save(Path(__file__).resolve().parents[1] / "src/lib/assets/fonts/visitor.woff2")


if __name__ == "__main__":
    build()
