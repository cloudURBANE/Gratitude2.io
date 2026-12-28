# Quick tone map of EXR frames for reviews: python look.py out.png a.exr b.exr ... [--cols n]
import sys, os; sys.path[:0] = os.environ.get('FILM_LIB', '').split(':')
import numpy as np, OpenEXR
from PIL import Image
def load(p): f = OpenEXR.File(p); c = f.channels(); return next(np.asarray(v.pixels) for k, v in sorted(c.items(), key=lambda q: 'Combined' not in q[0]) if v.pixels.ndim == 3)[..., :3].astype(np.float32)
def aces(x): return np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1)
if __name__ == '__main__':
    a = sys.argv[2:]; cols = int(a[a.index('--cols') + 1]) if '--cols' in a else 2; ps = [p for p in a if p.endswith(('.exr', '.png')) and os.path.exists(p)]; im = [np.asarray(Image.open(p))[..., :3] if p.endswith('.png') else (aces(load(p)) ** (1 / 2.2) * 255).astype(np.uint8) for p in ps]; cols = min(cols, len(im)); h, w = im[0].shape[:2]; r = -(-len(im) // cols); S = np.zeros((r * h, cols * w, 3), np.uint8)
    for i, m in enumerate(im): S[i // cols * h:i // cols * h + h, i % cols * w:i % cols * w + w] = m
    m = int(a[a.index('--width') + 1]) if '--width' in a else S.shape[1]; Image.fromarray(S).resize((m, S.shape[0] * m // S.shape[1])).save(sys.argv[1], quality=88)
