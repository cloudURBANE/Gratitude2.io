#!/usr/bin/env python3
"""Packs the photo-scanned materials into a few small images: 24 layers of 512x512, in a 4x6 grid.
usage: textures.py <poly haven download folder> <output folder>
The scans are CC0 from polyhaven.com. Dragon scales, gun steel, bone and cactus skin are generated here."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]
N = 512
rng = np.random.default_rng(7)
def img(p, mode, blur=0):
    im = Image.open(p).convert(mode); im = im.resize((N, N), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255
def sharpen(a, k=0.35):
    b = np.asarray(Image.fromarray((a * 255).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255
    return (a + (a - b) * k).clip(0, 1)
def noise(cells, seed, octaves=4):
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        c = cells * 2 ** o
        if c > N // 2: break
        g = r.random((c, c)).astype(np.float32); g = np.pad(g, ((1, 2), (1, 2)), mode='wrap')
        t = np.arange(N) * c / N; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
        a = g[1 + i][:, 1 + i] * (1 - f)[None] + g[1 + i][:, 2 + i] * f[None]; b = g[2 + i][:, 1 + i] * (1 - f)[None] + g[2 + i][:, 2 + i] * f[None]
        out += amp * (a * (1 - f)[:, None] + b * f[:, None]); tot += amp; amp *= 0.5
    return out / tot
def slope(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    return np.stack([-dx, dy], -1)                       # y up, like the scans
def grade(a, gain=(1, 1, 1), sat=1, gamma=1):
    l = a.mean(-1, keepdims=True); return ((l + (a - l) * sat) ** gamma * np.array(gain, np.float32)).clip(0, 1)
def scan(name, gain=(1, 1, 1), sat=1, gamma=1, metal=0, ao=0.8, rough=1):
    t = f'{SRC}/tex/{name}_'; d = sharpen(img(t + 'diff.jpg', 'RGB')); n = img(t + 'nor.jpg', 'RGB')[..., :2] * 2 - 1
    o = img(t + 'ao.jpg', 'L') if os.path.exists(t + 'ao.jpg') else np.ones((N, N)); r = img(t + 'rough.jpg', 'L') if os.path.exists(t + 'rough.jpg') else np.full((N, N), .8)
    m = metal(d) if callable(metal) else np.full((N, N), metal)
    return grade(d, gain, sat, gamma) * (o ** ao)[..., None], n, (r * rough).clip(0.05, 1), m
def model(name, tex=None, gain=(1, 1, 1), sat=1, gamma=1, rough=1, metal=None):
    t = f'{SRC}/mod/{name}/textures/{tex or name}_'; d = sharpen(img(t + 'diff_1k.jpg', 'RGB'), 0.5); n = img(t + 'nor_gl_1k.jpg', 'RGB')[..., :2] * 2 - 1; a = img(t + 'arm_1k.jpg', 'RGB')
    return grade(d, gain, sat, gamma) * (a[..., :1] ** 0.7), n, (a[..., 1] * rough).clip(0.05, 1), a[..., 2] if metal is None else np.full((N, N), metal)

def scales():
    """Overlapping keeled scales, 14 across. v runs toward the tail."""
    X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N); nx, ny = 14, 18; h = np.full((N, N), -1., np.float32); tone = np.zeros((N, N), np.float32); edge = np.zeros((N, N), np.float32); r = np.random.default_rng(3).random((ny, nx))
    for j in range(-2, ny + 2):                          # later rows sit under earlier ones
        for off in (0,):
            fx = X * nx + (0.5 if j % 2 else 0); i = np.floor(fx); u = (fx - i) * 2 - 1; v = Y * ny - j       # 0..2.1 along the scale
            w = np.sqrt(np.clip(1 - np.clip(v / 1.05 - 1, -1, 1) ** 2, 0, 1)) ** 0.8 * (1 - 0.16 * v); ins = (v > 0) & (v < 2.05) & (np.abs(u) < w * 1.04)
            q = np.abs(u) / np.maximum(w, 1e-3); dome = (1 - q ** 2.6).clip(0, 1) ** 0.6; z = 0.34 * v + 0.42 * dome + 0.2 * np.exp(-(u / 0.1) ** 2) * (v / 2)
            on = ins & (z > h); h = np.where(on, z, h); rr = r[j % ny, (i.astype(int)) % nx]; tone = np.where(on, 0.8 + 0.28 * rr + 0.1 * (v - 1) + 0.12 * np.exp(-(u / 0.12) ** 2), tone); edge = np.where(on, dome, edge)
    h = np.maximum(h, 0); g = noise(48, 5, 3); s = np.asarray(Image.fromarray((h / h.max() * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255
    c = (tone * (0.32 + 0.68 * edge ** 0.5) * (0.86 + 0.28 * g)).clip(0, 1.2) / 1.2; n = slope(s + g * 0.03, 7.5)
    return np.stack([c * 1.0, c * 0.97, c * 0.9], -1), n, 0.34 + 0.35 * (1 - edge) + 0.18 * g, np.zeros((N, N))
def steel():
    g = noise(6, 21, 6); f = noise(120, 22, 2); sc = np.zeros((N, N), np.float32); r = np.random.default_rng(9)
    for _ in range(170):                                 # hairline scratches
        x, y, a, l = r.random() * N, r.random() * N, r.normal(0.25, 0.5), r.exponential(38); t = np.arange(0, l, 0.7); sc[((y + np.sin(a) * t).astype(int)) % N, ((x + np.cos(a) * t).astype(int)) % N] = r.random() * 0.8 + 0.2
    c = 0.36 + 0.12 * g + 0.06 * f + 0.3 * sc; w = ((g - 0.6) * 6).clip(0, 1); c = c + w * 0.08
    return np.stack([c, c * 1.0, c * 1.03], -1).clip(0, 1), slope(f * 0.05 + g * 0.1 - sc * 0.05, 4), (0.4 + 0.28 * (g - 0.5) + 0.1 * f - 0.12 * sc).clip(0.2, 1), np.full((N, N), 0.92)
def cactus():
    X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N); g = noise(10, 31, 5); c = np.stack([0.34 + 0.14 * g, 0.42 + 0.14 * g, 0.24 + 0.08 * g], -1); h = g * 0.3; m = np.zeros((N, N), np.float32); r = np.random.default_rng(4)
    for j in range(8):                                   # one areole column per tile, a star of spines each
        cy = (j + 0.5) / 8 * N; cx = N / 2
        for k in range(13):
            a = r.random() * 6.283; l = 22 + r.random() * 38; t = np.arange(0, l, 0.4)
            for o in (0, 1): m[((cy + np.sin(a) * t + o).astype(int)) % N, ((cx + np.cos(a) * t).astype(int)) % N] = 1 - 0.5 * t / l
        d = np.hypot(X * N - cx, (Y * N - cy + N / 2) % N - N / 2); m = np.maximum(m, (1 - d / 9).clip(0, 1))
    scar = ((noise(5, 33, 5) - 0.6) * 7).clip(0, 1)[..., None]; c = c * (1 - 0.55 * scar) + np.array([0.42, 0.34, 0.22]) * 0.55 * scar
    c = c * (1 - m[..., None]) + np.array([0.86, 0.78, 0.6]) * m[..., None]; return c, slope(h + m * 0.6, 3), 0.62 + 0.2 * g, np.zeros((N, N))
def bone():
    g = noise(8, 41, 6); f = noise(30, 42, 4); cr = np.abs(noise(6, 43, 4) - 0.5); k = (1 - cr * 26).clip(0, 1); c = (0.72 + 0.3 * (g - 0.5) - 0.3 * k * (g > 0.5))[..., None] * np.array([1, 0.93, 0.78]); return c, slope(g * 0.4 + f * 0.2 - k * 0.2, 4), 0.5 + 0.35 * g, np.zeros((N, N))
def cloth():
    a, n, r, m = scan('hessian_230', sat=0.0); a = a / a.mean() * 0.5; g = noise(5, 51, 5); return (a * (0.75 + 0.5 * g)[..., None]).clip(0, 1), n * 0.8, np.full((N, N), 0.93), m
warm = (1.05, 0.98, 0.9)
LAYERS = [
    scan('dry_ground_rocks', (0.98, 0.88, 0.78), 0.86), scan('mud_cracked_dry_riverbed_002', (1.0, 0.94, 0.84), 1.1), scan('cliff_side', (1.0, 0.9, 0.84), 0.8), scan('sandstone_blocks_05', (0.98, 0.88, 0.74), 1.1),
    scan('damaged_plaster', (0.86, 0.8, 0.7), 0.8), scan('weathered_brown_planks', (1.05, 1, 0.92)), scan('rusty_metal_04', metal=lambda d: (1 - (d[..., 0] - d[..., 2]) * 3).clip(0, 0.8), sat=0.85), scan('concrete_floor_damaged_01', (1.25, 1.12, 0.95)),
    cloth(), scan('fabric_leather_02', sat=0.25), scales(), steel(),
    cactus(), bone(), model('service_pistol', gamma=0.85), model('bolt_action_rifle_7_62', gamma=0.85),
    model('bolt_action_rifle_7_62', 'bolt_action_rifle_7_62_accesories', gamma=0.85), model('antique_katana_01'), model('barrel_03', sat=0.8), model('wooden_crate_02', gain=warm),
    model('treasure_chest'), model('namaqualand_boulder_04', gain=(1.02, 0.94, 0.86)), model('old_military_crate'), model('dead_quiver_trunk'),
]
W, H = 4, (len(LAYERS) + 3) // 4; A = np.zeros((H * N, W * N, 3), np.float32); X = np.full((H * N, W * N), 0.5, np.float32); Y = X.copy(); R = X.copy(); M = X * 0
for i, (a, n, r, m) in enumerate(LAYERS):
    s = np.s_[i // W * N:(i // W + 1) * N, i % W * N:(i % W + 1) * N]; n = n / np.maximum(1, np.sqrt((n ** 2).sum(-1, keepdims=True)) / 0.97); A[s] = a; X[s] = n[..., 0] * 0.5 + 0.5; Y[s] = n[..., 1] * 0.5 + 0.5; R[s] = r; M[s] = m
os.makedirs(OUT, exist_ok=True); total = 0
def save(a, name, q):
    global total
    im = Image.fromarray((a * 255 + 0.5).clip(0, 255).astype('uint8')); im.save(f'{OUT}/{name}.webp', quality=q, method=6); s = os.path.getsize(f'{OUT}/{name}.webp'); total += s; print(name, s // 1024, 'KB')
save(A, 'albedo', 58); save(X, 'nx', 34); save(Y, 'ny', 34); save(R, 'rough', 22); save(M, 'metal', 12)
if len(sys.argv) > 3: Image.fromarray((A * 255).clip(0, 255).astype('uint8')).resize((W * 256, H * 256)).save(sys.argv[3])

# Sky: the real panorama from the zenith to 14 degrees under the horizon, graded toward dusty evening.
Image.MAX_IMAGE_PIXELS = None
im = Image.open(f'{SRC}/cand/sky_goegap_road.jpg').convert('RGB'); w, h = im.size; im = im.crop((0, 0, w, int(h * (90 + 14) / 180))).resize((2048, 592), Image.LANCZOS)
s = np.asarray(im, np.float32) / 255; s = s ** 2.2; l = s.mean(-1, keepdims=True); up = 1 - np.linspace(0, 104 / 90, 592)[:, None, None]
s = (l + (s - l) * 0.72); s = s * (np.array([1.12, 0.93, 0.74]) * (1 - up.clip(0, 1)) + np.array([0.92, 0.9, 0.86]) * up.clip(0, 1)); s = s.clip(0, 1) ** (1 / 2.2)
save(s, 'sky', 62); print('total', total // 1024, 'KB')
