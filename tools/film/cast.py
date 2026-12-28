# The cast, built from code: skeleton teachers, ninja, sharpener robots, the Mega Dragon.
from kit import *

# ---------- materials ----------
def bone_mat():
    m = Mat('bone'); ao = m.attr('ao'); n = m.noise(9, 8, 0.65); f = m.noise(60, 6, 0.7); c = m.ramp(m.math('MULTIPLY_ADD', n, 0.35, m.math('MULTIPLY', ao, 0.75)), [(0.18, (0.035, 0.018, 0.008)), (0.42, (0.36, 0.25, 0.14)), (0.62, (0.66, 0.56, 0.40)), (0.9, (0.84, 0.77, 0.62))])
    crack = m.ramp(m.vor(2.2, 'DISTANCE_TO_EDGE', vec=m.node('VectorMath', {0: m.co(), 1: m.node('TexNoise', {'Scale': 5.0, 'Detail': 5.0}).outputs[1]}, operation='ADD').outputs[0]), [(0.0, 0.0), (0.010, 1.0)])
    c = m.mix(m.math('MULTIPLY', m.math('SUBTRACT', 1, crack), 0.75), c, (0.06, 0.03, 0.015)); h = m.math('ADD', m.math('MULTIPLY', f, 0.35), m.math('ADD', m.math('MULTIPLY', n, 0.8), m.math('MULTIPLY', crack, 0.35)))
    return m.done(m.pbr(c, m.math('MULTIPLY_ADD', f, 0.35, 0.28), normal=m.bump(h, 0.55, 0.05), Subsurface_Weight=0.12, Subsurface_Radius=(0.03, 0.015, 0.008), Coat_Weight=0.15, Coat_Roughness=0.35))
def tooth_mat():
    m = Mat('tooth'); z = m.attr('ao'); n = m.noise(14, 5); c = m.ramp(m.math('MULTIPLY_ADD', n, 0.4, m.math('MULTIPLY', z, 0.7)), [(0.2, (0.10, 0.05, 0.02)), (0.6, (0.62, 0.48, 0.26)), (0.95, (0.88, 0.80, 0.62))]); return m.done(m.pbr(c, 0.22, normal=m.bump(m.noise(40, 4), 0.15, 0.02), Coat_Weight=0.4, Subsurface_Weight=0.1, Subsurface_Radius=(0.02, 0.012, 0.006)))
def cloth_mat(name, a, b, weave=420, fuzz=0.6, check=None, rough=0.9):
    m = Mat(name); n = m.noise(7, 6, 0.6); uv = m.attr('uvw', True); c = m.mix(n, a, b); w = m.node('TexWave', {'Vector': uv, 'Scale': weave / 20, 'Distortion': 1.2, 'Detail': 2.0}, wave_type='BANDS', bands_direction='X').outputs[1]; w2 = m.node('TexWave', {'Vector': uv, 'Scale': weave / 20, 'Distortion': 1.2, 'Detail': 2.0}, wave_type='BANDS', bands_direction='Y').outputs[1]; k = m.math('MULTIPLY', w, w2)
    if check:
        for d in 'XY':
            g = m.node('TexWave', {'Vector': uv, 'Scale': check[1]}, wave_type='BANDS', bands_direction=d).outputs[1]; c = m.mix(m.ramp(g, [(0.90, 0.0), (0.97, 0.7)]), c, check[0])
    c = m.mix(m.math('MULTIPLY', k, 0.45), c, tuple(x * 0.35 for x in a)); d = m.noise(3.0, 7, 0.7); c = m.mix(m.ramp(d, [(0.5, 0.0), (0.72, 0.75)]), c, (0.30, 0.20, 0.11))    # desert dust
    return m.done(m.pbr(c, rough, normal=m.bump(m.math('ADD', m.math('MULTIPLY', k, -0.5), m.math('MULTIPLY', m.noise(30, 5), 0.8)), 0.5, 0.004), Sheen_Weight=fuzz, Sheen_Roughness=0.4))
def metal_mat(name, col=(0.55, 0.52, 0.48), rough=0.28, wear=0.5, dirt=(0.05, 0.03, 0.02), bump=0.2):
    m = Mat(name); e = m.node('NewGeometry').outputs['Pointiness']; n = m.noise(6, 8, 0.65); s = m.noise(3, 8, 0.7, vec=m.node('Mapping', {'Vector': m.co(), 'Scale': (4, 60, 4)})); d = m.ramp(m.math('ADD', n, m.math('MULTIPLY', m.math('SUBTRACT', e, 0.5), -3)), [(0.45, 0.0), (0.75, wear)]); c = m.mix(d, col, dirt)
    return m.done(m.pbr(c, m.math('ADD', m.math('MULTIPLY', d, 0.5), m.math('MULTIPLY_ADD', s, 0.25, rough - 0.1)), 1.0, normal=m.bump(m.math('ADD', s, n), bump, 0.004)))
def paint_mat(name, col, rough=0.35, wear=0.55):               # chipped enamel over steel
    m = Mat(name); e = m.node('NewGeometry').outputs['Pointiness']; n = m.noise(11, 8, 0.7); k = m.ramp(m.math('ADD', m.math('MULTIPLY', m.math('SUBTRACT', e, 0.5), 5), m.math('MULTIPLY', n, 0.9)), [(wear, 0.0), (wear + 0.04, 1.0)]); a = m.pbr(m.mix(m.noise(4, 5), col, tuple(c * 0.55 for c in col)), rough, normal=m.bump(n, 0.12, 0.004), Coat_Weight=0.5, Coat_Roughness=0.15); b = m.pbr((0.42, 0.40, 0.38), 0.33, 1.0, normal=m.bump(n, 0.3, 0.004)); x = m.node('MixShader', {0: k, 1: a, 2: b}); return m.done(x.outputs[0])
def glass_mat(): m = Mat('glass'); return m.done(m.node('MixShader', {0: 0.22, 1: m.node('BsdfTransparent', {'Color': (0.75, 0.9, 0.85)}).outputs[0], 2: m.node('BsdfGlossy', {'Roughness': 0.03}).outputs[0]}).outputs[0])
def dark_mat(): m = Mat('dark'); return m.done(m.pbr((0.004, 0.003, 0.003), 0.95))
MATS = {}
def M(name, f, *a, **k):
    if name not in MATS: MATS[name] = f(*a, **k)
    return MATS[name]

# ---------- skull ----------  built 2 units tall, face to -y
def skull(parent, s=0.115, eye=(0.35, 1.0, 0.25), wide=1.0, brow=0.0, jaw_open=0.12, teeth_gap=0.0):
    root = empty('skull', parent=parent, s=s); P = mir([
        cone((.12, -.80, .20), (.60, -.60, .30 + brow), .115, .13, .10), cone((.30, -.70, -.26), (.70, -.36, -.18), .15, .10, .10), cone((.70, -.36, -.18), (.80, .16, -.10), .075, .06, .06), cone((.62, -.58, .26 + brow), (.69, -.42, -.12), .085, .085, .06),
        cone((.11, -.86, -.12), (.15, -.80, -.40), .07, .11, .06), ball((.40, .30, -.18), (.30, .42, .26), k=.15), cone((.16, -.70, -.46), (.36, -.52, -.50), .15, .13, .08),
        ball((.33, -.90, -.02), (.255, .40, .235), (0.0, 0.0, .22), .05, 1), ball((1.00, -.20, .02), (.20, .40, .36), k=.10, cut=1), cone((.055, -1.06, -.36), (.03, -.98, -.17), .085, .045, .03, 1), ball((.52, -.24, -.62), (.30, .34, .22), k=.12, cut=1)])
    P = [ball((0, .10, .42), (.80, .96, .74)), ball((0, -.30, .36), (.68, .55, .60), k=.15), ball((0, -.52, -.12), (.48, .34, .40), k=.12), ball((0, -.62, -.46), (.38, .26, .20), k=.08), cone((0, -.88, -.02), (0, -.97, -.14), .075, .05, .07)] + P + [cone((-.33, -.86, -.665), (.33, -.86, -.665), .03, .03, .06, 1)]
    if wide != 1: P = [{**p, 'a': (p['a'][0] * wide, *p['a'][1:]), 'b': (p['b'][0] * wide, *p['b'][1:])} for p in P]
    bone, tooth = M('bone', bone_mat), M('tooth', tooth_mat); dm = lambda v, n, t: fbm(v, 4.0, 5) * 0.035 + fbm(v, 17, 3) * 0.010; mesh('cranium', sculpt(P, .018, .05, dm), bone, parent=root)
    J = mir([cone((.66, .05, -.30), (.60, -.06, -.80), .09, .11, .08), cone((.60, -.06, -.80), (.26, -.74, -.99), .12, .12, .10), cone((.60, 0.0, -.30), (.62, .08, -.24), .07, .10, .05)]) + [cone((-.26, -.74, -.99), (.26, -.74, -.99), .13, .13, .12), ball((0, -.80, -1.03), (.22, .14, .14), k=.1)]
    jaw = empty('jaw', (0, .05, -.28), (jaw_open, 0, 0), root); mesh('jawbone', move(sculpt(J, .018, .05, dm), (0, -.05, .28)), bone, parent=jaw)
    T = lambda w, h, t: [box((0, 0, 0), (w, t, h), min(w, t) * .85, k=.02), cone((0, .015, 0), (0, .03, h * 1.5), t * .8, t * .5, .04)]
    for up in (1, 0):
        for i in range(10):
            a = (i - 4.5) / 4.5; x = a * .40 * wide; y = -.90 + .34 * abs(a) ** 2.3; w = .046 if abs(a) > .3 else (.050 if up else .044); h = (.085 if up else .078) * (1.12 if abs(a) < .2 else 1) * (1 + .12 * math.sin(i * 7.3 + up)); o = mesh('tooth', sculpt(T(w, h, .042), .008, .02), tooth, parent=root if up else jaw)
            o.location = (x, y, -.68 + .012 * math.sin(i * 5)) if up else (x * .93, y - .05 + .03, -.835 + .28 + .012 * math.sin(i * 3)); o.rotation_euler = (0 if up else PI, .06 * math.sin(i * 11), -a * .75)
    dark = M('dark', dark_mat); prim('ball', 'inside', dark, (0, -.24, -.05), size=(1.1 * wide, .72, .72), parent=root)
    eyes = []
    for q in (-1, 1): g = glow('eye', eye, 1.0); e = prim('ball', 'eye', g, (q * .33 * wide, -.735, -.02), size=(.25, .15, .25), parent=root); l = light('POINT', (q * .33 * wide, -.84, -.02), eye, 1.0, .05 * s, parent=root); eyes.append((g.node_tree.nodes['Emission'].inputs['Strength'], l.data))
    def lit(k):                                                # 0..1 eye power
        for a, l in eyes: a.default_value = 45 * k + .02; l.energy = 0.10 * k * (s / .115) ** 2
    lit(1); return dict(root=root, jaw=jaw, lit=lit, eyes=eyes)

# ---------- cloth, hands, bodies ----------
def cloth(P, name, mat, folds=None, thick=.006, closed=True, parent=None, sub=0, extra=None):  # P[rows, cols, 3]; folds(U, W, P) -> offset; U, W in metres around and along
    r, c = P.shape[:2]; dU = np.linalg.norm(np.diff(P, axis=1, prepend=P[:, :1]), axis=2).cumsum(1); dW = np.linalg.norm(np.diff(P, axis=0, prepend=P[:1]), axis=2).cumsum(0)
    a = np.roll(P, -1, 1) - np.roll(P, 1, 1) if closed else np.gradient(P, axis=1); b = np.gradient(P, axis=0); N = np.cross(a, b); N /= np.linalg.norm(N, axis=2)[..., None] + 1e-9
    if folds is not None: P = P + N * folds(dU, dW, P)[..., None]
    at = {'uvw': np.stack([dU, dW, dU * 0], -1).reshape(-1, 3)}; at.update({k: v.ravel() for k, v in (extra(dU, dW, P) if extra else {}).items()}); o = mesh(name, grid(P, closed), mat, parent=parent, attrs=at)
    if thick: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    return o
def wrinkle(amp, along=3.0, around=14.0, seed=0.0, hang=None):  # long folds that run mostly down the cloth, sharper on the crests
    def f(U, W, P):
        q = np.stack([U * around, W * along + U * 2, U * 0 + seed], -1).reshape(-1, 3); a = fbm(q, 1.0, 3, seed); b = fbm(q * [0.45, 2.4, 1], 1.3, 3, seed + 9); h = (1 - np.abs(a) * 3.2) * .7 + b * .9; h = h.reshape(U.shape); return amp * h * (1 if hang is None else hang(P))
    return f
def loft(rings, rows=120, cols=200, a0=0, a1=2 * PI, power=2.4):   # rings: z, cx, cy, rx, ry; a0/a1 may be functions of the row (front is angle 0)
    q = smooth_path(rings, rows); t = np.linspace(0, 1, cols, endpoint=(a1 != 2 * PI) or callable(a0))[None]; A = np.array([a0(z) for z in q[:, 0]])[:, None] if callable(a0) else a0; B = np.array([a1(z) for z in q[:, 0]])[:, None] if callable(a1) else a1; a = A + (B - A) * t; a = np.broadcast_to(a, (rows, cols)); s, c = np.sin(a), -np.cos(a); p = 2 / power
    return np.stack([q[:, 1:2] + q[:, 3:4] * np.sign(s) * np.abs(s) ** p, q[:, 2:3] + q[:, 4:5] * np.sign(c) * np.abs(c) ** p, np.broadcast_to(q[:, :1], (rows, cols))], -1)
FIST = dict(curl=(1.25, 1.35, 1.0), spread=.02, thumb=(.6, .9)); OPEN = dict(curl=(.18, .22, .15), spread=.17, thumb=(.1, .2)); CLAW = dict(curl=(.25, .75, .65), spread=.15, thumb=(.3, .6)); GRIP = dict(curl=(1.0, 1.25, .8), spread=.03, thumb=(.7, .7))
def hand_parts(curl, spread, thumb, side=1, curls=None):       # wrist at the origin, fingers along -z, palm towards -y
    P = [ball((0, 0, -.012), (.026, .017, .020), k=.012)]
    for i in range(4):
        x = (i - 1.5) * .019; ln = (.036, .042, .039, .030)[i]; a = np.array([x * .55, 0, -.018]); b = np.array([x * 1.12, -.002, -.085 + abs(i - 1.2) * .004]); P += knuckle(a, b, .0085, .0095); ang = (i - 1.5) * spread; pitch = 0; cu = curls[i] if curls else curl
        for j in range(3): pitch += cu[j]; d = np.array([math.sin(ang) * math.cos(pitch), -math.sin(pitch), -math.cos(pitch) * math.cos(ang)]); L = ln * (1, .72, .56)[j]; a, b = b, b + d * L; P += knuckle(a, b, .0082 - j * .0010, .0078 - j * .0014)
    a = np.array([side * .020, -.004, -.022]); d = np.array([side * .75, -.35, -.55]); b = a + d * .042; P += knuckle(a, b, .009, .009)
    for j in range(2): d = np.array([side * (.55 - thumb[j] * .9), -.45 - thumb[j] * .4, -.75]); d /= np.linalg.norm(d); a, b = b, b + d * (.034, .026)[j]; P += knuckle(a, b, .0085, .0070)
    return P
def knuckle(a, b, ra, rb): a, b = np.array(a), np.array(b); m = (a + b) / 2; d = b - a; w = .55; return [cone(tuple(a), tuple(m), ra * w, ra * w * .85, .004), cone(tuple(m), tuple(b), ra * w * .85, rb * w, .004), ball(tuple(a + d * .06), ra, k=.0035), ball(tuple(b - d * .06), rb, k=.0035)]
def hand(parent, pose, side=1, at=(0, 0, 0), rot=(0, 0, 0), s=1.15): o = mesh('hand', sculpt([p for p in hand_parts(side=side, **pose)], .0016, .004, lambda v, n, t: fbm(v, 90, 3) * .0012), M('bone', bone_mat), parent=parent); o.location = at; o.rotation_euler = rot; o.scale = (s, s, s); return o
def limb(a, b, r=.018): a, b = np.array(a, float), np.array(b, float); d = b - a; return [cone(tuple(a), tuple(b), r * .62, r * .58, .01), ball(tuple(a), r * 1.15, k=.02), ball(tuple(b), r * 1.1, k=.02), ball(tuple(a + d * .04 + V(.008, 0, 0)), r * .9, k=.015), ball(tuple(b - d * .04 - V(.008, 0, 0)), r * .8, k=.015)]
def ribs(parent, s=1.0, at=(0, 0, 0)):
    ms = []
    for i in range(9):
        t = i / 8; z = -.045 * i; w = .105 + .075 * math.sin(PI * min(1, .25 + t * .75)) ; d = .085 + .055 * math.sin(PI * min(1, .3 + t * .6)); front = -d * 1.05
        for q in (-1, 1):
            a = np.linspace(.12, (PI * .93) if i < 6 else PI * (.80 - (i - 6) * .10), 9); pts = [(q * w * math.sin(x), d * math.cos(x), z - .055 * (x / PI) - .035 * math.sin(x), .0085 + .003 * math.sin(x)) for x in a]
            if i < 6: pts.append((q * .018, front - .004, z - .060 + i * .010, .008))
            ms.append(tube(pts, 40, 10))
    m = join(*ms); o = mesh('ribs', m, M('bone', bone_mat), parent=parent, attrs={'ao': np.full(len(m['v']), .75) + fbm(m['v'], 20, 3) * .4}); o.location = at; o.scale = (s,) * 3
    S = [cone((0, -.115, -.03), (0, -.142, -.25), .016, .020, .02), ball((0, -.105, -.015), (.034, .012, .022), k=.01), cone((0, -.142, -.25), (0, -.14, -.30), .012, .006, .01)] + mir([cone((.02, -.105, -.005), (.10, -.085, .025), .011, .010, .01), cone((.10, -.085, .025), (.20, -.01, .02), .010, .014, .01)])
    for i in range(13): z = .10 - i * .048; S += [ball((0, .085 - .01 * abs(i - 6) * .5, z), (.024, .022, .017), k=.008), cone((0, .10, z), (0, .135, z - .02), .009, .006, .008)] + mir([cone((.01, .092, z), (.045, .10, z - .003), .008, .006, .006)])
    o2 = mesh('spine', sculpt(S, .0035, .01, lambda v, n, t: fbm(v, 50, 3) * .002), M('bone', bone_mat), parent=parent); o2.location = at; o2.scale = (s,) * 3; return o
def sleeve(parent, sh, el, wr, r0, r1, mat, seed=0, stripe=None, cuff=1.0):   # one arm hanging off a shoulder pivot, points in pivot space
    o_ = 1 if el[0] > 0 else -1; pts = [(-.075 * o_, .005, .012, r0 * .55), (-.03 * o_, .003, .006, r0 * .95), (*lerp(V(*sh), V(*el), .5), r0 * .92), (*el, (r0 + r1) * .5), (*lerp(V(*el), V(*wr), .5), r1 * 1.02), (*lerp(V(*el), V(*wr), .94), r1 * cuff)]; q = smooth_path(pts, 110); T, S, U = frames(q[:, :3], (0, 1, .01)); a = np.arange(90) / 90 * 2 * PI; P = q[:, None, :3] + q[:, 3][:, None, None] * (S[:, None] * np.cos(a)[None, :, None] + U[:, None] * np.sin(a)[None, :, None])
    L = np.linalg.norm(V(*el) - V(*sh)); bend = lambda U_, W, P_: r0 * .17 * (np.exp(-((W - L) / .10) ** 2) + .45) * np.sin(W * 95 + np.sin(U_ * 24 + seed) * 1.5 + seed) * (.6 + .4 * np.sin(U_ * 11 + seed)) + wrinkle(r0 * .10, 6, 12, seed)(U_, W, P_)
    ex = (lambda U_, W, P_: {'stripe': np.broadcast_to(((np.abs((a - stripe + PI) % (2 * PI) - PI) < .55) & (np.abs((a - stripe + PI) % (2 * PI) - PI) > .12)).astype(float)[None], U_.shape)}) if stripe is not None else None
    cloth(P, 'sleeve', mat, bend, .008, parent=parent, extra=ex); mesh('forearm', sculpt(limb(lerp(V(*el), V(*wr), .3), wr, .017), .004, .01), M('bone', bone_mat), parent=parent)
def neck(parent, z0=1.40, z1=1.56, y=.03): mesh('neck', sculpt(sum([[ball((0, y - (z0 + i * .032 - z0) * .2, z0 + i * .032), (.027, .025, .014), k=.006), cone((0, y, z0 + i * .032), (0, y + .045, z0 + i * .032 - .012), .009, .006, .006)] for i in range(int((z1 - z0) / .032) + 1)], []), .003, .008), M('bone', bone_mat), parent=parent)

# ---------- teachers ----------  each returns pivots: root, head, armL, armR (character's left is +x), lit(k), jaw
def jacket(parent, mat, gap, z0=.62, z1=1.47, w=.235, d=.16, amp=.010, seed=0, collar=True, thick=.012, lapel=None, hem=1.0, rows=170):
    rings = [(z0, 0, 0, w * 1.06 * hem, d * 1.12 * hem), (lerp(z0, z1, .35), 0, 0, w * .93, d * 1.02), (lerp(z0, z1, .65), 0, 0, w * 1.0, d * 1.08), (z1 - .11, 0, .005, w * 1.02, d * 1.02), (z1 - .03, 0, .01, w * .82, d * .80), (z1 + .012, 0, .02, w * .40, d * .56), (z1 + .055, 0, .022, w * .33, d * .52)]
    P = loft(rings, rows, 260, a0=lambda z: gap(z), a1=lambda z: 2 * PI - gap(z)); o = cloth(P, 'jacket', mat, wrinkle(amp, 2.2, 11, seed), thick, False, parent)
    if lapel:
        lm, lw = lapel
        for q in (1, -1):
            zs = np.linspace(z0 + .30, z1 + .03, 60); t = np.linspace(0, 1, 60); W = lw * np.sin(np.clip(t * 1.12, 0, 1) * PI * .56) ** .8 * np.where((t > .80) & (t < .86), .72, 1); g = np.array([gap(z) for z in zs]); full = loft(rings, 400, 720); zf = full[:, 0, 2]; ri = np.clip(np.searchsorted(zf, zs), 0, 399); cols = 14; G = np.zeros((60, cols, 3))
            for c in range(cols): a = g - .06 + W * c / (cols - 1); k = (a / (2 * PI) * 720).astype(int) % 720; p = full[ri, k]; n = p * [1, 1, 0]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; G[:, c] = p + n * (.018 + .012 * math.sin(c / (cols - 1) * PI))
            G[..., 0] *= q; cloth(G, 'lapel', lm, wrinkle(.002, 3, 12, q), .007, False, parent)
    return o
EYE = dict(chalk=(.14, 1.0, .42), tweed=(.14, 1.0, .42), coach=(1.0, .42, .04), marrow=(.36, .20, 1.0))      # as in the game
def teacher(kind, at=(0, 0, 0), rot=0):
    root = empty(kind, at, (0, 0, rot)); body = empty('body', parent=root); big = 1.0
    if kind == 'chalk':
        wool = M('wool', cloth_mat, 'wool', (.28, .035, .07), (.16, .015, .04), 300, .9); lace = M('lace', cloth_mat, 'lace', (.62, .56, .46), (.45, .40, .32), 500, .3); jacket(body, wool, lambda z: .20 + .28 * clamp((z - 1.0) / .4), .35, 1.45, .215, .15, .011, 3, hem=1.18, lapel=(wool, .20)); cloth(loft([(.40, 0, 0, .20, .13), (.95, 0, 0, .165, .125), (1.25, 0, 0, .18, .135), (1.40, 0, .01, .15, .11), (1.47, 0, .02, .06, .065), (1.53, 0, .02, .062, .066)], 120, 180), 'blouse', lace, wrinkle(.007, 2, 16, 5), .004, parent=body)
        ruf = loft([(1.50, 0, .02, .064, .068), (1.52, 0, .015, .10, .10), (1.495, 0, .01, .135, .13)], 26, 240); cloth(ruf, 'ruffle', lace, lambda U, W, P: .013 * np.sin(np.linspace(0, 2 * PI * 17, U.shape[1]))[None] * np.linspace(0, 1, U.shape[0])[:, None], .003, parent=body); prim('ball', 'brooch', M('gold', metal_mat, 'gold', (.95, .62, .22), .22), (0, -.115, 1.475), size=(.03, .014, .04), parent=body)
        arm = dict(r0=.062, r1=.046, mat=wool)
    elif kind == 'tweed':
        tw = M('tweed', cloth_mat, 'tweed', (.23, .15, .075), (.13, .085, .045), 200, .8, ((.36, .13, .05), 3.2)); shirt = M('lace', cloth_mat, 'lace', (.62, .56, .46), (.45, .40, .32), 500, .3); vest = M('vest', cloth_mat, 'vest', (.09, .12, .07), (.05, .075, .04), 260, .5); jacket(body, tw, lambda z: .14 + .36 * clamp((z - .98) / .42), .60, 1.46, .245, .165, .010, 11, lapel=(tw, .30)); cloth(loft([(.6, 0, 0, .20, .14), (1.0, 0, 0, .205, .150), (1.22, 0, 0, .20, .145), (1.34, 0, 0, .17, .118)], 80, 180), 'vest', vest, wrinkle(.005, 3, 12, 1), .004, parent=body); cloth(loft([(1.1, 0, 0, .17, .12), (1.38, 0, .0, .165, .120), (1.45, 0, .02, .075, .08), (1.52, 0, .02, .064, .070)], 80, 180), 'shirt', shirt, wrinkle(.004, 3, 12, 2), .004, parent=body)
        red = M('bow', cloth_mat, 'bow', (.50, .03, .02), (.35, .02, .015), 600, .2, None, .5); bw = lambda V_, n, t: fbm(V_, 40, 3) * .004 - .004 * np.abs(np.sin(V_[:, 2] * 260)) * np.exp(-(V_[:, 0] / .05) ** 2); mesh('bowtie', sculpt(mir([cone((.012, 0, 0), (.085, .008, .0), .012, .038, .012), ball((.055, -.004, 0), (.045, .016, .030), k=.01)]) + [ball((0, -.012, 0), (.018, .018, .021), k=.004)], .0022, .01, bw), red, parent=body).location = (0, -.098, 1.485)
        for i in range(4): prim('ball', 'button', M('gold', metal_mat, 'gold', (.95, .62, .22), .22), (0, -.158 + i * .002, 1.28 - i * .075), size=(.018, .010, .018), parent=body)
        arm = dict(r0=.070, r1=.052, mat=tw)
    elif kind == 'coach':
        tm = Mat('track'); st = tm.attr('stripe'); n = tm.noise(8, 6); c = tm.mix(st, tm.mix(n, (.020, .085, .46), (.012, .045, .28)), (.62, .030, .018)); c = tm.mix(tm.ramp(tm.noise(3, 7, .7), [(.5, 0.0), (.75, .6)]), c, (.22, .19, .17)); track = tm.done(tm.pbr(c, .42, normal=tm.bump(tm.noise(55, 4), .15, .003), Sheen_Weight=.4)); jacket(body, track, lambda z: .015 + .40 * clamp((z - 1.30) / .15), .60, 1.46, .245, .165, .011, 21); ribs(body, 1.0, (0, .0, 1.42)); wh = M('chrome', metal_mat, 'chrome', (.8, .8, .82), .14, .25)
        w = empty('whistle', (0, -.205, 1.20), (0, 0, .3), body); prim('cyl', 'w', wh, (0, 0, 0), (0, PI / 2, 0), (.040, .040, .026), .004, parent=w); prim('box', 'w', wh, (0, -.030, .012), (0, 0, 0), (.022, .05, .014), .004, parent=w)
        for q in (1, -1): mesh('cord', tube([(q * .07, .04, 1.52, .0035), (q * .10, -.09, 1.45, .0035), (q * .05, -.185, 1.32, .0035), (0, -.200, 1.215, .0035)], 40, 8), M('cord', cloth_mat, 'cord', (.7, .65, .5), (.5, .45, .3)), parent=body)
        arm = dict(r0=.070, r1=.050, mat=track)
    else:
        big = 1.22; gown = M('gown', cloth_mat, 'gown', (.105, .040, .215), (.052, .018, .115), 260, 1.0); trim = M('trim', cloth_mat, 'trim', (.80, .46, .08), (.55, .29, .04), 260, .8, None, .45); jacket(body, gown, lambda z: .38 + .55 * math.sin(clamp((z - .3) / 1.2) * PI) ** .7, .10, 1.50, .30, .19, .030, 31, hem=1.5, rows=240, lapel=(trim, .26)); ribs(body, 1.34, (0, 0, 1.44)); rib = M('ribbon', cloth_mat, 'ribbon', (.55, .02, .02), (.38, .012, .012), 500, .3)
        for q in (1, -1): mesh('ribbon', tube([(q * .06, .05, 1.53, .008), (q * .115, -.12, 1.45, .009), (q * .07, -.225, 1.30, .009), (0, -.245, 1.19, .009)], 40, 8), rib, parent=body)
        mdl = M('gold', metal_mat, 'gold', (.95, .62, .22), .22); prim('cyl', 'medal', mdl, (0, -.252, 1.135), (PI / 2, 0, 0), (.115, .115, .016), .005, parent=body); prim('ball', 'boss', mdl, (0, -.262, 1.135), size=(.055, .016, .055), parent=body); arm = dict(r0=.095, r1=.100, mat=gown, cuff=1.75)
    head = empty('head', (0, -.01, 1.665), parent=body); sk = skull(head, .128 if kind != 'marrow' else .135, EYE[kind], 1.0 if kind != 'marrow' else 1.08, {'chalk': .03, 'tweed': .05, 'coach': -.05, 'marrow': -.10}[kind]); neck(body); S = .128 if kind != 'marrow' else .135
    H = empty('hat', parent=head, s=S)
    if kind == 'chalk':
        hm = Mat('hair'); u = hm.attr('uvw', True); s1 = hm.noise(1.0, 5, .6, vec=hm.node('Mapping', {'Vector': u, 'Scale': (60, 2.2, 1)})); hair = hm.done(hm.pbr(hm.ramp(s1, [(.3, (.10, .09, .09)), (.55, (.42, .40, .40)), (.75, (.72, .70, .68))]), .38, normal=hm.bump(s1, .9, .03), Anisotropic=.6)); a = np.linspace(0, 2 * PI, 260, endpoint=False); t = np.linspace(.03, 1, 90); P = np.zeros((90, 260, 3))
        for i, q in enumerate(t): edge = np.where(np.cos(a) > .1, .98 + .10 * np.cos(a), 1.62 - .1 * np.cos(2 * a)); ph = q * edge * 1.02; P[i] = np.stack([np.sin(ph) * np.sin(a) * .88, .10 - np.sin(ph) * np.cos(a) * 1.05, .42 + np.cos(ph) * .86], -1)
        cloth(P[::-1], 'hair', hair, lambda U, W, P_: (fbm(np.stack([U * 9, W * .35, U * 0], -1).reshape(-1, 3), 1.4, 4) * .13).reshape(U.shape), .03, parent=H); bun = tube([(0, .62, 1.05, .10), (0, .66, 1.12, .34), (0, .70, 1.36, .40), (0, .74, 1.62, .32), (0, .76, 1.74, .06)], 90, 160, shape=lambda t, a: 1 + .06 * np.sin(a * 9 + t * 11) + .025 * np.sin(a * 31 + t * 30)); mesh('bun', bun, hair, parent=H, attrs={'uvw': np.stack([bun['v'][:, 0] + bun['v'][:, 1], bun['v'][:, 2], bun['v'][:, 0] * 0], -1)}); wood = M('pencil', metal_mat, 'pencil', (.85, .45, .05), .4)
        m = Mat('pencilp'); pm = m.done(m.pbr((.85, .42, .03), .3, Coat_Weight=.5)); prim('cyl', 'pencil', pm, (0, .70, 1.40), (0, 1.15, .3), (.075, .075, 1.25), 0, parent=H, n=6)
        gold = M('gold', metal_mat, 'gold', (.95, .62, .22), .22); rim = M('rim', paint_mat, (.10, .012, .02), .2, .9) if False else gold
        for q in (1, -1):
            c = [(q * (.355 + .285 * math.cos(x) * (1.0 + .18 * max(0, math.sin(x)) * math.copysign(1, math.cos(x)))), -1.16 + .12 * abs(math.cos(x)) * (math.cos(x) > 0), -.02 + .235 * math.sin(x) + .10 * max(0, math.cos(x)) * max(0, math.sin(x)), .024) for x in np.linspace(0, 2 * PI, 17)]; mesh('rim', tube(c, 90, 12, (0, 1, 0)), gold, parent=H); g = np.array(c)[:-1, :3]; mesh('lens', dict(v=np.vstack([g.mean(0) + V(0, -.035, 0), g]), f=np.array([[0, 1 + i, 1 + (i + 1) % 16] for i in range(16)])), M('glass', glass_mat), parent=H)
            mesh('temple', tube([(q * .66, -1.02, .05, .02), (q * .84, -.55, .06, .02), (q * .86, .05, .02, .02), (q * .84, .20, -.12, .02)], 30, 10), gold, parent=H); ch = np.array(smooth_path([(q * .86, .0, .0), (q * 1.02, -.25, -.8), (q * .98, .25, -1.45), (q * .4, .8, -1.55)], 46)); mesh('chain', join(*[tube([(*(p + V(.035 * math.cos(x), .035 * math.sin(x) * (i % 2), .05 * math.sin(x))), .009) for x in np.linspace(0, 2 * PI, 9)], 14, 6) for i, p in enumerate(ch)]), gold, parent=H)
        mesh('bridge', tube([(-.09, -1.15, .04, .022), (0, -1.17, .08, .022), (.09, -1.15, .04, .022)], 16, 10), gold, parent=H)
    elif kind == 'tweed':
        hm = Mat('white'); s1 = hm.noise(1.0, 5, .6, vec=hm.node('Mapping', {'Vector': hm.attr('uvw', True), 'Scale': (70, 3, 1)})); hair = hm.done(hm.pbr(hm.ramp(s1, [(.2, (.38, .35, .30)), (.55, (.88, .86, .80))]), .5, normal=hm.bump(s1, .8, .03))); rng = np.random.default_rng(4); tufts = []
        for q in (1, -1):
            for i in range(150): b = V(q * (.76 + rng.uniform(-.02, .06)), rng.uniform(-.05, .75), rng.uniform(-.05, .52)); d = V(q * rng.uniform(.25, .6), rng.uniform(-.1, .45), rng.uniform(-.1, .55)); tufts.append(tube([(*b, .035), (*(b + d * .5), .032), (*(b + d * .9 + V(0, .05, rng.uniform(-.16, .1))), .004)], 10, 6))
        for q in (1, -1):
            for i in range(60): b = V(q * rng.uniform(.0, .10), -1.02, -.50 + rng.uniform(-.03, .05)); L = rng.uniform(.25, .52); tufts.append(tube([(*b, .022), (*(b + V(q * L * .6, .03, -.07)), .024), (*(b + V(q * L, .15, -.02 + rng.uniform(-.03, .1))), .003)], 10, 6))
        m = join(*tufts); mesh('tufts', m, hair, parent=H, attrs={'uvw': np.stack([m['v'][:, 1], m['v'][:, 0], m['v'][:, 0] * 0], -1)})
    elif kind == 'coach':
        vm = Mat('visor'); vis = vm.done(vm.pbr((.015, .30, .07), .35, normal=vm.bump(vm.noise(60, 4), .2, .004), Coat_Weight=.4)); a = np.linspace(-1.25, 1.25, 80); P = np.zeros((24, 80, 3))
        for i, r in enumerate(np.linspace(0, 1, 24)): P[i] = np.stack([np.sin(a) * (.86 + .12 * r), .08 - np.cos(a) * (1.0 + .62 * r * np.cos(a * .85) ** .6), .66 - .13 * r - .20 * (np.sin(a) ** 2) * r - .02 * np.cos(a) + .06 * r * np.cos(a * 1.2)], -1)
        cloth(P, 'brim', vis, None, .035, False, H); band = loft([(.60, 0, .08, .865, 1.02), (.72, 0, .09, .85, 1.0), (.86, 0, .10, .80, .93)], 12, 160, power=2.05); cloth(band, 'band', M('cream', cloth_mat, 'cream', (.75, .70, .60), (.6, .55, .45), 60, .6), None, .05, parent=H)
    else:
        bk = M('board', cloth_mat, 'board', (.075, .035, .150), (.040, .018, .085), 40, .8); cloth(loft([(.52, 0, .10, .90, 1.06), (.80, 0, .11, .86, 1.0), (1.02, 0, .12, .72, .84)], 30, 160, power=2.05), 'cap', bk, None, .05, parent=H); b = prim('box', 'top', bk, (0, .10, 1.10), (.10, -.06, PI / 4), (2.0, 2.0, .07), .025, parent=H); gold = M('goldc', cloth_mat, 'goldc', (.85, .52, .10), (.6, .34, .05), 60, .8, None, .5); tas = empty('tassel', (0, .10, 1.16), parent=H); mesh('cord', tube([(0, 0, 0, .022), (.55, -.45, .02, .022), (1.0, -.78, -.02, .022), (1.06, -.82, -.25, .022)], 40, 8), gold, parent=tas); mesh('fringe', join(*[tube([(1.06 + .02 * math.cos(x), -.82 + .02 * math.sin(x), -.24, .014), (1.06 + .06 * math.cos(x), -.82 + .06 * math.sin(x), -.42, .014), (1.06 + .10 * math.cos(x * 1.1), -.82 + .10 * math.sin(x), -.78, .010)], 14, 5) for x in np.linspace(0, 2 * PI, 26)]), gold, parent=tas); prim('ball', 'knob', gold, (0, .10, 1.17), size=(.12, .12, .09), parent=H)
    arms = {}; k = 1 if kind != 'marrow' else 1.24
    for q in (1, -1): arms[q] = empty('arm', (q * .205 * k, .01, 1.40), parent=body)
    root.scale = (big,) * 3; root.rotation_mode = 'XYZ'; return dict(root=root, body=body, head=head, eyes=sk['eyes'], jaw=sk['jaw'], lit=sk['lit'], arm=arms, armkw=arm, kind=kind)
def arm_pose(T, q, el, wr, pose, hrot=(0, 0, 0), prop=None):   # elbow and wrist relative to the shoulder pivot (x is outward)
    p = T['arm'][q]; E, W = V(q * el[0], el[1], el[2]), V(q * wr[0], wr[1], wr[2]); kw = dict(T['armkw']); st = (0.0 if q > 0 else PI) if T['kind'] == 'coach' else None; sleeve(p, (0, 0, 0), E, W, kw['r0'], kw['r1'], kw['mat'], q * 3 + 5, st, kw.get('cuff', 1.0))
    d = W - E; d /= np.linalg.norm(d); w = empty('wrist', tuple(W + d * .01), parent=p); w.rotation_mode = 'QUATERNION'; w.rotation_quaternion = Vector(d).to_track_quat('-Z', 'Y') @ Euler(hrot).to_quaternion(); hand(w, pose, side=-q); T.setdefault('wrist', {})[q] = w; return w
def ruler(parent, at=(0, -.03, -.09), rot=(PI / 2, 0, 0), L=.62):
    m = Mat('ruler'); uv = m.co(); s = m.node('SeparateXYZ', {0: uv}); g = m.noise(3, 6, .6, vec=m.node('Mapping', {'Vector': uv, 'Scale': (40, 40, 3)})); tk = m.math('LESS_THAN', m.math('FRACT', m.math('MULTIPLY', s.outputs[2], 60)), .16); ed = m.math('GREATER_THAN', s.outputs[0], .010); c = m.mix(m.math('MULTIPLY', tk, ed), m.ramp(g, [(.3, (.38, .20, .07)), (.7, (.72, .47, .20))]), (.02, .012, .01)); return prim('box', 'ruler', m.done(m.pbr(c, .38, normal=m.bump(g, .2, .002), Coat_Weight=.35)), at, rot, (.045, .006, L), .002, parent=parent)
def rolled_map(parent, at=(0, -.03, -.09), rot=(0, 0, 0)):
    m = Mat('paper'); n = m.noise(5, 7, .65); p = m.done(m.pbr(m.ramp(n, [(.3, (.42, .28, .13)), (.7, (.78, .66, .45))]), .8, normal=m.bump(n, .3, .004))); e = empty('map', at, rot, parent); a = np.linspace(0, 2 * PI * 3.2, 200); r = .018 + .0045 * a / (2 * PI) * 1.6; P = np.stack([np.stack([r * np.cos(a), r * np.sin(a), np.full(200, z)], -1) for z in np.linspace(-.35, .35, 30)]); cloth(P, 'map', p, None, .0015, False, e); prim('cyl', 'band', M('bow', cloth_mat, 'bow', (.50, .03, .02), (.35, .02, .015)), (0, 0, 0), size=(.09, .09, .03), bevel=.004, parent=e); return e
