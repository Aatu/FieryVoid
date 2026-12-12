# Narn markings: a sheet of symbols in the manner of narn.png's emblem (round dots over an angular bent bar), black on
# transparent, in a grid - for decals (the editor will colour them).
# python3 scripts/narn-symbols.py <out.png> [seed] [size] [grid]   (needs Pillow)
# Each symbol is two or three parts - a cluster of dots, a bent angular bar, a jagged shard, a crescent, an arc -
# placed in its cell, sometimes mirrored left to right. Drawn SUPER times larger and scaled down: smooth edges.
import math
import random
import sys

from PIL import Image, ImageChops, ImageDraw

OUT = sys.argv[1]
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 1
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 512
GRID = int(sys.argv[4]) if len(sys.argv) > 4 else 10
SUPER = 8
CELL = SIZE * SUPER / GRID  # a cell in the drawing's pixels
# line widths and dot sizes against the parts' own space (each symbol is then fitted to its cell, margins and all)
STROKE = 0.8
MARGIN = 0.2  # of a cell, kept clear round each symbol (room for background geometry): the symbol in the middle 60%


def to_px(cx, cy, p):
    """A point of a symbol's own space (about 0..1) to its drawing's pixels (WORK: room round it)."""
    return (cx + (WORK + p[0]) * CELL, cy + (WORK + p[1]) * CELL)


WORK = 1.0  # a symbol is drawn on a canvas 3 cells wide, its own 0..1 in the middle, then cropped


def dots(rng, box):
    """Round dots: the emblem's cluster (two big ones and a small one beside them), or 2-4 in a column or a curve."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    size = min(x1 - x0, y1 - y0)
    layout = rng.choices(['emblem', 'column', 'curve', 'one'], weights=[40, 25, 25, 10])[0]
    if layout == 'one':
        return [('circle', (cx, cy), size * rng.uniform(0.25, 0.4))]
    if layout == 'emblem':
        r = size * 0.26
        side = rng.choice([-1, 1])
        return [('circle', (cx, cy - r * 1.15), r), ('circle', (cx, cy + r * 1.15), r),
                ('circle', (cx + side * r * 1.5, cy + rng.uniform(-0.4, 0.4) * r), r * 0.55)]
    n = rng.choice([2, 3, 3, 4])
    big = size / (n * 1.9)
    shapes = []
    tilt = rng.uniform(-0.5, 0.5)  # near upright: side by side dots read as eyes
    for i in range(n):
        r = big * rng.choice([1, 1, 0.6, 0.8])
        t = (i - (n - 1) / 2) * big * 2.2
        bow = (big * 1.2 * (1 - (2 * i / max(n - 1, 1) - 1) ** 2)) if layout == 'curve' else 0
        shapes.append(('circle', (cx + math.sin(tilt) * t + bow, cy + math.cos(tilt) * t), r))
    return shapes


def bent_bar(rng, box):
    """A bold angular bar bent once or twice, as the emblem's cup: its ends cut square, or one to a point."""
    x0, y0, x1, y1 = box
    w = rng.uniform(0.24, 0.34) * min(x1 - x0, y1 - y0)  # bold, as the emblem's cup
    n = rng.choice([3, 3, 4])
    heading = rng.uniform(0, 2 * math.pi)
    turn = rng.choice([-1, 1])
    pts = [(0.0, 0.0)]
    for _ in range(n - 1):
        length = rng.uniform(0.5, 1.0)
        pts.append((pts[-1][0] + math.cos(heading) * length, pts[-1][1] + math.sin(heading) * length))
        # the same way round each time (a cup, a hook), now and then the other (a zigzag)
        heading += (turn if rng.random() < 0.75 else -turn) * rng.uniform(0.6, 1.4)
    # fitted into its box (its width kept clear of the edges), keeping its shape
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    k = min((x1 - x0 - w) / ((max(xs) - min(xs)) or 1e-6), (y1 - y0 - w) / ((max(ys) - min(ys)) or 1e-6))
    ox = x0 + w / 2 + ((x1 - x0 - w) - (max(xs) - min(xs)) * k) / 2
    oy = y0 + w / 2 + ((y1 - y0 - w) - (max(ys) - min(ys)) * k) / 2
    pts = [(ox + (p[0] - min(xs)) * k, oy + (p[1] - min(ys)) * k) for p in pts]
    return [('bar', pts, w, rng.random() < 0.4)]


def shard(rng, box):
    """A jagged shard as the camo's: an irregular polygon of 4-6 points, one or two drawn out long and sharp."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = min(x1 - x0, y1 - y0) / 2
    while True:
        n = rng.choice([4, 5, 5, 6])
        angles = sorted(rng.uniform(0, 2 * math.pi) for _ in range(n))
        long = set(rng.sample(range(n), rng.choice([1, 2])))
        pts = []
        for i, a in enumerate(angles):
            rr = r * (rng.uniform(0.85, 1.0) if i in long else rng.uniform(0.3, 0.55))
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        # no slivers: at least a fifth of its circle's area
        area = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))) / 2
        if area > 0.2 * math.pi * r * r:
            return [('polygon', pts)]


def glyph(rng, box, strokes=None):
    """
    Angular script: 2-3 bold strokes, each straight or turning sharply once or twice along a loose 3x3 lattice (so they read as
    written, but are no real letters), free to cross each other and themselves; ends pointed now and then, a short
    flick at some.
    """
    x0, y0, x1, y1 = box
    w = rng.uniform(0.13, 0.16) * min(x1 - x0, y1 - y0)
    lattice = lambda i, j: (x0 + w + (x1 - x0 - 2 * w) * i / 2 + rng.uniform(-0.05, 0.05) * (x1 - x0),
                            y0 + w + (y1 - y0 - 2 * w) * j / 2 + rng.uniform(-0.05, 0.05) * (y1 - y0))
    shapes = []
    for _ in range(strokes or rng.choice([2, 2, 3])):
        i, j = rng.randrange(3), rng.randrange(3)
        pts = [lattice(i, j)]
        last = None
        for _ in range(rng.choice([1, 2, 2, 3])):
            # a step to a neighbouring lattice point (now and then two along), straight or slanting, never back
            while True:
                di, dj = rng.choice([-1, -1, 0, 1, 1, 2, -2]), rng.choice([-1, -1, 0, 1, 1, 2, -2])
                ni, nj = i + di, j + dj
                if (di or dj) and 0 <= ni <= 2 and 0 <= nj <= 2 and (di, dj) != last and (last is None or (di, dj) != (-last[0], -last[1])):
                    break
            i, j, last = ni, nj, (di, dj)
            pts.append(lattice(i, j))
        if rng.random() < 0.35:  # a short flick off the end
            a, b = pts[-2], pts[-1]
            heading = math.atan2(b[1] - a[1], b[0] - a[0]) + rng.choice([-1, 1]) * rng.uniform(2.0, 2.6)
            k = rng.uniform(0.15, 0.25) * (x1 - x0)
            pts.append((b[0] + math.cos(heading) * k, b[1] + math.sin(heading) * k))
        shapes.append(('bar', pts, w * rng.uniform(0.85, 1.1), rng.random() < 0.5, rng.random() < 0.3))
    return shapes


def crescent(rng, box):
    """A round shape bitten by another: a crescent or a notched disc."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = min(x1 - x0, y1 - y0) / 2 * rng.uniform(0.7, 0.95)
    a = rng.uniform(0, 2 * math.pi)
    bite = r * rng.uniform(0.35, 0.7)
    return [('crescent', (cx, cy), r, (cx + math.cos(a) * bite, cy + math.sin(a) * bite), r * rng.uniform(0.75, 0.95))]


def arc(rng, box):
    """A thick open ring: part of a circle, its ends cut square."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    r = min(x1 - x0, y1 - y0) / 2 * rng.uniform(0.7, 0.95)
    start = rng.uniform(0, 360)
    return [('arc', (cx, cy), r, start, start + rng.uniform(150, 290), rng.uniform(0.07, 0.11))]


PARTS = [dots, bent_bar, shard, crescent, arc]


def symbol(rng):
    """A symbol's parts (in its own space; fitted to its cell when drawn) and whether it is mirrored left to right."""
    kind = rng.choices(['glyph', 'glyph-dots', 'emblem', 'badge', 'ring'], weights=[35, 20, 15, 15, 15])[0]
    if kind == 'glyph':       # angular script
        return glyph(rng, (0, 0, 1, 1)), False
    if kind == 'glyph-dots':  # script with the emblem's dots beside or over it
        if rng.random() < 0.5:
            return dots(rng, (0.28, 0.0, 0.72, 0.36)) + glyph(rng, (0, 0.4, 1, 1), 2), False
        return dots(rng, (0.0, 0.15, 0.32, 0.85)) + glyph(rng, (0.38, 0, 1, 1), 2), False
    if kind == 'emblem':      # dots over a bold bar, as narn.png's
        return dots(rng, (0.25, 0.0, 0.75, 0.5)) + bent_bar(rng, (0.05, 0.55, 0.95, 1)), False
    if kind == 'badge':       # script and its mirror image
        return glyph(rng, (0, 0, 0.55, 1), rng.choice([1, 2])), True
    outer = rng.choice([crescent, arc])(rng, (0, 0, 1, 1))  # a crescent or an open ring round dots
    return outer + dots(rng, (0.28, 0.28, 0.72, 0.72)), False


def draw_shapes(draw, cx, cy, shapes, mirror, canvas):
    """Draws the parts into the cell at (cx, cy) - and their mirror image, mirrored."""
    for flip in ([False, True] if mirror else [False]):
        f = (lambda p: (1 - p[0], p[1])) if flip else (lambda p: p)
        for shape in shapes:
            kind = shape[0]
            if kind == 'circle':
                (x, y), r = shape[1], shape[2]
                x, y = to_px(cx, cy, f((x, y)))
                rr = r * CELL * STROKE
                draw.ellipse((x - rr, y - rr, x + rr, y + rr), fill=255)
            elif kind == 'polygon':
                draw.polygon([to_px(cx, cy, f(p)) for p in shape[1]], fill=255)
            elif kind == 'bar':
                pts = [to_px(cx, cy, f(p)) for p in shape[1]]
                w = shape[2] * CELL * STROKE
                for a, b in zip(pts, pts[1:]):
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    length = math.hypot(dx, dy) or 1
                    nx, ny = -dy / length * w / 2, dx / length * w / 2
                    draw.polygon([(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)], fill=255)
                # sharp joints: each bend's outer corner filled to a point
                for a, b, c in zip(pts, pts[1:], pts[2:]):
                    draw.polygon(joint(a, b, c, w), fill=255)
                if len(shape) > 4 and shape[4]:  # the first end cut to a point
                    a, b = pts[1], pts[0]
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    length = math.hypot(dx, dy) or 1
                    ux, uy = dx / length, dy / length
                    draw.polygon([(b[0] - uy * w / 2, b[1] + ux * w / 2), (b[0] + ux * w * 1.2, b[1] + uy * w * 1.2), (b[0] + uy * w / 2, b[1] - ux * w / 2)], fill=255)
                if shape[3]:  # the last end cut to a point
                    a, b = pts[-2], pts[-1]
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    length = math.hypot(dx, dy) or 1
                    ux, uy = dx / length, dy / length
                    draw.polygon([(b[0] - uy * w / 2, b[1] + ux * w / 2), (b[0] + ux * w * 1.2, b[1] + uy * w * 1.2), (b[0] + uy * w / 2, b[1] - ux * w / 2)], fill=255)
            elif kind == 'crescent':
                (x, y), r, (bx, by), br = shape[1], shape[2], shape[3], shape[4]
                span = CELL * STROKE
                disc = Image.new('L', draw.im.size, 0)
                d = ImageDraw.Draw(disc)
                px, py = to_px(cx, cy, f((x, y)))
                d.ellipse((px - r * span, py - r * span, px + r * span, py + r * span), fill=255)
                qx, qy = to_px(cx, cy, f((bx, by)))
                d.ellipse((qx - br * span, qy - br * span, qx + br * span, qy + br * span), fill=0)
                canvas.paste(255, mask=disc)
            elif kind == 'arc':
                (x, y), r, start, end, w = shape[1], shape[2], shape[3], shape[4], shape[5]
                span = CELL * STROKE
                px, py = to_px(cx, cy, f((x, y)))
                if flip:
                    start, end = 180 - end, 180 - start
                draw.arc((px - r * span, py - r * span, px + r * span, py + r * span), start, end, fill=255, width=max(1, round(w * span)))


def joint(a, b, c, w):
    """The wedge that fills a bend's outer side between two bars meeting at b, out to their edges' meeting point."""
    def normal(p, q):
        dx, dy = q[0] - p[0], q[1] - p[1]
        length = math.hypot(dx, dy) or 1
        return -dy / length, dx / length
    n1, n2 = normal(a, b), normal(b, c)
    cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    side = -1 if cross > 0 else 1
    e1 = (b[0] + side * n1[0] * w / 2, b[1] + side * n1[1] * w / 2)
    e2 = (b[0] + side * n2[0] * w / 2, b[1] + side * n2[1] * w / 2)
    # the edges' meeting point (miter), kept within 3 widths so a sharp bend does not spike far
    mx, my = n1[0] + n2[0], n1[1] + n2[1]
    ml = math.hypot(mx, my) or 1
    cos_half = max(0.34, (n1[0] * mx + n1[1] * my) / ml)
    reach = w / 2 / cos_half
    tip = (b[0] + side * mx / ml * reach, b[1] + side * my / ml * reach)
    return [b, e1, tip, e2]


rng = random.Random(SEED)
CANVAS = Image.new('L', (SIZE * SUPER, SIZE * SUPER), 0)
FIT = CELL * (1 - 2 * MARGIN)
for row in range(GRID):
    for col in range(GRID):
        shapes, mirror = symbol(rng)
        own = Image.new('L', (round(CELL * 3), round(CELL * 3)), 0)
        draw_shapes(ImageDraw.Draw(own), 0, 0, shapes, mirror, own)
        box = own.getbbox()
        if not box:
            continue
        piece = own.crop(box)
        scale = FIT / max(piece.size)
        piece = piece.resize((max(1, round(piece.size[0] * scale)), max(1, round(piece.size[1] * scale))), Image.LANCZOS)
        x = round(col * CELL + (CELL - piece.size[0]) / 2)
        y = round(row * CELL + (CELL - piece.size[1]) / 2)
        CANVAS.paste(piece, (x, y), piece)
mask = CANVAS.resize((SIZE, SIZE), Image.LANCZOS)
out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
out.putalpha(mask)
out.save(OUT, optimize=True)
# a preview: the symbols in the emblem's green on its beige, the cells outlined
preview = Image.new('RGBA', (SIZE, SIZE), (212, 195, 161, 255))
green = Image.new('RGBA', (SIZE, SIZE), (2, 74, 18, 255))
preview.paste(green, mask=mask)
d = ImageDraw.Draw(preview)
for i in range(1, GRID):
    d.line([(i * SIZE / GRID, 0), (i * SIZE / GRID, SIZE)], fill=(190, 172, 138, 255))
    d.line([(0, i * SIZE / GRID), (SIZE, i * SIZE / GRID)], fill=(190, 172, 138, 255))
preview.resize((SIZE * 2, SIZE * 2), Image.LANCZOS).save(OUT.replace('.png', '-preview.png'))
