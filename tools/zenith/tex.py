"""Makes the texture sheet, the signs and the sky of Zenith City from the scans in tools/zenith/tex (Poly Haven, CC0) and the bunker's own sheet: python3 tools/zenith/tex.py [sky]
Scans that are painted (metal, siding, drywall ...) are made neutral here, so that paint() in the kit gives them their colour."""
import os, sys, numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); SRC = H + '/tex/'; A = H + '/../../assets/'; OUT = H + '/../../maps/zenith/'; os.makedirs(OUT, exist_ok=True); S = 512
# layer: scan, mean brightness wanted, how much of its own colour it keeps, contrast, tint
LAY = {2: ('concrete', .44, .35, 1.1, (1, .99, .96)), 3: ('block', .5, .15, 1.25, (1, 1, .98)), 7: ('floor', .36, .5, 1.3, (1, 1, 1)), 12: ('siding', .56, 0, 1.1, (1, 1, 1)), 18: ('asphalt', .25, .3, 1.15, (.97, 1, 1.03)), 19: ('snow', .8, .8, .8, (1, 1, 1)), 21: ('brick', .33, .85, 1.15, (1, .95, .92)),
  22: ('metal', .52, .0, 1.1, (1, 1, 1)), 23: ('brownstone', .3, .5, 1.2, (1.08, .98, .9)), 24: ('carpet', .34, .1, .7, (1, 1, 1)), 25: ('tile', .74, .25, 1.1, (1, 1, .98)), 27: ('sidewalk', .4, .25, 1.2, (1, 1, 1)), 28: ('gravel', .3, .3, 1.3, (1, 1, 1)), 29: ('drywall', .72, .1, 1.1, (1, 1, .99))}
def load(n): return np.asarray(Image.open(SRC + n + '.jpg').convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float32) / 255
def cell(l): return slice((l // 4) * S, (l // 4) * S + S), slice((l % 4) * S, (l % 4) * S + S)
def blur(a, r):
    f = np.fft.rfft2(a, axes=(0, 1)); y = np.fft.fftfreq(a.shape[0])[:, None]; x = np.fft.rfftfreq(a.shape[1])[None]; g = np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)); return np.fft.irfft2(f * (g[..., None] if a.ndim == 3 else g), s=a.shape[:2], axes=(0, 1))
def normal(h, k): return np.clip(.5 - np.stack([(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k], -1), 0, 1)
FINE = ('asphalt', 'sidewalk', 'snow', 'brick', 'concrete', 'block', 'siding', 'metal', 'gravel', 'drywall', 'tile', 'floor')      # the order of the close-up sheet; HI in client/gfx.js says the same
def fine():
    """The close-up sheet: twelve surfaces at 1024 with their height, for machines with room for it (client/gfx.js). Same scans and same colours as the plain sheet, so nothing changes but the detail."""
    from scans import scan
    Q = 1024; to = {k: np.zeros((Q * 3, Q * 4, 3 if k == 'albedo' else 1), np.float32) for k in ('albedo', 'h', 'nx', 'ny', 'rough')}; low = np.asarray(Image.open(OUT + 'albedo.webp').convert('RGB')).astype(np.float32) / 255; lay = {v[0]: k for k, v in LAY.items()}; lr = np.asarray(Image.open(OUT + 'rough.webp').convert('L')).astype(np.float32) / 255
    for i, n in enumerate(FINE):
        g8 = lambda k, m='RGB': np.asarray(Image.open(scan(n, k)).convert(m).resize((Q, Q), Image.LANCZOS)).astype(np.float32) / 255
        _, want, keep, con, tint = LAY[lay[n]]; d, r, h, nn = g8('d'), g8('r', 'L'), g8('h', 'L'), g8('n'); g = d.mean(-1, keepdims=True); d = g + (d - g) * keep
        if n in ('siding', 'metal', 'drywall', 'concrete', 'snow'): d = d - blur(d, 120) + d.mean((0, 1))
        if n == 'snow': d = np.maximum(d, np.percentile(d, 12))
        if n == 'drywall': d = d.mean((0, 1)) + (d - d.mean((0, 1))) * .3
        d = (d / d.mean() - 1) * con + 1; at = cell(lay[n]); was = low[at]; d = d * (was.mean((0, 1)) / d.mean((0, 1))); k = was.std() / max(d.std(), 1e-4); d = d.mean((0, 1)) + (d - d.mean((0, 1))) * np.clip(k, .8, 1.25)
        nn = .5 + (nn - .5) * dict(drywall=.35, concrete=.7, metal=.6, snow=.8).get(n, 1); a, b = np.percentile(h, 1), np.percentile(h, 99.5); h = np.clip((h - a) / (b - a + 1e-5), 0, 1); r = r * lr[at].mean() / r.mean(); c = slice(i // 4 * Q, i // 4 * Q + Q), slice(i % 4 * Q, i % 4 * Q + Q)
        for k, v in dict(albedo=d, h=h[..., None], nx=nn[..., :1], ny=nn[..., 1:2], rough=r[..., None]).items(): to[k][c] = np.clip(v, 0, 1)
    for k, v in to.items(): a = (v * 255 + .5).astype(np.uint8); Image.fromarray(a if k == 'albedo' else a[..., 0]).convert('RGB').save(f'{OUT}hi_{k}.webp', quality=86 if k == 'albedo' else 80, method=6)
def main():
    if 'signs' in sys.argv[1:]:                                                     # only the sign sheet, the rest as it is
        signsheet(); return
    if 'hi' in sys.argv[1:]: fine(); return
    sheets = {}
    for k in ('albedo', 'nx', 'ny', 'rough', 'metal'):
        a = np.asarray(Image.open(A + k + '.webp').convert('RGB')).astype(np.float32) / 255; b = np.zeros((S * 8, S * 4, 3), np.float32); b[:a.shape[0]] = a; sheets[k] = b
    def put(l, d, n, r, m=0.): c = cell(l); sheets['albedo'][c] = np.clip(d, 0, 1); sheets['nx'][c] = n[..., :1]; sheets['ny'][c] = n[..., 1:2]; sheets['rough'][c] = np.asarray(r)[..., None] if np.ndim(r) == 2 else r; sheets['metal'][c] = m
    for l, (n, want, keep, con, tint) in LAY.items():
        d = load(n + '_d'); r = load(n + '_r'); g = d.mean(-1, keepdims=True); d = g + (d - g) * keep
        if n in ('siding', 'metal', 'drywall', 'concrete', 'snow'): d = d - blur(d, 60) + d.mean((0, 1))                    # big stains would show the repeat
        if n == 'snow': d = np.maximum(d, np.percentile(d, 12))                                # no black twigs in the drifts
        if n == 'drywall': d = d.mean((0, 1)) + (d - d.mean((0, 1))) * .3
        mu = d.mean((0, 1)); d = (d / mu.mean() - 1) * con + 1; d = d * want * np.array(tint) * (.55 + .45 * r[..., :1]) / np.mean(.55 + .45 * r[..., 0]); nn = load(n + '_n'); nn = .5 + (nn - .5) * dict(drywall=.35, concrete=.7, metal=.6, snow=.8).get(n, 1); put(l, d, nn, r[..., 1:2], .75 if n == 'steelplate' else 0.)
    rng = np.random.default_rng(5)
    # a hung ceiling: mineral fibre tiles 60 cm wide in a white metal grid, four to a cell each way
    y, x = np.mgrid[0:S, 0:S]; q = S // 4; e = np.minimum(np.minimum(x % q, q - 1 - x % q), np.minimum(y % q, q - 1 - y % q)); pit = blur(rng.random((S, S)), .8); pit = np.clip((pit - np.percentile(pit, 88)) / .06, 0, 1); worm = blur(rng.random((S, S)), 2.2); worm = np.clip((worm - np.percentile(worm, 90)) / .02, 0, 1); hole = np.maximum(pit * .8, worm * .5) * (e > 4)
    age = np.repeat(np.repeat(rng.random((4, 4)), q, 0), q, 1); old = blur(rng.random((S, S)), 26); old = (old - old.min()) / np.ptp(old); a = (.80 - .30 * hole - .05 * age) * np.where(e < 4, 1.04, 1) * np.where(e == 4, .5, 1); d = a[..., None] * (1 - np.clip(old - .84, 0, 1)[..., None] * np.array([.5, .8, 1.4])); h = np.where(e < 4, 1., .55) - hole * .35; put(26, d, normal(blur(h, .6), 1.6), np.where(e < 4, .4, .92))
    # terrazzo: marble chips in grey cement, ground flat, with thin brass strips
    P = rng.random((2600, 2)) * S; C = np.array([[.80, .77, .70], [.62, .58, .52], [.42, .38, .35], [.86, .84, .80], [.55, .42, .34], [.24, .23, .24]])[rng.choice(6, 2600, p=[.3, .22, .15, .16, .1, .07])]; from_ = np.stack([y, x], -1).reshape(-1, 2).astype(np.float32)
    try:
        from scipy.spatial import cKDTree; dd, ii = cKDTree(P, boxsize=S).query(from_, k=2); edge = (dd[:, 1] - dd[:, 0]).reshape(S, S); rad = dd[:, 0].reshape(S, S); ii = ii[:, 0].reshape(S, S)
    except ImportError:
        ii = np.zeros((S, S), int); rad = np.full((S, S), 1e9); r2 = rad.copy()
        for i, (py, px) in enumerate(P): Y = np.arange(int(py) - 16, int(py) + 17); X = np.arange(int(px) - 16, int(px) + 17); D = np.hypot(Y[:, None] - py, X[None] - px); g = np.ix_(Y % S, X % S); R0, R1, I0 = rad[g], r2[g], ii[g]; m = D < R0; r2[g] = np.where(m, R0, np.minimum(R1, D)); rad[g] = np.where(m, D, R0); ii[g] = np.where(m, i, I0)
        edge = r2 - rad
    chip = np.clip((edge - 1.3) / 1.2, 0, 1) * (rad < 7.5); base = np.array([.50, .49, .46]) * (.94 + .12 * rng.random((S, S, 1))); d = base * (1 - chip[..., None]) + C[ii] * chip[..., None]; st = (x < 2) | (y < 2); d[st] = (.55, .45, .24); n = normal(blur(rng.random((S, S)), 3) * .3, 1.); put(30, d * .92, n, np.where(st, .35, .3 + .1 * (1 - chip)), 0.)
    put(31, np.full((S, S, 3), .5), np.full((S, S, 2), .5), np.full((S, S), .55)); signsheet(); sheets['metal'][cell(22)] = 0.
    for k, v in sheets.items(): Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + k + '.webp', quality=84 if k == 'albedo' else 78, method=6)
def signsheet():
    """signs.webp, 2048 by 4096: above, the pictures each room has in <name>_signs.py (signs.py); below, the signs of the city (signage_art.py). Alpha is where old paint has gone from a wall."""
    sys.path.insert(0, H); import signs as s, signage_art as g; a = s.sheet(2048).convert('RGBA'); im = Image.new('RGBA', (2048, 4096)); im.paste(a, (0, 0)); im.paste(g.draw(), (0, 2048)); im.save(OUT + 'signs.webp', quality=88, method=6, exact=True)
def sky():
    """Blue hour after the storm: the last ember of light in the south-west, torn cloud moving off over the lake, a few stars. Columns run from east (0) by south, west and north; rows from straight up to 14 degrees under the horizon."""
    W, HH, cut = 2048, 1024, 592; rng = np.random.default_rng(11); v = np.arange(cut)[:, None] / HH * 180.; u = np.arange(W)[None] / W * 360.; el = np.radians(90 - v); az = np.radians(u); d = np.stack([np.cos(el) * np.cos(az), np.sin(el) * np.ones_like(az), np.cos(el) * np.sin(az)], -1); sun = np.array([-.62, .05, .66]); sun /= np.linalg.norm(sun); s = (d * sun).sum(-1); up = np.clip(d[..., 1], -.3, 1)
    top, mid, low = np.array([.012, .028, .075]), np.array([.045, .095, .2]), np.array([.12, .19, .30]); t = np.clip(up, 0, 1)[..., None]; c = low * np.exp(-t * 7) + mid * np.exp(-t * 1.9) * (1 - np.exp(-t * 7)) + top * (1 - np.exp(-t * 1.9))
    g = np.clip(s, 0, 1)[..., None]; hz = np.exp(-np.abs(up)[..., None] * 9); c = c + np.array([.62, .27, .10]) * hz * g ** 5 * .75 + np.array([.30, .20, .20]) * np.exp(-np.abs(up)[..., None] * 4) * g ** 2 * .35
    def fbm(p, oct_=6):
        out = 0; amp = .5; tot = 0
        for o in range(oct_):
            f = 2 ** o; q = p * f; i = np.floor(q).astype(int); w = q - i; w = w * w * (3 - 2 * w); hsh = lambda a, b, e: (np.sin(a * 127.1 + b * 311.7 + e * 74.7 + o * 17.) * 43758.5453) % 1; r = 0
            for a in (0, 1):
                for b in (0, 1):
                    for e in (0, 1): r = r + hsh(i[..., 0] + a, i[..., 1] + b, i[..., 2] + e) * (w[..., 0] if a else 1 - w[..., 0]) * (w[..., 1] if b else 1 - w[..., 1]) * (w[..., 2] if e else 1 - w[..., 2])
            out = out + r * amp; tot += amp; amp *= .52
        return out / tot
    h = np.clip(d[..., 1], .03, 1)[..., None]; pl = np.stack([d[..., 0] / (h[..., 0] + .12) * 1.1, d[..., 2] / (h[..., 0] + .12) * 1.9, np.zeros_like(h[..., 0])], -1); warp = fbm(pl * .8 + 3.1, 4)[..., None]; n = fbm(pl + warp * 1.4); n2 = fbm(pl * 1.03 + warp * 1.4 + np.array([.07, -.12, .0])); den = np.clip((n - .405) * 4.6, 0, 1); den = den * np.clip((up + .02) * 14, 0, 1); edge = np.clip((n - n2) * 6 + .5, 0, 1)
    lightc = np.array([.05, .072, .115]) + np.array([.42, .19, .10]) * (g ** 3) * np.exp(-t * 5) * .9 * edge[..., None] + np.array([.11, .13, .17]) * edge[..., None] * .5 + np.array([.19, .12, .065]) * np.exp(-t * 3.2) * (.55 + .45 * (1 - edge[..., None]))      # the last term: the town lights the clouds from below
    c = c + np.array([.13, .085, .05]) * hz * .55
    c = c * (1 - den[..., None] * .92) + lightc * den[..., None] * .92; st = rng.random((cut, W)) > .99955; c = c + (st * rng.random((cut, W)) ** 3 * np.clip(up * 2.4, 0, 1) * (1 - den))[..., None] * np.array([.55, .6, .75])
    below = np.clip(-d[..., 1] * 12, 0, 1)[..., None]; c = c * (1 - below) + np.array([.03, .045, .075]) * below; c = np.sqrt(np.clip(c * 1.05, 0, 1)); Image.fromarray((c * 255 + rng.random(c.shape)).clip(0, 255).astype(np.uint8)).save(OUT + 'sky.webp', quality=88, method=6)
if __name__ == '__main__':
    if 'sky' not in sys.argv[1:]: main()
    if not {'sheet', 'signs', 'hi'} & set(sys.argv[1:]): sky()
    print({k: os.path.getsize(OUT + k) >> 10 for k in sorted(os.listdir(OUT))})
