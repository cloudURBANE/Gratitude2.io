"""The G19's material sheet at 2048 for the Frostbell map, from the same recipe as the bunker's (../bake/layers.py).   python3 tools/frostbell/glock.py"""
import os, re, sys, numpy as np; from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); s = open(R + '/bake/layers.py').read()
def sub(a, b):
    global s
    assert a in s, a; s = s.replace(a, b)
sub('N = 512\n', 'N = 2048\n'); sub('GRIP, POLY, SLIDE, EDGE, STEEL, BRASS = (0, 235), (235, 335), (335, 429), (429, 455), (455, 483), (483, 512)', 'GRIP, POLY, SLIDE, EDGE, STEEL, BRASS = [(4 * a, 4 * b) for a, b in ((0, 235), (235, 335), (335, 429), (429, 455), (455, 483), (483, 512))]')
sub('Y, X = np.mgrid[0:N, 0:N].astype(np.float32)', 'Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / 4')                     # the drawing keeps its size; only the grid it is drawn on is finer
sub('v = ((Y - s0) / (s1 - s0)).clip(0, 1)', 'v = ((Y * 4 - s0) / (s1 - s0)).clip(0, 1)'); sub('(Y - e0) / (e1 - e0)', '(Y * 4 - e0) / (e1 - e0)'); sub('edge = np.minimum(v, 1 - v) * (s1 - s0)', 'edge = np.minimum(v, 1 - v) * 94')
sub('slope(h, 0.62)', 'slope(h, 2.4)'); sub('range(1500)', 'range(9000)'); sub('l = rng.random() * N, rng.random() * N, rng.random() * 3.14, 2 + rng.random() * 5', 'l = rng.random() * N, rng.random() * N, rng.random() * 3.14, 5 + rng.random() * 14')
sub('range(46)', 'range(120)'); sub('rng.random() * 92, rng.normal(0, 0.12), 10 + rng.exponential(45)', 'rng.random() * 370, rng.normal(0, 0.12), 30 + rng.exponential(150)')
g = {}; exec(compile(s, 'layers', 'exec'), g); a, n, r, m = g['pistol'](); n = n / np.maximum(1, np.sqrt((n ** 2).sum(-1, keepdims=True)) / .97); z = np.sqrt(np.maximum(.05, 1 - (n ** 2).sum(-1)))
f = lambda x: Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1')); T = R + '/../maps/frostbell/tex/glock_'
for k, i, q in (('d', f(a), 88), ('n', f(np.stack([n[..., 0], n[..., 1], z], -1) * .5 + .5), 88), ('r', f(np.stack([np.ones_like(r), r, m], -1)), 88)):
    i.save(T + k + '.jpg', quality=q, subsampling=0); i.resize((1024, 1024), Image.LANCZOS).save(T + k + '_m.jpg', quality=q, subsampling=0); print(k, os.path.getsize(T + k + '.jpg') // 1024, 'KB')
