"""Rebuilds public/fonts/ from Fredoka's variable font. Only needed if the font changes.

    pip install fonttools brotli skia-pathops
    python scripts/make-outline-fonts.py fredoka.woff2

fredoka-outline: the capitals with their overlapping pieces merged, so a stroke
shows no joins. fredoka-halo: the same capitals grown by .2em, for the white
sticker edge behind the landing page's nav words; browsers draw a stroke that
thick with specks and spikes.
"""
import sys
from pathlib import Path

import pathops
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib import instancer

GROW = 200  # units each side, 1000 to the em
OUT = Path(__file__).parent.parent / 'public' / 'fonts'

font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 700})
options = subset.Options(layout_features=['kern'], name_IDs=[0, 13, 14])
subsetter = subset.Subsetter(options)
subsetter.populate(text='ABCDEFGHIJKLMNOPQRSTUVWXYZ ')
subsetter.subset(font)
removeOverlaps(font)
font.flavor = 'woff2'
font.save(OUT / 'fredoka-outline.woff2')

glyphs = font.getGlyphSet()
for name in font.getGlyphOrder():
    shape = pathops.Path()
    glyphs[name].draw(shape.getPen(glyphSet=glyphs))
    if not list(shape.segments):
        continue
    edge = pathops.Path(shape)
    edge.stroke(2 * GROW, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    edge.convertConicsToQuads()
    grown = pathops.op(shape, edge, pathops.PathOp.UNION)
    # The outermost shape only: whatever is left of the hole in an O is a speck.
    whole = pathops.Path()
    max(grown.contours, key=lambda c: abs(c.area)).draw(whole.getPen())
    pen = TTGlyphPen(None)
    whole.draw(pen)
    glyph = pen.glyph()
    glyph.recalcBounds(font['glyf'])
    font['glyf'][name] = glyph
    font['hmtx'][name] = (font['hmtx'][name][0], glyph.xMin)
font.save(OUT / 'fredoka-halo.woff2')
