"""
A sheet of Narn-style symbols for ship markings (img/3d/narn/narn-symbols.png): a GRID x GRID grid, black shapes on
transparent (the ship editor colours them: client-ts/renderer/modelDecal.ts).

As the camo (scripts/narn-camo.py), from narn.png's own shards: their dark fill (no beige outline). Each symbol joins
2-4 of them (never one alone), turned and flipped at random, down the strip, each overlapping the ones before only a little (so the
outline gets more turns) and leaving no thin sliver or small hole between them. Symbols are tall strips: drawn inside the middle WIDTH of their cell across and HEIGHT down
(the rest is left clear for the model's background geometry), centred.

    python3 scripts/narn-symbols.py <narn.png> <out.png> [seed] [size] [grid]   (needs Pillow and numpy)

Writes <out>-preview.png beside it too: the symbols in the emblem's green on its beige, the cells and the allowed
area outlined.
"""
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SOURCE, OUT = sys.argv[1], sys.argv[2]
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 1
SIZE = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
GRID = int(sys.argv[5]) if len(sys.argv) > 5 else 10
UP = 4  # the shards drawn this many times larger than in narn.png: smooth edges once scaled down
WIDTH = 0.5   # of a cell across: the symbol's room
HEIGHT = 0.9  # of a cell down
PAD = 1.5     # output pixels kept in from each side: the smoothed edges stay inside the room
OVERLAP = (0.03, 0.18)  # a shard's share over the ones before it

rng = random.Random(SEED)

# narn.png's shards: the connected parts of its camo's dark fill (under the beige band)
src = np.array(Image.open(SOURCE).convert('RGBA'))[120:]
dark = (src[..., 3] > 0) & (src[..., 0] < 120)
label = np.zeros(dark.shape, int)
count = 0
for y, x in zip(*np.nonzero(dark)):
    if label[y, x]:
        continue
    count += 1
    stack = [(y, x)]
    label[y, x] = count
    while stack:
        cy, cx = stack.pop()
        for yy, xx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= yy < dark.shape[0] and 0 <= xx < dark.shape[1] and dark[yy, xx] and not label[yy, xx]:
                label[yy, xx] = count
                stack.append((yy, xx))
SHARDS = []
for i in range(1, count + 1):
    ys, xs = np.nonzero(label == i)
    if len(ys) < 120:  # specks
        continue
    crop = (label[ys.min():ys.max() + 1, xs.min():xs.max() + 1] == i).astype(np.uint8) * 255
    big = Image.fromarray(crop).resize((crop.shape[1] * UP, crop.shape[0] * UP), Image.LANCZOS)
    SHARDS.append(big)
print(len(SHARDS), 'shards')


def turned(shard):
    """A shard turned to any angle and maybe flipped, as a boolean mask."""
    image = shard.transpose(Image.FLIP_LEFT_RIGHT) if rng.random() < 0.5 else shard
    image = image.rotate(rng.uniform(0, 360), resample=Image.BICUBIC, expand=True)
    # narn.png's pixel steps, enlarged and turned, smoothed out before the cut (the points stay sharp enough)
    mask = np.asarray(image.filter(ImageFilter.GaussianBlur(UP * 0.6))) > 127
    ys, xs = np.nonzero(mask)
    return mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


GAP = 14  # drawing pixels (about 3.5 output pixels): narrower gaps between shards are not allowed
CHECK = 4  # the gaps are looked for at this fraction of the drawing's size (quick, and plenty for gaps this wide)


def gaps(mask):
    """The narrow gaps and small holes of a mask (at 1/CHECK size): what closing it (grow GAP, shrink back) fills in."""
    h, w = mask.shape
    small = Image.fromarray(mask.astype(np.uint8) * 255).resize((max(1, w // CHECK), max(1, h // CHECK)), Image.BOX)
    small = small.point(lambda v: 255 if v > 127 else 0)
    r = 2 * round(GAP / CHECK) + 1
    closed = small.filter(ImageFilter.MaxFilter(r)).filter(ImageFilter.MinFilter(r))
    return (np.asarray(closed) > 127) & ~(np.asarray(small) > 127)


def symbol():
    """One symbol's mask: 2-4 shards joined down the strip, each overlapping the ones before a little."""
    side = 1600
    canvas = np.zeros((side * 2, side), bool)
    first = turned(rng.choice(SHARDS))
    h, w = first.shape
    y, x = 100, (side - w) // 2
    canvas[y:y + h, x:x + w] |= first
    low = (y + h * 0.5, x + w / 2)  # where the chain goes on from: the last shard's middle
    joined = 1
    for _ in range(rng.randint(1, 3)):
        shard = turned(rng.choice(SHARDS))
        h, w = shard.shape
        area = shard.sum()
        for _ in range(400):
            # below the last one's middle, a little to either side
            cy = low[0] + rng.uniform(0.2, 0.9) * h
            cx = low[1] + rng.uniform(-0.4, 0.4) * w
            y, x = round(cy - h / 2), round(cx - w / 2)
            if y < 0 or x < 0 or y + h > canvas.shape[0] or x + w > side:
                continue
            share = (canvas[y:y + h, x:x + w] & shard).sum() / area
            if not OVERLAP[0] <= share <= OVERLAP[1]:
                continue
            # no thin sliver left between this shard and the others (it would read as an outline): the gaps of the
            # two together no more than each had alone
            m = 2 * GAP
            y0, x0, y1, x1 = max(0, y - m), max(0, x - m), min(canvas.shape[0], y + h + m), min(side, x + w + m)
            before = canvas[y0:y1, x0:x1]
            alone = np.zeros_like(before)
            alone[y - y0:y - y0 + h, x - x0:x - x0 + w] = shard
            new = gaps(before | alone) & ~gaps(before) & ~gaps(alone)
            if new.sum() * CHECK * CHECK <= 0.01 * area:
                canvas[y:y + h, x:x + w] |= shard
                joined += 1
                low = (cy, cx)
                break
    if joined < 2:  # a lone shard: not enough turns
        return None
    ys, xs = np.nonzero(canvas)
    return canvas[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


CELL = SIZE * UP / GRID  # a cell in the drawing's pixels
ROOM_W, ROOM_H = CELL * WIDTH - 2 * PAD * UP, CELL * HEIGHT - 2 * PAD * UP
CANVAS = Image.new('L', (SIZE * UP, SIZE * UP), 0)
for row in range(GRID):
    for col in range(GRID):
        while True:  # tall, as the strip is
            mask = symbol()
            if mask is not None and mask.shape[0] >= 1.4 * mask.shape[1]:
                break
        piece = Image.fromarray(mask.astype(np.uint8) * 255)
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
