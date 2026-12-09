"""Builds the intro hero SVG (Figma node 79:333) and writes it into index.html
between <!-- intro:start --> and <!-- intro:end -->.

    .venv/bin/python scripts/build_intro.py

- HAILO is Decovar Alpha, Checkered instance (SKLA 1000), 332.483px, -4% tracking.
- Each glyph's overlapping contours are merged (skia-pathops), so the outline
  that draws before the fill has no grid lines inside the solid squares.
- The word is centred in the 1618x899 frame; guides and nodes move with it.
- Guides run past the frame edges and grow outward from their anchor node.
"""
from pathlib import Path

import pathops
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
FW, FH = 1618, 899                 # Figma frame
SIZE, TRACK = 332.483, -13.2993    # font size, letter-spacing (-4%)
BAND = 25.928                      # guide band width = node size
REACH = 900                        # how far guides run past the frame


def num(v):
    return ("%.1f" % v).rstrip("0").rstrip(".")


# ---- glyphs -----------------------------------------------------------------
font = TTFont(ROOT / "fonts/DecovarAlpha-VF.ttf")
axes = {a.axisTag: 0 for a in font["fvar"].axes}
axes["SKLA"] = 1000
font = instancer.instantiateVariableFont(font, axes)
glyphset, cmap = font.getGlyphSet(), font.getBestCmap()
scale = SIZE / font["head"].unitsPerEm
cap = font["OS/2"].sCapHeight * scale

glyphs, x = [], 0.0
for ch in "HAILO":
    name = cmap[ord(ch)]
    path = pathops.Path()
    glyphset[name].draw(TransformPen(path.getPen(), (scale, 0, 0, -scale, x, 0)))
    path.simplify(fix_winding=True)            # union: drop internal overlaps
    glyphs.append(path)
    x += glyphset[name].width * scale + TRACK

left = min(p.bounds[0] for p in glyphs)
right = max(p.bounds[2] for p in glyphs)
dx = FW / 2 - (left + right) / 2               # centre horizontally
base = FH / 2 + cap / 2                        # centre cap height vertically

# Figma positions: H top-left stem block sits at (373.77, 341.67) for text x 346.76.
# Shift the guide system by the same amount the word moved.
fig_text_x, fig_cap_top = 346.76, 341.67
gx = dx - fig_text_x
gy = (base - cap) - fig_cap_top


def svg_path(path, ox, oy):
    rec = RecordingPen()
    path.draw(rec)
    contours, cur = [], []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ("closePath", "endPath"):
            contours.append(cur)
            cur = []
    out = []
    for c in contours:
        pen = SVGPathPen(None, ntos=num)
        r = RecordingPen()
        r.value = c
        r.replay(TransformPen(pen, (1, 0, 0, 1, ox, oy)))
        out.append(pen.getCommands())
    return out


word_fill, word_line = [], []
for p in glyphs:
    contours = svg_path(p, dx, base)
    word_fill.append('<path d="%s"/>' % "".join(contours))
    word_line.append('<g class="glyph">%s</g>' % "".join('<path d="%s"/>' % c for c in contours))

# ---- guides -----------------------------------------------------------------
X0, X1, Y0, Y1 = -REACH, FW + REACH, -REACH, FH + REACH


def band_v(x, anchor_y):
    x, a = x + gx, anchor_y + gy
    return [f"M{num(xx)} {num(a)}V{num(end)}" for xx in (x, x + BAND) for end in (Y0, Y1)]


def band_h(y, anchor_x):
    y, a = y + gy, anchor_x + gx
    return [f"M{num(a)} {num(yy)}H{num(end)}" for yy in (y, y + BAND) for end in (X0, X1)]


bands = [
    band_h(439.98, 72.35),
    band_v(72.35, 439.98),
    band_v(266.81, 439.98),
    band_h(538.29, 266.81),
    band_h(341.67, 72.35),
    band_v(373.77, 341.67),
    band_v(1269.36, 439.98),
    band_v(1377.4, 439.98),
]

diagonals = []
for cx, cy in [(-282 + 2065.639 / 2, 45.66 + 937.62 / 2), (-282 + 1842.705 / 2, 154.77 + 838.364 / 2)]:
    cx, cy, w, h = cx + gx, cy + gy, 24.491, 4200
    lines = "".join(f'<path d="M{num(xx)} {num(cy - h / 2)}V{num(cy + h / 2)}"/>' for xx in (cx - w / 2, cx + w / 2))
    diagonals.append(f'<g class="diag" transform="rotate(114 {num(cx)} {num(cy)})">{lines}</g>')

nodes = [(72.35, 439.98), (72.35, 341.67), (266.81, 439.98), (1269.37, 439.98),
         (1377.4, 439.98), (266.81, 538.29), (1269.37, 538.29), (1377.4, 538.29)]

svg = f"""<svg class="intro-art" viewBox="0 0 {FW} {FH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g class="intro-guides">{"".join(diagonals)}{"".join('<g class="band">' + "".join(f'<path d="{d}"/>' for d in b) + "</g>" for b in bands)}</g>
      <g class="intro-nodes">{"".join(f'<rect x="{num(x + gx)}" y="{num(y + gy)}" width="{BAND}" height="{BAND}"/>' for x, y in nodes)}</g>
      <g class="intro-word-fill">{"".join(word_fill)}</g>
      <g class="intro-word-line">{"".join(word_line)}</g>
    </svg>"""

index = ROOT / "index.html"
html = index.read_text()
start, end = "<!-- intro:start -->", "<!-- intro:end -->"
i, j = html.index(start) + len(start), html.index(end)
index.write_text(html[:i] + "\n    " + svg + "\n    " + html[j:])
print(f"word centred: dx={dx:.1f}, baseline={base:.1f}; guides shifted by ({gx:.1f}, {gy:.1f})")
