"""Builds Zenith City in Blender's Python and writes it for the game's baker: python3 tools/zenith/make.py OUT [preview] [only=z1,z8]
Needs: pip install bpy. Then: node tools/zenith.mjs"""
import os, sys, struct, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, shell
T0 = time.time(); D = os.path.dirname(os.path.abspath(__file__)); ONLY = os.environ.get('ONLY')
MODS = [m for m in ('tower', 'lobby', 'basement', 'bowery', 'street', 'floor14', 'city', 'signage') if os.path.exists(os.path.join(D, m + '.py'))]
MODS = [__import__(m) for m in MODS if not ONLY or m in ONLY.split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); shell.build({z for m in MODS for z in getattr(m, 'LIT', ())})        # LIT: the chunks a file brings its own lamps for
for m in MODS: t = time.time(); R.seed(m.__name__); m.build(); print(m.__name__, f'{time.time() - t:.1f}s', len(PARTS), 'parts')
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
# drawable chunks. panes: glass one sees through. far: what is too far off to walk to. The rest are rooms (z0 to z6, z9, z10) and the open parts
CH = ['tower', 'street', 'ave', 'lot', 'city', 'far', 'panes', 'z0', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z9', 'z10', 'car', 'stage'] + [f'door{i}' for i in range(16)]; MI = {m: i for i, m in enumerate(MATERIALS)}; POS, NOR, UV, SN, TI, MA, CK = [[] for _ in range(7)]; RV = [(CH.index(r[0]), np.array(r[1:4]), np.array(r[4:7])) for r in shell.ROOMS]; OPEN = {'z10', 'street', 'ave', 'lot', 'tower', 'city', 'far'}; LOOSE = ('door', 'car', 'stage', 'panes')
proxy = []
ROUND = [c for q in MODS for c in getattr(q, 'COLUMNS', ())]
for o in PARTS:
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    if not n: continue
    a = lambda src, at, k, t=np.float32: (lambda b: (src.foreach_get(at, b), b.reshape(-1, k) if k > 1 else b)[1])(np.empty(len(src) * k, t))
    lp = a(me.loop_triangles, 'loops', 3, np.int32); vi = a(me.loops, 'vertex_index', 1, np.int32); co = a(me.vertices, 'co', 3); nn = a(me.corner_normals, 'vector', 3); p = co[vi[lp]]; no = nn[lp]
    fn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-7; p, no, fn, lp = p[ok], no[ok], fn[ok] / ar[ok, None], lp[ok]; n = len(p)
    m = me.materials[0].name.split('.')[0]; s = a(me.color_attributes['snow'].data, 'color', 4)[:, 0][vi[lp]]
    h = np.stack([-fn[:, 1], fn[:, 0], np.zeros(n)], 1); hl = np.linalg.norm(h, axis=1, keepdims=True); flat = (np.abs(fn[:, 2]) > .93)[:, None]; t = np.where(flat, [1, 0, 0], h / np.maximum(hl, 1e-5)); b = np.where(flat, [0, 1, 0], np.cross(fn, t))
    if 'grain' in o: q = np.array(o['grain'][:]); q = q - fn * (fn @ q)[:, None]; ql = np.linalg.norm(q, axis=1, keepdims=True); k = ql > .3; t = np.where(k, q / np.maximum(ql, 1e-5), t); b = np.where(k, np.cross(fn, t), b)
    uv = np.stack([(p * t[:, None]).sum(2), (p * b[:, None]).sum(2)], 2)
    for cx, cy, r in ROUND if m in ('metal', 'steel') else ():      # a column: one sheet of surface laid round it, not a piece for every side
        d = p[:, :, :2] - (cx, cy); k = (np.linalg.norm(d, axis=2) < r + .04).all(1) & (np.abs(fn[:, 2]) < .5) & (p[:, :, 2] > -.01).all(1) & (p[:, :, 2] < 3.7).all(1)
        if k.any(): c = d.mean(1); mid = np.arctan2(c[:, 1], c[:, 0])[:, None]; turn = (np.arctan2(d[:, :, 1], d[:, :, 0]) - mid + np.pi) % (2 * np.pi) - np.pi; uv[k] = np.stack([(mid + turn) * r, p[:, :, 2]], 2)[k]
    c0 = CH.index(o['zone']) if o['zone'] in CH else 0; ck = np.full(n, c0); mt = np.full(n, MI[m])
    if not o['zone'].startswith(LOOSE):
        q = p.mean(1) + fn * .12
        # A garage wall triangle can extend below the slab even when its
        # centroid sits inside it. Classify the visible part from below.
        if m == 'block' and o['zone'] == 'tower':
            below = (p[:, :, 2].min(1) < -.4) & (p[:, :, 2].max(1) <= .001)
            q[below, 2] = np.minimum(q[below, 2], -.5)
        for i, lo, hi in RV[::-1]: k = ((q > lo) & (q < hi)).all(1); ck[k] = i
        room = np.isin(ck, [i for i, c in enumerate(CH) if c[0] == 'z' and c != 'z10']); s = np.where(room[:, None] & (p.reshape(-1, 3, 3)[:, :, 2].min(1) < 39.19)[:, None], 0, s)          # it only snows in the open, and on the roof
        mt[room & np.isin(mt, [MI['siding'], MI['block']]) & ~np.isin(ck, [CH.index('z3'), CH.index('z4')])] = MI['drywall']      # the inner face of an outside wall is plastered
    else: s = s * 0
    tt = np.array(np.broadcast_to(np.array(o['tint'][:], np.float32), (n, 3)))
    uv = uv / np.array([SCALE[MATERIALS[k]] for k in mt])[:, None, None]
    uv[(mt == MI['brick']) & np.isin(ck, [CH.index(c) for c in ('lot', 'z3', 'z4', 'z5')])] *= 1.8      # the hut on the lot, the boilers' beds and the tunnels are seen from an arm's length: bricks at their true size, about eight centimetres a course
    uv[(mt == MI['cloth']) & np.isin(ck, [CH.index(c) for c in ('z0', 'z1', 'z9')])] *= 1.8      # sofas and curtains are woven finer than sacking
    if me.uv_layers: uv = a(me.uv_layers[0].data, 'uv', 2)[lp]                                     # signs and pictures say themselves where they lie
    proxy.extend([bool(o.get('proxy'))] * n)
    for L_, v in ((POS, p), (NOR, no), (UV, uv), (SN, s), (TI, tt), (MA, mt), (CK, ck)): L_.append(v)
P, N_, U, S, TT, M_, C_ = [np.concatenate(v) for v in (POS, NOR, UV, SN, TI, MA, CK)]
if os.environ.get('AREA'):                                                                 # AREA=x0,z0,x1,z1,y0,y1 in the game's metres: only what lies in there, for a quick look at one place
    x0, z0, x1, z1, y0, y1 = map(float, os.environ['AREA'].split(',')); c = P.mean(1); k = (c[:, 0] > x0) & (c[:, 0] < x1) & (-c[:, 1] > z0) & (-c[:, 1] < z1) & (c[:, 2] > y0) & (c[:, 2] < y1); P, N_, U, S, TT, M_, C_ = [v[k] for v in (P, N_, U, S, TT, M_, C_)]; LAMPS[:] = [l for l in LAMPS if x0 - 12 < l['p'][0] < x1 + 12 and z0 - 12 < -l['p'][1] < z1 + 12 and y0 - 1 < l['p'][2] < y1 + 9]
    proxy = np.asarray(proxy)[k]
g = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)                          # to the game's axes
hd = json.dumps(dict(n=len(P), chunks=CH, mats=MATERIALS, lamps=LAMPS, proxies=np.flatnonzero(proxy).tolist())).encode(); hd += b' ' * (-len(hd) % 4)
with open(out + '/zenith.tris', 'wb') as f:
    f.write(struct.pack('<I', len(hd))); f.write(hd)
    for v, t in ((g(P), 'f4'), (g(N_), 'f4'), (U, 'f4'), (S, 'f4'), (TT, 'f4'), (M_, 'i4'), (C_, 'i4')): f.write(np.ascontiguousarray(v, '<' + t).tobytes())
rows = []
for c in COL:
    (x, y, z), (sx, sy, sz), (rx, ry, rz) = c['c'], c['s'], c['r']
    if abs(rx) > .01 or abs(ry) > .01: e = Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X'); sx, sy, sz = [sum(abs(e[i][j]) * (sx, sy, sz)[j] for j in range(3)) for i in range(3)]
    rz = (rz + pi / 2) % pi - pi / 2
    if abs(abs(rz) - pi / 2) < .01: sx, sy, rz = sy, sx, 0
    if abs(rz) < .01: rz = 0
    rows.append([dict(stone=0, floor=1, body=2, bars=3, roof=4).get(c['k'], 0), round(x, 2), round(-y, 2), round(sx / 2, 3), round(sy / 2, 3), round(z - sz / 2, 3), round(z + sz / 2, 3), round(rz, 3)])
json.dump(rows, open(out + '/solid.json', 'w'))
print('triangles', len(P), {c: int((C_ == i).sum()) for i, c in enumerate(CH) if (C_ == i).any()}, 'solids', len(rows), 'lamps', len(LAMPS), f'{time.time() - T0:.1f}s')
