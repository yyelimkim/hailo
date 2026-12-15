"""Builds the intro hero SVG (Figma node 79:333) and writes it into index.html
between <!-- intro:start --> and <!-- intro:end -->.

    .venv/bin/python scripts/build_intro.py

- HAILO draws as the Checkered wordmark (shapes from the Figma export), then fades to
  Decovar Default (solid); the cursor x-ray shows the Checkered version in light grey.
- Each glyph's overlapping contours are merged (skia-pathops), so the outline
  that draws before the fill has no grid lines inside the solid squares.
- The word sits bottom-left (frame pinned to the bottom-left corner); guides and nodes move with it.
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
DY = 40                            # word composition sits this many units lower in the hero
SIZE, TRACK = 332.483, -13.2993    # font size, letter-spacing (-4%)
BAND = 25.928                      # guide band width = node size
REACH = 900                        # how far guides run past the frame
K = 0.85                            # overall size of the composition (1 = Figma size)
CENTER = True                      # True: centre the word; False: use LEFT/BOTTOM
LEFT, BOTTOM = 150, 150             # word position: left edge / baseline gap, frame units (frame pinned bottom-left)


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

glyphs, raw, x = [], [], 0.0
for ch in "HAILO":
    name = cmap[ord(ch)]
    path = pathops.Path()
    glyphset[name].draw(TransformPen(path.getPen(), (scale, 0, 0, -scale, x, 0)))
    raw.append(pathops.Path(path))             # unmerged: keeps the construction grid (x-ray)
    path.simplify(fix_winding=True)            # union: drop internal overlaps
    glyphs.append(path)
    x += glyphset[name].width * scale + TRACK

# The font file's Checkered hairlines are heavier than Figma's, so the letter
# shapes come from the Figma-exported wordmark (assets/logo-hailo.svg, node
# 103:1294): same contours, thin hairlines. Fit its H cap height to the font's.
import re
from fontTools.svgLib.path import parse_path

logo_src = (ROOT / "assets/logo-hailo.svg").read_text()
logo = []
for d in re.findall(r' d="([^"]+)"', logo_src):
    p = pathops.Path()
    parse_path(d, p.getPen())
    logo.append(p)
logo.sort(key=lambda p: p.bounds[0])                      # H, A, I, L, O
h_top, h_bottom = logo[0].bounds[1], logo[0].bounds[3]
S = cap / (h_bottom - h_top)
x0 = glyphs[0].bounds[0]
glyphs, raw = [], []
for p in logo:
    t = pathops.Path()
    p.draw(TransformPen(t.getPen(), (S, 0, 0, S, x0, -cap - h_top * S)))
    raw.append(pathops.Path(t))
    t.simplify(fix_winding=True)
    glyphs.append(t)

# Solid version: Decovar Default (SKLA 0), each letter centred on its checkered twin.
plain = instancer.instantiateVariableFont(TTFont(ROOT / "fonts/DecovarAlpha-VF.ttf"),
                                          {k: 0 for k in axes})
pset, pmap = plain.getGlyphSet(), plain.getBestCmap()
solid = []
for ch, twin in zip("HAILO", glyphs):
    g = pathops.Path()
    pset[pmap[ord(ch)]].draw(TransformPen(g.getPen(), (scale, 0, 0, -scale, 0, 0)))
    g.simplify(fix_winding=True)
    shift = (twin.bounds[0] + twin.bounds[2]) / 2 - (g.bounds[0] + g.bounds[2]) / 2
    t = pathops.Path()
    g.draw(TransformPen(t.getPen(), (1, 0, 0, 1, shift, 0)))
    solid.append(t)

left = min(p.bounds[0] for p in glyphs)
right = max(p.bounds[2] for p in glyphs)
# After the K scale (about the frame centre), the word's left edge sits at LEFT
# and its baseline BOTTOM above the frame's bottom edge.
if CENTER:
    dx = FW / 2 - (left + right) / 2
    base = FH / 2 + cap / 2
else:
    dx = (LEFT - (1 - K) * FW / 2) / K - left
    base = (FH - BOTTOM - (1 - K) * FH / 2) / K
ALIGN = "xMidYMid" if CENTER else "xMinYMax"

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
# X-ray pieces: checkered blocks only (raw contours thicker than a hairline).
def split(path):
    rec = RecordingPen()
    path.draw(rec)
    out, cur = [], []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ("closePath", "endPath"):
            out.append(cur)
            cur = []
    return out

# Hairline strips → centre lines, so the x-ray draws them at guide-line width.
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.areaPen import AreaPen
from fontTools.pens.perimeterPen import PerimeterPen


def flatten(c, steps=10):
    pts, cur = [], None
    for op, args in c:
        if op == "moveTo":
            cur = args[0]; pts.append(cur)
        elif op == "lineTo":
            cur = args[0]; pts.append(cur)
        elif op == "curveTo":
            p0, (p1, p2, p3) = cur, args
            for i in range(1, steps + 1):
                t = i / steps; u = 1 - t
                pts.append((u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0],
                            u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]))
            cur = p3
        elif op == "qCurveTo":
            for q1, q2 in decomposeQuadraticSegment(args):
                p0 = cur
                for i in range(1, steps + 1):
                    t = i / steps; u = 1 - t
                    pts.append((u*u*p0[0] + 2*u*t*q1[0] + t*t*q2[0], u*u*p0[1] + 2*u*t*q1[1] + t*t*q2[1]))
                cur = q2
    if len(pts) > 1 and abs(pts[0][0] - pts[-1][0]) < 1e-6 and abs(pts[0][1] - pts[-1][1]) < 1e-6:
        pts.pop()
    return pts


def resample(line, n):
    import math
    d = [0.0]
    for i in range(1, len(line)):
        d.append(d[-1] + math.dist(line[i - 1], line[i]))
    out, j = [], 0
    for k in range(n):
        t = d[-1] * k / (n - 1)
        while j < len(d) - 2 and d[j + 1] < t:
            j += 1
        seg = (d[j + 1] - d[j]) or 1
        f = (t - d[j]) / seg
        out.append((line[j][0] + (line[j + 1][0] - line[j][0]) * f, line[j][1] + (line[j + 1][1] - line[j][1]) * f))
    return out


def midline(c):
    import math
    pts = flatten(c)
    n = len(pts)
    edges = sorted(range(n), key=lambda i: math.dist(pts[i], pts[(i + 1) % n]))[:2]
    a, b = sorted(edges)
    side1 = pts[a + 1:b + 1]
    side2 = (pts[b + 1:] + pts[:a + 1])[::-1]
    if len(side1) < 2 or len(side2) < 2:
        return None
    m = max(len(side1), len(side2), 2) * 2
    s1, s2 = resample(side1, m), resample(side2, m)
    return [((x1 + x2) / 2, (y1 + y2) / 2) for (x1, y1), (x2, y2) in zip(s1, s2)]


def thickness(c):
    ap, pp = AreaPen(), PerimeterPen()
    r = RecordingPen(); r.value = c
    r.replay(ap); r.replay(pp)
    return 2 * abs(ap.value) / max(pp.value, 1e-6)


xray_lines = []
for p in raw:
    for c in split(p):
        if thickness(c) < 3:
            ml = midline(c)
            if ml:
                xray_lines.append("M" + "L".join(f"{num(x + dx)} {num(y + base)}" for x, y in ml))
xray_lines = "".join(f'<path d="{d}"/>' for d in xray_lines)

blocks = []
for p in raw:
    b = pathops.Path()
    pen = b.getPen()
    for c in split(p):
        if thickness(c) >= 3:                                   # not a hairline strip
            r = RecordingPen()
            r.value = c
            r.replay(pen)
    b.simplify(fix_winding=True)
    blocks.append(b)
# X-ray outline: the solid letters minus their sliver contours (stray lines in the A).
def drop_slivers(path):
    out = pathops.Path()
    pen = out.getPen()
    for c in split(path):
        if thickness(c) >= 3:
            r = RecordingPen(); r.value = c; r.replay(pen)
    return out
xray_outline = "".join('<path d="%s"/>' % "".join(svg_path(drop_slivers(p), dx, base)) for p in solid)

xray_blocks = "".join('<path d="%s"/>' % "".join(svg_path(p, dx, base)) for p in blocks)

word_solid = "".join('<path class="sl sl-%s" d="%s"/>' % (ch, "".join(svg_path(p, dx, base)))
                     for ch, p in zip("HAILO", solid))
# Skeleton = the same single lines the x-ray uses: letter outline + block outlines.
# (The checkered hairline strips would otherwise draw as doubled, thick-looking edges.)
for p, sp, bp in zip(glyphs, solid, blocks):
    word_fill.append('<path d="%s"/>' % "".join(svg_path(bp, dx, base)))   # blocks only
    outline = "".join('<path d="%s"/>' % c for c in svg_path(drop_slivers(sp), dx, base))
    boxes = "".join('<path class="blk" d="%s"/>' % c for c in svg_path(bp, dx, base))
    word_line.append('<g class="glyph">%s%s</g>' % (outline, boxes))

# ---- guides -----------------------------------------------------------------
X0, X1, Y0, Y1 = -REACH / K, FW + REACH / K, -REACH / K, FH + REACH / K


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
    cx, cy, w, h = cx + gx, cy + gy, 24.491, 4200 / K
    lines = "".join(f'<path d="M{num(xx)} {num(cy - h / 2)}V{num(cy + h / 2)}"/>' for xx in (cx - w / 2, cx + w / 2))
    diagonals.append(f'<g class="diag" transform="rotate(114 {num(cx)} {num(cy)})">{lines}</g>')

nodes = [(72.35, 439.98), (72.35, 341.67), (266.81, 439.98), (1269.37, 439.98),
         (1377.4, 439.98), (266.81, 538.29), (1269.37, 538.29), (1377.4, 538.29)]

svg = f"""<svg class="intro-art" viewBox="0 {-DY} {FW} {FH}" preserveAspectRatio="{ALIGN} slice" aria-hidden="true" style="--k: {K}">
      <g transform="matrix({K} 0 0 {K} {num((1 - K) * FW / 2)} {num((1 - K) * FH / 2)})">
      <g class="intro-guides">{"".join(diagonals)}{"".join('<g class="band">' + "".join(f'<path d="{d}"/>' for d in b) + "</g>" for b in bands)}</g>
      <g class="intro-nodes">{"".join(f'<rect x="{num(x + gx)}" y="{num(y + gy)}" width="{BAND}" height="{BAND}"/>' for x, y in nodes)}</g>
      <g class="intro-word-fill">{"".join(word_fill)}</g>
      <g class="intro-word-line">{"".join(word_line)}</g>
      </g>
    </svg>
    <svg class="intro-solid" viewBox="0 {-DY} {FW} {FH}" preserveAspectRatio="{ALIGN} slice" aria-hidden="true" style="--k: {K}">
      <g transform="matrix({K} 0 0 {K} {num((1 - K) * FW / 2)} {num((1 - K) * FH / 2)})">
      <g class="intro-word-solid">{word_solid}</g>
      </g>
    </svg>
    <svg class="intro-xray" viewBox="0 {-DY} {FW} {FH}" preserveAspectRatio="{ALIGN} slice" aria-hidden="true" style="--k: {K}">
      <g transform="matrix({K} 0 0 {K} {num((1 - K) * FW / 2)} {num((1 - K) * FH / 2)})">
      <g class="xray-outline">{xray_outline}</g>
      <g class="xray-blocks">{xray_blocks}</g>
      </g>
    </svg>"""

index = ROOT / "index.html"
html = index.read_text()
start, end = "<!-- intro:start -->", "<!-- intro:end -->"
i, j = html.index(start) + len(start), html.index(end)
index.write_text(html[:i] + "\n    " + svg + "\n    " + html[j:])
print(f"word placed: dx={dx:.1f}, baseline={base:.1f}; guides shifted by ({gx:.1f}, {gy:.1f})")
