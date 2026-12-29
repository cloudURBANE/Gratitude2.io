"""Makes the school's texture sheet and sky from the scans in tools/school/tex and the bunker's own sheet: python3 tools/school/tex.py"""
import os, numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)); SRC = H + '/tex/'; A = H + '/../../assets/'; OUT = H + '/../../maps/frostbell/'; os.makedirs(OUT, exist_ok=True)
# layer: scan, gain, gamma, tint. The other layers (creatures, guns, chest) stay exactly as in the bunker.
LAY = {3: ('ashlar', 1.5, .86, (.97, 1., 1.05)), 12: ('trim', 1.5, .86, (.99, 1., 1.03)), 18: ('cobble', 1.45, .85, (.97, 1., 1.05)), 19: ('snow', .95, 1, (1, 1, 1)), 21: ('slate', 1.7, .85, (.95, 1., 1.08)), 22: ('iron', 1.6, .8, (1, 1, 1)), 23: ('copper', .8, 1, (1, 1, 1)), 2: ('rock', 1.2, .9, (.96, 1, 1.06)), 7: ('trim', 1.15, .9, (1.02, 1, .97))}
sheets = {k: np.asarray(Image.open(A + k + '.webp').convert('RGB')).astype(np.float32) / 255 for k in ('albedo', 'nx', 'ny', 'rough', 'metal')}
load = lambda n: np.asarray(Image.open(SRC + n + '.jpg').convert('RGB').resize((512, 512), Image.LANCZOS)).astype(np.float32) / 255
def cell(l): return slice((l // 4) * 512, (l // 4) * 512 + 512), slice((l % 4) * 512, (l % 4) * 512 + 512)
for l, (n, g, y, t) in LAY.items():
    c = cell(l); d = np.clip(load(n + '_d') ** y * g * np.array(t), 0, 1); nr = load(n + '_n'); r = load(n + '_r')
    if l == 7: d = np.rot90(d); nr = np.rot90(nr); nr = np.stack([1 - nr[..., 1], nr[..., 0], nr[..., 2]], -1); r = np.rot90(r)       # flagstones: the same dressed stone, laid across
    sheets['albedo'][c] = d; ao = .55 + .45 * r[..., :1]; sheets['albedo'][c] *= ao if n != 'snow' else 1
    sheets['nx'][c] = nr[..., :1]; sheets['ny'][c] = nr[..., 1:2]; sheets['rough'][c] = r[..., 1:2]; sheets['metal'][c] = r[..., 2:3] if n in ('iron', 'copper') else 0
def tone(l, sat, gain, tint):                                                 # winter light has no use for desert dust
    c = cell(l); a = sheets['albedo'][c]; m = a.mean(-1, keepdims=True); sheets['albedo'][c] = np.clip((m + (a - m) * sat) * gain * np.array(tint), 0, 1)
def rust(l, k, tint):                                                        # old iron: brown in the pits, not orange paint
    c = cell(l); a = sheets['albedo'][c]; m = a.mean(-1, keepdims=True); w = np.clip((a[..., :1] - a[..., 2:3] - .04) * 5, 0, 1); sheets['albedo'][c] = np.clip(a * (1 - w) * .8 + w * (np.array(tint) * (.55 + m * 1.7) * k + a * .12), 0, 1); sheets['metal'][c] *= 1 - w[..., :1] * .8
rust(22, 1., (.115, .078, .058)); tone(4, .35, 1.0, (1, 1, 1.02)); tone(5, .8, .8, (1, .98, .95)); tone(6, .6, .7, (1, 1, 1)); tone(0, .55, .8, (1, 1, 1)) if False else None
for k, v in sheets.items(): Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + k + '.webp', quality=84 if k == 'albedo' else 80, method=6)
if __name__ == '__main__': print({k: os.path.getsize(OUT + k + '.webp') >> 10 for k in sheets})
