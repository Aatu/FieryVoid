# Organic hull textures (a mottled blue-violet skin with streaks, as the Vorlon-ish reference): seamless tiling squares.
#
#   <blender python> scripts/organic-hull.py <out dir> [--size 2048] [--seed 1] [--stretch 7] [--streaks 0.45] [--bump 3]
#
# Needs only numpy (Blender's own Python has it: Blender.app/Contents/Resources/<ver>/python/bin/python3.x).
# Writes, all tiling seamlessly:
#   hull_color.png      base colour (sRGB)
#   hull_normal.png     tangent-space normal map, OpenGL / glTF (+Y up)
#   hull_roughness.png  glTF metallicRoughness: G roughness, B metallic (0)
#   hull_preview.png    the colour 2 x 2, to check the seams
# The streaks run along the texture's U (across): lay the wings' UV islands lengthwise along U.
#
# --stripes N: the same skin with N horizontal stripes over it (ribbed grooves, as on the reference's wing tips),
# written as stripes_color.png, stripes_normal.png, stripes_roughness.png and stripes_preview.png. The stripes run
# along U and repeat up V; --wobble bends them (0: ruler-straight), --groove is how dark the grooves are.
#
# Every pattern is filtered white noise (FFT), whole cycles per side only, so it repeats exactly at the edges.
import argparse, os, struct, zlib
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--size', type=int, default=2048)
ap.add_argument('--seed', type=int, default=1)
ap.add_argument('--stretch', type=float, default=7.0, help='how much longer the streaks are than wide')
ap.add_argument('--streaks', type=float, default=0.45, help='how dark the streaks are, 0..1')
ap.add_argument('--bump', type=float, default=3.0, help='normal map strength')
ap.add_argument('--stripes', type=int, default=0, help='horizontal stripes per tile (0: the plain hull)')
ap.add_argument('--wobble', type=float, default=0.5, help='how much the stripes bend')
ap.add_argument('--groove', type=float, default=0.6, help='how dark the stripes\' grooves are, 0..1')
args = ap.parse_args()
N = args.size
rng = np.random.default_rng(args.seed)

k1 = np.fft.fftfreq(N) * N                       # whole cycles across the square
KX, KY = np.meshgrid(k1, k1)                      # KX along U (columns), KY along V (rows)


def field(lo, hi, beta=1.0, stretch=1.0):
    """Seamless noise with features of lo..hi cycles per side (a 1/f^beta falloff); stretch > 1 draws them long along U."""
    k = np.sqrt((KX * stretch) ** 2 + KY ** 2)
    k[0, 0] = 1
    amp = k ** -beta * np.exp(-(k / hi) ** 2) * (1 - np.exp(-(k / lo) ** 2))
    amp[0, 0] = 0
    f = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * amp))
    return (f - f.mean()) / f.std()


def sample(img, dy, dx):
    """img read at each pixel moved by (dy, dx) pixels, wrapping round (bilinear)."""
    y = np.arange(N)[:, None] + dy
    x = np.arange(N)[None, :] + dx
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int)
    fy, fx = y - y0, x - x0
    a = img[y0 % N, x0 % N] * (1 - fx) + img[y0 % N, (x0 + 1) % N] * fx
    b = img[(y0 + 1) % N, x0 % N] * (1 - fx) + img[(y0 + 1) % N, (x0 + 1) % N] * fx
    return a * (1 - fy) + b * fy


def unit(f, lo=1, hi=99):
    a, b = np.percentile(f, [lo, hi])
    return np.clip((f - a) / (b - a), 0, 1)


# the patterns
warp = N * 0.015
mottle = field(2, 24, 1.2)
mottle = unit(sample(mottle, field(2, 8) * warp, field(2, 8) * warp))   # bent: blotches, not clouds
patches = unit(field(1, 4, 1.2))                                          # big colour areas
streak = unit(sample(field(2, 40, 1.0, args.stretch), field(1, 6) * warp, 0))  # long bands along U
grain = unit(field(40, N / 6, 0.8))                                       # fine skin

# colour: a ramp over the mottle, a lilac cast over some patches, darker in the streaks
hexes = ['#262a63', '#3d4894', '#6f7fc8', '#8fb2df', '#b4dcef']
stops = np.array([0.0, 0.3, 0.6, 0.88, 1.0])
ramp = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in hexes])
t = np.clip(0.15 + mottle * 0.75 + grain * 0.1, 0, 1)
colour = np.stack([np.interp(t, stops, ramp[:, c]) for c in range(3)], -1)
lilac = np.array([0x8a, 0x6f, 0xb5]) / 255
cast = np.clip((patches - 0.55) * 2.5, 0, 1)[..., None] * 0.45
colour = colour * (1 - cast) + lilac * cast
vein = np.clip((streak - 0.45) * 1.8, 0, 1) ** 1.5 * (0.4 if args.stripes else 1)   # the darker half of the bands, soft-edged (faint under stripes)
navy = ramp[0]
colour = colour * (1 - args.streaks * vein[..., None]) + navy * args.streaks * vein[..., None]   # toward navy, not grey
colour *= (0.96 + 0.08 * grain)[..., None]
height = 0.2 * grain + 0.5 * (1 - vein) + 0.3 * mottle

if args.stripes:
    # each stripe a rounded rib with a narrow groove between, bent a little and each its own shade; the ribs'
    # tops catch the light (paler), the grooves go navy. Whole stripes per tile and seamless bends: it tiles.
    period = N / args.stripes
    bend = field(1, 5) * period * 0.35 * args.wobble + field(4, 16, 1.2) * period * 0.08 * args.wobble
    row = np.arange(N)[:, None] + bend
    phase = (row / period) % 1.0                       # 0..1 across each stripe
    index = np.floor(row / period).astype(int) % args.stripes
    shade = rng.uniform(0.75, 1.0, args.stripes)[index]    # each stripe a little lighter or darker
    across = np.sin(np.pi * phase)                         # 0 at the grooves, 1 mid-rib (the colour's shading)
    rib = across ** 0.6                                    # the rib's rounded, fuller shape (its bumps)
    groove = np.clip(1 - across / 0.45, 0, 1)              # the dark band between ribs
    pale = ramp[-1]
    top = np.clip((across - 0.8) * 5, 0, 1) * 0.25       # a pale sheen along each rib's top
    colour = colour * (shade * (0.7 + 0.3 * across))[..., None]   # each rib shaded across, darker to its edges
    colour = colour * (1 - top[..., None]) + pale * top[..., None]
    colour = colour * (1 - args.groove * groove[..., None]) + navy * args.groove * groove[..., None]
    height = 0.6 * rib * shade + 0.4 * height
    vein = np.maximum(vein, groove)

# height -> normal (central differences, wrapping round)
dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / 2
drow = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
s = args.bump * N / 256                          # the same look at any size
normal = np.stack([-dx * s, drow * s, np.ones_like(height)], -1)   # V up = rows down: +drow
normal /= np.linalg.norm(normal, axis=-1, keepdims=True)

roughness = np.clip(0.6 + 0.15 * (mottle - 0.5) + 0.15 * vein - 0.1 * grain, 0, 1)


def png(path, rgb):
    """An 8-bit RGB PNG (no Pillow needed)."""
    data = (np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)
    h, w = data.shape[:2]
    raw = b''.join(b'\0' + data[y].tobytes() for y in range(h))
    chunk = lambda tag, body: struct.pack('>I', len(body)) + tag + body + struct.pack('>I', zlib.crc32(tag + body))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                + chunk(b'IDAT', zlib.compress(raw, 6)) + chunk(b'IEND', b''))


os.makedirs(args.out, exist_ok=True)
name = 'stripes' if args.stripes else 'hull'
png(os.path.join(args.out, f'{name}_color.png'), colour)
png(os.path.join(args.out, f'{name}_normal.png'), normal * 0.5 + 0.5)
png(os.path.join(args.out, f'{name}_roughness.png'), np.stack([np.zeros_like(roughness), roughness, np.zeros_like(roughness)], -1))
half = colour[::2, ::2]
png(os.path.join(args.out, f'{name}_preview.png'), np.tile(half, (2, 2, 1)))
print('written to', args.out)
