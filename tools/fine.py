#!/usr/bin/env python3
"""The close-up sheets of the bunker and Frostbell: python3 tools/fine.py bunker|frostbell      (Zenith City's: python3 tools/zenith/tex.py hi)
Twice as fine as the plain sheet, with height for relief, for computers only (client/gfx.js). The plain sheet stays the master: every surface keeps its colour and every stone its place. What is added
is the octave the plain sheet has no room for, from the same Poly Haven scan (CC0), and a height: that scan's own, or one worked out from the normals. Writes maps/<map>/hi_{albedo,h,nx,ny,rough}.webp"""
import os, sys, urllib.request, numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = R + '/tools/zenith/.scans'; Q, N = 1024, 512
# layer: scan, how much of its fine grain, its height (or none: from the normals). HI in client/gfx.js lists the same layers in the same order
MAP = dict(bunker=[(0, 'dry_ground_rocks', 1, 1), (1, 'mud_cracked_dry_riverbed_002', 1, 1), (2, 'cliff_side', 1, 1), (3, 'sandstone_blocks_05', 1, 1), (4, 'damaged_plaster', 1, 1), (5, 'weathered_brown_planks', 1, 1), (6, 'rusty_metal_04', 1, 0), (7, 'concrete_floor_damaged_01', 1, 1), (19, 'gravelly_sand', 1, 1), (21, 'rock_face_03', 1, 1)],
  frostbell=[(2, 'mossy_rock', 1, 1), (3, 'concrete_wall_008', .8, 0), (4, 'damaged_plaster', 1, 1), (5, 'weathered_brown_planks', 1, 1), (7, 'concrete_wall_008', .8, 0), (12, 'concrete_wall_008', .8, 0), (18, 'concrete_wall_008', .8, 0), (21, 'concrete_wall_008', .8, 0)])
def get(n, k):
    p = f'{D}/{n}_{k}.jpg'
    if not os.path.exists(p):
        os.makedirs(D, exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{n}_{k}_1k.jpg', headers={'User-Agent': 'texture-fetch/1.0'}), timeout=90) as r: b = r.read()
        with open(p, 'wb') as f: f.write(b)
    return np.asarray(Image.open(p).convert('RGB').resize((Q, Q), Image.LANCZOS)).astype(np.float32) / 255
def size(a, n):      # between the sizes without a seam: the edge wraps
    m = a.shape[0]; e = m // 8; b = np.pad(a, ((e, e), (e, e), (0, 0)), 'wrap'); k = n / m; t = round(b.shape[0] * k); return np.stack([np.asarray(Image.fromarray(b[..., c].astype(np.float32), 'F').resize((t, t), Image.BICUBIC if n > m else Image.LANCZOS)) for c in range(a.shape[2])], -1)[round(e * k):round(e * k) + n, round(e * k):round(e * k) + n]
def rise(nx, ny):
    """Height from a normal map that wraps."""
    f = np.fft; w = f.fftfreq(Q)[None] * 2 * np.pi; v = f.fftfreq(Q)[:, None] * 2 * np.pi; d = w * w + v * v; d[0, 0] = 1; h = f.ifft2((-1j * w * f.fft2(-(nx * 2 - 1)) - 1j * v * f.fft2(ny * 2 - 1)) / d).real; low = f.ifft2(f.fft2(h) * (d > (2 * np.pi * 1.5 / Q) ** 2)).real; return low
def main(m):
    src = R + ('/assets/' if m == 'bunker' else f'/maps/{m}/'); out = f'{R}/maps/{m}/'; os.makedirs(out, exist_ok=True); L = MAP[m]; rows = -(-len(L) // 4); to = {k: np.zeros((Q * rows, Q * 4, 3 if k == 'albedo' else 1), np.float32) for k in ('albedo', 'h', 'nx', 'ny', 'rough')}; low = {k: np.asarray(Image.open(f'{src}{k}.webp').convert('RGB')).astype(np.float32) / 255 for k in ('albedo', 'nx', 'ny', 'rough')}
    for i, (l, n, k, own) in enumerate(L):
        c = slice(l // 4 * N, l // 4 * N + N), slice(l % 4 * N, l % 4 * N + N); g = {q: low[q][c][..., :3 if q == 'albedo' else 1] for q in low}; up = {q: size(v, Q) for q, v in g.items()}; s = dict(albedo=get(n, 'diff'), nor=get(n, 'nor_gl'), rough=get(n, 'rough')[..., :1]); fine = lambda a: a - size(size(a, N), Q)
        if own: a, b = [v - v.mean() for v in (g['albedo'].mean(-1), size(s['albedo'], N).mean(-1))]; print(m, l, n, 'agrees', round(float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum())), 2))
        lum = s['albedo'].mean(-1, keepdims=True); grain = fine(lum) / (size(size(lum, 64), Q) + .08); up['albedo'] = up['albedo'] * np.clip(1 + grain * 1.35 * k, .4, 1.7); up['nx'] += fine(s['nor'][..., :1]) * k; up['ny'] += fine(s['nor'][..., 1:2]) * k; up['rough'] += fine(s['rough']) * k
        h = get(n, 'disp')[..., :1] if own else rise(up['nx'][..., 0], up['ny'][..., 0])[..., None]; a, b = np.percentile(h, 1.5), np.percentile(h, 99 if own else 90); up['h'] = (h - a) / (b - a + 1e-5); at = slice(i // 4 * Q, i // 4 * Q + Q), slice(i % 4 * Q, i % 4 * Q + Q)
        for q in to: to[q][at] = np.clip(up[q], 0, 1)
    for q, v in to.items(): a = (v * 255 + .5).astype(np.uint8); Image.fromarray(a if q == 'albedo' else a[..., 0]).convert('RGB').save(f'{out}hi_{q}.webp', quality=84 if q == 'albedo' else 78, method=6); print(q, os.path.getsize(f'{out}hi_{q}.webp') >> 10, 'KB')
if __name__ == '__main__': [main(m) for m in sys.argv[1:] or MAP]
