# The Mega Dragon: sculpted head, a scaled body mapped onto a moving spine every frame, wings of real membrane.
from cast import *
from scipy.spatial import cKDTree

def scale_mat(name='dscale', a=(.20, .012, .010), b=(.045, .006, .008), edge=(.50, .20, .06)):
    m = Mat(name); i, e = m.attr('id'), m.attr('edge'); n = m.noise(3.0, 7, .65, vec=m.attr('rest', True)); f = m.noise(28, 5, .7, vec=m.attr('rest', True)); bk = m.attr('back'); c = m.mix(m.math('MULTIPLY_ADD', i, .6, m.math('MULTIPLY', n, .5)), a, b); c = m.mix(m.math('MULTIPLY', bk, .85), c, (.010, .006, .010)); c = m.mix(m.ramp(e, [(.62, 0.0), (1.0, .75)]), c, edge)
    r = m.math('ADD', .24, m.math('MULTIPLY', f, .30)); s = m.pbr(c, r, normal=m.bump(m.math('ADD', f, m.math('MULTIPLY', n, .5)), .35, .02), Coat_Weight=.35, Coat_Roughness=.25, Specular_IOR_Level=.7); g = m.node('Emission', {'Color': (1.0, .22, .03), 'Strength': m.attr('heat')}); return m.done(m.node('AddShader', {0: s, 1: g.outputs[0]}).outputs[0])
def horn_mat():
    m = Mat('horn'); t = m.attr('along'); n = m.noise(6, 7, .7); c = m.ramp(m.math('MULTIPLY_ADD', n, .25, t), [(.1, (.035, .018, .012)), (.55, (.20, .11, .06)), (.95, (.62, .47, .30))]); return m.done(m.pbr(c, .36, normal=m.bump(m.math('ADD', n, m.noise(40, 4)), .4, .02), Coat_Weight=.3))
def mouth_mat(): m = Mat('mouth'); n = m.noise(7, 6); s = m.pbr(m.mix(n, (.16, .015, .018), (.05, .004, .008)), .25, normal=m.bump(n, .5, .04), Coat_Weight=.7, Coat_Roughness=.1); return m.done(s)
def skin_mat():                                               # wing membrane: lit from behind it glows like a leaf
    m = Mat('membrane'); uv = m.attr('uvw', True); w = m.node('VectorMath', {0: m.node('TexNoise', {'Vector': uv, 'Scale': 2.6, 'Detail': 3.0}).outputs[1], 1: (.45, .45, .45)}, operation='MULTIPLY').outputs[0]; p = m.node('VectorMath', {0: uv, 1: w}, operation='ADD').outputs[0]
    v = m.math('MAXIMUM', m.ramp(m.vor(1.5, 'DISTANCE_TO_EDGE', vec=p), [(0, .85), (.016, .35), (.05, 0.0)]), m.math('MAXIMUM', m.ramp(m.vor(4.2, 'DISTANCE_TO_EDGE', vec=p), [(0, .45), (.05, 0.0)]), m.ramp(m.vor(11, 'DISTANCE_TO_EDGE', vec=p), [(0, .22), (.08, 0.0)]))); n = m.noise(2.2, 8, .68, vec=uv); g = m.ramp(n, [(.34, 0.0), (.68, 1.0)]); c = m.mix(v, m.mix(g, (.17, .014, .010), (.035, .005, .009)), (.02, .003, .005)); nrm = m.bump(m.math('ADD', n, m.math('MULTIPLY', v, .8)), .55, .05); a = m.pbr(c, .42, normal=nrm)
    t = m.node('BsdfTranslucent', {'Color': m.mix(v, m.mix(g, (.60, .085, .020), (.21, .018, .010)), (.09, .006, .006)), 'Normal': nrm}); return m.done(m.node('MixShader', {0: .55, 1: a, 2: t.outputs[0]}).outputs[0])
def eye_mat():
    m = Mat('deye'); p = m.co(); s = m.node('SeparateXYZ', {0: p}); x, z = s.outputs[0], s.outputs[2]; r = m.math('SQRT', m.math('ADD', m.math('POWER', x, 2), m.math('POWER', z, 2))); slit = m.math('ADD', m.math('MULTIPLY', m.math('ABSOLUTE', x), 5.5), m.math('MULTIPLY', m.math('ABSOLUTE', z), .9)); n = m.noise(24, 5, .7, vec=m.node('Mapping', {'Vector': p, 'Scale': (1, .2, 1)})); iris = m.ramp(m.math('ADD', m.math('MULTIPLY', r, 1.7), m.math('MULTIPLY', n, .35)), [(.2, (1.0, .85, .20)), (.62, (1.0, .38, .02)), (.95, (.35, .02, .0))]); c = m.mix(m.math('LESS_THAN', slit, .30), iris, (0, 0, 0)); e = m.node('Emission', {'Color': c, 'Strength': 4.0}); e.name = 'power'; g = m.node('BsdfGlossy', {'Roughness': .06}); return m.done(m.node('MixShader', {0: .12, 1: e.outputs[0], 2: g.outputs[0]}).outputs[0])

# one overlapping scale in its own space: x across, y along (0 root .. 1 tip), z lift
def _scale(nx=5, ny=5):
    v = []; e = []
    for j in range(ny):
        t = j / (ny - 1); w = (1 - max(0, t - .35) ** 2 * 2.1) * .56
        for i in range(nx): x = i / (nx - 1) * 2 - 1; v.append((x * w, t * 1.45 - .2, .05 + .30 * t * (1 - .45 * x * x) + .10 * (1 - abs(x)) * t - .28 * (t == 1) * .35)); e.append(max(t, abs(x) * .9))
    f = [[j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i] for j in range(ny - 1) for i in range(nx - 1)]; return np.array(v), np.array(f), np.array(e)
def scatter(m, size, flow, seed=1, thin=.80, keep=None):      # scales laid over a sculpted surface along a flow direction
    P, N = m['v'], m['n']; rng = np.random.default_rng(seed); order = rng.permutation(len(P)); r = size(P); ok = r > 0
    if keep is not None: ok &= keep(P, N)
    order = order[ok[order]]; tree = cKDTree(P); dead = np.zeros(len(P), bool); pick = []
    for i in order:
        if dead[i]: continue
        pick.append(i); dead[tree.query_ball_point(P[i], r[i] * thin)] = True
    pick = np.array(pick); p, n, s = P[pick], N[pick], r[pick]; d = flow(p); d = d - n * (d * n).sum(1)[:, None]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; x = np.cross(d, n); sv, sf, se = _scale(); w = s[:, None, None]
    v = p[:, None] + (x[:, None] * sv[None, :, :1] + d[:, None] * (sv[None, :, 1:2] - .45) + n[:, None] * sv[None, :, 2:3]) * w; k = len(sv); F = (sf[None] + np.arange(len(p))[:, None, None] * k).reshape(-1, 4); q = rng.random(len(p))
    print('scales', len(p)); return dict(v=v.reshape(-1, 3), f=F), dict(id=np.repeat(q, k), edge=np.tile(se, len(p))), np.repeat(pick, k)
def spike(pts, rows=40, cols=20, rings=0, flat=1): return tube(pts, rows, cols, shape=(lambda t, a: (1 + (.07 * np.abs(np.sin(t * rings * PI)) ** .6 if rings else 0)) * np.where(np.abs(np.sin(a)) > 0, 1, 1)))
def along(rows, cols): return np.repeat(np.concatenate([[0], np.linspace(0, 1, rows), [1]]), cols)
def spikes(name, lst, parent, rows=40, cols=20, rings=0): m = [tube(p, rows, cols, shape=(lambda t, a: 1 + .08 * np.abs(np.sin(t ** .8 * rings * PI)) * (1 - t)) if rings else None) for p in lst]; return mesh(name, join(*m), M('horn', horn_mat), parent=parent, attrs={'along': np.tile(along(rows, cols), len(lst))})

def dragon_head(parent, s=1.0, heat=0):
    root = empty('dhead', parent=parent, s=s)
    U = [ball((0, .55, .34), (.60, .75, .48)), ball((0, -.10, .26), (.52, .75, .36), k=.15), cone((0, -.25, .16), (0, -1.45, .04), .40, .29, .15), ball((0, -1.62, .05), (.36, .30, .25), k=.12), cone((0, -.15, .60), (0, -1.45, .30), .075, .05, .08)] + mir([
        ball((.20, -1.72, .22), (.13, .19, .12), k=.08), cone((.28, -1.97, .24), (.17, -1.70, .23), .055, .065, .03, 1), cone((.26, -.86, .44), (.60, .02, .76), .10, .15, .10), cone((.60, .02, .76), (.62, .50, .70), .15, .10, .10), ball((.56, -.44, .36), (.24, .27, .17), (0, 0, .35), .06, 1),
        cone((.46, .15, .08), (.62, .70, -.06), .20, .27, .15), cone((.42, -.10, -.05), (.27, -1.62, -.10), .13, .10, .08), cone((.42, -.22, .16), (.30, -.95, .14), .09, .07, .08), cone((.30, -1.0, .30), (.14, -1.5, .32), .05, .06, .05)]) + [ball((0, -.70, -.34), (.27, 1.25, .26), k=.06, cut=1)]
    J = mir([cone((.50, .42, -.20), (.44, -.15, -.32), .19, .15, .10), cone((.44, -.15, -.32), (.20, -1.50, -.44), .14, .11, .08)]) + [ball((0, -1.52, -.45), (.27, .20, .13), k=.1), cone((0, .25, -.40), (0, -1.40, -.52), .30, .16, .12), ball((0, -.55, -.12), (.30, 1.05, .25), k=.06, cut=1)]
    dt = lambda v, n, t: fbm(v, 2.6, 6) * .045 + fbm(v, 14, 4) * .012; base, mouth = scale_mat(), M('mouth', mouth_mat); rest = lambda v: {'rest': v}
    u = sculpt(U, .022, .05, dt); inside = lambda P, z0: (np.abs(P[:, 0]) < .33) & (P[:, 1] < .35)
    def skin(m, name, par, off, up):
        P, N = m['v'], m['n']; mouthy = np.clip(((-N[:, 2] if up else N[:, 2]) - .15) * 3, 0, 1) * (np.abs(P[:, 0]) < .30 - .02 * (P[:, 1] < -1)) * (P[:, 1] > -1.62) * (P[:, 1] < .3) * ((P[:, 2] < .02) if up else (P[:, 2] > -.48)); back = np.clip((P[:, 2] - .3) * 2.2, 0, 1) if up else np.zeros(len(P)); at = {'rest': P, 'back': back, 'id': np.full(len(P), .9), 'edge': np.zeros(len(P)), 'heat': np.zeros(len(P))}
        o = mesh(name, move(m, off), base, parent=par, attrs=at); o.data.materials.append(mouth); f = np.zeros(len(P), bool); f[mouthy > .4] = True; fi = f[m['f']].all(1); o.data.polygons.foreach_set('material_index', fi.astype(np.int32))
        E = V(.52, -.44, .38); size = lambda Q: np.where(mouthy > .2, 0, np.clip(.050 + .055 * np.clip((Q[:, 1] + 1.3) / 1.7, 0, 1) + .03 * np.clip(Q[:, 2] - .4, 0, 1), .045, .125) * np.where((np.linalg.norm(np.abs(Q) * [1, 1, 1] * [1, 1, 1] - np.abs(E) * [1, 0, 1] - Q * [0, 1, 0] * 1 + (Q - E) * [0, 1, 0], axis=1) < .30), 0, 1))
        def size(Q):
            q = Q.copy(); q[:, 0] = np.abs(q[:, 0]); d = np.linalg.norm((q - E) * [1, .85, 1.2], axis=1); r = np.clip(.045 + .060 * np.clip((Q[:, 1] + 1.3) / 1.7, 0, 1) + .03 * np.clip(Q[:, 2] - .4, 0, 1), .045, .125); r = np.where(d < .27, 0, np.where(d < .42, .040, r)); return np.where(mouthy > .15, 0, r)
        sm, sa, pk = scatter(m, size, lambda p: np.stack([p[:, 0] * .3, np.ones(len(p)), .15 * (p[:, 2] > .2)], 1), 3 + up); so = mesh(name + 's', move(sm, off), base, parent=par, attrs={**sa, 'rest': P[pk], 'back': back[pk], 'heat': np.zeros(len(pk))}); return o, so
    skin(u, 'upper', root, (0, 0, 0), 1); piv = V(0, .45, -.10); jaw = empty('djaw', tuple(piv), parent=root); skin(sculpt(J, .022, .05, dt), 'lower', jaw, tuple(-piv), 0)
    H = []
    for q in (1, -1): H += [[(q * .34, .62, .66, .19), (q * .52, 1.15, 1.02, .165), (q * .74, 1.85, 1.16, .12), (q * .82, 2.55, 1.02, .075), (q * .72, 3.10, 1.22, .006)]]
    spikes('horns', H, root, 150, 36, 22); S = []
    for q in (1, -1):
        S += [[(q * .60, .60, .42, .11), (q * .86, 1.05, .52, .08), (q * 1.05, 1.60, .74, .004)], [(q * .66, .70, .10, .10), (q * .98, 1.08, .10, .07), (q * 1.22, 1.58, .24, .004)], [(q * .64, .68, -.20, .09), (q * .90, 1.0, -.30, .06), (q * 1.06, 1.42, -.30, .004)]]
        for i in range(5): t = i / 4; S.append([(q * lerp(.36, .62, t), lerp(-.66, .22, t), lerp(.56, .86, t), .045 + .02 * t), (q * lerp(.40, .72, t), lerp(-.56, .42, t), lerp(.68, 1.04, t), .03 + .012 * t), (q * lerp(.42, .78, t), lerp(-.40, .68, t), lerp(.74, 1.14, t), .002)])
    for i in range(7): t = i / 6; y = lerp(-1.45, .5, t); S.append([(0, y, lerp(.32, .76, t), .05 + .03 * t), (0, y + .12, lerp(.42, .96, t), .034 + .02 * t), (0, y + .30, lerp(.46, 1.08, t), .002)])
    spikes('spikes', S, root, 24, 12); S = []
    for q in (1, -1):
        for i in range(5): t = i / 4; S.append([tuple(V(q * lerp(.24, .52, t), lerp(-1.45, .2, t), lerp(-.52, -.44, t)) - piv) + (.05,), tuple(V(q * lerp(.30, .66, t), lerp(-1.36, .40, t), lerp(-.66, -.62, t)) - piv) + (.032,), tuple(V(q * lerp(.33, .74, t), lerp(-1.2, .62, t), lerp(-.76, -.72, t)) - piv) + (.002,)])
    S += [[tuple(V(0, -1.62, -.52) - piv) + (.06,), tuple(V(0, -1.68, -.68) - piv) + (.04,), tuple(V(0, -1.60, -.86) - piv) + (.002,)]]; spikes('jspikes', S, jaw, 24, 12)
    tm = M('tooth', tooth_mat)
    for up in (1, 0):
        L = []
        for q in (1, -1):
            for i in range(11):
                t = i / 10; big = [1.35, 1.0, 2.5, 1.1, .95, 1.4, .9, 1.1, .8, .75, .65][i] if up else [2.0, .95, 1.1, 1.5, .9, 1.1, .8, .9, .7, .65, .6][i]; x, y = q * (lerp(.12, .34, min(1, t * 2.2)) + .06 * t), -1.80 + 1.55 * t ** 1.15 + .06 * (t < .05); z = -.14 if up else -.36; d = -1 if up else 1; r = .042 * big ** .6; h = .165 * big
                b = V(x, y + (0 if up else .08), z) - (0 if up else piv); L.append(tube([(*b, r), (*(b + V(q * .02, -.015, d * h * .5)), r * .8), (*(b + V(q * .015, .035 * big, d * h)), .004)], 18, 12))
        m = join(*L); mesh('teeth', m, tm, parent=root if up else jaw, attrs={'ao': np.tile(along(18, 12), 22)})
    to = tube([tuple(V(0, .3, -.34) - piv) + (.17,), tuple(V(0, -.4, -.30) - piv) + (.17,), tuple(V(0, -1.0, -.22) - piv) + (.13,), tuple(V(0, -1.45, -.16) - piv) + (.05,)], 50, 24, shape=lambda t, a: 1 - .45 * np.abs(np.sin(a)) - .12 * (np.cos(a * 2) > .97)); mesh('tongue', to, mouth, parent=jaw)
    em = eye_mat()
    for q in (1, -1): prim('ball', 'deye', em, (q * .43, -.40, .40), (.05, 0, q * .80), size=(.33, .33, .33), parent=root, sub=5)
    lids = []; lid_at = {'back': np.zeros(476), 'id': np.full(476, .8), 'edge': np.zeros(476), 'heat': np.zeros(476)}
    for q in (1, -1):                                          # heavy lids: the frown
        L_ = empty('lid', (q * .43, -.40, .40), (0, 0, q * .80), root); th_ = np.linspace(-.05, 1.0, 14)[:, None]; ph = np.linspace(-1.45, 1.45, 34)[None]; r = .182 + .012 * np.cos(th_ * 1.5); G = np.stack([r * np.cos(th_) * np.sin(ph), -r * np.cos(th_) * np.cos(ph), r * np.sin(th_) * np.ones_like(ph)], -1); gm = grid(G, False)
        for m_, ro in ((gm, (.10, q * .42, 0)), (move(gm, rot=(PI, 0, 0)), (.62, 0, 0))): o = mesh('lid', m_, base, parent=L_, attrs={**lid_at, 'rest': G.reshape(-1, 3) * 3}); o.modifiers.new('s', 'SOLIDIFY').thickness = .03; o.rotation_euler = ro; lids.append(o)
    th = glow('throat', (1.0, .30, .04), heat); prim('ball', 'throat', th, (0, .18, -.16), size=(.50, .3, .34), parent=root); tl = light('POINT', (0, -.35, -.16), (1, .42, .10), 0, .1 * s, parent=root)
    def fire(k): th.node_tree.nodes['Emission'].inputs['Strength'].default_value = 40 * k + .01; tl.data.energy = 60 * k * s * s
    fire(heat); return dict(root=root, jaw=jaw, lids=lids, fire=fire, eye=em.node_tree.nodes['power'].inputs['Strength'], throat=tl)

# ---------- body ----------
class Scaled:
    """Scales, belly plates and spikes laid out once in (length, angle, height), then mapped onto a moving spine every frame."""
    def __init__(s, name, L, R, path, up, N=30, belly=2.15, spike=0, s0=0, seed=0, heat=None):
        s.L, s.R, s.path, s.up = L, R, path, up; S, A, H, F = [], [], [], []; at = 0; ids, ed, bk, ht = [], [], [], []; rng = np.random.default_rng(seed); sv, sf, se = _scale()
        def add(ss, aa, hh, f, i, e, b, h=0):
            nonlocal at; n = len(ss); S.append(ss); A.append(aa); H.append(hh); F.append(f + at); at += n; [l.append(np.broadcast_to(x, n)) for l, x in ((ids, i), (ed, e), (bk, b), (ht, h))]
        x = s0; row = 0; lim = belly if belly else PI + 1
        while x < L - .02:                                     # rows of scales pointing back down the body
            r = R(x / L); w = 2 * PI / N; ds = r * w * .62
            for i in range(N):
                a = (i + .5 * (row % 2)) * w - PI
                if abs(a) > lim + .05: continue
                k = 1 + .12 * rng.uniform(-1, 1); add(x - (sv[:, 1] - .45) * r * w * 1.15 * k, a + sv[:, 0] * w * 1.12 * k, sv[:, 2] * w * .85, sf, rng.random(), se, clamp((1.35 - abs(a)) * 1.3))
            x += ds; row += 1
        nr, nc = max(24, int(L * 5)), 56; add(np.repeat(np.linspace(0, L, nr), nc), np.tile(np.arange(nc) / nc * 2 * PI, nr), np.full(nr * nc, -.012), grid(np.zeros((nr, nc, 3)))['f'], .95, 0, .3)
        if belly:
            x = s0
            while x < L - .02:
                ds = R(x / L) * .36; T, B = np.meshgrid(np.linspace(0, 1, 6), np.linspace(belly, 2 * PI - belly, 25), indexing='ij'); c = np.cos((B - PI) / (PI - belly) * PI / 2).clip(0) ** .35; add((x + ds * (.5 - T * 1.42)).ravel(), B.ravel(), ((.02 + .085 * T ** 1.6 - .05 * (T > .99)) * c).ravel(), grid(np.zeros((6, 25, 3)), False)['f'], .1 + .2 * rng.random(), (.55 + .35 * T).ravel(), -.6, np.exp(-T.ravel() * 9)); x += ds
        if spike:
            X, An, Hh, k, x = [], [], [], 0, max(s0, .4); g = tube([(0, 0, 0, 1), (0, 0, .5, .8), (0, 0, 1, .02)], 12, 10)['v']; t = along(12, 10)
            while x < L - .3: r = R(x / L); h = spike * r * (.75 + .25 * math.sin(x * 9)); X.append(x - g[:, 0] * r * .20 - t ** 1.5 * h * .9); An.append(g[:, 1] * .055 * (1 - t)); Hh.append(-.03 + t * h / r); x += r * .42; k += 1
            sp = [np.concatenate(q) for q in (X, An, Hh)]; s.spo = mesh(name + 'sp', join(*[tube([(0, 0, 0, 1), (0, 0, .5, .8), (0, 0, 1, .02)], 12, 10)] * k), M('horn', horn_mat), attrs={'along': np.tile(t, k)}); live(s.spo, lambda f: s.map(f, *sp))
        s.S, s.A, s.H = map(np.concatenate, (S, A, H)); s.ht = np.concatenate(ht); rest = np.stack([np.sin(s.A), np.cos(s.A), s.S / 1.2], -1); s.o = mesh(name, dict(v=rest, f=np.vstack(F)), scale_mat() if heat else M('dscale', scale_mat), attrs={'id': np.concatenate(ids), 'edge': np.concatenate(ed), 'back': np.concatenate(bk), 'heat': s.ht * 0, 'rest': rest}); live(s.o, lambda f: s.map(f, s.S, s.A, s.H))
        if heat: bpy.app.handlers.frame_change_pre.append(lambda sc, *_: s.o.data.attributes['heat'].data.foreach_set('value', (s.ht * heat(sc.frame_current, s.S)).astype(np.float32)))
    def spine(s, f):
        if getattr(s, '_f', None) == f: return s._c
        P = np.asarray(s.path(f), float); d = np.concatenate([[0], np.linalg.norm(np.diff(P, axis=0), axis=1).cumsum()]); q = np.linspace(d[-1] - s.L, d[-1], 160); C = np.stack([np.interp(q, d, P[:, i]) for i in range(3)], -1); lo = q < 0; C[lo] = P[0] + np.outer(q[lo], (P[1] - P[0]) / np.linalg.norm(P[1] - P[0])); T, S, U = frames(C, s.up(f)); s._f = f; s._c = (C, T, S, U); return s._c
    def map(s, f, x, a, h):
        C, T, S, U = s.spine(f); u = np.clip(x / s.L, 0, 1) * 159; i = np.minimum(u.astype(int), 158); w = (u - i)[:, None]; g = lambda Q: Q[i] * (1 - w) + Q[i + 1] * w; r = s.R(np.clip(x / s.L, 0, 1)) * (1 + h); over = x - np.clip(x, 0, s.L); return g(C) + g(T) * over[:, None] + g(U) * (r * np.cos(a))[:, None] + g(S) * (r * np.sin(a))[:, None]
    def at(s, f, x): C, T, S, U = s.spine(f); i = int(clamp(x / s.L) * 159); return C[i], T[i], S[i], U[i]
def claw(name, parent, s=1.0, spread=.45):                     # wrist at the origin, toes towards -y, palm down
    e = empty(name, parent=parent, s=s); P = [ball((0, 0, 0), (.42, .46, .26), k=.15)]; tips = []
    for i, a in enumerate((-1, -.33, .33, 1, 5.5)):
        an = a * spread; d = V(math.sin(an), -math.cos(an), 0); L = .95 if i < 4 else .6; b0 = d * .30; b1 = b0 + d * L * .5 + V(0, 0, .22); b2 = b1 + d * L * .45 + V(0, 0, -.12); b3 = b2 + d * L * .25 + V(0, 0, -.34); P += chain([(*b0, .20), (*b1, .17), (*b2, .145), (*b3, .11)], .08); P += [ball(tuple(b1 + V(0, 0, .03)), .19, k=.05), ball(tuple(b2 + V(0, 0, .03)), .165, k=.05)]; tips.append([(*(b2 * .4 + b3 * .6), .115), (*(b3 + d * .16 + V(0, 0, -.10)), .085), (*(b3 + d * .20 + V(0, 0, -.42)), .004)])
    m = sculpt(P, .024, .05, lambda v, n, t: fbm(v, 5, 5) * .04); at = lambda P_, k: {'rest': P_, 'back': np.clip(m['n'][k, 2], 0, 1) * .8, 'heat': np.zeros(len(P_))}; al = np.arange(len(m['v'])); sc = M('dscale', scale_mat); mesh('claw', m, sc, parent=e, attrs={**at(m['v'], al), 'id': np.full(len(al), .9), 'edge': np.zeros(len(al))}); sm, sa, pk = scatter(m, lambda p: np.where(m['n'][:, 2] > -.35, .085, 0), lambda p: np.stack([-p[:, 0], np.ones(len(p)), p[:, 2] * 0], 1), 5); mesh('claws', sm, sc, parent=e, attrs={**at(m['v'][pk], pk), **sa}); spikes('nails', tips, e, 26, 14); return e
class Wing:
    """Arm, four fingers and the skin between them. pose(f) -> dict(open 0..1, flap, root, out, up, back, size)."""
    def __init__(s, pose):
        s.pose = pose; s.nt, s.nu = 40, 16; J, F = s.skel(dict(open=1, flap=0, root=V(0, 0, 0), out=V(1, 0, 0), up=V(0, 0, 1), back=V(0, 1, 0), size=1)); m = join(*s.tubes(J, F, 1)); n = len(m['v'])
        s.arm = mesh('warm', m, M('dscale', scale_mat), attrs=dict(id=np.full(n, .55), edge=np.zeros(n), back=np.full(n, .55), heat=np.zeros(n), rest=m['v'] * .35)); g = join(*[grid(p, False) for p in s.skin(J, F, 1, 0)]); s.sk = mesh('wskin', g, M('membrane', skin_mat), attrs={'uvw': g['v'] * .16}); s.nail = mesh('wnail', join(*s.nails(J, F, 1)), M('horn', horn_mat), attrs={'along': np.tile(along(14, 10), 5)})
        live(s.arm, lambda f: np.vstack([t['v'] for t in s.tubes(*s.at(f))])); live(s.sk, lambda f: np.concatenate([p.reshape(-1, 3) for p in s.skin(*s.at(f), f)])); live(s.nail, lambda f: np.vstack([t['v'] for t in s.nails(*s.at(f))]))
    def at(s, f): p = s.pose(f); return (*s.skel(p), p['size'])
    def skel(s, p):
        o, fl, z = p['open'], p['flap'], p['size']; d = lambda an, sw: p['out'] * math.cos(an) * math.cos(sw) + p['up'] * math.sin(an) + p['back'] * math.sin(sw) * math.cos(an); A = p['root']; B = A + d(lerp(1.25, .95, o) + fl * .5, .35) * 5.2 * z; C = B + d(lerp(-1.1, .42, o) + fl * .35, .15) * 6.4 * z; F = []; t = np.linspace(0, 1, s.nt)[:, None]
        for i, (an, L) in enumerate([(.62, 11.5), (.02, 13.0), (-.62, 11.5), (-1.22, 9.0)]): a = lerp(-1.45 + .05 * i, an, o ** 1.2) + fl * (.20 - .12 * i); c = C + d(a, .10) * L * z * t * lerp(.75, 1, o) + d(a - .5 - .1 * i, .25) * L * z * .20 * t ** 2.2 - p['back'] * 2 * fl * z * t ** 2; F.append(c)
        H = A - p['up'] * 6.5 * z + p['out'] * .8 * z + p['back'] * .5; F.append(B + (H - B) * t); return (A, B, C), F
    def tubes(s, J, F, z):
        A, B, C = J; ms = [tube([(*A, .85 * z), (*lerp(A, B, .35), .78 * z), (*lerp(A, B, .8), .48 * z), (*B, .56 * z)], 24, 16), tube([(*B, .56 * z), (*lerp(B, C, .3), .55 * z), (*lerp(B, C, .8), .34 * z), (*C, .44 * z)], 24, 16)]
        for c in F[:4]: q = c[::4]; r = np.interp(np.linspace(0, 1, len(q)), [0, .3, .33, .36, .6, .63, .66, 1], [.30, .20, .25, .19, .13, .165, .12, .03]) * z; ms.append(tube(np.hstack([q, r[:, None]]), 40, 10))
        return ms
    def nails(s, J, F, z): C = J[2]; u = C - J[1]; u /= np.linalg.norm(u); return [tube([(*C, .22 * z), (*(C + u * .5 * z + V(0, 0, .5 * z)), .16 * z), (*(C + u * .5 * z + V(0, 0, 1.5 * z)), .01)], 14, 10)] + [tube([(*c[-3], .05 * z), (*c[-1], .05 * z), (*(c[-1] + (c[-1] - c[-3]) * .9), .004)], 14, 10) for c in F[:4]]
    def skin(s, J, F, z, f):
        out = []; u = np.linspace(0, 1, s.nu)[None, :, None]; t = np.linspace(0, 1, s.nt)
        for i in range(4): a, b = F[i], F[i + 1]; T = t[:, None] * (1 - (.26 if i < 3 else .34) * np.sin(PI * u[..., 0]).clip(0) ** .85); g = lambda c: np.stack([np.interp(T, t, c[:, k]) for k in range(3)], -1); P = g(a) * (1 - u) + g(b) * u; n = np.cross(a[-1] - a[0], b[-1] - b[0]); n /= np.linalg.norm(n) + 1e-9; out.append(P + n * (np.sin(PI * u) * T[..., None] * (z + .22 * z * np.sin(f * .55 + T[..., None] * 7 + i))) * (1 if i < 3 else .6))
        return out
