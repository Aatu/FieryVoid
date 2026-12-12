"""
A sheet of Narn-style symbols for ship markings (img/3d/narn/narn-symbols.png): a GRID x GRID grid, black shapes on
transparent (the ship editor colours them: client-ts/renderer/modelDecal.ts).

Each symbol is a tall strip: drawn inside the middle WIDTH of its cell across and HEIGHT down (the rest is left clear
for the model's background geometry), centred. It is built of jagged shards as the camo's (narn-camo.png), with no
outline, slim: 3-5 in a chain down the strip, each starting just back from the last one's tip (so they join with
little overlap), turning sharply; now and then a spike off one's side.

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


def shard(tail, tip):
    """
    A slim jagged shard as the camo's, from a sharp tail to a sharp tip: 1-2 angular points out to each side at
    random places along it, each side its own width.
    """
    (x0, y0), (x1, y1) = tail, tip
    length = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / length, (y1 - y0) / length
    left, right = [], []
    for side, out in ((1, left), (-1, right)):
        for t in sorted(rng.uniform(0.15, 0.85) for _ in range(rng.choice([1, 1, 2]))):
            w = length * rng.uniform(0.1, 0.24)
            out.append((x0 + ux * length * t - uy * w * side, y0 + uy * length * t + ux * w * side))
    return [tail] + left + [tip] + right[::-1]


def symbol():
    """
    A symbol's shards, in its own space (fitted to its room when drawn): a chain down the strip, each shard starting a
    little back from the last one's tip, turning left or right as it goes; now and then a short spike off one's side.
    """
    shards = []
    at = (0.0, 0.0)
    heading = math.pi / 2 + rng.uniform(-0.6, 0.6)  # downward, slanting
    side = rng.choice([-1, 1])
    for k in range(rng.randint(3, 5)):
        length = rng.uniform(0.5, 0.9)
        tip = (at[0] + math.cos(heading) * length, at[1] + math.sin(heading) * length)
        shards.append(shard(at, tip))
        if rng.random() < 0.5:  # a spike off its side
            t = rng.uniform(0.3, 0.7)
            base = (at[0] + (tip[0] - at[0]) * t, at[1] + (tip[1] - at[1]) * t)
            side = heading + rng.choice([-1, 1]) * rng.uniform(0.9, 1.6)
            k2 = length * rng.uniform(0.35, 0.6)
            shards.append(shard(base, (base[0] + math.cos(side) * k2, base[1] + math.sin(side) * k2)))
        # the next starts a little back from the tip, turned sharply (kept heading down the strip)
        back = rng.uniform(0.08, 0.2)
        at = (tip[0] - math.cos(heading) * length * back, tip[1] - math.sin(heading) * length * back)
        # zig-zag: the next leans the other way, so the chain runs down the strip
        side = -side
        heading = math.pi / 2 + side * rng.uniform(0.25, 0.8)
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
            x0, y0, x1, y1 = own.getbbox()
            if y1 - y0 >= 1.3 * (x1 - x0) and pieces(own) == 1:  # tall, as the strip is; one piece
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
