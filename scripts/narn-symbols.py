"""
A sheet of Narn-style symbols for ship markings (img/3d/narn/narn-symbols.png): a GRID x GRID grid, black shapes on
transparent (the ship editor colours them: client-ts/renderer/modelDecal.ts).

Each symbol is a tall strip: drawn inside the middle WIDTH of its cell across and HEIGHT down (the rest is left clear
for the model's background geometry), centred. It is built of jagged shards as the camo's (narn-camo.png), with no
outline, overlapping each other in one piece: 3-7 of them along a vertical spine, some symbols mirrored left to right.

    python3 scripts/narn-symbols.py <out.png> [seed] [size] [grid]

Writes <out>-preview.png beside it too: the symbols in the emblem's green on its beige, the cells and the allowed
area outlined.
"""
import math
import random
import sys

from PIL import Image, ImageDraw

OUT = sys.argv[1]
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 1
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
GRID = int(sys.argv[4]) if len(sys.argv) > 4 else 10
SUPER = 4
CELL = SIZE * SUPER / GRID  # a cell in the drawing's pixels
WIDTH = 0.5   # of a cell across: the symbol's room
HEIGHT = 0.9  # of a cell down
ASPECT = HEIGHT / WIDTH  # the room's height to its width

rng = random.Random(SEED)


def shard(cx, cy, r, heading):
    """
    A jagged shard as the camo's: an irregular polygon of 3-6 points, one or two drawn out long and sharp, its long
    points roughly along heading (radians). r: its long points' reach.
    """
    while True:
        n = rng.choice([3, 4, 4, 5, 5, 6])
        angles = sorted(rng.uniform(0, 2 * math.pi) for _ in range(n))
        # the long points: one near heading, maybe one opposite
        long = {min(range(n), key=lambda i: abs(math.remainder(angles[i] - heading, 2 * math.pi)))}
        if rng.random() < 0.6:
            long.add(min(range(n), key=lambda i: abs(math.remainder(angles[i] - heading - math.pi, 2 * math.pi))))
        pts = []
        for i, a in enumerate(angles):
            rr = r * (rng.uniform(0.8, 1.0) if i in long else rng.uniform(0.2, 0.45))
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        area = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))) / 2
        if area > 0.12 * math.pi * r * r:  # no slivers
            return pts


def symbol():
    """A symbol's shards, in its own space: x 0..1, y 0..ASPECT (it is fitted to its room when drawn)."""
    mirrored = rng.random() < 0.4
    count = rng.randint(3, 7)
    shards = []
    for k in range(count):
        # along a vertical spine, spread so they overlap their neighbours
        cy = ASPECT * (k + 0.5) / count + rng.uniform(-0.12, 0.12)
        cx = 0.5 + rng.uniform(-0.25, 0.25) * (0.6 if mirrored else 1)
        r = rng.uniform(0.3, 0.55)
        # mostly upright or slanting, now and then across
        heading = math.pi / 2 + rng.choice([0, 0, 1, -1]) * rng.uniform(0.3, 0.9) + (math.pi / 2 if rng.random() < 0.2 else 0)
        shards.append(shard(cx, cy, r, heading))
        if mirrored:
            shards.append([(1 - x, y) for x, y in shards[-1]])
    return shards


def pieces(image):
    """How many separate pieces a drawing has (checked small: touching corners count as joined)."""
    small = image.resize((max(1, image.size[0] // 8), max(1, image.size[1] // 8)), Image.BOX).point(lambda v: 255 if v > 96 else 0)
    count = 0
    for y in range(small.size[1]):
        for x in range(small.size[0]):
            if small.getpixel((x, y)) == 255:
                count += 1
                ImageDraw.floodfill(small, (x, y), 128)
    return count


# 1.5 output pixels in from each side: the smoothed edges and rounding stay inside the room
ROOM_W, ROOM_H = CELL * WIDTH - 3 * SUPER, CELL * HEIGHT - 3 * SUPER
CANVAS = Image.new('L', (SIZE * SUPER, SIZE * SUPER), 0)
for row in range(GRID):
    for col in range(GRID):
        unit = CELL  # a symbol's own space drawn at a cell per unit, on room enough for stray points
        while True:  # one piece: its shards overlap, none floats apart
            own = Image.new('L', (round(unit * 3), round(unit * (ASPECT + 2))), 0)
            draw = ImageDraw.Draw(own)
            for pts in symbol():
                draw.polygon([(unit * (1 + x), unit * (1 + y)) for x, y in pts], fill=255)
            if pieces(own) == 1:
                break
        piece = own.crop(own.getbbox())
        scale = min(ROOM_W / piece.size[0], ROOM_H / piece.size[1])
        piece = piece.resize((max(1, math.floor(piece.size[0] * scale)), max(1, math.floor(piece.size[1] * scale))), Image.LANCZOS)
        x = round(col * CELL + (CELL - piece.size[0]) / 2)
        y = round(row * CELL + (CELL - piece.size[1]) / 2)
        CANVAS.paste(piece, (x, y), piece)
mask = CANVAS.resize((SIZE, SIZE), Image.LANCZOS)
out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
out.putalpha(mask)
out.save(OUT, optimize=True)

preview = Image.new('RGBA', (SIZE, SIZE), (212, 195, 161, 255))
preview.paste(Image.new('RGBA', (SIZE, SIZE), (2, 74, 18, 255)), mask=mask)
d = ImageDraw.Draw(preview)
cell = SIZE / GRID
for i in range(GRID):
    for j in range(GRID):
        x0, y0 = i * cell, j * cell
        d.rectangle([x0, y0, x0 + cell, y0 + cell], outline=(190, 172, 138, 255))
        d.rectangle([x0 + cell * (1 - WIDTH) / 2, y0 + cell * (1 - HEIGHT) / 2,
                     x0 + cell * (1 + WIDTH) / 2, y0 + cell * (1 + HEIGHT) / 2], outline=(200, 160, 150, 255))
preview.save(OUT.replace('.png', '-preview.png'))
