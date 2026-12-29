"""Materials that are made here from numbers alone, 512x512 each. Used by textures.py (full bake) and by ../layer.py (swap one layer in place).
A layer is (albedo HxWx3, normal HxWx2 in -1..1 with y up, roughness, metalness)."""
import numpy as np
from PIL import Image, ImageFilter
N = 512
def noise(cells, seed, octaves=4, h=N, w=N, cw=None):
    """Tiling value noise; cw gives another cell count sideways, for streaks."""
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1; tot = 0; cw = cw or cells
    for o in range(octaves):
        cy, cx = cells * 2 ** o, cw * 2 ** o
        if cy > h // 2 or cx > w // 2: break
        g = r.random((cy, cx)).astype(np.float32); g = np.pad(g, ((0, 1), (0, 1)), mode='wrap')
        ty, tx = np.arange(h) * cy / h, np.arange(w) * cx / w; i, j = ty.astype(int), tx.astype(int); f, k = ty - i, tx - j; f = (f * f * (3 - 2 * f))[:, None]; k = (k * k * (3 - 2 * k))[None]
        a = g[i][:, j] * (1 - k) + g[i][:, j + 1] * k; b = g[i + 1][:, j] * (1 - k) + g[i + 1][:, j + 1] * k; out += amp * (a * (1 - f) + b * f); tot += amp; amp *= 0.5
    return out / tot
def slope(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    return np.stack([-dx, dy], -1)
def soft(a, r):
    lo, hi = float(a.min()), float(a.max()) + 1e-6; return np.asarray(Image.fromarray(((a - lo) / (hi - lo) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255 * (hi - lo) + lo
def smooth(a, b, x): t = ((x - a) / (b - a)).clip(0, 1); return t * t * (3 - 2 * t)
def grey(v, tone=(1, 1, 1)): return v[..., None] * np.array(tone, np.float32)

# Rows of the pistol layer. tools/bake/pistol.mjs maps its faces with the same numbers.
GRIP, POLY, SLIDE, EDGE, STEEL, BRASS = (0, 235), (235, 335), (335, 429), (429, 455), (455, 483), (483, 512)
def pistol():
    """One sheet for the whole pistol. u runs along the part and wraps; every material keeps to its own band of rows."""
    a = np.zeros((N, N, 3), np.float32); n = np.zeros((N, N, 2), np.float32); r = np.full((N, N), 0.6, np.float32); m = np.zeros((N, N), np.float32); Y, X = np.mgrid[0:N, 0:N].astype(np.float32); rng = np.random.default_rng(19)
    def put(band, c, nn, rr, mm): s = slice(*band); a[s] = c[s] if c.ndim == 3 else grey(c[s]); n[s] = nn[s]; r[s] = rr[s]; m[s] = mm if np.isscalar(mm) else mm[s]
    # glass-filled polymer: a fine pebbled mould grain, short pale fibres near the skin, slow gloss changes where it has been handled
    grain = soft(rng.random((N, N)), 0.9); grain = (grain - grain.mean()) / grain.std(); wide = noise(7, 2, 5); fib = np.zeros((N, N), np.float32)
    for _ in range(1500):
        x, y, g, l = rng.random() * N, rng.random() * N, rng.random() * 3.14, 2 + rng.random() * 5; t = np.arange(0, l, 0.6); fib[(y + np.sin(g) * t).astype(int) % N, (x + np.cos(g) * t).astype(int) % N] = 0.4 + rng.random() * 0.6
    base = 0.128 + 0.006 * grain + 0.022 * (wide - 0.5) + 0.02 * fib; pn = slope(grain * 0.10 + fib * 0.1, 1.0); pr = 0.50 + 0.035 * grain + 0.14 * (wide - 0.5) - 0.10 * fib
    put(POLY, grey(base, (1, 1, 1.03)), pn, pr, 0)
    # grip panel: u = down the grip, v = front to back. Irregular raised points inside a moulded border.
    p = 4.4; ci, cj = np.floor(X / p), np.floor(Y / (p * 0.866)); best = np.full((N, N), 9.0, np.float32); tone = np.zeros((N, N), np.float32); jit = rng.random((80, 120, 3)).astype(np.float32)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            j, i = cj + dj, ci + di; q = jit[(j.astype(int)) % 80, (i.astype(int)) % 120]; cx = (i + 0.5 + 0.5 * (j % 2) - 0.25 + (q[..., 0] - 0.5) * 0.42) * p; cy = (j + 0.5 + (q[..., 1] - 0.5) * 0.42) * p * 0.866; d = np.hypot(X - cx, Y - cy) / (p * 0.5); on = d < best; best = np.where(on, d, best); tone = np.where(on, q[..., 2], tone)
    bump = (1 - smooth(0.42, 0.98, best)) * (0.8 + 0.2 * tone)
    v = Y / 233; e = np.minimum(np.minimum(X - 62 - 60 * smooth(0.35, 0.0, v) - 34 * smooth(0.6, 1, v), 496 - X), np.minimum(Y - 25, 209 - Y)); inside = smooth(0, 3.5, e); lip = np.exp(-((e + 3.5) / 2.2) ** 2)
    hand = smooth(0.45, 0.8, noise(4, 8, 4)); h = bump * inside * 1.0 - lip * 0.55; c = base * (1 - 0.5 * inside * (1 - bump)) + inside * bump ** 2 * (0.012 + 0.025 * hand) - lip * 0.035
    put(GRIP, grey(c, (1, 1, 1.03)), slope(h, 0.62) + pn * 0.6, pr + 0.05 * inside - 0.17 * inside * bump * hand + 0.1 * lip, 0)
    # slide: gunmetal. Dark, but bright enough to mirror the room, which is what makes it read as steel. v = 0 and 1 are the long edges, where the finish has rubbed through.
    # Its normals stay dead flat: the sheets are lossy, and faint relief comes back as blotches that ruin a clean reflection.
    s0, s1 = SLIDE; v = ((Y - s0) / (s1 - s0)).clip(0, 1); blast = soft(rng.random((N, N)), 0.7); blast = (blast - blast.mean()) / blast.std(); slow = noise(5, 31, 5); rub = noise(26, 32, 3, cw=4); chip = noise(40, 33, 4); fine = noise(90, 34, 2, cw=30)
    edge = np.minimum(v, 1 - v) * (s1 - s0); wear = 0.7 * smooth(0.62, 0.80, chip * 0.42 + fine * 0.2 + 0.36 * np.exp(-edge / 1.6) + 0.02); halo = np.exp(-edge / 8)
    scr = np.zeros((N, N), np.float32)
    for _ in range(46): x, y, g, l = rng.random() * N, s0 + rng.random() * 92, rng.normal(0, 0.12), 10 + rng.exponential(45); t = np.arange(0, l, 0.6); yy = (y + np.sin(g) * t).astype(int).clip(s0, s1 - 1); scr[yy, (x + np.cos(g) * t).astype(int) % N] = np.maximum(scr[yy, (x + np.cos(g) * t).astype(int) % N], (0.15 + rng.random() * 0.5) * np.sin(np.pi * (t / l)))
    c = 0.232 + 0.005 * blast + 0.02 * (slow - 0.5) + 0.035 * halo * rub + 0.05 * scr; c = c * (1 - wear) + (0.50 + 0.1 * chip) * wear
    put(SLIDE, grey(c, (0.985, 0.995, 1.03)), n * 0, 0.30 + 0.02 * blast + 0.10 * (slow - 0.5) - 0.06 * halo * rub - 0.06 * wear - 0.08 * scr, 1.0)
    # machined edges: v across, brightest along the middle, broken up so it never reads as an outline
    e0, e1 = EDGE; v = 1 - np.abs((Y - e0) / (e1 - e0) * 2 - 1); w = 0.75 * smooth(0.50, 0.80, noise(16, 41, 5, cw=9) * 0.62 + noise(60, 42, 2) * 0.2 + v * 0.22); c = 0.27 * (1 - w) + (0.52 + 0.1 * fine) * w
    put(EDGE, grey(c, (0.99, 0.995, 1.02)), n * 0, 0.34 - 0.10 * w + 0.03 * blast, 1.0)
    # bare steel, turned: fine rings across u, a little heat straw and blue
    ring = np.asarray(rng.random((1, N)), np.float32).repeat(N, 0); ring = soft(ring, 0.6); ring = (ring - ring.mean()) / ring.std(); heat = noise(3, 51, 3)
    c = grey(0.70 + 0.022 * ring + 0.10 * (slow - 0.5)) * (1 + (heat - 0.5)[..., None] * np.array([0.10, 0.0, -0.10], np.float32)); put(STEEL, c, slope(ring * 0.05 + blast * 0.012, 1.0), 0.27 + 0.025 * ring + 0.12 * (slow - 0.5), 1.0)
    # cartridge brass
    c = grey(0.90 + 0.10 * (slow - 0.5) + 0.02 * ring, (1.0, 0.80, 0.43)); put(BRASS, c, slope(ring * 0.03 + noise(20, 61, 3) * 0.25, 1.0), 0.24 + 0.16 * (slow - 0.4) + 0.02 * ring, 1.0)
    return a.clip(0, 1), n, r.clip(0.05, 1), m

# Photographed ground and rock: gain, saturation, shade between the grains
SCANS = {'gravelly_sand': ((1.25, 1.2, 1.12), 0.72, 0.7), 'rock_face_03': ((1.3, 1.18, 1.06), 0.9, 0.8)}
def scan(folder, name):
    def im(k, mode): return np.asarray(Image.open(f'{folder}/{name}_{k}.jpg').convert(mode).resize((N, N), Image.LANCZOS), np.float32) / 255
    gain, sat, ao = SCANS[name]; d = im('diff', 'RGB'); l = d.mean(-1, keepdims=True); d = ((l + (d - l) * sat) * np.array(gain, np.float32) * im('ao', 'L')[..., None] ** ao).clip(0, 1)
    return d, im('nor', 'RGB')[..., :2] * 2 - 1, im('rough', 'L').clip(0.05, 1), np.zeros((N, N), np.float32)
