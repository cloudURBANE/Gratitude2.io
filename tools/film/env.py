# The place: moonlit desert, mesas, cacti and the little red schoolhouse with its bell.
from kit import *
from cast import M, MATS, metal_mat, paint_mat, dark_mat
def sand_mat():
    m = Mat('sand'); p = m.co(); n = m.noise(.35, 8, .6, vec=p); g = m.noise(90, 3, .8, vec=p); warp = m.node('VectorMath', {0: m.node('TexNoise', {'Vector': p, 'Scale': .7, 'Detail': 4.0}).outputs[1], 1: (1.6, 1.6, 0)}, operation='MULTIPLY').outputs[0]; w = m.node('TexWave', {'Vector': m.node('VectorMath', {0: p, 1: warp}, operation='ADD').outputs[0], 'Scale': 1.5, 'Distortion': 2.5, 'Detail': 3.0, 'Detail Scale': 1.2}, wave_type='BANDS', bands_direction='DIAGONAL').outputs[1]
    c = m.mix(n, (.27, .115, .040), (.50, .245, .095)); c = m.mix(m.math('MULTIPLY', g, .4), c, (.16, .07, .03)); h = m.math('ADD', m.math('MULTIPLY', w, .55), m.math('ADD', m.math('MULTIPLY', g, .10), m.math('MULTIPLY', m.noise(5, 6, .6, vec=p), .6))); return m.done(m.pbr(c, .82, normal=m.bump(h, .8, .06), Sheen_Weight=.25))
def rock_mat():
    m = Mat('rock'); p = m.co(); n = m.noise(.6, 9, .65, vec=p); st = m.noise(1, 6, .7, vec=m.node('Mapping', {'Vector': p, 'Scale': (.05, .05, 1.3)})); c = m.ramp(m.math('ADD', m.math('MULTIPLY', st, .7), m.math('MULTIPLY', n, .3)), [(.32, (.10, .035, .018)), (.5, (.32, .13, .055)), (.68, (.50, .26, .12))]); f = m.noise(9, 8, .7, vec=p); return m.done(m.pbr(c, .9, normal=m.bump(m.math('ADD', f, m.math('MULTIPLY', st, 1.5)), .8, .12)))
def boards_mat(name, paint, worn=.5):                          # old painted clapboard; id per plank
    m = Mat(name); p = m.attr('uvw', True); i = m.attr('id'); g = m.noise(1, 8, .7, vec=m.node('Mapping', {'Vector': p, 'Scale': (2.2, 34, 34)})); n = m.noise(1.3, 8, .7); wood = m.ramp(g, [(.3, (.055, .035, .022)), (.7, (.27, .19, .13))]); pc = m.mix(i, paint, tuple(c * .5 for c in paint)); k = m.ramp(m.math('ADD', m.math('MULTIPLY', g, .55), m.math('MULTIPLY', n, .55)), [(worn, 0.0), (worn + .06, 1.0)]); return m.done(m.pbr(m.mix(k, pc, wood), m.mix(k, (.45, .45, .45), (.85, .85, .85)), normal=m.bump(m.math('ADD', g, m.math('MULTIPLY', k, -.5)), .6, .012)))
def cactus_mat(): m = Mat('cactus'); c = m.mix(m.attr('rib'), (.012, .040, .014), (.09, .19, .055)); c = m.mix(m.ramp(m.noise(4, 6), [(.5, 0.0), (.75, .6)]), c, (.24, .19, .09)); return m.done(m.pbr(c, .5, normal=m.bump(m.noise(30, 5), .3, .01), Coat_Weight=.15))
def dune(x, y): P = np.stack([x, y, x * 0], -1); return fbm(P * [1, 1.5, 1], .045, 4, 3.0) * 2.6 + fbm(P, .22, 4, 9.0) * .45 + fbm(P, 1.3, 3, 5.0) * .05
def ground(R=60, n=420, h=dune, at=(0, 0), near=2.0, mat=None):  # finer in the middle
    t = np.linspace(-1, 1, n); u = np.sign(t) * np.abs(t) ** near * R; X, Y = np.meshgrid(u + at[0], u + at[1], indexing='ij'); Z = h(X.ravel(), Y.ravel()); return mesh('ground', grid(np.stack([X.ravel(), Y.ravel(), Z], -1).reshape(n, n, 3), False), mat or M('sand', sand_mat))
def mesas(lst, seed=0):
    ms = []; kt = [0, .28, .42, .5, .56, .62, .93, .96, 1]
    for i, (x, y, r, h) in enumerate(lst):
        a = np.linspace(0, 2 * PI, 220, endpoint=False); t = np.linspace(0, 1, 70); prof = np.interp(t, kt, [1.75, 1.22, 1.08, 1.02, .93, .92, .86, .80, 0]); hh = np.interp(t, kt, [0, .22, .36, .52, .55, .70, .97, 1.0, 1.01]); P = np.zeros((70, 220, 3)); q = np.stack([np.cos(a) * 2.2 + i * 9, np.sin(a) * 2.2, a * 0], -1); lump = 1 + fbm(q, 1.0, 5, seed + i) * .75
        for k in range(70): c = np.stack([np.cos(a) * 7 + i * 7, np.sin(a) * 7, np.full(220, hh[k] * .9)], -1); rr = r * prof[k] * lump * (1 + fbm(c, 1.0, 4, seed + i) * .16); P[k] = np.stack([x + rr * np.cos(a), y + rr * np.sin(a) * .8, np.full(220, h * hh[k]) + fbm(q, 2, 3, i) * h * .06 * (k > 50)], -1)
        ms.append(grid(P))
    return mesh('mesas', join(*ms), M('rock', rock_mat))
def rock(at, s, seed=0): m = sculpt([ball((0, 0, 0), (1, .8, .7))], .05, .1); P = m['v']; q = P + seed * 7.7; d = -.28 * cells(q, 1.15, seed)[:, 0] + fbm(q, 1.2, 5) * .35 + fbm(q, 6, 4) * .05; o = mesh('rock', dict(v=P * (1 + d[:, None]), f=m['f']), M('rock', rock_mat)); o.location = at; o.scale = (s, s, s); o.rotation_euler = (0, 0, seed * 1.7); return o
def cactus(at, h=5.0, arms=((.45, 1, .5), (.60, -1, .42)), r=.30, seed=0, ribs=17):
    ms, rb = [], []
    def add(pts, k): sh = lambda t, a: (1 + .13 * (np.abs(np.cos(a * ribs / 2)) ** .7 * 2 - 1)) * (1 + .03 * np.sin(t * 40)); ms.append(tube(pts, int(90 * k), ribs * 8, shape=sh)); rb.append(np.abs(np.cos(np.tile(np.arange(ribs * 8) / (ribs * 8) * 2 * PI, int(90 * k) + 2) * ribs / 2)))
    add([(0, 0, -.6, r * .85), (.02, 0, h * .3, r), (0, 0, h * .7, r * .98), (0, 0, h * .93, r * .82), (0, 0, h, r * .35)], 1)
    for z, q, l in arms: s = .72 * r; add([(q * r * .5, 0, h * z, s * .8), (q * r * 2.2, 0, h * z - .05, s * .9), (q * r * 3.5, 0, h * z + .35, s), (q * r * 3.7, 0, h * (z + l * .6), s), (q * r * 3.6, .0, h * (z + l) - .1, s * .75), (q * r * 3.6, 0, h * (z + l), s * .3)], .8)
    o = mesh('cactus', join(*ms), M('cactus', cactus_mat), attrs={'rib': np.concatenate(rb)}); o.location = at; o.rotation_euler = (0, 0, seed); return o
class Boards:                                                  # thousands of planks in one mesh
    def __init__(s): s.v, s.f, s.u, s.i = [], [], [], []; s.n = 0; s.r = np.random.default_rng(3)
    def plank(s, a, b, up, w, t, jit=.006):                    # centre line a-b, width along up, thickness t
        a, b, up = V(*a), V(*b), V(*up); d = b - a; L = np.linalg.norm(d); d /= L; up = up - d * up.dot(d); up /= np.linalg.norm(up); n = np.cross(d, up); o = s.r.uniform(0, 90); w *= 1 + s.r.uniform(-.03, .03); off = n * s.r.uniform(-jit, jit); c = min(w, t) * .16
        for x in (0, 1):
            for y, z in ((-1, -1 + c), (-1 + c, -1), (1 - c, -1), (1, -1 + c), (1, 1 - c), (1 - c, 1), (-1 + c, 1), (-1, 1 - c)): s.v.append(a + d * L * x + up * y * w / 2 + n * z * t / 2 + off + up * s.r.uniform(-1, 1) * jit * .4); s.u.append((x * L + o, y * w / 2 + o, z * t / 2))
        F = [[i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i] for i in range(8)] + [[0, 3, 2, 1], [0, 7, 4, 3], [7, 6, 5, 4], [8, 9, 10, 11], [8, 11, 12, 15], [12, 13, 14, 15]]; s.f += [[k + s.n for k in g] for g in F]; s.i += [s.r.random()] * 16; s.n += 16
    def wall(s, p0, p1, z0, z1, top=None, w=.17, holes=()):      # lapped siding between two floor points; top(z) clips it; holes: x0, x1, z0, z1
        p0, p1 = V(*p0, 0), V(*p1, 0); L = np.linalg.norm(p1 - p0); d = (p1 - p0) / L; n = np.cross(d, V(0, 0, 1)); z = z0
        while z < z1:
            cuts = [top(z)] if top else [(0, L)]
            for h in holes:
                if h[2] - w * .4 < z < h[3] + w * .1: cuts = [c for (a, b) in cuts for c in ((a, min(b, h[0])), (max(a, h[1]), b)) if c[1] - c[0] > .05]
            for a, b in cuts:
                x = a
                while x < b - .02: e = min(b, x + s.r.uniform(1.8, 3.6)); e = b if b - e < .5 else e; s.plank(p0 + d * x + V(0, 0, z + w / 2) + n * .02, p0 + d * e + V(0, 0, z + w / 2) + n * .02, V(0, 0, 1) - n * .14, w * 1.14, .028); x = e + .004
            z += w
    def done(s, name, mat): return mesh(name, dict(v=np.array(s.v), f=np.array(s.f)), mat, smooth=False, attrs={'uvw': np.array(s.u), 'id': np.array(s.i)})
def lathe(pts, n=96, rows=120): q = smooth_path(pts, rows); a = np.arange(n) / n * 2 * PI; return grid(np.stack([np.stack([r * np.cos(a), r * np.sin(a), np.full(n, z)], -1) for r, z in q]))
def bell(parent, s=1.0):                                       # hangs from the origin
    b = M('bronze', metal_mat, 'bronze', (.62, .36, .12), .24, .55, (.05, .09, .06), .25); e = empty('bell', parent=parent, s=s); mesh('bell', lathe([(.02, -.02), (.16, -.03), (.25, -.10), (.29, -.26), (.31, -.44), (.37, -.62), (.47, -.76), (.54, -.82), (.545, -.86), (.50, -.87), (.45, -.80), (.33, -.62), (.27, -.42), (.24, -.2), (.1, -.1)]), b, parent=e)
    for z, r in ((-.70, .425), (-.66, .400), (-.24, .300)): mesh('ringb', tube([(r * math.cos(x), r * math.sin(x), z, .013) for x in np.linspace(0, 2 * PI, 25)], 90, 8), b, parent=e)
    prim('box', 'yoke', M('beam', boards_mat, 'beam', (.10, .06, .035), .2), (0, 0, .09), size=(.95, .16, .20), bevel=.02, parent=e); cl = empty('clapper', (0, 0, -.12), parent=e); mesh('clap', tube([(0, 0, 0, .02), (0, 0, -.55, .025), (0, 0, -.62, .07), (0, 0, -.72, .085), (0, 0, -.80, .03)], 40, 16), M('gunblack', metal_mat, 'gunblack', (.050, .052, .058), .30, .35, (.02, .015, .012)), parent=cl); return cl
def school(warm=1.0):
    """Front wall on y = 0, 12 m wide, 16 deep, belfry above the door. Returns the bell pivots and the lights."""
    red = M('redwood', boards_mat, 'redwood', (.34, .030, .018), .56); white = M('whitewood', boards_mat, 'whitewood', (.62, .58, .50), .58); roofm = M('shingle', boards_mat, 'shingle', (.070, .055, .055), .52); W, D, Hh, G = 6.0, 16.0, 4.2, 3.6; r = Boards(); w = Boards(); f = Boards(); X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    win = [(2.0, 3.3, 1.2, 3.2), (8.7, 10.0, 1.2, 3.2)]; r.wall((-W, 0), (W, 0), 0, Hh + G, lambda z: (0, 12) if z < Hh else ((z - Hh) / G * W, 12 - (z - Hh) / G * W), holes=win + [(5.0, 7.0, -1, 2.9)]); sw = [(x, x + 1.3, 1.2, 3.2) for x in (2.0, 5.2, 8.4, 11.6)]; r.wall((W, 0), (W, D), 0, Hh, holes=sw); r.wall((-W, D), (-W, 0), 0, Hh, holes=[(D - b, D - a, c, d) for a, b, c, d in sw]); r.wall((W, D), (-W, D), 0, Hh)
    T = 1.45; bz = Hh + G + 1.0; r.wall((-T, -.35), (T, -.35), 2.95, bz); r.wall((T, -.35), (T, 2.5), Hh, bz); r.wall((-T, 2.5), (-T, -.35), Hh, bz); r.wall((T, 2.5), (-T, 2.5), Hh, bz); r.done('walls', red)
    def frame(x0, x1, z0, z1, y=-.06, t=.13): w.plank((x0 - t / 2, y, z0), (x0 - t / 2, y, z1), X, t, .07); w.plank((x1 + t / 2, y, z0), (x1 + t / 2, y, z1), X, t, .07); w.plank((x0 - t * 1.4, y - .03, z1 + t / 2), (x1 + t * 1.4, y - .03, z1 + t / 2), Z, t * 1.2, .12); w.plank((x0 - t * 1.4, y - .04, z0 - t / 2), (x1 + t * 1.4, y - .04, z0 - t / 2), Z, t, .16)
    def ringbeam(z, ov, y0, y1): [w.plank((-T - ov, y, z), (T + ov, y, z), Z, .18, .3) for y in (y0, y1)]; [w.plank((x, y0 - .05, z), (x, y1, z), Z, .18, .3) for x in (-T - ov / 2, T + ov / 2)]
    lamp = glow('warm', (1.0, .52, .16), 5.0 * warm); lights = []
    for a, b, c, d in win: x0, x1 = a - 6, b - 6; xm = (x0 + x1) / 2; frame(x0, x1, c, d); w.plank((xm, -.03, c), (xm, -.03, d), X, .05, .05); w.plank((x0, -.03, (c + d) / 2), (x1, -.03, (c + d) / 2), Z, .05, .05); prim('box', 'pane', lamp, (xm, .25, (c + d) / 2), size=(x1 - x0, .02, d - c)); w.plank((x0 - .25, -.10, c + .35), (x1 + .2, -.10, c + .75), Z, .19, .04); w.plank((x0 - .2, -.13, d - .35), (x1 + .25, -.13, d - .65), Z, .17, .04); lights.append(light('AREA', (xm, -.2, 2.2), (1, .55, .2), 45 * warm, 1.2, (xm, -4, 0)))
    for a, b, c, d in sw:
        for q in (1, -1): prim('box', 'pane', lamp, (q * (W - .25), (a + b) / 2, (c + d) / 2), size=(.02, b - a, d - c)); [w.plank((q * (W + .06), y, c), (q * (W + .06), y, d), Y, .12, .07) for y in (a, b, (a + b) / 2)]; [w.plank((q * (W + .06), a - .1, z), (q * (W + .06), b + .1, z), Z, .13, .09) for z in (c, d)]
    frame(-1.0, 1.0, 0, 2.9, -.42, .18); [w.plank((x, -.30, .05), (x, -.30, 2.85), X, .30, .06) for x in (-.84, -.52, .20, .52, .84)]; prim('box', 'doorgap', lamp, (-.17, -.24, 1.45), size=(.22, .02, 2.8)); lights.append(light('AREA', (-.17, -.5, 1.4), (1, .55, .2), 30 * warm, .6, (-.6, -4, 0)))
    for x in (-W, W): w.plank((x, -.05, 0), (x, -.05, Hh), X, .2, .12)
    for q in (1, -1): w.plank((q * (W + .35), -.12, Hh - .16), (0, -.12, Hh + G + .05), Z, .26, .10); [w.plank((q * T, y, Hh), (q * T, y, bz), X, .18, .16) for y in (-.40, 2.5)]
    py = bz + 2.45
    for z in (bz, bz + .16): ringbeam(z, .25, -.55, 2.7)
    for z in (py, py + .16): ringbeam(z, .38, -.65, 2.8)
    for q in (1, -1):
        for y in (-.30, 2.40): w.plank((q * (T - .02), y, bz), (q * (T - .02), y, py), X, .24, .24); [w.plank((q * (T - .1), y, py - .75), (q * (T - .75), y, py - .06), Z, .13, .09)]
    for z in (.35, .75): [w.plank((-T, y, bz + z), (T, y, bz + z), Z, .09, .07) for y in (-.33, 2.43)]; [w.plank((x, -.3, bz + z), (x, 2.4, bz + z), Z, .09, .07) for x in (-T, T)]
    for q in (1, -1):                                          # shingles in courses
        for k in range(30):
            t = k / 30; x, z = q * lerp(W + .55, 0, t), lerp(Hh - .28, Hh + G + .12, t); y = -.35
            while y < D + .3:
                wd = f.r.uniform(.22, .42)
                if not (abs(x) < T and y < 2.6): f.plank((x, y, z), (x - q * .42, y, z + .42 * G / W * 1.12), Y, wd * .97, .035, .02)
                y += wd
    cx, cy = 0, 1.05; ap = V(cx, cy, py + 3.1)
    for s in range(4):
        a = s * PI / 2; R = lambda x, y: (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))
        for k in range(15):
            t = k / 15; hw = lerp(2.0, .04, t); z = lerp(py + .22, ap[2], t); x = -hw
            while x < hw - .02: wd = min(f.r.uniform(.2, .36), hw - x); m = x + wd / 2; f.plank((*R(m, -hw), z), (*R(m * .84, -hw * .84), z + (ap[2] - py - .22) / 10), (math.cos(a), math.sin(a), 0), wd * .97, .035, .015); x += wd
    f.done('roof', roofm); w.done('trim', white); gold = M('gold', metal_mat, 'gold', (.95, .62, .22), .22); prim('cyl', 'vane', gold, tuple(ap + V(0, 0, .55)), size=(.05, .05, 1.3)); prim('ball', 'vane', gold, tuple(ap + V(0, 0, .25)), size=(.24, .24, .24)); put(extrude([(-.7, .0), (-.45, .16), (-.45, .05), (.35, .05), (.35, .25), (.75, .0), (.35, -.25), (.35, -.05), (-.45, -.05), (-.45, -.16)], .03, .006), 'vane', gold, tuple(ap + V(0, 0, 1.05)), (0, 0, .9))
    prim('box', 'sign', M('creamp', paint_mat, 'creamp', (.62, .56, .44), .5, .8), (0, -.44, 3.55), size=(2.5, .07, .62), bevel=.015); text('SCHOOL', (0, -.50, 3.37), .52, M('dark', dark_mat)); prim('box', 'step', M('rock', rock_mat), (0, -1.0, .10), size=(3.4, 1.5, .22), bevel=.04); prim('box', 'inner', M('dark', dark_mat), (0, 8, 2.0), size=(11.0, 15.0, 4.0)); prim('box', 'innert', M('dark', dark_mat), (0, 1.05, 6.4), size=(2.7, 2.6, 4.0)); piv = empty('belly', (0, 1.05, py - .25)); cl = bell(piv, 1.55); return dict(bell=piv, clap=cl, lights=lights, belfry=py, apex=ap)
def text(s, at, size, mat, depth=.02, bevel=.006, font='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', rot=(PI / 2, 0, 0)):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.align_x = 'CENTER'; c.size = size; c.extrude = depth; c.bevel_depth = bevel; c.font = bpy.data.fonts.load(font); c.materials.append(mat); o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; return o
def sky(moon=None, stars=1.0, top=(.0035, .0075, .022), low=(.020, .045, .090), moon_r=60, moon_d=900, moon_power=9):
    w = bpy.context.scene.world; t = w.node_tree; t.nodes.clear(); m = Mat.__new__(Mat); m.t = t; m.m = w; o = t.nodes.new('ShaderNodeOutputWorld'); d = m.co('Generated'); z = m.node('SeparateXYZ', {0: d}).outputs[2]; g = m.mix(m.ramp(z, [(0.0, 0.0), (.55, 1.0)]), low, top); cl = m.node('TexNoise', {'Vector': d, 'Scale': 2.2, 'Detail': 7.0, 'Roughness': .6, 'Distortion': .6}).outputs[0]; g = m.mix(m.ramp(cl, [(.48, 0.0), (.75, .8)]), g, (.030, .026, .075), 'ADD'); st = 0
    for sc, r, p, k, ch in ((210.0, .055, 7, 1.6, 0), (70.0, .030, 5, 5.0, 1)): v = m.node('TexVoronoi', {'Vector': d, 'Scale': sc}); st = m.math('ADD', st, m.math('MULTIPLY', m.math('LESS_THAN', v.outputs['Distance'], r), m.math('MULTIPLY', k * stars, m.math('POWER', m.node('SeparateXYZ', {0: v.outputs['Color']}).outputs[ch], p))))
    b = m.node('Background', {'Color': m.mix(1.0, g, m.node('CombineColor', {0: st, 1: st, 2: st}).outputs[0], 'ADD'), 'Strength': 1.0}); t.links.new(b.outputs[0], o.inputs['Surface'])
    if moon is None: return None
    m = Mat('moon'); p = m.co(); n = m.noise(1.3, 9, .62, vec=p); warp = m.node('VectorMath', {0: m.node('TexNoise', {'Vector': p, 'Scale': 6.0, 'Detail': 4.0}).outputs[1], 1: (.12, .12, .12)}, operation='MULTIPLY').outputs[0]; k = m.vor(4.0, 'SMOOTH_F1', vec=m.node('VectorMath', {0: p, 1: warp}, operation='ADD').outputs[0]); c = m.mix(1.0, m.ramp(n, [(.36, (.38, .41, .47)), (.50, (.78, .80, .82)), (.66, (1.0, .98, .93))]), m.ramp(k, [(.0, .80), (.16, .66), (.21, 1.15), (.30, 1.0)]), 'MULTIPLY'); lw = m.node('LayerWeight', {'Blend': .35}).outputs[1]
    mt = m.done(m.node('Emission', {'Color': c, 'Strength': m.math('MULTIPLY', m.math('SUBTRACT', 1.08, m.math('MULTIPLY', lw, .75)), moon_power)}).outputs[0]); mt.cycles.emission_sampling = 'NONE'; o = prim('ball', 'moon', mt, sub=6); o.data.transform(Matrix.Scale(2, 4)); o.scale = (moon_r,) * 3; o.location = Vector(moon).normalized() * moon_d; o.visible_diffuse = o.visible_glossy = o.visible_shadow = False; return o
