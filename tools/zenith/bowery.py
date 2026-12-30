"""The buried Bowery under the lot: one street front of the 1890s that was filled in and paved over, and what the city's engineers set up when the lot began to sink.
Main landmark: the hole, with the fallen lot under it. Then the Harbor Saloon (a room one can fight through), the smithy with the forge, the wreck of a beer wagon.
Everything is written in a local frame: x along the front, y back into the building, z up from the floor. rz 0 faces south, pi north."""
from kit import *
from contextlib import contextmanager
LIT = ('z6',)
T = [Matrix()]; ANG = [0.]; B = {}; UP = Matrix.Rotation(pi / 2, 4, 'X')                 # UP stands a flat outline (x, z) up, facing -y
@contextmanager
def at(x, y, z=0, rz=0, rx=0, ry=0):
    T.append(T[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); ANG.append(ANG[-1] + rz)
    try: yield
    finally: T.pop(); ANG.pop()
def world(x, y, z): return T[-1] @ Vector((x, y, z))
def hit(x, y, z, sx, sy, sz, k='stone', rz=0): col(world(x, y, z + sz / 2), (sx, sy, sz), ANG[-1] + rz, k=k)
def lamp(x, y, z, rgb, w, **k): light(world(x, y, z), rgb, w, **k)
def put(V, F, m, t=(1, 1, 1), smooth=False, grain=None, scale=1., M=None):
    """Faces for the material m, gathered into one mesh. grain: the way the boards run. scale: larger than 1 stretches the surface."""
    M = T[-1] @ M if M else T[-1]; V = [M @ Vector(v) for v in V]; v, f, u = B.setdefault((NOW[0], m, tuple(t), smooth), ([], [], [])); o = len(v); v += V; s = SCALES[m] * scale; g = (M.to_3x3() @ Vector(grain)).normalized() if grain else None; ou, ov = (R.random() * 7, R.random() * 7) if grain else (0, 0)
    for q in F:
        n = (V[q[1]] - V[q[0]]).cross(V[q[-1]] - V[q[0]]); n = n.normalized() if n.length > 1e-9 else Vector((0, 0, 1)); a = Vector((1, 0, 0)) if abs(n.z) > .93 else Vector((-n.y, n.x, 0)).normalized()
        if g: c = g - n * g.dot(n); a = c.normalized() if c.length > .3 else a
        b = n.cross(a); f.append(tuple(o + i for i in q)); u += [((V[i].dot(a) + ou) / s, (V[i].dot(b) + ov) / s) for i in q]
def flush():
    for (z, m, t, sm), (V, F, U) in B.items():
        zone(z); paint(*t); me = bpy.data.meshes.new('b'); me.from_pydata(V, [], F); me.uv_layers.new(name='uv').data.foreach_set('uv', [c for q in U for c in q]); me.update(); add(me, m, Matrix(), 0, sm)
    B.clear(); paint(); zone('z6')
CUBE = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]
FACES = dict(d=(0, 3, 2, 1), u=(4, 5, 6, 7), f=(0, 1, 5, 4), r=(1, 2, 6, 5), k=(2, 3, 7, 6), l=(3, 0, 4, 7))
def bk(x, y, z, sx, sy, sz, m, t=(1, 1, 1), rz=0, rx=0, ry=0, skip='d', jit=0, bev=0, solid=False):
    """A block standing on z. skip: faces nobody sees (d u f k l r). bev takes the front edges off along its length. jit makes it rough."""
    M = Matrix.Translation((x, y, z + sz / 2)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'); h = (sx / 2, sy / 2, sz / 2); j = lambda: R.uniform(-jit, jit) if jit else 0; a = max(range(3), key=lambda i: h[i]); g = [0, 0, 0]; g[a] = 1; g = g if m == 'wood' else None
    if solid: hit(x, y, z, sx, sy, sz, rz=rz)
    if not bev or sorted(h)[1] < .1: put([[q[i] * h[i] + j() for i in range(3)] for q in CUBE], [f for k, f in FACES.items() if k not in skip], m, t, grain=g, M=M); return
    i, k = (a + 1) % 3, (a + 2) % 3; e = min(bev, min(h[i], h[k]) * .6); O = [(h[i], h[k] - e), (h[i] - e, h[k]), (e - h[i], h[k]), (-h[i], h[k] - e), (-h[i], e - h[k]), (e - h[i], -h[k]), (h[i] - e, -h[k]), (h[i], e - h[k])]; V = []
    for sg in (-1, 1):
        for p, q in O: v = [0, 0, 0]; v[a] = sg * h[a]; v[i] = p + j(); v[k] = q + j(); V.append(v)
    put(V, [(n, (n + 1) % 8, 8 + (n + 1) % 8, 8 + n) for n in range(8)] + [(7, 6, 5, 4, 3, 2, 1, 0), tuple(range(8, 16))], m, t, grain=g, M=M)
def beam(a, b, w, h, m='wood', t=(1, 1, 1), jit=0, bev=0, ends=True):
    """A timber or bar from a to b."""
    a, b = Vector(a), Vector(b); d = b - a; q = d.to_track_quat('X', 'Z').to_matrix().to_4x4(); T.append(T[-1] @ Matrix.Translation((a + b) / 2) @ q); bk(0, 0, -h / 2, d.length, w, h, m, t, jit=jit, bev=bev, skip='' if ends else 'lr'); T.pop()
def lathe(x, y, z, prof, m, t=(1, 1, 1), n=10, smooth=True, top=True, M=None):
    """Turned: rings of (height, radius). Thin things get fewer sides."""
    r = max(q[1] for q in prof); n = min(n, 5 if r < .045 else 7 if r < .1 else n)
    V, F = [], []; M = (Matrix.Translation((x, y, z)) @ M) if M else Matrix.Translation((x, y, z))
    for h, r in prof: V += [(math.cos(i * 2 * pi / n) * r, math.sin(i * 2 * pi / n) * r, h) for i in range(n)]
    for k in range(len(prof) - 1): F += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    put(V, F, m, t, smooth, M=M)
    if top and prof[-1][1] > .004: put(V[-n:], [tuple(range(n))], m, t, M=M)
def rope(P, r, m='leather', t=(.3, .3, .3), n=4):
    """A cable, rail or pipe through the points."""
    P = [Vector(p) for p in P]; V, F = [], []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); u = s.cross(d); V += [p + (s * math.cos(k * 2 * pi / n) + u * math.sin(k * 2 * pi / n)) * r for k in range(n)]
    for i in range(len(P) - 1): F += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k)[::-1] for k in range(n)]
    put(V, F, m, t, n > 4)
def sag(a, b, s, n=6): a, b = Vector(a), Vector(b); return [a.lerp(b, i / n) - Vector((0, 0, 4 * s * (i / n) * (1 - i / n))) for i in range(n + 1)]
def sheet(x0, y0, x1, y1, nx, ny, f, m, t=(1, 1, 1), down=False, keep=None, scale=1., smooth=True):
    """A bent surface z = f(x, y): fill, ceiling, drifts."""
    P = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]; F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    F = [q[::-1] if down else q for q in F if not keep or keep(sum(P[i][0] for i in q) / 4, sum(P[i][1] for i in q) / 4)]; put([(x, y, f(x, y)) for x, y in P], F, m, t, smooth, scale=scale)
def out(loops, d, m, y=0, t=(1, 1, 1), back=False, seg=2.4):
    """A standing outline (x, z) with holes, d thick, its middle at depth y: the face and its edges, the back only if somebody sees it."""
    area = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1])) / 2; L = [l if (area(l) > 0) == (i == 0) else l[::-1] for i, l in enumerate(loops)]; P = [q for l in L for q in l]
    tri = [t_ if area([P[k] for k in t_]) > 0 else t_[::-1] for t_ in tessellate_polygon([[(q[0], q[1], 0) for q in l] for l in L]) if abs(area([P[k] for k in t_])) > 1e-9]
    for s in (1, -1) if back else (1, ):
        me = bpy.data.meshes.new('m'); me.from_pydata([(q[0], q[1], s * d / 2) for q in P], [], [tuple(q)[::s] for q in tri]); me.update(); xs, zs = [q[0] for q in P], [q[1] for q in P]
        if (max(xs) - min(xs)) * (max(zs) - min(zs)) > 5: me = grid(me, seg)
        paint(*t); add(me, m, T[-1] @ Matrix.Translation((0, y, 0)) @ UP, 0); paint()
    for l in L: n = len(l); put([(q[0], y + e * d / 2, q[1]) for e in (-1, 1) for q in l], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m, t)
def flat(loops, z, m, t=(1, 1, 1), d=.06):
    T.append(T[-1] @ Matrix.Translation((0, 0, z)) @ UP.inverted()); out(loops, .002, m, 0, t); T.pop()
def show(x, y, z, w, h, px, t=(1, 1, 1), M=Matrix()): paint(*t); sign('bowery', T[-1] @ Matrix.Translation((x, y, z)) @ UP @ M, w, h, px); paint()      # lettering or paper
def shade(t, a, b): q = R.uniform(a, b); return tuple(v * q for v in t)
def nz(x, y, s=1., k=0.): return noise.noise((x * s + k, y * s - k, k * 1.7))
def low_arch(x, z, w, h, rise, n=6):
    """A window or door hole with a shallow arched head."""
    r = (w * w / 4 + rise * rise) / (2 * rise); a = math.asin(w / 2 / r); return [(x - w / 2, z), (x + w / 2, z)] + [(x + r * math.sin(a - 2 * a * i / n), z + h - r + r * math.cos(a - 2 * a * i / n)) for i in range(n + 1)]

OAK, OLD, DARK, GREY = (.95, .82, .7), (.75, .68, .62), (.5, .44, .4), (.82, .84, .86); IRON = (.3, .33, .33); SOOT = (.42, .4, .4); BRASS = (1.02, .78, .42); GRANITE = (1.05, 1.05, 1.08); FILL = (.86, .84, .84); ORANGE = (1., .42, .12)
CEIL = 3.86
def roofline(x, y):
    """The underside of the fill above the street, over the floor."""
    return CEIL

# ---------- things that stand about ----------
def barrel(x, y, z=0, lie=None, t=OAK, coll=True, s=1.):
    M = Matrix.Scale(s, 4) if lie is None else Matrix.Rotation(lie, 4, 'Z') @ Matrix.Translation((0, 0, .29 * s)) @ Matrix.Rotation(pi / 2, 4, 'Y') @ Matrix.Scale(s, 4) @ Matrix.Translation((0, 0, -.42))
    lathe(x, y, z, ((0, .225), (.42, .29), (.84, .225)), 'wood', t, 9, True, True, M); lie is not None and lathe(x, y, z, ((0, .225), (0, .0)), 'wood', t, 9, False, False, M)
    for h, r in ((.06, .245), (.27, .276), (.54, .276), (.74, .25)): lathe(x, y, z, ((h, r), (h + .05, r)), 'rust', (.7, .66, .64), 9, True, False, M)
    if coll: hit(x, y, z, *((.56, .56, .84) if lie is None else (.84, .56, .56)), rz=lie or 0)
def crate(x, y, z, w, d, h, rz=0, t=OAK, coll=True, lid=True):
    with at(x, y, z, rz):
        bk(0, 0, .03, w - .05, d - .05, h - .06, 'wood', tuple(v * .72 for v in t))
        for a in (-1, 1):
            for q in (0, 1, 2): bk(0, a * (d / 2 - .012), .02 + q * h / 3, w, .024, h / 3 - .025, 'wood', t, skip='lr' + ('k' if a < 0 else 'f'))
            for e in (-1, 1): bk(e * (w / 2 - .05), a * (d / 2 + .008), 0, .09, .02, h, 'wood', t, skip='d')
        if lid: [bk((q - 1) * w / 3, 0, h - .02, w / 3 - .02, d, .025, 'wood', t) for q in range(3)]
        if coll: hit(0, 0, 0, w, d, h)
def chair(x, y, rz, z=0, rx=0, t=DARK):
    with at(x, y, z, rz, rx):
        for a in (-1, 1): bk(a * .18, -.18, 0, .035, .035, .44, 'wood', t); beam((a * .18, .18, 0), (a * .19, .24, .92), .035, .035, 'wood', t); bk(a * .18, 0, .2, .025, .34, .025, 'wood', t)
        bk(0, 0, .43, .42, .42, .035, 'wood', t, bev=.012); bk(0, .23, .8, .42, .025, .12, 'wood', t); [bk(q * .1, .215, .47, .03, .015, .34, 'wood', t) for q in (-1, 0, 1)]
def oil(x, y, z, hang=False, w=1.1, lit=True, rgb=(1., .62, .28)):
    """A storm lantern."""
    lathe(x, y, z, ((0, .088), (.075, .06)), 'rust', (.8, .5, .4), 6); lathe(x, y, z + .075, ((0, .04), (.05, .062), (.13, .04)), 'glow' if lit else 'glassdark', (.95, .5, .2) if lit else (1, 1, 1), 6, True, False); lathe(x, y, z + .2, ((0, .062), (.07, .02)), 'rust', (.8, .5, .4), 6)
    for a in (-1, 1): bk(x + a * .08, y, z + .05, .01, .012, .18, 'iron')
    if hang: rope([(x - .07, y, z + .22), (x, y, z + .36), (x + .07, y, z + .22)], .004, 'iron', IRON, 3)
    if lit: lamp(x, y, z + .32, rgb, w)
def bulbs(P, n, lit, w=1.):
    """Workers' string lights: a cable from hook to hook with caged lamps on it. lit: which of them light the room for the baker."""
    k = 0
    for a, b in zip(P, P[1:]):
        L = (Vector(a) - Vector(b)).length; c = sag(a, b, .05 * L, 6); rope(c, .012, 'leather', (.5, .5, .5), 3)
        for i in range(n):
            p = sag(a, b, .05 * L, n + 1)[i + 1]; x, y, z = p; on = k % 5 != 3; lathe(x, y, z - .1, ((0, .03), (.1, .02)), 'leather', (.4, .4, .4), 5, True, False); lathe(x, y, z - .2, ((0, .0), (.035, .036), (.1, .022)), 'glow' if on else 'glassdark', (.95, .62, .3) if on else (1, 1, 1), 6, True, False)
            if k in lit: lamp(x, y, z - .3, (1., .70, .40), w)
            k += 1
def tripod(x, y, rz, w=3., tilt=.5, rgb=(1., .86, .66)):
    """A work light on three legs."""
    with at(x, y, 0, rz):
        for q in range(3): e = q * 2 * pi / 3 + .5; beam((math.cos(e) * .42, math.sin(e) * .42, .02), (0, 0, .95), .025, .025, 'metal', (.7, .56, .12))
        bk(0, 0, .8, .035, .035, 1.0, 'metal', (.6, .6, .6))
        with at(0, -.02, 1.86, 0, tilt - .5):
            for s in (-1, 1): bk(s * .17, 0, -.12, .29, .12, .22, 'metal', (.75, .58, .1), bev=.02); bk(s * .17, -.066, -.09, .24, .012, .16, 'glow', (.95, .84, .66), skip='dkulr')
        c = math.cos(tilt - .5); s = math.sin(tilt - .5); d = T[-1].to_3x3() @ Vector((0, -c, -s - .12)); lamp(0, -.3, 1.8, rgb, w, d=d, cone=.35); hit(0, 0, 0, .4, .4, 2.0)
    return world(x, y, .05)
def prop(x, y, h=None, wood=True, wedge=True):
    """A post under the fill: a baulk with a head tree, or a steel jack."""
    h = h or roofline(x, y) + .08
    if wood: bk(x, y, 0, .24, .24, h, 'wood', OLD, rz=nz(x, y) * .3, bev=.03, skip=''); bk(x, y, 0, .5, .36, .07, 'wood', DARK); hit(x, y, 0, .26, .26, h)
    else:
        lathe(x, y, 0, ((0, .1), (.012, .1), (.013, .034), (1.75, .034)), 'metal', (.66, .32, .12), 8); lathe(x, y, 1.6, ((0, .055), (.14, .055), (.15, .03)), 'steel', (.7, .7, .7), 8); lathe(x, y, 1.7, ((0, .025), (h - 1.72, .025)), 'steel', (.75, .75, .75), 8); bk(x, y, h - .03, .22, .22, .03, 'metal', (.66, .32, .12), skip=''); hit(x, y, 0, .16, .16, h)
def shards(x0, z0, x1, z1, y, gap=.5, m='glassdark'):
    """What is left of a pane: a ragged ring of glass in its frame."""
    # teeth along the frame, long ones in the corners and hanging from the head. gap: how much is gone, 0 to 1
    w, h = x1 - x0, z1 - z0; k = min(w, h); V, F = [], []
    for a, b, n, i in (((x0, z0), (x1, z0), (0, 1), 1), ((x1, z0), (x1, z1), (-1, 0), 1), ((x1, z1), (x0, z1), (0, -1), 1.5), ((x0, z1), (x0, z0), (1, 0), 1)):
        c = 3 if abs(b[0] - a[0]) + abs(b[1] - a[1]) > .7 else 2
        for q in range(c):
            u, v = q / c, (q + 1) / c; e = u + (v - u) * R.uniform(.1, .9); l = k * i * (.10 + (1.05 - gap) * .5 * R.random() ** 1.6 + (.12 if q in (0, c - 1) else 0)); o = len(V); P = lambda f, d: (a[0] + (b[0] - a[0]) * f + n[0] * d, y, a[1] + (b[1] - a[1]) * f + n[1] * d)
            V += [P(u, 0), P(v, 0), P(e, l)]; F.append((o, o + 1, o + 2))
    put(V, F, m, (1.3, 1.45, 1.45)); put(V, [f[::-1] for f in F], m, (1.3, 1.45, 1.45))
def frame(x0, z0, x1, z1, y, m='wood', t=OLD, w=.07, d=.1, cols=1, bar=None):
    for x in (x0 + w / 2, x1 - w / 2): bk(x, y, z0, w, d, z1 - z0, m, t, skip='du')
    for z in (z0, z1 - w): bk((x0 + x1) / 2, y, z, x1 - x0, d, w, m, t, skip='lr')
    for i in range(1, cols): bk(x0 + (x1 - x0) * i / cols, y, z0, w * .7, d * .8, z1 - z0, m, t, skip='du')
    if bar: bk((x0 + x1) / 2, y, bar, x1 - x0, d * .8, w * .7, m, t, skip='lr')
def planks(x0, z0, x1, z1, y, n=4, t=GREY):
    for i in range(n): h = (z1 - z0) / n; bk((x0 + x1) / 2 + R.uniform(-.05, .05), y, z0 + h * i + .02, x1 - x0 + R.uniform(.05, .25), .03, h * R.uniform(.62, .92), 'wood', shade(t, .85, 1.1), ry=R.uniform(-.05, .05), skip='k')
def ironcol(x, y, h, z=0, t=IRON):
    """A cast iron column of a shop front: plinth, fluted shaft, leaf capital."""
    bk(x, y, z, .3, .3, .32, 'iron', t, bev=.02); lathe(x, y, z + .32, ((0, .14), (.05, .14), (.12, .1), (h - .7, .082), (h - .67, .105), (h - .63, .086), (h - .45, .15)), 'iron', t, 9)
    for q in range(4): e = q * pi / 2 + .5; bk(x + math.cos(e) * .115, y + math.sin(e) * .115, z + h - .36, .055, .03, .17, 'iron', tuple(v * 1.25 for v in t), rz=e + pi / 2, rx=-.3, skip='dk')
    bk(x, y, z + h - .13, .36, .36, .13, 'iron', t, bev=.02, skip='')
def crown(x0, x1, z, y=0, m='brownstone', t=(1, 1, 1), n=0, d=.2):
    """A cornice with brackets."""
    w = x1 - x0; c = (x0 + x1) / 2; bk(c, y - d * .3, z, w, d * .6, .12, m, t, skip=''); bk(c, y - d * .5, z + .12, w + .04, d, .1, m, t, skip='', bev=.03)
    for i in range(n): bk(x0 + (i + .5) * w / n, y - d * .35, z - .16, .1, d * .62, .17, m, t, skip='', bev=.02)
def torn(x0, x1, h, low=.5, n=9, s=0):
    """The outline of a front whose upper floors were sheared off."""
    return [(x0, 0), (x1, 0)] + [(x1 - (x1 - x0) * i / n, h - low * (R.random() ** 1.5) * (1 if 0 < i < n else .3)) for i in range(n + 1)]
def fallen(cx, cy, rx, ry, n, m='brick', s=.2, t=(1, 1, 1), z=0):
    for i in range(n): a, q = R.random() * 6.28, math.sqrt(R.random()); k = s * R.uniform(.5, 1.5); bk(cx + math.cos(a) * rx * q, cy + math.sin(a) * ry * q, z - .02, k * 1.5, k * .8, k * .6, m, t, R.random() * 6, R.uniform(-.4, .4), R.uniform(-.4, .4), jit=k * .08)

# ---------- the ground, the fill above, and what holds it ----------
def ground():
    # setts, with places where the water took them away. Grey granite, so the brick scan is tinted cold
    G = (.92, 1.12, 1.3); holes = [[(cx + math.cos(a * pi / 5) * r * R.uniform(.7, 1.2), cy + math.sin(a * pi / 5) * r * R.uniform(.5, .95)) for a in range(10)] for cx, cy, r in ((-17.4, -23.4, 1.3), (-6.2, -22.6, .9), (9.4, -20.6, 1.5), (11.6, -15.6, 1.), (18.6, -18.3, 1.1))]
    paint(*G); me = bpy.data.meshes.new('setts'); L = [[(-20.8, -25.9), (21.8, -25.9), (21.8, -13.5), (-2.4, -13.5), (-2.4, -17.8), (-20.8, -17.8)], *holes]; P = [(*q, 0) for l in L for q in l]; me.from_pydata(P, [], [q if (Vector(P[q[1]]) - Vector(P[q[0]])).cross(Vector(P[q[2]]) - Vector(P[q[0]])).z > 0 else q[::-1] for q in map(tuple, tessellate_polygon([[Vector((*q, 0)) for q in l] for l in L]))]); me.update(); o = add(grid(me, 3), 'brick', T[-1] @ Matrix.Translation((0, 0, .025)), 0); paint()
    me = o.data; uv = me.uv_layers.new(name='uv'); s = SCALES['brick'] * .9
    for l in me.loops: c = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (c.y / s, c.x / s)
    for h in holes:
        for i in range(0, 10, 2): bk(h[i][0], h[i][1], .0, .24, .15, .1, 'concrete', (.7, .72, .76), R.random() * 3, R.uniform(-.3, .3), R.uniform(-.2, .2), jit=.012)
    # the streetcar line: two rails, a bent one where the lot came down on them
    for y in (-18.28, -19.72):
        for a, b in ((-20.8, -4.5), (6.2, 21.8)): bk((a + b) / 2, y, 0, b - a, .065, .03, 'steel', (.9, .8, .74), skip='dlr'); bk((a + b) / 2, y + .075, 0, b - a, .04, .024, 'iron', (.5, .46, .44), skip='dlr')
        rope([(-4.5, y, .02), (-3.2, y - .02, .06), (-2.4, y - .1, .42 if y < -19 else .1), (-1.6, y - .3, .95 if y < -19 else .1)], .04, 'steel', (.62, .5, .44), 5); rope([(6.2, y, .02), (4.6, y, .03), (3.6, y + .08, .1)], .04, 'steel', (.62, .5, .44), 5)
    for x, y, a, b in ((-22, -20.3, 1.5, 23), (22.9, -20.3, 1.5, 23), (.5, -31.8, 46, 1.4)): hit(x, y, 0, a, b, 4)      # solid ground behind the walls
    hit(6.6, -10.4, 0, 17.9, 1.1, 4)      # behind the fronts of the north side
    bk(-14, -9.55, 2.95, 3.0, .3, 1.0, 'brownstone', skip='u')      # over the tunnel door
    # raised walks of brick with granite kerbs
    for x0, y0, x1, y1, kerb in ((-12.6, -17.8, -2.4, -16, 's'), (-2.4, -13.5, 15.6, -11.6, 's'), (-4.3, -27.6, 6.4, -25.9, 'n')):
        flat([rect(x0, y0, x1, y1)], .12, 'brick', (.92, .82, .78), .12); hit((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, .12, 'floor'); y = y0 if kerb == 's' else y1; n = int((x1 - x0) / 1.5)
        for i in range(n): w = (x1 - x0) / n; bk(x0 + (i + .5) * w, y, -.03 + R.uniform(-.015, .01), w - .02, .22, .165, 'concrete', shade(GRANITE, .8, 1), rz=R.uniform(-.012, .012), bev=.02)
    for i in range(3): bk(-2.4, -13.5 - 1.43 * (i + .5), -.03, .22, 1.41, .16, 'concrete', GRANITE, bev=.02)
def fill():
    """The earth over the street, the slopes where it ran in, props, roots, pipes, the broken edge of the hole."""
    hole = lambda x, y: not (-2.2 < x < 4.2 and -23 < y < -17) and not (13.7 < x < 19.1 and -22.7 < y < -20.5)
    # the underside is the lot's own bed: held up here and there by lagging boards between the caps, with stones and clods coming through
    for x, y, w, d, n in ((-18.6, -21.8, 3.4, 5.6, 7), (-9.6, -23.6, 4.4, 4., 6), (-8., -18., 5., 1.4, 2), (8.3, -19.2, 3.6, 5., 7), (12., -24.6, 3.4, 3.2, 5), (18.2, -16.6, 5., 3., 4), (3.4, -14.4, 5.4, 2.4, 4), (.9, -25.6, 5., 2., 3)):
        for i in range(n): q = y - d / 2 + (i + .5) * d / n; (R.random() < .86) and bk(x + R.uniform(-.25, .25), q, CEIL - .06, w * R.uniform(.75, 1.05), d / n * R.uniform(.6, .9), .045, 'wood', shade(OLD, .7, 1.1), ry=R.uniform(-.015, .015), skip='u')
        for e in (-1, 1): bk(x + e * w * .34, y, CEIL - .2, .16, d, .14, 'wood', DARK, skip='u')
    for i in range(26):
        x, y, k = R.uniform(-20.5, 21.5), R.uniform(-30.5, -10), R.uniform(.12, .45); hole(x, y) and bk(x, y, CEIL - k * .22, k * 1.6, k, k * .5, R.choice(('brownstone', 'earth', 'concrete')), (.62, .6, .6), R.random() * 3, R.uniform(-.3, .3), R.uniform(-.3, .3), jit=k * .12, skip='u')
    bank = lambda x0, y0, x1, y1, f, nx=8, ny=5, t=FILL: sheet(x0, y0, x1, y1, nx, ny, f, 'earth', t, keep=lambda x, y: f(x, y) > -.04)
    lump = lambda x, y: .22 * nz(x, y, .9, 5) + .1 * nz(x, y, 2.6, 2)
    # slopes: (north-west corner, south-west corner, west end, east end, north-east lot)
    bank(-21, -13, -18.4, -9.6, lambda x, y: max(-.05, 2.9 * (1 - math.hypot((x + 21) / 2.5, (y + 9.6) / 3.3)) + lump(x, y)), 8, 10); hit(-20.2, -10.4, 0, 1.7, 1.7, 1.4)
    bank(-21, -31, -15.6, -28.4, lambda x, y: max(-.05, 3.1 * (1 - math.hypot((x + 21) / 5.2, (y + 31) / 2.5)) + lump(x, y)), 15, 8); hit(-19.2, -30.2, 0, 3.6, 1.4, 1.5)
    bank(16.1, -12.0, 22, -9.6, lambda x, y: max(-.05, 2.6 * min(1, (x - 16.1) / 1.1) * min(1, (y + 11.7) / 1.8) * (.72 + .5 * nz(x, 0, .5, 1)) + lump(x, y)), 16, 6); hit(19, -10.3, 0, 5.8, 1.2, 1.5)
    for x, y, a, b, n in ((-19, -12.4, 1.2, .9, 7), (-17, -29, 1.8, .6, 9), (18.4, -11.7, 2.4, .35, 7), (21.3, -26, .4, 3, 8)): fallen(x, y, a, b, int(n * .7), R.choice(('brick', 'brownstone')), .22, (.9, .88, .86))
    # frames of heavy timber on both sides of the hole and along the street: post, post, cap
    for x, ya, yb in ((-3.5, -16.45, -23.9), (5.7, -16.45, -23.9)):
        for y in (ya, yb): prop(x, y, 3.42); beam((x, y + (.9 if y == yb else -.9), 3.42), (x, y, 2.55), .13, .13, 'wood', OLD)
        bk(x, (ya + yb) / 2, 3.42, .28, ya - yb + .9, .28, 'wood', OLD, bev=.03, skip='')
    for y in (-16.45, -23.9): bk(1.1, y, 3.68, 9.9, .22, .2, 'wood', DARK, bev=.03, skip='')
    for x, y in ((-16.6, -18.4), (-16.6, -25.2), (10.6, -17.2), (10.8, -25.6)): prop(x, y); bk(x, y, roofline(x, y) - .06, 1.7, .22, .2, 'wood', OLD, rz=R.uniform(-.3, .3), bev=.03, skip='')
    for x, y in ((-10.9, -18.3), (7.6, -24.4), (-1.2, -24.9), (16.6, -18.2), (11.9, -27.2)): prop(x, y, wood=False)
    for a, b in (((-20.9, -17.0, 3.55), (-12, -17.35, 3.6)), ((6.2, -14.4, 3.62), (21.9, -14.9, 3.45)), ((6.4, -28.3, 3.5), (20.4, -27.9, 3.62)), ((-15.8, -31, 3.5), (-15.4, -18, 3.62))): beam(a, b, .24, .26, 'wood', DARK, bev=.03)
    beam((8.2, -21.8, 3.7), (11.8, -22.8, 1.9), .2, .22, 'wood', DARK, jit=.02); beam((-12.4, -27.6, 3.7), (-15.8, -29.6, .5), .2, .22, 'wood', DARK, jit=.02)                 # broken, hanging from the fill
    # roots and rebar out of the earth, an old gas main and a water pipe hung on straps
    for i in range(18):
        x, y = R.uniform(-20, 21), R.uniform(-30, -10.5)
        if not hole(x, y): continue
        z = roofline(x, y); l = R.uniform(.25, .95); dx, dy = R.uniform(-.2, .2), R.uniform(-.2, .2); rope([(x, y, z + .1), (x + dx, y + dy, z - l * .4), (x + dx * .4, y + dy * 1.8, z - l)], R.uniform(.006, .016), 'wood', (.6, .5, .42), 3)
    rope([(-20.9, -15.1, 3.2), (-15.4, -15.3, 3.2), (-12.2, -15.4, 3.18)], .085, 'rust', (.8, .78, .76), 8); rope([(6.6, -13.9, 3.3), (13., -13.9, 3.28), (13.6, -13.9, 3.1), (13.9, -13.9, 2.2)], .06, 'rust', (.9, .85, .8), 7); rope([(21.8, -13.9, 3.3), (15.2, -13.9, 3.28), (14.8, -13.9, 3.2)], .06, 'rust', (.9, .85, .8), 7)
    for x, y in ((-19, -15.17), (-14, -15.33), (8.5, -13.9), (12, -13.9), (18, -13.9)): bk(x, y, 3.12, .04, .22, .7, 'iron', IRON, skip='du')
def collapse():
    """The lot came down here: asphalt in slabs, the snow that lay on it and a lamp mast of the parking lot."""
    zone('lot'); H = lambda x, y: (lambda r: .88 * (1 - r ** 1.7) + .10 * nz(x, y, 1.1, 4) * min(1, 3 * max(0, 1.05 - r)) - .5 * max(0, r - .95))(math.hypot((x - 1) / 3.2, (y + 20) / 2.95))
    for sx, sy, h in ((4.9, 4.5, .27), (3.7, 3.3, .54), (2.3, 2.0, .8)): hit(1, -20, 0, sx, sy, h, 'floor')
    sheet(-2.4, -23.1, 4.4, -16.9, 23, 21, H, 'earth', (.8, .8, .84), keep=lambda x, y: math.hypot((x - 1) / 3.35, (y + 20) / 3.1) < 1); sheet(-1.5, -22.4, 3.5, -17.6, 17, 16, lambda x, y: H(x, y) + .03 + .16 * (nz(x, y, .8, 11) + .1) + .05 * nz(x, y, 2.3, 6) - .22 * max(0, math.hypot((x - 1.2) / 2.4, (y + 20.1) / 2.2) - .62), 'snow', (.66, .7, .78), keep=lambda x, y: math.hypot((x - 1.2) / 2.4, (y + 20.1) / 2.2) < 1.0 and nz(x, y, .8, 11) > -.32)
    for i, (x, y, w, d, a) in enumerate(((.1, -19.1, 1.9, 1.3, .3), (2.2, -20.9, 1.7, 1.4, -.5), (1.6, -18.5, 1.3, 1.0, 1.2), (-.6, -21.1, 1.5, 1.2, 2.0), (3.3, -19.3, 1.2, 1.0, .7), (.8, -22., 1.2, .8, .1), (-1.6, -19.6, 1.0, .9, 1.7), (3.4, -21.9, .9, .8, .2), (-1.3, -17.9, .9, .7, .8))):
        gx, gy = (H(x + .3, y) - H(x - .3, y)) / .6, (H(x, y + .3) - H(x, y - .3)) / .6; k = 7; P = [(math.cos(q * 2 * pi / k) * w / 2 * R.uniform(.75, 1.1), math.sin(q * 2 * pi / k) * d / 2 * R.uniform(.75, 1.1)) for q in range(k)]; n = Vector((-gx * .9 + R.uniform(-.09, .09), -gy * .9 + R.uniform(-.09, .09), 1)).normalized(); M = T[-1] @ Matrix.Translation((x, y, H(x, y) + .06)) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(a, 4, 'Z')
        paint(.95, .97, 1.02); plate([P], .13, 'asphalt', M, .015, .3 if i % 3 else .75); paint()
    fallen(1, -20, 3.3, 3.0, 16, 'asphalt', .24, (1, 1, 1.05), .02); fallen(1, -20, 3.4, 3.1, 8, 'concrete', .16, (.8, .8, .82), .02)
    # one great slab on edge against the others: the thing one circles
    paint(.95, .97, 1.02); plate([[(-1.1, 0), (1.0, 0), (1.15, .9), (.5, 1.45), (-.35, 1.3), (-1.2, .75)]], .2, 'asphalt', T[-1] @ Matrix.Translation((2.9, -18.1, .0)) @ Matrix.Rotation(-.62, 4, 'Z') @ Matrix.Rotation(pi / 2 - .34, 4, 'X'), .02, .5); paint(); hit(2.95, -18.0, 0, 2.1, .6, 1.3, rz=-.62)
    # slabs still hanging from the edge by their mesh, rebar bent down
    for x, y, a, w, l, dr in ((-2.2, -18.6, -pi / 2, 1.9, .95, .9), (-2.2, -21.4, -pi / 2, 1.6, .7, .55), (4.2, -20.7, pi / 2, 2.3, 1.1, 1.05), (4.2, -18., pi / 2, 1.5, .6, .5), (-.4, -23, 0, 2.2, .85, .8), (2.4, -23, 0, 1.6, .55, .45), (.2, -17, pi, 2.4, .7, .6), (2.9, -17, pi, 1.7, .95, 1.1)):
        with at(x, y, LOW - DEEP - .06, a):
            Q = Matrix.Rotation(-dr, 4, 'X'); P = [(-w / 2, -.12), (w / 2, -.12), (w / 2 * .9, l * .55), (w * .22, l), (-w * .1, l * .8), (-w * .42, l * .95)]; paint(.95, .97, 1.02); plate([P], .13, 'asphalt', T[-1] @ Q, 0, .3); paint(.8, .8, .85)
            paint(); [rope([(q, 0, -.12), (q + .03, l * .7, -.35 - l * math.sin(dr) * .8), (q + R.uniform(-.1, .1), l * .75, -.8 - l * R.uniform(.5, 1.1))], .009, 'rust', (.8, .7, .7), 3) for q in (-w * .3, w * .02, w * .34)]
    for x0, y0, x1, y1 in ((-2.32, -23, -2.2, -17), (4.2, -23, 4.32, -17), (-2.2, -23.12, 4.2, -23), (-2.2, -17, 4.2, -16.88)): bk((x0 + x1) / 2, (y0 + y1) / 2, 3.78, x1 - x0, y1 - y0, .5, 'gravel', (.75, .72, .7), skip='u', jit=.0)
    # the edge above: the paving cracked in rings before it went
    for i in range(16):
        e = i * pi / 8 + R.uniform(-.1, .1); c, q = math.cos(e), math.sin(e); f = 1 / max(abs(c) / 3.35, abs(q) / 3.15); x, y = 1 + c * f, -20 + q * f; w = R.uniform(.6, 1.05); P = [(math.cos(k * 1.047) * w * R.uniform(.7, 1.1), math.sin(k * 1.047) * w * .7 * R.uniform(.7, 1.1)) for k in range(6)]
        paint(.95, .97, 1.02); plate([P], .1, 'asphalt', T[-1] @ Matrix.Translation((x, y, LOW - DEEP - .015 + R.uniform(0, .025))) @ Matrix.Rotation(R.uniform(.02, .07), 4, (q, -c, 0)) @ Matrix.Rotation(e + pi / 2, 4, 'Z'), 0, .15); paint()
    # the mast: it went down head first with the slab it stood on, and leans out of the hole
    a, b = Vector((2.5, -21.6, .3)), Vector((-1.75, -18.5, 5.9)); n = 6; rope([a.lerp(b, i / n) for i in range(n + 1)], .075, 'metal', (.5, .52, .55), 8); d = (b - a).normalized()
    with at(*a): bk(0, 0, -.25, .55, .55, .5, 'concrete', (.95, .95, .95), .5, .3, .5, bev=.03, skip='')
    q = b + d * .1; rope([b, b + Vector((-.35, .25, .12)), b + Vector((-.95, .7, .1))], .04, 'metal', (.5, .52, .55), 6); bk(q.x - 1.15, q.y + .82, q.z - .12, .62, .28, .14, 'metal', (.5, .52, .55), rz=-.62, bev=.03, skip=''); hit(2.2, -21.38, 0, .5, .5, 1.6); zone('z6')

# ---------- the north side ----------
def saloon():
    """Harbor Saloon, on its corner. Ways in: the front doors, the fallen east window, the side door on the alley, the breach in the east wall."""
    x0, x1, yf, yb = -11., -2.5, -16., -9.7; h = 3.75
    with at(-6.75, yf, 0):                                               # front: local x -4.25 .. 4.25
        with at(0, 0, 0, 0, .012, .014):
            for x in (-4.1, -1.12, 1.12, 4.1): ironcol(x, 0, 2.86, .12)
            bk(0, .02, 2.98, 8.6, .34, .16, 'iron', IRON, skip=''); show(0, -.19, 3.32, 4.2, .5, (0, 0, 160, 22), (1.25, 1.25, 1.25)); bk(0, 0, 3.06, 8.5, .3, .56, 'wood', (.34, .44, .38), skip='d'); frame(-2.16, 3.05, 2.16, 3.6, -.17, 'wood', DARK, .06, .06); crown(-4.3, 4.3, 3.62, -.1, 'wood', (.34, .42, .37), 9, .34)
            # west window: whole frame, panelled foot, most of the glass gone
            bk(-2.61, 0, .12, 2.7, .16, .56, 'wood', (.4, .5, .43), skip='d'); [bk(-2.61 + q * .88, -.09, .2, .7, .03, .38, 'wood', (.32, .4, .35)) for q in (-1, 0, 1)]
            frame(-3.96, .68, -1.27, 2.98, 0, 'wood', (.4, .5, .43), .08, .13, 2, 2.4); shards(-3.9, .75, -2.62, 2.4, 0, .75); shards(-2.6, .75, -1.33, 2.4, 0, .35); bk(-3.25, -.006, 2.52, 1.0, .006, .3, 'wood', DARK); show(-3.25, -.02, 2.67, 1.0, .3, (80, 68, 60, 18)); bk(-1.98, -.006, 2.52, 1.0, .006, .3, 'wood', DARK); show(-1.98, -.02, 2.67, 1.0, .3, (80, 68, 60, 18))
            # the front doorway: jambs, transom, one leaf hanging
            frame(-.98, .12, .98, 2.98, 0, 'wood', (.4, .5, .43), .1, .16, 1, 2.35); shards(-.88, 2.45, .88, 2.9, 0, .5)
            with at(-.86, .1, .13, -1.75, .03): bk(.4, 0, 0, .8, .045, .8, 'wood', (.5, .36, .28)); bk(.4, 0, 1.95, .8, .045, .16, 'wood', (.5, .36, .28), skip=''); [bk(q, 0, .8, .1, .045, 1.16, 'wood', (.5, .36, .28)) for q in (.05, .75)]; shards(.1, .8, .7, 1.95, 0, .6)
            # east window: its frame lies in the street, one can step through
            bk(3.86, 0, .12, .2, .14, 1.1, 'wood', (.4, .5, .43)); bk(1.36, 0, .12, .2, .14, .7, 'wood', (.4, .5, .43)); shards(1.3, 2.4, 3.96, 2.95, 0, .8); bk(2.62, 0, 2.36, 2.7, .12, .06, 'wood', (.4, .5, .43), skip='')
        for x in (-4.1, -1.12, 1.12, 4.1): hit(x, 0, 0, .32, .32, 3.6)
        hit(-2.61, 0, 0, 2.7, .2, 1.0); col(world(-2.61, 0, 1.75), (2.7, .1, 1.5), 0, k='bars'); hit(0, 0, 2.98, 8.6, .3, .8)
    for c, s in (((-5.3, -17.0), .18), ((-3.6, -16.7), -.5)): bk(*c, .12, 1.9, .1, .08, 'wood', (.4, .5, .43), rz=s)
    # side walls of brick: the alley door to the west, the breach to the east
    with at(x0, -12.85, 0, -pi / 2):                                      # faces west, local x runs south
        o = [(-3.15, 0), (3.15, 0), (3.15, h), (-3.15, h)]; dr = low_arch(1.0, -.02, 1.7, 2.5, .22); out([o, dr], .3, 'brick', 0, (.9, .86, .84), True); out([low_arch(1.0, -.02, 1.98, 2.68, .26), dr], .36, 'brownstone')
        for a, b in ((-3.15, .15), (1.85, 3.15)): hit((a + b) / 2, 0, 0, b - a, .3, h)
        hit(1., 0, 2.4, 1.7, .3, h - 2.4); show(-1.3, -.165, 1.6, .42, .62, (64, 86, 29, 43)); show(-.8, -.165, 1.5, .4, .61, (94, 86, 28, 43), M=Matrix.Rotation(.05, 4, 'Z')); show(2.45, -.165, 1.6, .5, .35, (120, 38, 40, 28))
        out([low_arch(-1.9, 2.2, 1.1, .9, .2)], .1, 'glassdark', -.12); [bk(-1.9, -.18, 2.3 + .22 * q, 1.3, .03, .15, 'wood', GREY, ry=R.uniform(-.06, .06)) for q in range(3)]
    with at(x1, -12.85, 0, pi / 2):
        gap = [(a - 1.6, b) for a, b in ((-.2, -.05), (2.05, -.05), (2.2, .7), (1.85, 1.3), (1.95, 2.0), (1.5, 2.55), (.7, 2.75), (.1, 2.3), (-.05, 1.5), (-.35, .8))]; out([[(-3.15, 0), (3.15, 0), (3.15, h), (-3.15, h)], gap], .3, 'brick', 0, (.9, .86, .84), True)
        for a, b in ((-3.15, -1.8), (.45, 3.15)): hit((a + b) / 2, 0, 0, b - a, .3, h)
        hit(-.68, 0, 2.55, 2.25, .3, h - 2.55)
    fallen(-1.9, -13.6, .7, 1.3, 16, 'brick', .2, (.95, .9, .88)); fallen(-3.2, -13.4, .6, 1.1, 10, 'brick', .18, (.95, .9, .88))
    # inside: boards, plaster, joists with the lath gone
    flat([[(-10.9, -15.9), (-2.6, -15.9), (-2.6, -9.75), (-10.9, -9.75)]], .03, 'wood', (.8, .72, .66), .05)
    with at(-6.75, -9.9, 0): out([rect(-4.1, 0, 4.1, 4.1)], .1, 'plaster', 0, (.72, .74, .66)); bk(0, -.07, .0, 8.1, .04, .9, 'wood', DARK, skip='dk'); bk(0, -.1, .9, 8.1, .08, .06, 'wood', DARK, skip='k')
    for s, x in ((1, x0 + .17), (-1, x1 - .17)):
        a, b = (-12.95, -9.8) if s > 0 else (-12.45, -9.8); put([(x, a, .03), (x, b, .03), (x, b, 4.1), (x, a, 4.1)], [(0, 1, 2, 3)[::s]], 'plaster', (.72, .74, .66)); bk(x + s * .02, (a + b) / 2, 0, .04, b - a, .9, 'wood', DARK, skip='d')
    for i in range(9): y = -15.4 + i * .68; (beam((x0 + .1, y, 3.5), (x1 - .1, y, 3.5), .08, .24, 'wood', DARK, ends=False) if i not in (3, 7) else beam((x0 + .1, y, 3.5), (-6.2, y - .1, 3.42 - .5 * (i == 3)), .08, .24, 'wood', DARK))
    for x, y in ((-8.6, -15.1), (-4.2, -10.6)): bk(x, y, 3.64, 2.2, 1.5, .03, 'plaster', (.6, .6, .54), skip='')
    # the bar: carved front, brass rail, and behind it the cabinet with its blind mirrors
    M = (.62, .4, .28); D2 = (.48, .31, .23)
    with at(-7.0, -11.9, .03):
        bk(0, .3, 0, 5.2, .5, 1.02, 'wood', D2, skip='dk'); bk(0, .26, 1.02, 5.4, .74, .07, 'wood', (.7, .46, .32), bev=.025, skip=''); bk(0, .02, 0, 5.24, .06, .14, 'wood', D2); bk(0, .02, .9, 5.24, .08, .1, 'wood', M, bev=.02)
        for i in range(6): x = -2.18 + i * .873; bk(x, .035, .2, .62, .03, .64, 'wood', M, bev=0); bk(x, .02, .28, .46, .03, .48, 'wood', D2, skip='dk')
        for i in range(7): bk(-2.6 + i * .867, .0, .14, .11, .1, .76, 'wood', M, bev=.025)
        rope([(-2.6, -.2, .19), (2.6, -.2, .19)], .024, 'steel', BRASS, 6); [beam((q, -.2, .19), (q, .04, .12), .03, .03, 'steel', BRASS) for q in (-2.3, -.8, .8, 2.3)]
        hit(0, .95, 0, 5.4, 2.1, 1.1); hit(0, 1.85, 0, 5.4, .5, 2.9)
        with at(0, 1.72, 0):                                             # back-bar
            bk(0, 0, 0, 5.2, .5, .95, 'wood', D2, skip='dk'); bk(0, -.03, .95, 5.3, .58, .06, 'wood', M, bev=.02, skip=''); [bk(-2.17 + i * .87, -.26, .12, .7, .03, .7, 'wood', M) for i in range(6)]
            bk(0, .2, 1., 5.2, .1, 1.95, 'wood', D2, skip='dk')
            for c, w in ((-1.72, 1.34), (0, 1.7), (1.72, 1.34)): show(c, .145, 1.98 if c else 2.05, w, 1.16 if c else 1.3, (122, 100, 38, 60), (1.15, 1.15, 1.15)); out([low_arch(c, 2.42, w + .16, .42, .2), rect(c - w / 2 - .06, 2.44, c + w / 2 + .06, 2.58)], .08, 'wood', .1, M)
            for c in (-2.5, -.95, .95, 2.5): lathe(c, 0, 1.01, ((0, .085), (.06, .085), (.1, .055), (.3, .07), (1.3, .048), (1.36, .07), (1.46, .08)), 'wood', M, 9); bk(c, 0, 2.47, .22, .22, .08, 'wood', M, skip='')
            bk(0, .0, 2.55, 5.3, .34, .2, 'wood', D2, skip=''); crown(-2.7, 2.7, 2.75, -.1, 'wood', M, 9, .24); bk(0, .06, 1.42, 1.7, .16, .03, 'wood', M, skip=''); [bk(c, .06, 1.42, 1.34, .16, .03, 'wood', M, skip='') for c in (-1.72, 1.72)]
            for i in range(17):
                x = -2.3 + i * .285; z = 1.01 if i % 2 else 1.45
                if abs(abs(x) - .95) < .1 or R.random() < .12: continue
                k = R.uniform(.85, 1.15); lathe(x, .02 if z < 1.2 else .06, z, ((0, .036 * k), (.17 * k, .036 * k), (.21 * k, .013), (.27 * k, .013)), R.choice(('glassdark', 'gloss')), R.choice(((.8, .5, .26), (.34, .56, .36), (.6, .62, .58))), 6)
            oil(.55, -.1, 1.01, w=1.5); oil(-2.1, -.12, 1.01, lit=False)
        for x, y in ((-1.4, .2), (-1.22, .3), (1.6, .15)): lathe(x, y, 1.09, ((0, .035), (.13, .042)), 'gloss', (.8, .82, .8), 7)
        oil(1.95, .3, 1.09, w=1.2); bk(.7, .25, 1.09, .3, .22, .035, 'leather', (1.4, 1., .8), rz=.3)
    lathe(-4.6, -12.2, .03, ((0, .11), (.05, .14), (.14, .07), (.2, .13)), 'steel', BRASS, 9)
    # one table still up, one over, chairs where they fell, the stove
    lathe(-8.6, -14.3, .03, ((0, .26), (.05, .24), (.09, .06), (.66, .05), (.7, .2)), 'iron', IRON, 9); lathe(-8.6, -14.3, .73, ((0, .46), (.035, .46)), 'wood', M, 12); hit(-8.6, -14.3, 0, .7, .7, .78); chair(-9.35, -14.5, 1.5); chair(-8.1, -13.55, -2.6, .24, 1.55); lathe(-8.5, -14.2, .765, ((0, .036), (.17, .036), (.21, .013), (.27, .013)), 'gloss', (.34, .56, .36), 7); bk(-8.75, -14.42, .766, .09, .06, .004, 'drywall', (.9, .85, .75), .4); bk(-8.66, -14.5, .766, .09, .06, .004, 'drywall', (.9, .85, .75), 1.1)
    with at(-10.35, -15.25, .03): bk(0, 0, 0, .6, .6, .05, 'iron', IRON); lathe(0, 0, .05, ((0, .16), (.12, .17), (.2, .24), (.55, .27), (.75, .2), (.95, .22), (1., .1)), 'rust', (.55, .52, .5), 10); rope([(0, 0, 1.), (0, 0, 2.9), (-.4, .1, 3.1)], .06, 'rust', (.5, .48, .46), 7); hit(0, 0, 0, .6, .6, 1.1)
    # over the walk: a dead gas bracket is all that is left of the light, and an oil lantern on the frame
    oil(-6.75 + 1.3, -16.32, 2.35, True, 1.5); beam((-5.45, -16.0, 2.75), (-5.45, -16.36, 2.72), .025, .025, 'iron', IRON)
def lodging():
    """The lodging house: brownstone, a stoop, a gilded transom over a door that somebody has opened."""
    with at(.85, -11.6, 0, 0, .02, -.02):                                  # local x -3.35 .. 3.35
        S = (1.12, 1.04, .98); ds = low_arch(0, .5, 1.7, 3.0, .3); w1, w2 = low_arch(-2.2, 1.1, 1.05, 1.95, .22), low_arch(2.2, 1.1, 1.05, 1.95, .22); out([torn(-3.35, 3.35, 3.9, .25), ds, w1, w2], .4, 'brownstone', .2, S)
        for x in (-3.2, -1.25, 1.25, 3.2): bk(x, -.06, .12, .32, .16, 3.0, 'brownstone', S, bev=.02); bk(x, -.09, .12, .4, .24, .45, 'brownstone', S, bev=.02); bk(x, -.09, 3.0, .42, .24, .2, 'brownstone', S, bev=.03, skip='')
        crown(-3.4, 3.4, 3.25, 0, 'brownstone', S, 9, .34)
        for x, w in ((-2.2, w1), (2.2, w2)): out([low_arch(x, 1.0, 1.33, 2.25, .28), w], .14, 'brownstone', -.04, (1.25, 1.15, 1.05)); bk(x, -.1, .96, 1.5, .24, .12, 'brownstone', S, bev=.02, skip=''); frame(x - .52, 1.1, x + .52, 2.9, .22, 'wood', DARK, .06, .08, 1, 2.0)
        shards(-2.66, 1.12, -1.74, 2.9, .23, .45); planks(1.7, 1.2, 2.7, 2.85, -.13, 5); show(-2.2, -.13, .72, .32, .5, (94, 86, 28, 43)); put([(-2.62, .3, 1.1), (-2.1, .32, 1.1), (-2.3, .3, 3.), (-2.68, .3, 3.)], [(0, 1, 2, 3)], 'cloth', (.62, .58, .5))
        out([low_arch(0, .5, 1.94, 3.14, .33), ds], .16, 'brownstone', -.06, (1.25, 1.15, 1.05)); bk(0, -.18, 3.02, .2, .16, .36, 'brownstone', (1.25, 1.15, 1.05), bev=.03, skip='')
        frame(-.85, .5, .85, 3.35, .2, 'wood', (.5, .3, .24), .1, .12, 1, 2.62); show(0, .13, 2.93, 1.5, .42, (0, 68, 80, 18), (1.5, 1.4, 1.2))
        for s, a in ((-1, .05), (1, -1.15)):
            with at(s * .75, .2, .52, a if s < 0 else a):
                for z, h_ in ((.12, .62), (.9, 1.0)): bk(-s * .37, 0, z, .5, .035, h_, 'wood', (.46, .28, .22), skip='')
                bk(-s * .37, 0.015, 0, .72, .04, 2.08, 'wood', (.56, .34, .27)); lathe(-s * .67, -.05, .95, ((0, .03), (.05, .03)), 'steel', BRASS, 7, M=Matrix.Rotation(pi / 2, 4, 'X'))
        for i in range(3): bk(0, -.95 + i * .3, .1, 2.1, 1.3 - i * .3 * 1.0, .13 * (i + 1), 'brownstone', S, bev=.015); hit(0, -.95 + i * .3, .1, 2.1, 1.3 - i * .3, .13 * (i + 1), 'floor')
        bk(0, 1.1, .4, 2.2, 1.6, .1, 'wood', DARK); bk(0, 1.75, .5, 2.2, .1, 3., 'plaster', (.5, .5, .42)); bk(0, 1.0, 3.42, 2.4, 1.7, .08, 'wood', DARK, skip=''); bk(0, .42, 3.1, 2.0, .03, .4, 'wood', DARK, skip=''); [bk(q * 2.2, .75, .9, 1.7, .05, 2.4, 'plaster', (.4, .4, .34)) for q in (-1, 1)]; [bk(s * 1.05, 1.1, .5, .08, 1.4, 3., 'plaster', (.5, .5, .42)) for s in (-1, 1)]; oil(.35, 1.3, .5, w=1.6); oil(1.0, -1.5, 1.12, w=1.5); hit(0, .4, 0, 6.7, .7, 3.9); hit(0, -.05, .45, 1.6, .3, 3)
        for s in (-1, 1): rope([(s * 1.0, -1.5, .2), (s * 1.0, -1.5, .95), (s * 1.0, -.1, 1.45)], .022, 'iron', IRON, 5); lathe(s * 1., -1.5, .12, ((0, .06), (.1, .04), (.85, .035), (.9, .07), (1.0, .0)), 'iron', IRON, 8)
def loans():
    """The pawnbroker: a timber shop front with a deep window, his three brass balls on a bracket."""
    with at(7.25, -11.6, 0, 0, -.015, .025):                               # local x -3.05 .. 3.05
        C = (.42, .24, .2); out([torn(-3.05, 3.05, 3.9, .35), rect(-2.6, .12, 2.6, 2.95)], .35, 'brick', .3, (.95, .85, .8))
        for x in (-2.72, -.62 + 1.4, 2.72): bk(x, .02, .12, .24, .22, 2.86, 'wood', C, bev=.02); bk(x, -.02, .12, .3, .28, .4, 'wood', C)
        bk(0, .0, 2.92, 5.8, .3, .1, 'wood', C, skip=''); bk(0, .06, 3.02, 5.7, .2, .5, 'wood', C, skip=''); show(-.9, -.06, 3.27, 3.0, .44, (0, 22, 110, 16), (1.25, 1.2, 1.2)); crown(-2.95, 2.95, 3.52, 0, 'wood', C, 0, .3)
        bk(-.98, .08, .12, 3.28, .14, .62, 'wood', C); [bk(-2.05 + q * 1.07, -.0, .2, .86, .03, .44, 'wood', (.34, .2, .17)) for q in range(3)]; frame(-2.6, .74, .66, 2.92, .1, 'wood', C, .07, .1, 3, 2.42); shards(-2.55, .8, -1.55, 2.42, .1, .4); shards(-1.52, .8, -.44, 2.42, .1, .85); shards(-.42, .8, .62, 2.42, .1, .3); bk(-.98, .6, .72, 3.3, .95, .05, 'wood', DARK, skip='d'); bk(-.98, 1.05, .74, 3.3, .05, 2.2, 'plaster', (.8, .72, .6))
        # in the window: a shelf clock, a fiddle case, boots, a concertina, irons, watches nobody came back for
        with at(-1.9, .75, .77): bk(0, 0, 0, .34, .2, .5, 'wood', (.6, .4, .28)); bk(0, 0, .5, .42, .24, .05, 'wood', (.6, .4, .28), skip=''); lathe(0, -.1, .32, ((0, .12), (.012, .12)), 'drywall', (.9, .85, .72), 10, M=Matrix.Rotation(pi / 2, 4, 'X')); bk(.0, -.115, .32, .012, .006, .09, 'iron', IRON)
        bk(-1.1, .55, .77, .8, .26, .14, 'leather', (1.1, .9, .8), rz=.2, bev=.04); bk(-.3, .7, .77, .2, .2, .3, 'leather', (1.5, .9, .7), bev=.02); [bk(x, .5, .77, .09, .27, .09, 'leather') for x in (.1, .24)]; [bk(x, .57, .82, .09, .11, .25, 'leather') for x in (.1, .24)]
        bk(-.98, .88, 1.65, 3.2, .26, .035, 'wood', DARK, skip=''); [lathe(-2.3 + q * .36, .85, 1.69, R.choice((((0, .06), (.16, .075), (.2, .03), (.26, .04)), ((0, .08), (.03, .085), (.18, .05), (.22, .05)), ((0, .05), (.22, .05), (.23, .02)))), R.choice(('steel', 'iron', 'steel')), R.choice((BRASS, (.7, .7, .7))), 8) for q in range(8) if q != 4]
        oil(-.62, .62, 2.05, True, 2.6); beam((-.62, .4, 2.44), (-.62, 1.05, 2.44), .03, .03, 'iron', IRON)
        # door, shut and barred
        bk(1.75, .16, .12, 1.7, .06, 2.1, 'wood', C); [bk(1.75 + q * .4, .12, .3, .3, .03, .7, 'wood', (.34, .2, .17)) for q in (-1, 1)]; frame(.92, .12, 2.6, 2.92, .1, 'wood', C, .09, .14, 1, 2.24); planks(1.05, 1.0, 2.5, 1.9, .02, 3); shards(1., 2.32, 2.5, 2.86, .1, .5)
        beam((2.3, 0, 2.75), (2.3, -.85, 2.75), .035, .035, 'iron', IRON); rope([(2.3, 0, 2.35), (2.3, -.4, 2.55), (2.3, -.75, 2.73)], .012, 'iron', IRON, 4)
        for x, y, z in ((2.3, -.8, 2.47), (2.18, -.68, 2.58), (2.42, -.68, 2.58)): lathe(x, y, z - .09, tuple((.09 - .09 * math.cos(q * pi / 5), .004 + .09 * math.sin(q * pi / 5)) for q in range(6)), 'steel', BRASS, 9, top=False); bk(x, y, z + .08, .01, .01, .12, 'iron', IRON)
        hit(0, .3, 0, 6.1, .7, 3.9)
def barber():
    """A barber with one chair, and his pole of plain worn wood."""
    with at(12.95, -11.6, 0, 0, .03, -.015):                               # local x -2.65 .. 2.65
        out([torn(-2.65, 2.65, 3.8, .7), rect(-2.2, .8, .6, 2.7), rect(.95, .12, 2.05, 2.7)], .35, 'brick', .2, (1.08, .98, .9)); bk(-.8, -.02, .7, 3.0, .24, .1, 'brownstone', skip=''); bk(-.05, -.0, 2.7, 4.7, .14, .26, 'brownstone', (1.15, 1.08, 1.), skip='', bev=.02); show(-.8, -.075, 2.83, 1.55, .24, (0, 130, 90, 14))
        frame(-2.2, .8, .6, 2.7, .15, 'wood', (.5, .52, .5), .07, .1, 2, 2.2); shards(-2.15, .86, -.83, 2.2, .15, .6); shards(-.78, .86, .55, 2.2, .15, .8)
        bk(1.5, .22, .12, 1.0, .05, 2.5, 'wood', (.5, .52, .5)); planks(1., .5, 2., 2.3, .0, 5)
        bk(-.8, 1.45, 0, 3.2, .1, 3., 'plaster', (.62, .66, .6)); bk(-.8, .85, .0, 3.2, 1.2, .14, 'wood', DARK); show(-1.4, 1.39, 1.75, .8, 1.0, (122, 100, 38, 60))
        with at(-.6, .8, .14, .5): lathe(0, 0, 0, ((0, .26), (.06, .24), (.1, .07), (.4, .06), (.42, .2)), 'iron', IRON, 9); bk(0, 0, .42, .5, .5, .1, 'leather', (1.2, .6, .5), bev=.03); bk(0, .27, .5, .48, .1, .75, 'leather', (1.2, .6, .5), rx=-.2, bev=.03, skip=''); [bk(s * .29, 0, .62, .07, .46, .05, 'wood', DARK, bev=.02) for s in (-1, 1)]; bk(0, .4, 1.3, .24, .08, .16, 'leather', (1.2, .6, .5), rx=-.2, bev=.03)
        with at(-2.36, -.42, 1.15): bk(0, .2, .06, .05, .44, .06, 'iron', IRON); bk(0, .2, .95, .05, .44, .06, 'iron', IRON); lathe(0, 0, 0, ((0, .02), (.05, .075), (.09, .05), (.16, .07), (.98, .07), (1.04, .05), (1.1, .075), (1.2, .03)), 'wood', (1.1, 1., .88), 10); rope([(math.cos(q * .8) * .069, math.sin(q * .8) * .069, .17 + q * .0405) for q in range(21)], .017, 'wood', (.72, .3, .24), 3)
        hit(0, .5, 0, 5.3, 1.1, 3.8)
    with at(15.6, -10.6, 0, pi / 2): out([[(-1.0, 0), (1.0, 0), (1.0, 3.8), (.3, 3.3), (-.3, 2.4), (-.8, 2.1), (-1.0, 1.6)]], .3, 'brick', 0, (.95, .88, .84)); hit(0, 0, 0, 2, .3, 3)

# ---------- the south side ----------
def smithy():
    """The smithy, open to the street, with the forge: its fire was never quite out."""
    with at(-8, -26.8, 0, pi):                                             # local x -3.7 .. 3.7 (east is minus), y back to 4.1
        BR = (.72, .66, .64)
        for s in (-1, 1):
            bk(s * 3.6, 2.1, 0, .3, 4.0, 3.8, 'brick', BR, skip='d'); hit(s * 3.6, 2.1, 0, .3, 4.0, 3.8); bk(s * 3.55, 0, 0, .34, .34, 3.05, 'wood', OLD, bev=.04); hit(s * 3.55, 0, 0, .36, .36, 3.1); beam((s * 3.4, 0, 2.2), (s * 2.6, 0, 3.05), .16, .16, 'wood', OLD, bev=.02)
        bk(0, 0, 3.05, 7.7, .32, .36, 'wood', OLD, bev=.04, skip=''); bk(0, -.18, 3.12, 3.7, .04, .62, 'wood', DARK, skip=''); show(0, -.205, 3.43, 3.6, .5, (0, 52, 120, 16), (1.3, 1.3, 1.3)); [beam((x, .1, 3.5), (x, 4., 3.62), .12, .16, 'wood', DARK) for x in (-2.6, -1.6, 1.6, 2.6)]
        bk(0, 4.05, 0, 7.4, .16, 3.8, 'brick', (.6, .54, .52)); flat([rect(-3.45, -.1, 3.45, 4.)], .02, 'gravel', (.62, .58, .56), .04)
        # hearth, 1.6 behind the front line: the game's sparks rise over its forward edge
        with at(0, 1.6):
            H = (.66, .6, .58); bk(0, .35, 0, 3.0, 2.5, .84, 'brick', H, skip='d'); out([low_arch(0, .06, .8, .56, .2, 6)], .04, 'earth', -.915, (.2, .18, .18)); bk(0, .35, .84, 3.14, 2.64, .12, 'brownstone', (.95, .9, .86), bev=.03, skip='')
            for s in (-1, 1): bk(s * 1.2, 1.0, .96, .5, 1.3, 1.0, 'brick', H); bk(s * 1.2, .98, 1.96, .6, 1.4, .1, 'brownstone', (.95, .9, .86), skip='', bev=.02)
            bk(0, 1.55, .96, 1.9, .2, 1.1, 'brick', (.4, .36, .36))
            a, b, c, d = 1.62, -.72, 1.68, .78; V = [(-a, b, 2.06), (a, b, 2.06), (a, c, 2.06), (-a, c, 2.06), (-.62, .35, 3.0), (.62, .35, 3.0), (.62, 1.4, 3.0), (-.62, 1.4, 3.0)]; put(V, [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], 'iron', (.62, .56, .54)); put(V, [(4, 5, 1, 0), (5, 6, 2, 1), (7, 4, 0, 3), (6, 7, 3, 2)], 'iron', (.2, .19, .19)); [beam(V[i], V[j], .07, .09, 'iron', IRON) for i, j in ((0, 1), (1, 2), (3, 0), (0, 4), (1, 5))]; bk(0, .88, 3.0, 1.3, 1.1, .9, 'brick', H)
            for s in (-1, 1): rope([(s * 1.5, -.62, 2.1), (s * 1.5, -.62, 3.7)], .02, 'iron', IRON, 4); bk(s * 1.42, -.7, .96, .1, .1, 1.1, 'iron', IRON)
            # the fire bed
            bk(0, -.28, .96, 1.7, 1.1, .07, 'iron', (.25, .24, .24)); lathe(0, -.25, 1.0, ((.0, .74), (.1, .5), (.16, .0)), 'earth', (.3, .27, .27), 10, False, False)
            for i in range(26): e, q = R.random() * 6.28, .66 * math.sqrt(R.random()); s = R.uniform(.07, .16); bk(math.cos(e) * q, -.25 + math.sin(e) * q * .72, 1.04 + (.66 - q) * .16, s, s * .8, s * .7, 'glow' if i % 3 == 0 else 'earth', (.62, R.uniform(.13, .2), .03) if i % 3 == 0 else (.28, .26, .27), R.random() * 6, R.uniform(-.5, .5), R.uniform(-.5, .5), jit=s * .15)
            for x, y, w, h in ((0, -.25, .95, .85), (-.32, -.1, .6, .55), (.34, -.34, .6, .6)): blaze(world(x, y, 1.06), w, h)
            lamp(0, -.45, 1.65, (1., .42, .12), 3.6); lamp(0, -2.4, 2.3, (1., .50, .2), 1.7); hit(0, .4, 0, 3.1, 2.6, 1.95); hit(0, .5, 1.95, 3.2, 2.4, 1.9)
            for i, (l, t) in enumerate(((.6, 0), (.5, 1), (.66, 0), (.45, 1), (.58, 0), (.52, 1))): x = -1.25 + i * .5; rope([(x, -.78, 2.06), (x + .01, -.79, 2.06 - l)], .013, 'iron', IRON, 4); bk(x, -.79, 2.0 - l, .16 if t else .05, .05, .07, 'iron', IRON, skip='')
        # bellows and quenching tub to the west, anvil and bench to the east
        with at(2.55, 2.2, 0, .1): [bk(s * .42, 0, 0, .09, .09, 1.15, 'wood', OLD) for s in (-1, 1)]; put([(-.4, -.75, .7), (.4, -.75, .7), (.12, .7, .72), (-.12, .7, .72), (-.4, -.75, 1.25), (.4, -.75, 1.25), (.12, .7, .85), (-.12, .7, .85)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (2, 3, 7, 6)], 'leather', (1.25, .95, .8)); put([(-.44, -.8, 1.25), (.44, -.8, 1.25), (.14, .75, .87), (-.14, .75, .87), (-.44, -.8, 1.3), (.44, -.8, 1.3), (.14, .75, .92), (-.14, .75, .92)], [FACES[k] for k in 'fukrl'], 'wood', OLD, grain=(0, 1, 0)); hit(0, 0, 0, .9, 1.6, 1.3)
        with at(-2.45, .55, 0, .5): lathe(0, 0, 0, ((0, .3), (.52, .27)), 'wood', DARK, 9); bk(0, 0, .52, .3, .26, .06, 'iron', IRON); bk(0, 0, .58, .18, .14, .12, 'iron', IRON); bk(.02, 0, .7, .5, .17, .13, 'steel', (.62, .62, .64), skip='', bev=.01); lathe(-.23, 0, .775, ((0, .065), (.18, .045), (.3, .008)), 'steel', (.62, .62, .64), 7, M=Matrix.Rotation(-pi / 2, 4, 'Y')); hit(0, 0, 0, .6, .55, .85); beam((-.1, -.05, .86), (.4, .1, .85), .03, .03, 'wood', OAK); bk(-.13, -.06, .83, .08, .15, .07, 'iron', IRON)
        with at(-2.9, 2.6): bk(0, 0, .82, .7, 2.0, .08, 'wood', DARK, skip='', bev=.02); [bk(a * .28, b * .85, 0, .1, .1, .82, 'wood', DARK) for a in (-1, 1) for b in (-1, 1)]; hit(0, 0, 0, .7, 2., .9); bk(.0, .5, .9, .2, .5, .14, 'iron', IRON); [lathe(.0, -.6 + q * .22, .9, ((0, .09), (.03, .09)), 'rust', (.7, .6, .6), 9) for q in range(3)]; [bk(-.52, -.7 + q * .3, 1.45, .03, .13, .15, 'rust', (.7, .6, .56), skip='') for q in range(6)]; bk(-.54, 0, 1.62, .03, 2., .08, 'wood', OLD)
        barrel(1.95, .75, s=.8, t=DARK); lathe(1.95, .75, .62, ((0, .19), (.004, .002)), 'water', (.6, .6, .6), 10, False, False)
def tobacco():
    """Cigars and tobacco, and the brick front beside it, half buried."""
    with at(1.05, -27.6, 0, pi, .02, .01):                                 # local x -5.35 .. 5.35
        C = (.5, .42, .3); arc = [low_arch(x, .95, 1.15, 2.05, .3) for x in (-4.4, -2.7)]; out([torn(-5.35, -1.55, 3.9, .3, 6)] + arc, .35, 'brick', .15, (.98, .86, .8))
        for x, w in zip((-4.4, -2.7), arc): out([low_arch(x, .9, 1.45, 2.32, .36), w], .12, 'brownstone', -.05, (1.2, 1.1, 1.)); bk(x, -.08, .84, 1.6, .22, .12, 'brownstone', skip='', bev=.02); frame(x - .57, .95, x + .57, 2.85, .18, 'wood', DARK, .06, .08, 2, 1.95)
        shards(-4.9, 1., -3.9, 2.8, .19, .5); planks(-3.25, 1.05, -2.15, 2.9, -.08, 5); crown(-5.4, -1.5, 3.2, 0, 'brownstone', (1.1, 1., .95), 6, .3); show(-3.55, -.04, 1.75, .36, .54, (64, 86, 29, 43)); bk(-1.6, 0, 0, .3, .4, 3.7, 'brownstone', bev=.03)
        # shop front
        out([[(-1.45, 3.2), (5.35, 3.2), (5.35, 3.8), (3.6, 3.75), (2., 3.5), (.4, 3.85), (-1.45, 3.7)]], .3, 'brick', .15, (.98, .86, .8))
        for x in (-1.3, 1.95, 3.35, 5.2): ironcol(x, 0, 2.62, .12, (.4, .36, .3))
        bk(1.95, .02, 2.74, 6.8, .26, .1, 'wood', C, skip=''); bk(1.95, .06, 2.84, 6.8, .2, .46, 'wood', C, skip=''); show(.5, -.05, 3.07, 3.1, .4, (0, 38, 110, 14), (1.25, 1.25, 1.2)); crown(-1.45, 5.35, 3.3, 0, 'wood', C, 0, .28)
        for a, b, n in ((-1.15, 1.8, 3), (3.5, 5.05, 2)): bk((a + b) / 2, .02, .12, b - a, .12, .55, 'wood', C); frame(a, .67, b, 2.72, .02, 'wood', C, .07, .1, n, 2.25); w = (b - a) / n; [shards(a + w * i + .04, .73, a + w * (i + 1) - .04, 2.25, .03, R.choice((.35, .6, .9))) for i in range(n)]; bk((a + b) / 2, .6, .6, b - a, 1.0, .05, 'wood', DARK)
        bk(1.95, 1.12, 0, 6.8, .06, 3., 'wood', OAK); bk(2.65, .3, .12, 1.1, .06, 2.4, 'wood', C); [bk(2.65, .26, z, .8, .03, h, 'wood', DARK) for z, h in ((.3, .6), (1.1, 1.1))]; frame(2.1, .12, 3.2, 2.72, .2, 'wood', C, .08, .14, 1, 2.5)
        for i in range(9): x = -1.0 + i * .3; bk(x, .55 + .2 * (i % 2), .65, .22, .16, R.uniform(.06, .3), 'wood', R.choice((OAK, OLD, (1., .7, .45))), rz=R.uniform(-.2, .2))
        for q in range(3): bk(.35, 1.0, 1.15 + q * .42, 2.7, .2, .03, 'wood', OLD, skip=''); [lathe(-.85 + i * .34 + R.uniform(-.05, .05), .98, 1.18 + q * .42, ((0, .06), (.14, .06), (.15, .045), (.18, .045)), R.choice(('gloss', 'steel', 'wood')), R.choice(((.7, .45, .25), (.6, .55, .45), (.8, .6, .34))), 7) for i in range(8) if R.random() < .4]
        bk(-5.2, 1.7, 0, .3, 3.2, 3.8, 'brick', (.9, .82, .78), skip='d'); hit(-5.2, 1.7, 0, .3, 3.2, 3.8); oil(4.3, .5, .66, w=1.6); oil(2.3, -.34, 2.0, True, 2.0); beam((2.3, 0, 2.4), (2.3, -.4, 2.38), .025, .025, 'iron', IRON); hit(-3.45, .3, 0, 3.8, .7, 3.9); hit(1.95, .5, 0, 6.8, 1.1, 3.9)
def livery():
    """The back of the row to the south-east: a brownstone stable front with an arched wagon door. The box stands before it."""
    with at(14.2, -30.2, 0, pi, .015):                                     # local x -7.8 .. 7.8
        S = (1.02, .98, .94); dr = low_arch(.2, -.02, 3.2, 3.1, .6, 8); w1, w2 = low_arch(-4.4, 1.1, 1.2, 1.7, .25), low_arch(4.6, 1.1, 1.2, 1.7, .25); out([torn(-6., 7.8, 3.9, .3, 10), dr, w1, w2], .4, 'brick', .2, (.9, .84, .8)); out([low_arch(.2, -.02, 3.7, 3.4, .68, 8), dr], .2, 'brownstone', -.08, (1.2, 1.12, 1.05)); bk(.2, -.14, 2.95, .34, .26, .55, 'brownstone', (1.2, 1.12, 1.05), bev=.03, skip='')
        for s in (-1, 1): bk(.2 + s * .8, .22, 0, 1.6, .07, 2.95, 'wood', (.5, .42, .36)); [bk(.2 + s * .8, .17, z, 1.5, .05, .16, 'wood', OLD) for z in (.25, 1.3, 2.25)]; beam((.2 + s * .15, .165, .4), (.2 + s * 1.45, .165, 1.35), .05, .14, 'wood', OLD); [bk(.2 + s * 1.2, .13, z, .8, .03, .06, 'iron', IRON) for z in (.55, 2.1)]
        for x, w in ((-4.4, w1), (4.6, w2)): out([low_arch(x, 1.05, 1.5, 1.95, .3), w], .12, 'brownstone', -.05, (1.2, 1.1, 1.)); bk(x, -.08, .98, 1.6, .22, .12, 'brownstone', skip='', bev=.02); planks(x - .6, 1.12, x + .6, 2.7, .05, 5)
        for x in (-6., -2.6, 3., 7.6): bk(x, -.06, 0, .4, .16, 3.5, 'brick', (.9, .84, .8))
        bk(.9, -.03, 3.36, 13.4, .14, .14, 'brownstone', S, bev=.02, skip=''); hit(.9, .2, 0, 13.8, .5, 3.9); show(2.3, -.03, 1.7, .56, .39, (120, 38, 40, 28)); bk(.9, .5, 0, 13.6, .04, 3.7, 'wood', (.3, .27, .25), skip='dkulr'); rope([(-2.2, -.2, 2.3), (-2.2, -.26, 2.36), (-2.2, -.26, 1.9)], .02, 'iron', IRON, 4); bk(-2.2, -.1, 2.2, .06, .1, .2, 'iron', IRON)

# ---------- in the street ----------
def wagon():
    """A brewer's wagon that broke its back axle here, still loaded. Zombies run round it."""
    def wheel(x, y, z, r, M=Matrix()):
        T.append(T[-1] @ Matrix.Translation((x, y, z)) @ M); n = 12; V, F = [], []
        for i in range(n): e = i * 2 * pi / n; V += [(math.cos(e) * q, h, math.sin(e) * q) for q, h in ((r, -.035), (r, .035), (r - .09, .035), (r - .09, -.035))]
        for i in range(n): a, b = i * 4, (i + 1) % n * 4; F += [(a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k) for k in range(4)]
        put(V, [f for f in F], 'wood', DARK); put([(v[0] * 1.012, v[1], v[2] * 1.012) for i, v in enumerate(V)], F[::4], 'rust', (.75, .7, .68)); lathe(0, 0, 0, ((-.13, .06), (-.08, .09), (.08, .09), (.13, .06)), 'wood', DARK, 8, M=Matrix.Rotation(pi / 2, 4, 'X'))
        for i in range(8): e = i * pi / 4; beam((math.cos(e) * .08, 0, math.sin(e) * .08), (math.cos(e) * (r - .08), 0, math.sin(e) * (r - .08)), .045, .035, 'wood', OLD, ends=False)
        T.pop()
    with at(-11.4, -21.6, 0, .16):
        with at(0, 0, 0, 0, .10, .10):                                     # sunk at the back, right wheel off
            P = (.42, .5, .44); [bk(0, y, .84, 3.9, .1, .16, 'wood', DARK, skip='') for y in (-.42, .42)]; [bk(0, -.75 + q * .3, 1.0, 3.8, .28, .045, 'wood', shade(OLD, .85, 1.1), skip='') for q in range(6)]
            for s in (-1, 1): [bk(-.1 + (q * .05), s * .92, 1.08 + q * .22, 3.6, .03, .19, 'wood', P, skip='') for q in range(2 if s > 0 else 1)]; [bk(x, s * .95, .95, .07, .05, .58, 'wood', DARK) for x in (-1.6, 0, 1.6)]
            bk(-1.75, 0, 1.05, .04, 1.8, .4, 'wood', P, skip=''); bk(-1.95, 0, 1.45, .4, 1.5, .05, 'wood', DARK, skip=''); [bk(-1.95, s * .7, 1.0, .06, .06, .45, 'wood', DARK) for s in (-1, 1)]
            bk(-1.25, 0, .6, .12, 1.9, .12, 'wood', DARK, skip=''); bk(1.25, 0, .5, .12, 1.9, .12, 'wood', DARK, skip=''); [bk(-1.25, s * .42, .7, .5, .08, .16, 'iron', IRON) for s in (-1, 1)]; wheel(-1.25, 1.06, .6, .56); wheel(-1.25, -1.06, .6, .56); wheel(1.25, 1.06, .52, .66)
            for x, y, l in ((-1.1, .4, None), (-.45, .42, None), (.25, .4, None), (-1.05, -.3, None), (-.2, -.25, 1.4)): barrel(x, y, 1.045, l, coll=False)
            beam((-2., .0, .62), (-4.3, .5, .16), .1, .1, 'wood', DARK)
        wheel(1.5, -1.65, .13, .66, Matrix.Rotation(pi / 2 - .16, 4, 'X')); hit(0, 0, 0, 4.0, 2.2, 1.5); hit(-3.0, .25, 0, 1.9, .3, .6)
        barrel(2.9, -.5, 0, .5); barrel(3.2, .55, 0, 1.9); oil(-1.95, -.55, 1.55, w=2.0)
def gaslamp(x, y, z=.12, lean=0, a=0):
    with at(x, y, z, a, 0, lean):
        lathe(0, 0, 0, ((0, .19), (.1, .19), (.16, .12), (.55, .1), (.62, .13), (.68, .07), (2.45, .048), (2.7, .06)), 'iron', IRON, 8); bk(0, 0, 2.32, .62, .035, .035, 'iron', IRON, skip='')
        for i in range(4): e = i * pi / 2 + pi / 4; beam((math.cos(e) * .11, math.sin(e) * .11, 2.72), (math.cos(e) * .2, math.sin(e) * .2, 3.16), .022, .022, 'iron', IRON)
        c = math.cos(pi / 4); p, q = .11 * c * 1.35, .2 * c * 1.35; V = [(-p, -p, 2.72), (p, -p, 2.72), (p, p, 2.72), (-p, p, 2.72), (-q, -q, 3.16), (q, -q, 3.16), (q, q, 3.16), (-q, q, 3.16)]; put([(v[0] * .74, v[1] * .74, v[2]) for v in V], [FACES[k] for k in 'frk'], 'glassdark', (1.3, 1.4, 1.4)); lathe(0, 0, 3.16, ((0, .3), (.03, .3), (.16, .1), (.24, .06), (.3, .0)), 'iron', IRON, 4, False, False, Matrix.Rotation(pi / 4, 4, 'Z')); hit(0, 0, 0, .3, .3, 2.6)
def works():
    """The city's engineers: a table with the section drawing, stakes and tape, shoring stock, lamps on a string. They got out, or did not."""
    # table
    with at(8.4, -15.7, 0, .12):
        bk(0, 0, .74, 2.0, .85, .04, 'wood', (1.1, .95, .8), skip='', bev=.01); [beam((s * .7, a * .36, 0), (s * .7, -a * .36, .74), .05, .07, 'wood', OAK) for s in (-1, 1) for a in (-1, 1)]; hit(0, 0, 0, 2., .85, .8)
        show(-.25, .02, .785, 1.0, .67, (0, 86, 64, 43), (1.2, 1.2, 1.2), Matrix.Rotation(-pi / 2, 4, 'X') @ Matrix.Rotation(.08, 4, 'Z')); [bk(x, y, .78, .12, .06, .05, 'steel', (.6, .6, .6), rz=x) for x, y in ((-.72, .28), (.2, -.26))]; lathe(.55, .15, .78, ((0, .04), (.09, .045)), 'metal', (.5, .55, .5), 8); lathe(.72, -.2, .78, ((0, .15), (.02, .15), (.03, .12), (.1, .11), (.15, .06), (.16, 0)), 'metal', (.95, .82, .3), 10, True, False); rope([(.3, .3, .8), (.8, .34, .8)], .03, 'drywall', (.9, .9, .86), 6)
    # total station on its legs, knocked aside
    with at(9.9, -16.6): [beam((math.cos(q * 2.09) * .45, math.sin(q * 2.09) * .45, 0), (0, 0, 1.3), .05, .03, 'wood', (1.2, 1., .6)) for q in range(3)]; bk(0, 0, 1.3, .2, .2, .03, 'metal', (.5, .5, .5)); bk(0, 0, 1.33, .18, .14, .26, 'metal', (.75, .72, .62), bev=.03); lathe(0, -.12, 1.47, ((0, .035), (.1, .04)), 'glassdark', (1, 1, 1), 8, M=Matrix.Rotation(pi / 2, 4, 'X')); hit(0, 0, 0, .3, .3, 1.5)
    # their grid: stakes, string and tags over the ground where the fill had run deepest
    g = [(15.4 + i * 1.5, -25.0 - j * 1.4) for j in range(3) for i in range(4)]
    for x, y in g: bk(x, y, 0, .045, .045, .42, 'wood', (1.25, 1.1, .85), rx=R.uniform(-.08, .08), ry=R.uniform(-.08, .08)); bk(x, y, .33, .05, .05, .07, 'cloth', ORANGE, skip='')
    for j in range(3): y = -25.0 - j * 1.4; rope([(15.4, y, .3), (19.9, y, .3)], .004, 'cloth', (1.2, 1.2, 1.1), 3)
    for i in range(4): x = 15.4 + i * 1.5; rope([(x, -25., .3), (x, -27.8, .3)], .004, 'cloth', (1.2, 1.2, 1.1), 3)
    for x, y in ((-17.4, -20.6), (-14.8, -24.6), (6.4, -20.2), (11.9, -19.4), (7.6, -25.4), (-19.5, -25.4)): bk(x, y, 0, .04, .02, .95, 'wood', (1.25, 1.1, .85), rx=R.uniform(-.1, .1), ry=R.uniform(-.1, .1)); bk(x + .06, y, .74, .16, .012, .09, 'cloth', ORANGE, skip='', ry=.4)
    # stock: baulks, jacks, crates, a drum of cable
    with at(19.8, -16.0, 0, pi / 2): [bk(R.uniform(-.1, .1), -.3 + (i % 3) * .28 + (.14 if i > 2 else 0), .02 + .24 * (i // 3), 2.8, .24, .23, 'wood', OLD if i % 2 else OAK, bev=.02) for i in range(5)]; hit(0, 0, 0, 2.9, .9, .5)
    with at(11.4, -28.9 + .1, 0, .2): lathe(0, 0, .03, ((0, .42), (.05, .42)), 'wood', OAK, 12, False); lathe(0, 0, .08, ((0, .26), (.38, .26)), 'leather', (.7, .7, .7), 10); lathe(0, 0, .46, ((0, .42), (.05, .42)), 'wood', OAK, 12, False); hit(0, 0, 0, .75, .75, .52)
    crate(-20.4, -26.9, 0, 1.1, .8, .8, .04); crate(-20.5, -26.95, .8, .8, .6, .5, -.2); barrel(-19.45, -27.0); crate(-10.5, -10.6, .03, .9, .8, .8, .05); crate(6.9, -29.6, 0, .9, .8, .75, .1)
    barrel(-10.55, -17.0, .12); barrel(-9.9, -16.75, .12); crate(20.9, -19.2, 0, .9, 1.2, .9, .1); barrel(20.7, -17.9)
    # lamps on tripods, cables along the ground, string lights from post to post
    tripod(6.9, -16.9, -.5, 4.2, .62); tripod(12.3, -23.7, 2.75, 4.0, .6); tripod(-18.6, -18.2, 1.05, 3.6, .55)
    z = 3.2; bulbs([(-14, -9.8, 3.1), (-13.2, -17.2, z), (-16.6, -18.5, z), (-16.6, -25.1, z), (-11.6, -26.7, 3.15)], 3, (0, 4, 10), 1.25); bulbs([(-10.9, -18.3, 3.3), (-3.5, -16.6, z), (5.7, -16.6, z), (10.6, -17.1, 3.3), (14.2, -14.2, 3.2), (20., -14.8, 3.3)], 3, (4, 6, 10, 14), 1.3); bulbs([(5.7, -23.8, z), (10.8, -25.5, z), (11.9, -27.2, 3.3), (19.6, -23.4, 3.2)], 3, (1, 5), 1.4)
    rope(lay([(-13.4, -9.9, .03), (-13.1, -14, .03), (-14.6, -17.4, .035), (-18.4, -18.3, .04)]), .014, 'leather', (.45, .4, .2), 4); rope(lay([(6.9, -16.8, .04), (7.4, -14.6, .04), (11.6, -14.6, .04), (13.0, -18.0, .04), (12.4, -23.6, .04)]), .014, 'leather', (.45, .4, .2), 4)
    oil(-20.4, -26.8, 1.3, w=1.5)
def lay(P):
    """A cable thrown on the ground: it never lies straight."""
    o = []
    for i in range(len(P) - 1):
        p = [Vector(P[min(max(k, 0), len(P) - 1)]) for k in (i - 1, i, i + 1, i + 2)]
        for q in range(5): u = q / 5; v = .5 * (2 * p[1] + (p[2] - p[0]) * u + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * u * u + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * u ** 3); o.append(v + Vector((nz(v.x, v.y, .8, 3) * .5, nz(v.x, v.y, .8, 8) * .5, 0)))
    return o + [Vector(P[-1])]
def ends():
    """West end: the brick pier the gun is chalked on. East end: retaining baulks and the cellar stairs' own walls."""
    with at(-20.95, -21, 0, pi / 2):                                      # faces east; local x runs north
        for x in (-1.9, 1.9): bk(x, .0, 0, .4, .24, 3.8, 'brick', (.9, .82, .78), bev=.02)
        out([rect(-1.7, 0, 1.7, 3.5)], .05, 'brick', .045, (1., .92, .88)); bk(0, .0, 2.75, 3.5, .14, .2, 'brownstone', (1.1, 1., .95), bev=.02, skip='')
        for a, b in ((2.2, 7.8), (-7.4, -2.2)):
            for q in range(6): bk((a + b) / 2, .04, .1 + q * .52, b - a, .1, .4, 'wood', shade(OLD, .7, 1.), rx=0, ry=R.uniform(-.012, .012))
            for x in (a + .4, (a + b) / 2, b - .4): bk(x, -.06, 0, .2, .16, 3.5, 'wood', DARK, bev=.02)
    with at(21.8, -17.2, 0, -pi / 2):
        for q in range(6): bk(0, .04, .1 + q * .52, 11, .1, .4, 'wood', shade(OLD, .7, 1.), ry=R.uniform(-.01, .01))
        for x in (-5, -2.5, 0, 2.5, 5): bk(x, -.06, 0, .2, .16, 3.5, 'wood', DARK, bev=.02)
    # the stairs: timber hand rails and the light over their foot
    for y in (-20.55, -22.65): [bk(x, y, 0, .09, .09, 1.0 + (x - 13.8) / 5.1 * 4.4, 'wood', OAK, skip='d') for x in (13.75, 15.5, 17.2)]; beam((13.7, y, 1.02), (18.0, y, 1.02 + 4.3 / 5.1 * 4.4 * .98), .06, .1, 'wood', OAK)
def pits():
    """Where the dead come up: setts heaved out of the ground round a hole of black earth."""
    for x, y in ((-17, -14), (18, -13), (-14, -27), (9, -27)):
        sheet(x - 1.15, y - 1.15, x + 1.15, y + 1.15, 8, 8, lambda u, v: .012 + .13 * max(0, 1 - abs(math.hypot(u - x, v - y) - .62) / .45) + .02 * nz(u, v, 3), 'earth', (.5, .47, .46), keep=lambda u, v: math.hypot(u - x, v - y) < 1.2)
        for i in range(11): a = i * 2 * pi / 11 + R.uniform(-.15, .15); d = R.uniform(.7, 1.1); bk(x + math.cos(a) * d, y + math.sin(a) * d, .05, .26, .16, .12, 'concrete' if i % 3 else 'brick', (.72, .74, .78) if i % 3 else (.9, .8, .78), a + R.uniform(-.6, .6), 0, -R.uniform(.1, .7), jit=.012, skip='')
def build():
    zone('z6'); B.clear()
    with at(0, 0, DEEP):
        ground(); fill(); collapse(); saloon(); lodging(); loans(); barber(); smithy(); tobacco(); livery(); wagon(); works(); ends(); pits()
        gaslamp(-2.9, -17.35, .12, .04, .5); gaslamp(-12.1, -17.35, .12, -.09, 2.); gaslamp(4.6, -13.1, .12, .05, 1.); gaslamp(6.0, -26.4, .12, .10, 2.5)
        light(world(1, -20, 4.9), (.42, .62, 1.), 13, d=(0, 0, -1), cone=.72)      # the night through the hole
    flush()
