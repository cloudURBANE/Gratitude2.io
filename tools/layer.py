#!/usr/bin/env python3
"""Swaps chosen 512x512 layers inside assets/{albedo,nx,ny,rough,metal}.webp for ones made by functions in tools/bake/layers.py. Needs no scans.
usage: tools/layer.py pistol [14=pistol ...]     a bare name uses its usual slot
       tools/layer.py 19=gravelly_sand 21=rock_face_03 --scans <folder>      1k scans from polyhaven.com (CC0) as <folder>/<name>_{diff,nor,rough,ao}.jpg
The sheets are lossy, so every run re-packs all the other layers once more: change all the layers you want in ONE run, starting from the committed files."""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/tools/bake')
import layers
SLOT = {'pistol': 14}; N, W = 512, 4
QUALITY = {'albedo': 58, 'nx': 34, 'ny': 34, 'rough': 22, 'metal': 12}
scans = None
if '--scans' in sys.argv: i = sys.argv.index('--scans'); scans = sys.argv[i + 1]; del sys.argv[i:i + 2]
jobs = [(int(q[0]), q[1]) if len(q) > 1 else (SLOT[q[0]], q[0]) for q in (s.split('=') for s in sys.argv[1:])]
if not jobs: sys.exit(__doc__)
sheet = {k: np.asarray(Image.open(f'{ROOT}/assets/{k}.webp').convert('RGB')).copy() for k in QUALITY}
for i, name in jobs:
    a, n, r, m = getattr(layers, name)() if hasattr(layers, name) else layers.scan(scans, name); n = n / np.maximum(1, np.sqrt((n ** 2).sum(-1, keepdims=True)) / 0.97); s = np.s_[i // W * N:(i // W + 1) * N, i % W * N:(i % W + 1) * N]
    for k, v in (('albedo', a), ('nx', n[..., 0] * 0.5 + 0.5), ('ny', n[..., 1] * 0.5 + 0.5), ('rough', r), ('metal', m)): v = (v * 255 + 0.5).clip(0, 255).astype('uint8'); sheet[k][s] = v if v.ndim == 3 else v[..., None]
for k, q in QUALITY.items():
    p = f'{ROOT}/assets/{k}.webp'; im = Image.fromarray(sheet[k]); (im if k == 'albedo' else im.convert('L')).save(p, quality=q, method=6); print(k, os.path.getsize(p) // 1024, 'KB')
