# Narn hull camo: the shards of narn.png's camo part scattered over a seamless square, the big ones first.
# python3 scripts/narn-camo.py <narn.png> <out.png> [seed] [size] [shard scale]   (needs Pillow and numpy)
import sys, random
import numpy as np
from PIL import Image
src = np.array(Image.open(sys.argv[1]).convert('RGBA'))
H, W = src.shape[:2]
region = src[120:].copy()                      # the camo part, under the beige band
alpha = region[..., 3] > 0
# shards: connected parts of the camo (8-connected)
lab = np.zeros(alpha.shape, int); n = 0
for y, x in zip(*np.nonzero(alpha)):
    if lab[y, x]: continue
    n += 1; stack = [(y, x)]; lab[y, x] = n
    while stack:
        cy, cx = stack.pop()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = cy + dy, cx + dx
                if 0 <= yy < alpha.shape[0] and 0 <= xx < alpha.shape[1] and alpha[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n; stack.append((yy, xx))
shards = []
for i in range(1, n + 1):
    ys, xs = np.nonzero(lab == i)
    if len(ys) < 40: continue                   # specks
    crop = region[ys.min():ys.max() + 1, xs.min():xs.max() + 1].copy()
    crop[lab[ys.min():ys.max() + 1, xs.min():xs.max() + 1] != i] = 0
    shards.append(crop)
# the shards' size (argument 5: 0.5 = half), resized smoothly (alpha premultiplied, so the edges stay clean)
SCALE = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
DARK = np.array([38, 34, 26], np.uint8)
BEIGE = np.array([212, 195, 161], np.uint8)
if SCALE != 1.0:
    from PIL import ImageFilter
    def rescale(crop):
        # the dark fill scaled smoothly; its beige outline drawn again round it (scaled, it would blur away):
        # 1 px full and a second px at half, about 1.5 px
        dark = ((crop[..., 3] > 0) & (crop[..., 0] < 120)).astype(np.uint8) * 255
        pad = 4
        h, w = dark.shape
        size = (max(1, round(w * SCALE)) + 2 * pad, max(1, round(h * SCALE)) + 2 * pad)
        fill = Image.new('L', size)
        fill.paste(Image.fromarray(dark).resize((size[0] - 2 * pad, size[1] - 2 * pad), Image.LANCZOS), (pad, pad))
        one = fill.filter(ImageFilter.MaxFilter(3))
        two = fill.filter(ImageFilter.MaxFilter(5))
        f = np.asarray(fill, float) / 255
        ring = np.maximum(np.asarray(one, float), np.asarray(two, float) * 0.5) / 255
        out = np.zeros((size[1], size[0], 4), np.uint8)
        alpha = np.maximum(f, ring)
        colour = (DARK[None, None] * f[..., None] + BEIGE[None, None] * (1 - f[..., None]))
        out[..., :3] = colour.round().astype(np.uint8)
        out[..., 3] = (alpha * 255).round().astype(np.uint8)
        ys, xs = np.nonzero(out[..., 3])
        return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    shards = [rescale(c) for c in shards]
coverage = alpha[40:-8].mean()
print(len(shards), 'shards; coverage of the camo area', round(coverage, 3))
rng = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
# the output's size (argument 4, pixels square): the shards keep their size, a bigger texture holds more of them
if len(sys.argv) > 4: H = W = int(sys.argv[4])
out = np.zeros((H, W, 4), np.uint8)
taken = np.zeros((H, W), bool)
GAP = max(2, round(5 * SCALE))
def grow(mask, r):
    m = mask.copy()
    for _ in range(r):
        g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
    return m
tries = 0
# the biggest first, each in turn (as many of each as the original's share), so the big ones still find room
order = sorted(shards, key=lambda s: -(s[..., 3] > 0).sum())
queue = [s for _ in range(round(4 * (H * W) / (512 * 512) / SCALE ** 2)) for s in order]
while taken.mean() < coverage and tries < 800000 and queue:
    tries += 1
    s = queue[0]
    if tries % 60 == 0: queue.pop(0)          # no room for this one: the next
    s = np.rot90(s, rng.randrange(4))
    if rng.random() < 0.5: s = s[:, ::-1]
    h, w = s.shape[:2]
    if h > H or w > W: continue
    y0, x0 = rng.randrange(H), rng.randrange(W)
    ys = (np.arange(h) + y0) % H; xs = (np.arange(w) + x0) % W
    mask = s[..., 3] > 0
    halo = grow(np.pad(mask, GAP), GAP)
    hy = (np.arange(-GAP, h + GAP) + y0) % H; hx = (np.arange(-GAP, w + GAP) + x0) % W
    if (taken[np.ix_(hy, hx)] & halo).any(): continue
    block = out[np.ix_(ys, xs)]; block[mask] = s[mask]; out[np.ix_(ys, xs)] = block
    t = taken[np.ix_(ys, xs)]; t |= mask; taken[np.ix_(ys, xs)] = t
    queue.pop(0); tries = (tries // 60 + 1) * 60 - 1
print('coverage', round(taken.mean(), 3), 'tries', tries)
Image.fromarray(out).save(sys.argv[2], optimize=True)
# a 2x2 tiling to look for seams, on a red like the hull
tile = Image.new('RGBA', (W * 2, H * 2), (127, 48, 33, 255))
im = Image.fromarray(out)
for ty in (0, H):
    for tx in (0, W): tile.alpha_composite(im, (tx, ty))
tile.save(sys.argv[2].replace('.png', '-tiled-preview.png'))
