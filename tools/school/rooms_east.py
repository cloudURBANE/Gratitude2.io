"""The east half of the school, dressed: great hall with its gallery and porch, chapel, infirmary, refectory and the vault.
Furniture is built in a local frame (at) out of a few cheap shapes, so a table can be turned over by turning its frame."""
from kit import *
FL = [0.]; M0 = [Matrix()]; SN = [0]             # floor height of the room, the local frame, snow on upward faces
RZ = lambda a: Matrix.Rotation(a, 4, 'Z')
OAK, DARK, CHAR, PALE = (.86, .78, .72), (.52, .47, .45), (.2, .19, .19), (1.15, 1.08, 1.0)
RED, INDIGO, LINEN, GREY = (.36, .085, .08), (.085, .12, .24), (.78, .75, .69), (.42, .43, .45)
BRASS, COPPER, WAX = (1.05, .84, .5), (1.12, .62, .42), (1.05, .98, .86)

# ---------- cheap shapes in a local frame ----------
class at:
    """with at(x, y, z, rz, rx, ry): everything inside is placed in that frame. z left out is the floor."""
    def __init__(s, x, y, z=None, rz=0, rx=0, ry=0): s.a = (x, y, z, rz, rx, ry)
    def __enter__(s):
        x, y, z, rz, rx, ry = s.a; z = (FL[0] if len(M0) == 1 else 0) if z is None else z
        M0.append(M0[-1] @ Matrix.Translation((x, y, z)) @ RZ(rz) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); return M0[-1]
    def __exit__(s, *a): M0.pop()
def emit(V, F, m, c=None, smooth=False, M=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); old = NOW[1]
    if c: NOW[1] = tuple(c)
    o = add(me, m, M0[-1] @ M if M else M0[-1].copy(), SN[0], smooth); NOW[1] = old; return o
def vary(c, k=.12): f = 1 + R.uniform(-k, k); return tuple(v * f for v in c)
def hit(x, y, z, sx, sy, sz, k='stone', rz=0):
    """A collider given like bk: middle x, y and bottom z in the local frame. A tilted frame gets the upright box around it."""
    M = M0[-1] @ Matrix.Translation((x, y, z + sz / 2)) @ RZ(rz); A = M.to_3x3(); a = max((A.col[0], A.col[1]), key=lambda v: math.hypot(v.x, v.y)); w = math.atan2(a.y, a.x)
    B = Matrix.Rotation(-w, 3, 'Z') @ A; s = [sum(abs(B[i][j]) * (sx, sy, sz)[j] for j in range(3)) for i in range(3)]; col(M.translation, s, w, k=k)
def bk(x, y, z, sx, sy, sz, m, c=None, rz=0, rx=0, ry=0, ch=0, tp=(1, 1), bot=None, jit=0, coll=False, k='stone'):
    """A block standing on z. ch cuts the top edges, tp narrows the top, jit roughens the corners. The underside is left out when nobody can see it."""
    hx, hy = sx / 2, sy / 2; q = ((-1, -1), (1, -1), (1, 1), (-1, 1)); V = [(a * hx, b * hy, -sz / 2) for a, b in q]
    if ch: V += [(a * hx * tp[0], b * hy * tp[1], sz / 2 - ch) for a, b in q]
    V += [(a * (hx * tp[0] - ch), b * (hy * tp[1] - ch), sz / 2) for a, b in q]
    if jit: V = [tuple(v + R.uniform(-jit, jit) for v in p) for p in V]
    F = [(o + i, o + (i + 1) % 4, o + 4 + (i + 1) % 4, o + 4 + i) for o in range(0, len(V) - 4, 4) for i in range(4)] + [tuple(range(len(V) - 4, len(V)))]
    if bot is None: bot = bool(rx or ry) or (M0[-1] @ Vector((x, y, z))).z > FL[0] + 1.3 or M0[-1].to_3x3().col[2].z < .95
    if bot: F.append((3, 2, 1, 0))
    if coll: hit(x, y, z, sx, sy, sz, k, rz)
    return emit(V, F, m, c, M=Matrix.Translation((x, y, z + sz / 2)) @ RZ(rz) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'))
def sheet(loops, m, c=None, M=None, d=0, step=1.7, back=False):
    """A flat piece with holes, front only. d gives it a thickness you can see in its openings and round its rim. Cut coarsely, so baked light has corners to live on."""
    ar = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1])) / 2; L = [l if (ar(l) > 0) == (i == 0) else l[::-1] for i, l in enumerate(loops)]; q = [v for l in L for v in l]
    F = [t if ar([q[k] for k in t]) > 0 else t[::-1] for t in map(tuple, tessellate_polygon([[(*v, 0) for v in l] for l in L])) if abs(ar([q[k] for k in t])) > 1e-9]
    me = bpy.data.meshes.new('m'); me.from_pydata([(*v, d / 2) for v in q], [], F); me.update(); me = grid(me, step) if step else me; old = NOW[1]; NOW[1] = c or old; W = M0[-1] @ (M or Matrix()); tw = me.copy() if back else None; add(me, m, W, SN[0])
    if back: tw.flip_normals(); add(tw, m, W @ Matrix.Translation((0, 0, -d)), SN[0])
    NOW[1] = old
    if d:
        V, F = [], []
        for l in L:
            for a, b in zip(l, l[1:] + l[:1]): i = len(V); V += [(*a, d / 2), (*a, -d / 2), (*b, -d / 2), (*b, d / 2)]; F.append((i, i + 1, i + 2, i + 3))
        emit(V, F, m, c, M=M)
def skin(W, m, loops, c=None, back=True, z=.02, step=2.3):
    """A facing on a wall, given in the wall's own x and y."""
    return sheet([[(-q[0], q[1]) for q in l] for l in loops] if back else loops, m, c, W.T(-W.t - z) @ Matrix.Rotation(pi, 4, 'Y') if back else W.T(z), 0, step)
def cut(W, x0, y0, x1, y1): return [[(q[0], min(max(q[1], y0 + .01), y1 - .01)) for q in h] for h in W.holes if min(q[0] for q in h) > x0 + .05 and max(q[0] for q in h) < x1 - .05 and max(q[1] for q in h) > y0 and min(q[1] for q in h) < y1]
def coat(W, x0, x1, y0, y1, c, back=True, rag=.8, z=.02, step=2.5):
    """Old plaster over the stone, broken off along its top edge."""
    n = max(2, int((x1 - x0) / .6)); sd = R.random() * 90; top = [(x1 + (x0 - x1) * i / n, y1 - rag * (.5 + .5 * noise.noise((i * .37 + sd, 1, 0)) + .35 * noise.noise((i * 1.3 + sd, 4, 0)))) for i in range(n + 1)]
    hs = [h for h in cut(W, x0, y0, x1, 99) if min(q[1] for q in h) < y1 - rag - .5]
    for h in hs: a, b, t = min(q[0] for q in h), max(q[0] for q in h), max(q[1] for q in h) + .12; top = [(x, max(y, t) if a - .75 < x < b + .75 else y) for x, y in top]
    skin(W, 'plaster', [[(x0, y0), (x1, y0)] + top] + hs, c, back, z, step)
def mold(pts, w, d, m, c=None, M=None):
    """A moulding that follows an open line of points (x, y), w wide to its outer side: front, inside and outside faces."""
    n = len(pts); o = []
    for i in range(n): a, b = Vector(pts[max(i - 1, 0)]), Vector(pts[min(i + 1, n - 1)]); t = (b - a).normalized(); o.append((pts[i][0] - t.y * w, pts[i][1] + t.x * w))
    V = [(*p, z) for l, z in ((pts, 0), (pts, d), (o, d), (o, 0)) for p in l]; emit(V, [(k * n + i, k * n + i + 1, (k + 1) * n + i + 1, (k + 1) * n + i) for k in range(3) for i in range(n - 1)], m, c, M=M)
def rod(a, b, r, m, c=None, n=4, r2=None, cap_=False):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); w = d.cross(u); r2 = r if r2 is None else r2
    V = [p + (u * math.cos((i + .5) * 2 * pi / n) + w * math.sin((i + .5) * 2 * pi / n)) * q for p, q in ((a, r), (b, r2)) for i in range(n)]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    if cap_: F += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    return emit(V, F, m, c, smooth=n > 5)
def beam(a, b, w, h, m='wood', c=DARK, jit=0):
    """A timber from a to b, its section w wide and h high."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; return bk(*((a + b) / 2 - Vector((0, 0, h / 2))), L, w, h, m, c, math.atan2(d.y, d.x), ry=-math.asin(d.z / L) or 1e-6, jit=jit)
def lathe(x, y, z, prof, m, c=None, n=8, smooth=True, M=None, top=True):
    """prof: (height, radius) from the bottom up."""
    V = [(r * math.cos((i + .5) * 2 * pi / n), r * math.sin((i + .5) * 2 * pi / n), h) for h, r in prof for i in range(n)]; F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(prof) - 1) for i in range(n)]
    if top and prof[-1][1] > .005: F.append(tuple(range(len(V) - n, len(V))))
    return emit(V, F, m, c, smooth, Matrix.Translation((x, y, z)) @ (M or Matrix()))
def ring(x, y, z, r, w, h, m, c=None, n=12, tilt=None):
    prof = ((0, r), (0, r + w), (h, r + w), (h, r), (0, r)); return lathe(x, y, z, prof, m, c, n, False, tilt, top=False)
def grid_(f, nu, nv, m, c=None, keep=None, back=False, smooth=True):
    """A sheet from a function f(u, v), u and v 0 to 1. keep(i, j) leaves holes in it. back adds the other side."""
    V = [Vector(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; Q = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu) if not keep or keep(i, j)]
    emit(V, Q, m, c, smooth)
    if back: emit(V, [q[::-1] for q in Q], m, c, smooth)
def hang(x, y, z, w, h, c, rz=0, torn=.35, nu=7, nv=4, back=False, fold=.07, rod_=True, m='cloth'):
    """A heavy hanging: top middle at x, y, z, facing -y before rz. Falls in folds, its hem torn."""
    sd = R.random() * 60; fr = [1 - torn * max(0, noise.noise((i * .9 + sd, 1, 0)) * 1.6 + R.uniform(-.1, .25)) for i in range(nu + 1)]
    def f(u, v):
        i = round(u * nu); v = 1 - v; a = .4 + .6 * v; return ((u - .5) * w * (1 - .06 * v + .05 * v * noise.noise((sd, v * 2, 3))), -fold * a * (1 + math.sin(u * w * 7.5 + sd + v * .8)) - .02, -v * h * fr[i])
    with at(x, y, z, rz):
        grid_(f, nu, nv, m, c, lambda i, j: not (j == 1 and noise.noise((i * 1.7 + sd, 9, 1)) > .42), back)
        if rod_: rod((-w / 2 - .12, -.07, .02), (w / 2 + .12, -.07, .02), .028, 'iron', n=5)
def flame(x, y, z, s=1.): lathe(x, y, z, ((0, .004 * s), (.03 * s, .02 * s), (.1 * s, .002 * s)), 'lamp', n=3, smooth=False)
def candle(x, y, z, h=.16, r=.022, lit=True):
    lathe(x, y, z, ((0, r * 1.2), (h, r)), 'bone', WAX, 4, False)
    if lit: flame(x, y, z + h)
def glow(x, y, z, rgb=(1., .62, .28), power=1.): light(M0[-1] @ Vector((x, y, z)), rgb, power)
def chain(a, b, r=.018): rod(a, b, r, 'iron', n=3)
def oil(x, y, z, top=None, power=1.):
    """A hanging storm lamp: glass, cage, tin roof, and the chain up to what holds it."""
    lathe(x, y, z, ((0, .13), (.05, .14), (.07, .09)), 'iron', n=5, smooth=False); lathe(x, y, z + .07, ((0, .075), (.1, .1), (.22, .07)), 'lamp', n=5); lathe(x, y, z + .29, ((0, .17), (.09, .06), (.15, .05)), 'iron', n=5, smooth=False)
    for i in range(3): a = i * 2 * pi / 3; rod((x + .125 * math.cos(a), y + .125 * math.sin(a), z + .04), (x + .13 * math.cos(a), y + .13 * math.sin(a), z + .31), .01, 'iron', n=3)
    if top: chain((x, y, z + .42), (x, y, top))
    glow(x, y, z + .16, power=power)
def sconce(x, y, z, rz=0, power=.7):
    """An iron bracket with three candles. The wall is behind it, at +y before rz."""
    with at(x, y, z, rz):
        bk(0, -.02, -.14, .1, .03, .34, 'iron'); rod((0, -.02, -.05), (0, -.26, .02), .015, 'iron'); bk(0, -.26, .02, .44, .1, .03, 'iron')
        for k, h in ((-.17, .13), (0, .19), (.17, .09)): candle(k, -.26, .05, h)
        glow(0, -.5, .32, power=power)
def brazier(x, y, power=1.5, tall=.85):
    with at(x, y, rz=R.random()):
        for i in range(3): a = i * 2 * pi / 3; rod((.34 * math.cos(a), .34 * math.sin(a), 0), (.2 * math.cos(a), .2 * math.sin(a), tall - .05), .025, 'iron')
        lathe(0, 0, tall - .22, ((0, .14), (.1, .3), (.28, .42), (.28, .38), (.2, .33)), 'iron', n=8); embers(0, 0, tall - .03, .3, 9); hit(0, 0, 0, .7, .7, tall); glow(0, 0, tall + .32, (1., .5, .2), power)
def embers(x, y, z, r, n, tongues=3):
    for i in range(n):
        a = i * 2.4; d = r * math.sqrt((i + .3) / n); s = R.uniform(.09, .16); bk(x + d * math.cos(a), y + d * math.sin(a), z - s * .4, s * 1.5, s, s * .8, *(('lamp', (.86, .4, .17)) if i % 3 == 1 else ('wood', CHAR)), a, R.uniform(-.4, .4), jit=.012)
    for i in range(tongues if tongues > 3 else 1): a = i * 2.2; d = 0 if i == 0 else r * .55; q = 1 if i == 0 else R.uniform(.5, .75); blaze(M0[-1] @ Vector((x + d * math.cos(a), y + d * math.sin(a) * .3, z - .06)), r * 2.1 * q, r * 2.9 * q)      # a body of fire, and smaller ones beside it in the great hearth
def stones(cx, cy, rx, ry, n, big=.45, pile=.5, m=('ashlar', 'trim', 'rock'), z=None):
    for i in range(n):
        a = R.random() * 6.283; q = math.sqrt(R.random()); s = .1 + R.random()**2 * big; zz = (FL[0] if z is None else z) + max(0, 1 - q) * pile * R.random() - s * .12
        bk(cx + rx * q * math.cos(a), cy + ry * q * math.sin(a), zz, s * R.uniform(.9, 1.7), s * R.uniform(.7, 1.1), s * R.uniform(.5, .9), R.choice(m), vary((.85, .85, .87)), R.random() * 6, R.uniform(-.35, .35), R.uniform(-.35, .35), jit=s * .12)
def splinters(cx, cy, r, n, c=DARK, z=.0, l=(.4, 1.3)):
    for i in range(n): a = R.random() * 6.283; d = r * math.sqrt(R.random()); bk(cx + d * math.cos(a), cy + d * math.sin(a), z + R.uniform(0, .05), R.uniform(*l), R.uniform(.07, .16), .035, 'wood', vary(c, .2), R.random() * 6.3, R.uniform(-.06, .06), R.uniform(-.08, .08), bot=False)

# ---------- furniture ----------
def table(L, w=.95, h=.78, c=OAK, legs=(1, 1), coll=True):
    n = 4; b = w / n
    for i in range(n): e = R.uniform(-.05, .05); bk(e, -w / 2 + (i + .5) * b, h - .06, L - abs(e), b - .012, .06, 'wood', vary(c), bot=True)
    for k, on in zip((-1, 1), legs):
        if not on: continue
        x = k * (L / 2 - .5); bk(x, 0, h - .16, .12, w * .92, .1, 'wood', DARK, bot=True); bk(x, 0, 0, .14, w * .85, .1, 'wood', DARK)
        for q in (-.28, .28): bk(x, q * w, .08, .1, .13, h - .22, 'wood', DARK)
    if all(legs): bk(0, 0, h * .32, L - 1., .07, .13, 'wood', DARK)
    if coll: hit(0, 0, 0, L, w, h)
def bench(L, h=.46, c=OAK, coll=False):
    bk(0, 0, h - .055, L, .32, .055, 'wood', vary(c), bot=True)
    for k in (-1, 1): bk(k * (L / 2 - .3), 0, 0, .07, .28, h - .05, 'wood', DARK, tp=(1, .75))
    bk(0, 0, h * .4, L - .6, .05, .09, 'wood', DARK)
    if coll: hit(0, 0, 0, L, .32, h)
def stool(h=.46):
    lathe(0, 0, h - .05, ((0, .16), (.05, .17)), 'wood', OAK, 8, False)
    for i in range(3): a = i * 2.094; rod((.17 * math.cos(a), .17 * math.sin(a), 0), (.09 * math.cos(a), .09 * math.sin(a), h - .04), .022, 'wood', DARK)
def chair(c=OAK, h=1.05):
    for x in (-.2, .2): bk(x, -.18, 0, .05, .05, .44, 'wood', DARK); bk(x, .2, 0, .05, .05, h, 'wood', DARK)
    bk(0, 0, .44, .48, .46, .05, 'wood', c, bot=True)
    for z in (.62, .8, .96): bk(0, .2, z, .36, .03, .09, 'wood', c, bot=True)
def barrel(x, y, z=None, h=.92, r=.31, rz=0, side=False):
    with at(x, y, z, rz) if not side else at(x, y, (FL[0] if z is None else z) + r * 1.02, rz, pi / 2):
        o = -h / 2 if side else 0; lathe(0, 0, o, ((0, r * .82), (h * .28, r * .98), (h * .72, r * .98), (h, r * .82)), 'wood', vary(DARK, .2), 8)
        for q, k in ((.06, .86), (.3, 1.0), (.68, 1.0)): lathe(0, 0, o + h * q, ((0, r * k + .005), (.045, r * k + .008)), 'iron', n=8, top=False)
def crate(x, y, z=None, s=.7, rz=0, c=OAK):
    with at(x, y, z, rz):
        bk(0, 0, 0, s * 1.25, s, s * .9, 'wood', vary(c))
        for k in (-1, 1): bk(k * s * .56, 0, -.0, .08, s + .04, s * .93, 'wood', DARK)
def pew(L, c=OAK, ends=(1, 1)):
    """Sits facing -y. The bench ends are cut to a shape."""
    bk(0, -.02, .42, L, .4, .05, 'wood', vary(c), bot=True); bk(0, .22, .3, L, .04, .66, 'wood', vary(c), rx=-.1); bk(0, .27, .93, L, .1, .06, 'wood', DARK, bot=True)
    for k, on in zip((-1, 1), ends):
        if on: P = Matrix.Translation((k * L / 2, 0, 0)) @ Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X'); old = NOW[1]; NOW[1] = DARK; plate([[(-.27, 0), (.3, 0), (.36, 1.02), (.3, 1.12), (.22, 1.04), (.17, .72), (-.2, .62), (-.29, .5)]], .07, 'wood', M0[-1] @ P, 0, SN[0]); NOW[1] = old
def ibed(bare=False, c=LINEN, head=1.15, blanket=GREY):
    """An iron ward bed, 2 m long, its head at +y."""
    for y, h in ((.98, head), (-.98, head * .72)):
        for x in (-.44, .44): rod((x, y, 0), (x, y, h), .022, 'iron')
        for q in (.42, h - .03): rod((-.44, y, q), (.44, y, q), .018, 'iron')
        for x in (-.22, 0, .22) if y > 0 else (-.15, .15): rod((x, y, .42), (x, y, h - .03), .011, 'iron', n=3)
    for x in (-.44, .44): bk(x, 0, .34, .04, 1.96, .06, 'iron')
    if bare:
        for q in range(7): bk(0, -.84 + q * .28, .36, .86, .05, .015, 'iron')
    else:
        bk(0, 0, .39, .86, 1.9, .16, 'cloth', c, ch=.035, bot=False); bk(0, .74, .55, .62, .34, .1, 'cloth', vary(LINEN), ch=.04, rz=R.uniform(-.15, .15), tp=(.92, .85))
        if blanket: sd = R.random() * 9; grid_(lambda u, v: ((u - .5) * 1.06 + .03 * math.sin(v * 7 + sd), -.96 + v * (1.25 + .16 * math.sin(u * 5 + sd)), .575 + .03 * noise.noise((u * 3 + sd, v * 4, 0)) - (abs(u - .5) > .42) * (.24 + .08 * math.sin(v * 9 + sd))), 6, 4, 'cloth', blanket)
def shroud(L=1.8, m='cloth', c=LINEN, s=1.):
    """A body under cloth, or a carved one: head at +x, lying on z 0."""
    sec = ((0, .12, .17), (.035, .15, .27), (.1, .13, .18), (.3, .18, .18), (.55, .25, .23), (.74, .3, .25), (.83, .15, .15), (.92, .13, .23), (1, .05, .12)); V = []
    for x, w, h in sec: V += [((x - .5) * L, math.cos(i * pi / 5) * w * s * -1, (max(0, math.sin(i * pi / 5))**.8) * h * s * R.uniform(.96, 1.04)) for i in range(6)]
    n = 6; emit(V, [(k * n + i, (k + 1) * n + i, (k + 1) * n + i + 1, k * n + i + 1) for k in range(len(sec) - 1) for i in range(n - 1)], m, c, True)
def skull(x, y, z, rz=0, s=.1, c=(.8, .76, .66), tilt=0, jaw=True):
    """Looks along -y before rz. z is what it rests on."""
    V = []
    for h, w, bk_, fr in ((.95, .34, .36, .3), (.68, .7, .82, .66), (.28, .85, 1.06, .88), (-.08, .8, 1.0, .84), (-.42, .72, .74, .84), (-.74, .42, .1, .8)): V += [(math.sin(i * pi / 4) * w * s, -math.cos(i * pi / 4) * (fr if math.cos(i * pi / 4) > 0 else bk_) * s, h * s) for i in range(8)]
    F = [(k * 8 + (i + 1) % 8, k * 8 + i, (k + 1) * 8 + i, (k + 1) * 8 + (i + 1) % 8) for k in range(5) for i in range(8)] + [tuple(range(8))]
    dk = (.1, .09, .09); lo = .78 if not jaw else 1.12
    with at(x, y, z + s * lo, rz, tilt):
        emit(V, F, 'bone', c, True)
        if jaw: bk(0, -.52 * s, -1.12 * s, .5 * s, .6 * s, .3 * s, 'bone', vary(c, .1), tp=(1.45, 1.1), bot=True)
        for k in (-1, 1): emit([(k * .32 * s + k * math.cos(a) * .2 * s, (-.8 + .5 * max(0, abs(.32 + math.cos(a) * .2) - .3)) * s - .012, -.14 * s + math.sin(a) * (.17 + .03 * math.cos(a)) * s) for a in (.3, 1.3, 2.4, 3.6, 4.7, 5.5)], [tuple(range(6))[::k]], 'iron', dk)
        emit([(-.13 * s, -.87 * s, -.52 * s), (.13 * s, -.87 * s, -.52 * s), (0, -.88 * s, -.24 * s)], [(0, 1, 2)], 'iron', dk); jaw and bk(0, -.79 * s, -.8 * s, .56 * s, .1 * s, .045 * s, 'iron', dk)
def bones(x0, x1, y, z, rows, c=(.6, .55, .46)):
    """A stack of long bones seen from their ends, facing -y: whole ones on top, only the knuckles below."""
    P = .072; bk((x0 + x1) / 2, y + .2, z, x1 - x0, .3, (rows - 1) * P + .02, 'bone', tuple(v * .4 for v in c)) if rows > 1 else None
    for j in range(rows):
        x = x0 + R.uniform(.01, .06); V, F = [], []; k = 4
        while x < x1:
            r = R.uniform(.028, .042); zz = z + j * P + r; e = y + R.uniform(-.02, .03); n = len(V); t = R.random() * 6; V += [(x + r * 1.15 * math.cos(t + i * 1.257), e + .03, zz + r * 1.15 * math.sin(t + i * 1.257)) for i in range(5)] + [(x, e + .008, zz)]; F += [(n + i, n + (i + 1) % 5, n + 5) for i in range(5)]
            if j == rows - 1: h = R.uniform(-.03, .03); V += [(x + h + dx * r * .75, y + .34, zz + dz * r * .75) for dx, dz in ((-1, -.6), (1, -.6), (0, .8))] + [(x + dx * r * .8, e + .015, zz + dz * r * .8) for dx, dz in ((-1, -.6), (1, -.6), (0, .8))]; F += [(n + 9 + q, n + 9 + (q + 1) % 3, n + 6 + (q + 1) % 3, n + 6 + q) for q in range(1, 3)]
            x += r * 2.2
        emit(V, F, 'bone', vary(c, .15), True)
def column(x, y, h, r=.36, c=None, shafts=True, m='trim', solid=True):
    """A gothic pillar: stepped base, eight-sided drum, capital."""
    b = r / .36; lathe(x, y, FL[0], ((0, .56 * b), (.2, .56 * b), (.3, .44 * b), (.44, r * .86), (h - .46, r * .86), (h - .38, r * 1.02), (h - .12, r * 1.5), (h, r * 1.55)), m, c, 8, False)
    if shafts:
        for i in range(4): a = i * pi / 2; rod((x + r * .93 * math.cos(a), y + r * .93 * math.sin(a), FL[0] + .4), (x + r * .93 * math.cos(a), y + r * .93 * math.sin(a), FL[0] + h - .38), .075 * b, m, c, 4)
    if solid: col((x, y, FL[0] + h / 2), (r * 2.1, r * 2.1, h))
def rail(a, b, z, gaps=(), c=OAK, step=.29, h=1.02):
    """A timber railing from a to b (x, y) with gaps given in metres along it. Some of its bars are gone."""
    a, b = Vector((*a, z)), Vector((*b, z)); d = b - a; L = d.length; at_ = 0; rz = math.atan2(d.y, d.x)
    with at(*a, rz):
        for g0, g1 in [*sorted(gaps), (L, L)]:
            if g0 - at_ > .1:
                l = g0 - at_; m = (g0 + at_) / 2; bk(m, 0, h - .08, l, .13, .08, 'wood', c, bot=True); bk(m, 0, .1, l, .08, .07, 'wood', DARK, bot=True); hit(m, 0, 0, l, .14, h, 'bars'); n = max(1, round(l / 1.9))
                for i in range(n + 1): x = at_ + .07 + (l - .14) * i / n; bk(x, 0, 0, .14, .16, h + .1, 'wood', DARK, tp=(.8, .8))
                for i in range(1, int(l / step)):
                    if R.random() > .1: rod((at_ + i * step, 0, .15), (at_ + i * step + R.choice((0, 0, 0, .03)), 0, h - .07), .026, 'wood', c)
            at_ = g1
def strip(W, x0, x1, z, m='wood', c=DARK, h=.12, d=.06, back=True):
    """A rail or moulding along a wall, on its inner face."""
    s = W.at((x0 + x1) / 2, z, -W.t - d / 2 if back else d / 2); bk(s.x, s.y, s.z - h / 2, x1 - x0, d, h, m, c, W.rz, bot=True)
def panel(W, x0, x1, y0, y1, step=1.05, c=OAK, back=True, skip=()):
    """Timber panelling on a wall: boards cut round the openings, stiles, a rail on top."""
    skin(W, 'wood', [rect(x0, y0, x1, y1)] + cut(W, x0, y0, x1, y1), c, back); z = -W.t - .06 if back else .06; op = [(min(q[0] for q in h) - .1, max(q[0] for q in h) + .1, min(q[1] for q in h)) for h in W.holes]; n = max(1, round((x1 - x0) / step)); X = x0
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; t = min([y1, *[o[2] - .14 for o in op if o[0] < x < o[1]]])
        if t > y0 + .2: p = W.at(x, 0, z); bk(p.x, p.y, W.o.z + y0, .11, .05, t - y0, 'wood', DARK, W.rz)
    for o in sorted(o for o in op if o[1] > x0 and o[0] < x1 and o[2] < y1) + [(x1, x1, 0)]:
        if o[0] - X > .1: strip(W, X, o[0], y1, h=.16, d=.12, back=back)
        X = max(X, o[1])

# ---------- z4: the great hall ----------
def wheel(x, y, z, r, top, lit=True, tilt=0, n=8):
    """An iron wheel of candles on chains."""
    with at(x, y, z, .3, tilt):
        ring(0, 0, 0, r, .05, .1, 'iron', n=12); ring(0, 0, .02, r * .42, .04, .06, 'iron', n=6)
        for i in range(4): a = i * pi / 2; rod((r * .3 * math.cos(a), r * .3 * math.sin(a), .05), (r * math.cos(a), r * math.sin(a), .05), .025, 'iron'); chain((r * math.cos(a), r * math.sin(a), .1), (0, 0, r * 1.15))
        for i in range(n): a = (i + .5) * 2 * pi / n; lathe(r * 1.03 * math.cos(a), r * 1.03 * math.sin(a), .1, ((0, .03), (.03, .07)), 'iron', n=5, smooth=False); (lit or i % 3) and candle(r * 1.03 * math.cos(a), r * 1.03 * math.sin(a), .13, R.uniform(.07, .2), .028, lit)
        e = M0[-1] @ Vector((0, 0, r * 1.15))
    chain(e, (x, y, top), .022)
    if lit: light((x, y, z + .35), power=2.4)
def hearth(x, y):
    """The great hearth, against a north wall at y. Wide enough to roast an ox."""
    with at(x, y):
        for k in (-1, 1): bk(k * 1.85, -.5, 0, .7, 1., 2.0, 'ashlar', (.8, .8, .82), ch=.03); bk(k * 1.85, -.52, 0, .82, 1.12, .3, 'trim', ch=.06); bk(k * 1.85, -.55, 2., .78, 1.16, .22, 'trim', tp=(1.08, 1.08))
        a = [(-1.5, 0), (-1.1, .34), (-.5, .54), (0, .6), (.5, .54), (1.1, .34), (1.5, 0)]; plate([[(2.26, 0), (2.26, .95), (-2.26, .95), (-2.26, 0)] + a], 1.1, 'trim', M0[-1] @ Matrix.Translation((0, -.55, 2.2)) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0)
        bk(0, -.62, 3.15, 4.8, 1.3, .16, 'trim', ch=.04, bot=True); bk(0, -.5, 3.31, 4.2, 1., 1.39, 'ashlar', (.62, .61, .62), tp=(.62, .8)); bk(0, -.06, 0, 3.1, .1, 2.8, 'trim', (.075, .07, .07)); bk(0, -.13, .1, 1.7, .05, 1.0, 'iron', (.5, .48, .48), ch=.02, tp=(.85, 1)); bk(0, -1.45, 0, 4.4, 1., .07, 'trim', (.8, .78, .76))
        for k in (-1, 1): bk(k * 1.47, -.45, 0, .06, .85, 2.4, 'trim', (.09, .085, .085))
        bk(0, -.5, .0, 2.9, .95, .06, 'earth', (.35, .33, .33))
        for k in (-.7, .7): bk(k, -.5, .05, .06, .8, .16, 'iron'); lathe(k, -.98, .0, ((0, .09), (.05, .03), (.5, .035), (.56, .07), (.63, .02)), 'iron', n=6)
        for i, (a, z) in enumerate(((.06, .2), (-.1, .22), (.02, .4))): d = Vector((math.cos(a), math.sin(a), .03 * (i - 1))) * .95; p = Vector((0, -.66 + i * .2 - (i == 2) * .28, z)); rod(p - d, p + d, .11, 'wood', CHAR, 6, .09, True)
        embers(0, -.52, .16, .55, 14, 5); glow(0, -.75, .8, (1., .5, .2), 3.4); hit(0, -.5, 0, 4.5, 1., 3.2)
        lathe(1.05, -.55, .55, ((0, .1), (.06, .2), (.24, .23), (.3, .2)), 'iron', n=9); chain((1.05, -.55, 1.05), (1.05, -.55, 2.6)); [rod((1.05 + k * .2, -.55, .84), (1.05, -.55, 1.08), .012, 'iron', n=3) for k in (-1, 1)]
def hall():
    zone('z4'); R.seed('hall'); FL[0] = F = 1.4; S, N, W, E = (WALLS[k] for k in ('hall_s', 'hall_n', 'hall_w', 'hall_chapel'))
    # walls: panelling to a man's height and a half, hangings and corbels above
    panel(S, .82, 14.95, F, 4.3, 1.15); panel(S, 19.05, 25.28, F, 4.3, 1.15); panel(E, .02, 2.55, 0, 2.9, 1.2); panel(E, 5.85, 7.0, 0, 2.9, 1.2); panel(E, 9.25, 11.18, 0, 2.9, .95); panel(W, .62, 7.4, F, 4.3, 1.1); panel(W, 10.8, 11.78, F, 4.3, .9)
    panel(N, 28.2, 32.5, F, 4.3, 1.1); panel(N, 37.5, 45.6, F, 4.3, 1.15)
    for x, l in ((-8.25, 5.8), (-3.95, 5.2), (.15, 6.2)): hang(x, 18.76, 11.6, 1.5, l, RED, pi, .4)
    hang(7.6, 18.76, 11.6, 1.3, 4.6, INDIGO, pi, .6); hang(12.26, 20.2, 11., 1.6, 4.9, RED, -pi / 2, .3); hang(12.26, 25.8, 11., 1.6, 4.4, RED, -pi / 2, .45)
    # a blind arcade over the chapel door
    for i, y in enumerate((21.75, 23, 24.25)): h = 4.2 + (i == 1) * .9; q = arch(.85, h - .13); mold([(-.425, 0)] + q[2:-1][::-1] + [(.425, 0)], .15, .2, 'trim', None, Matrix.Translation((12.3, y, 7.2)) @ RZ(-pi / 2) @ Matrix.Rotation(pi / 2, 4, 'X'))
    bk(12.2, 23, 7.02, 4.2, .3, .2, 'trim', rz=pi / 2)
    for x in (-9.4, -4.4, .6, 5.6):
        for y in (18.95, 29.85): bk(x, y, 11.7, .42, .3, .78, 'trim', tp=(1.1, 1.9))
        beam((x, 19, 10.9), (x, 20.9, 12.4), .2, .24); beam((x, 29.8, 10.9), (x, 27.9, 12.4), .2, .24)
    # the gallery: stone pillars, an edge beam, joists, railings
    for x, y in ((-9.55, 23.7), (-9.55, 27.35), (-5.3, 27.35), (1.95, 27.35), (5.1, 27.35)):
        column(x, y, 4.3, .27, (.95, .95, .97), False)
        for d in ((1, 0), (-1, 0)) if y > 27 else ((0, 1), (0, -1)): beam((x + d[0] * .16, y + d[1] * .16, 4.75), (x + d[0] * 1.0, y + d[1] * 1.0, 5.72), .14, .16)
    bk(-2.1, 27.35, 5.7, 14.8, .3, .4, 'wood', DARK, bot=True); bk(-9.55, 23.1, 5.7, .3, 8.4, .4, 'wood', DARK, bot=True)
    for x in (-8, -6.3, -4.6, 2.2, 3.8): bk(x, 28.7, 5.88, .16, 2.5, .22, 'wood', DARK, bot=True)
    for y in (19.6, 21.2, 22.8, 24.4, 26): bk(-10.9, y, 5.88, 2.6, .16, .22, 'wood', DARK, bot=True)
    rail((-9.5, 27.35), (5.3, 27.35), 6.4, [(8.0, 9.6)]); rail((-9.5, 18.85), (-9.5, 27.35), 6.4, [(5.6, 7.2)]); rail((5.27, 27.35), (5.27, 28.2), 6.4)
    # the stair: a string, a sloping rail, boarded in below
    sl = lambda x: 1.4 + 5 * (11 - x) / 5.7; beam((11.05, 28.17, sl(11.05) - .1), (5.3, 28.17, sl(5.3) - .1), .07, .34, c=OAK); beam((11, 28.17, sl(11) + 1.05), (5.3, 28.17, sl(5.3) + 1.05), .12, .09, c=OAK); beam((11, 29.96, sl(11) + 1.), (5.3, 29.96, sl(5.3) + 1.), .07, .09)
    for i in range(15): x = 10.9 - i * .4; (R.random() > .1) and rod((x, 28.17, sl(x)), (x, 28.17, sl(x) + 1.03), .028, 'wood', OAK)
    bk(11, 28.17, F, .18, .18, 1.35, 'wood', DARK); lathe(11, 28.17, F + 1.35, ((0, .06), (.1, .12), (.2, .1), (.26, .01)), 'wood', DARK, 7)
    for i in range(5): x = 10.4 - i * 1.14; col((x, 28.17, (F + sl(x) + 1.3) / 2 if i < 3 else sl(x) + .5), (1.16, .12, sl(x) + 1.3 - F if i < 3 else 1.4), k='bars')
    old = NOW[1]; NOW[1] = OAK; plate([[(7.55, F), (10.8, F), (7.55, sl(7.55) - .3)]], .05, 'wood', Matrix.Translation((0, 28.24, 0)) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0); NOW[1] = old
    # under the stair: stores nobody finished
    for x, y, h in ((6.0, 29.5, .95), (6.72, 29.55, .92), (6.3, 29.55, 1.88)): barrel(x, y, None if h < 1 else F + .95)
    crate(5.65, 28.85, s=.55, rz=.2); hit(6.4, 29.5, F, 1.9, .9, 1.8); 
    hearth(-1.55, 30)
    # the dais with the head's chair
    bk(-10.95, 27.15, F, 2.5, 5.2, .28, 'trim', (.85, .85, .87), ch=.03); col((-10.95, 27.15, F + .14), (2.5, 5.2, .28), k='floor'); bk(-10.6, 27.15, F + .28, 1.7, 3., .02, 'cloth', RED)
    with at(-11.65, 27.15, F + .28, pi / 2):
        for x in (-.42, .42): bk(x, .3, 0, .13, .13, 2.35, 'wood', DARK, tp=(.8, .8)); bk(x, -.36, 0, .11, .11, .78, 'wood', DARK); bk(x, -.03, .72, .13, .78, .08, 'wood', OAK, bot=True); lathe(x, .3, 2.35, ((0, .04), (.07, .09), (.15, .07), (.24, .01)), 'wood', DARK, 6)
        bk(0, -.04, .4, .82, .76, .1, 'wood', DARK); bk(0, -.06, .5, .72, .66, .07, 'leather', (1.3, .7, .6), ch=.03); bk(0, .31, .5, .74, .05, 1.55, 'wood', OAK); old = NOW[1]; NOW[1] = DARK
        plate([[(-.46, 0), (.46, 0), (.46, .12), (.2, .34), (0, .62), (-.2, .34), (-.46, .12)]], .09, 'wood', M0[-1] @ Matrix.Translation((0, .3, 2.05)) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0); NOW[1] = old; bk(0, -.24, 0, .8, .06, .4, 'wood', OAK); hit(0, 0, 0, 1., .9, 2.2)
    hang(-12.13, 27.15, 5.85, 2.5, 3.1, INDIGO, pi / 2, .2, 9, 4)
    for y in (25.35, 28.85): stand(-11.75, y, F + .28)
    glow(-11.3, 27.15, F + 2.3, power=1.6)
    # long tables: one still standing where the last meal was, one thrown against the window, one dragged to the wall
    with at(1.55, 23.55, rz=.05): table(5.2); [bk(R.uniform(-2.3, 2.3), R.uniform(-.3, .3), .78, .24, .2, .02, 'wood', PALE, R.random() * 3) for _ in range(3)]; lathe(-1.2, .1, .78, ((0, .09), (.02, .1), (.05, .03), (.2, .03), (.24, .07)), 'iron', n=6); candle(-1.2, .1, 1.0, .1); lathe(.7, -.15, .78, ((0, .07), (.12, .1), (.2, .06), (.26, .07)), 'steel', BRASS, 7); candle(1.5, .2, .78, .12)
    glow(1.4, 23.55, F + 1.2, power=.6)
    with at(1.2, 22.55, rz=.1): bench(3.8, coll=True)
    with at(2.6, 24.75, rz=-.16, z=F + .16, rx=pi / 2): bench(3.4)
    col((2.6, 24.6, F + .16), (3.4, .4, .34), -.16)
    with at(10.05, 19.75, F + .5, .06, -1.32): table(3.7, coll=False)
    with at(9.6, 19.15, F + .86, -.1, .15, .12): bench(3.)
    with at(11.4, 19.3, F + .02, .6): bench(1.5); 
    with at(8.05, 19.35, F, 1.2, 0, 0): crate(0, 0, s=.7)
    col((10., 19.45, F + .75), (3.8, 1.3, 1.5))
    # the south-west corner: a beam from the roof came down on the table that blocked the window
    with at(-10.4, 19.45, F + .02, -.06, .05, -.06): table(3.0, coll=False)
    with at(-10.7, 19.4, F + .82, .3): bench(2.2)
    crate(-9.2, 19.3, s=.8, rz=-.2); col((-10.4, 19.45, F + .6), (3.2, 1.2, 1.2))
    beam((-7.85, 22., F + .1), (-8.45, 19.0, 6.6), .32, .36, c=(.42, .39, .38)); beam((-7.0, 20.7, F + .16), (-8.7, 19.1, 4.4), .22, .26, c=CHAR, jit=.02); beam((-8.9, 21.0, F + .12), (-6.6, 19.3, F + .5), .2, .22, c=DARK); col((-7.95, 20.2, F + 1.2), (1.5, 2.6, 2.4), .1)
    stones(-7.6, 20.1, 1.1, 1.0, 14, .5, .7)
    # under the hole: snow, slates and rubble, low enough to run over
    old = SN[0]; cap((-4., 22.2, F), 4.6, 4.2, .2, .3); cap((-3.2, 20.2, F), 3.4, 2., .16, .1); cap((-5.6, 23.3, F), 2.4, 2., .12, 1.); cap((-4., 19.05, F), 3.4, .7, .42)
    for i in range(20): a = R.random() * 6.28; d = 2.6 * math.sqrt(R.random()); bk(-4 + d * math.cos(a), 21.9 + d * .85 * math.sin(a), F + .1, R.uniform(.2, .42), R.uniform(.16, .3), .025, 'rock', (.62, .68, .8), R.random() * 6, R.uniform(-.3, .3), R.uniform(-.3, .3), bot=False)
    stones(-4., 19.4, 1.9, .5, 12, .4, .3); splinters(-4, 21.8, 2.4, 9, CHAR, F + .08)
    # a runner from the chapel door to the dais, worn through
    for x0, x1, w in ((-1.0, 4.4, 1.5), (5.0, 11.6, 1.6)): sd = R.random() * 50; grid_(lambda u, v: (x0 + (x1 - x0) * u + (u in (0, 1)) * .9 * noise.noise((v * 5 + sd, u, 0)), 21.65 + (v - .5) * (w + .3 * noise.noise((u * 13 + sd, v * 2, 0))) + .2 * noise.noise((u * 4, sd, 0)), F + .02 + .05 * max(0, noise.noise((u * 15, v * 3, sd)))), 11, 3, 'cloth', (.17, .06, .055))
    with at(8.35, 20.75, F + .24, 2.2, -pi / 2): chair(); hit(0, 0, -.24, .5, .5, 1.05)
    with at(.55, 24.95, F + .24, .35, 0, pi / 2): chair(); hit(0, 0, 0, .5, .5, 1.05)
    stool_ = at(4.75, 24.9, F, .3)
    with stool_: stool()
    splinters(9.4, 20.9, 1.0, 7, OAK, F); splinters(-7.4, 26.2, .8, 6, DARK, F); splinters(3., 26.6, 1., 4, OAK, F); stones(-8.4, 23.2, .8, .5, 6, .16, .05); stones(11.6, 21.0, .3, .5, 5, .25, .2)
    # fire and light
    brazier(1.35, 19.65, 1.5); brazier(6.75, 19.6, 1.5); wheel(5.6, 23.3, 5.9, 1.05, 12.6); wheel(.6, 24.7, 6.9, .95, 12.6, False, .42)
    # gallery: what was carried up here
    oil(-11., 25.4, 8.6, 11.2, 1.2); oil(2.4, 28.9, 8.7, 12.6, 1.2); old = FL[0]; FL[0] = 6.4
    with at(-3.6, 29.6, 6.4, .02): bench(3., coll=True)
    with at(-11.75, 26.6, 6.4, pi / 2): table(2., .7); 
    crate(-11.7, 29.4, 6.4, .8, .2); crate(-10.7, 29.55, 6.4, .6, -.15); crate(-11.6, 29.4, 7.13, .55, .5); hit(-11.3, 29.45, 6.4, 1.8, .9, 1.)
    barrel(-.8, 29.6, 6.4); barrel(-.1, 29.65, 6.4); hit(-.45, 29.62, 6.4, 1.4, .65, .92)
    with at(-7., 29.55, 6.4 + .35, .5, pi / 2): bench(2.)
    for x in (-4.5, .5): hang(x, 29.94, 11.4, 1.3, 3.6, RED, 0, .5)
    FL[0] = old
    # the porch
    for x in (.35, 7.65): bk(x, 17.2, F, .5, 1.2, .46, 'trim', ch=.04, coll=True)
    cap((4, 17.0, F), 5., 1.3, .07); oil(4, 17.2, 4.4, 6.0, 1.); stones(.5, 16.8, .4, .5, 5, .25, .2)
def stand(x, y, z, h=1.45, power=0):
    """A tall iron candle stand with a crown of five."""
    with at(x, y, z):
        for i in range(3): a = i * 2.094 + .5; rod((.24 * math.cos(a), .24 * math.sin(a), 0), (0, 0, .24), .02, 'iron')
        rod((0, 0, .1), (0, 0, h), .022, 'iron', n=5); ring(0, 0, h - .04, .18, .03, .04, 'iron', n=6); rod((-.19, 0, h - .02), (.19, 0, h - .02), .012, 'iron'); candle(0, 0, h, .2, .028)
        for i in range(5): a = i * 1.257; candle(.195 * math.cos(a), .195 * math.sin(a), h, R.uniform(.06, .16), .022, i != 2)
        hit(0, 0, 0, .3, .3, h)
        if power: glow(0, 0, h + .35, power=power)

# ---------- z5: the chapel ----------
def guardian(h=1.72):
    """A hooded figure in stone, both hands on a grounded sword. Faces -y."""
    k = h / 1.5; c = vary((.86, .85, .84), .06); n = 8; prof = ((0, .19, .14), (.05, .19, .14), (.12, .165, .125), (.62, .15, .11), (.92, .185, .12), (1.06, .19, .115), (1.15, .13, .105), (1.24, .115, .12), (1.36, .11, .125), (1.45, .06, .08), (1.49, .01, .02))
    V = [(math.sin(i * pi / 4) * w * k, -math.cos(i * pi / 4) * d * k, z * k) for z, w, d in prof for i in range(n)]; emit(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)], 'trim', c, True)
    emit([(x * k, y * k, z * k) for x, y, z in ((-.06, -.128, 1.2), (.06, -.128, 1.2), (.075, -.122, 1.3), (0, -.12, 1.4), (-.075, -.122, 1.3))], [(0, 1, 2, 3, 4)], 'trim', (.16, .15, .15))
    for q in (-1, 1): beam((q * .19 * k, -.02, .98 * k), (q * .03 * k, -.2 * k, .72 * k), .1 * k, .11 * k, 'trim', c)
    bk(0, -.2 * k, .02, .05, .025, .68 * k, 'trim', (.7, .7, .72)); bk(0, -.2 * k, .68 * k, .2, .05, .04, 'trim', (.7, .7, .72), bot=True); bk(0, -.2 * k, .72 * k, .045, .045, .13, 'trim', (.7, .7, .72), bot=True)
def tomb(L=2.3, w=.95, h=.85, open_=False, body=True, c=(.86, .86, .88)):
    """A table tomb along x: plinth, a chest with arched panels, a slab, a carved figure with a sword."""
    bk(0, 0, 0, L + .2, w + .2, .14, 'trim', c, ch=.04); bk(0, 0, .14, L - .08, w - .08, h - .28, 'trim', (.6, .6, .63)); n = 5; st = (L - .1) / n
    for s in (-1, 1):
        for i in range(n + 1): bk(-L / 2 + .05 + i * st, s * (w / 2 - .02), .14, .1, .07, h - .28, 'trim', c)
        bk(0, s * (w / 2 - .02), h - .32, L - .1, .07, .18, 'trim', c)
    if open_:
        bk(0, 0, h - .14, L - .3, w - .3, .02, 'trim', (.1, .1, .11)); [bk(0, s * (w / 2 - .07), h - .14, L, .18, .1, 'trim', c) for s in (-1, 1)]; [bk(s * (L / 2 - .08), 0, h - .14, .18, w, .1, 'trim', c) for s in (-1, 1)]
    else: bk(0, 0, h - .14, L + .12, w + .12, .14, 'trim', c, ch=.04)
    if body and not open_:
        with at(0, 0, h - .01): shroud(L * .86, 'trim', (.98, .97, .96), 1.05); bk(-.12, 0, .235, 1.05, .055, .035, 'trim', (.8, .8, .82), ry=.03); bk(.33, 0, .2, .06, .26, .06, 'trim', (.8, .8, .82)); bk(.82, 0, -.0, .36, .46, .07, 'trim', c, ch=.02)
    hit(0, 0, 0, L + .1, w + .1, h)
def votive(x, y, rz=0, n=(6, 5, 4), power=1.):
    """A tiered iron rack of small candles, the light people left for their dead. Its back is at +y."""
    with at(x, y, rz=rz):
        for k in (-.52, .52): rod((k, .16, 0), (k, .16, 1.15), .018, 'iron'); rod((k, -.26, 0), (k, .16, .62), .014, 'iron')
        for t, q in enumerate(n):
            y_, z = -.2 + t * .17, .72 + t * .14; bk(0, y_, z, 1.16, .13, .025, 'iron')
            for i in range(q): (R.random() > .2) and candle(-.48 + .96 * i / (q - 1), y_, z + .025, R.uniform(.03, .15), .024, R.random() > .22)
        hit(0, -.05, 0, 1.2, .5, 1.1); glow(0, -.12, 1.3, power=power)
def chapel():
    zone('z5'); R.seed('chapel'); FL[0] = F = 1.4; S, N, E, D = (WALLS[k] for k in ('hall_s', 'hall_n', 'chapel_e', 'hall_chapel')); LS = (.96, .95, .93)
    # two arcades carry the roof and make a nave with aisles
    xs = (16.1, 19.85, 23.6, 27.35)
    for y, s in ((21.4, 1), (27.2, -1)):
        pts = []; sp = 6.; edges = [(13.0, 15.72)] + [(a + .38, b - .38) for a, b in zip(xs, xs[1:])] + [(27.73, 32.9)]
        for a, b in edges: w = b - a; q = arch(w, w * .866, (a + b) / 2, sp, 3); pts += [(a, sp)] + q[2:][::-1][1:-1] + [(b, sp)]
        P = Matrix.Translation((0, y, 0)) @ Matrix.Rotation(pi / 2, 4, 'X'); sheet([[(33, 12.45), (12.92, 12.45), (12.92, sp)] + pts + [(33, sp)]] + [circ(x, 10.5, .62, 10) for x in xs], 'ashlar', None, P, .5, 3.2, True); Q = P if s < 0 else Matrix.Translation((0, y, 0)) @ RZ(pi) @ Matrix.Rotation(pi / 2, 4, 'X')
        for a, b in edges: w = b - a; mold([(q[0] * -s, q[1]) for q in [(a, sp)] + arch(w, w * .866, (a + b) / 2, sp, 3)[2:][::-1][1:-1] + [(b, sp)]][::-s], .2, .33, 'trim', LS, Q)
        for x in xs: column(x, y, sp - F, .33, LS); mold([(x * -s + .6 * math.cos(-k * pi / 5), 10.5 + .6 * math.sin(-k * pi / 5)) for k in range(11)], .16, .33, 'trim', LS, Q)
        for x in (12.98, 32.92): bk(x, y, F, .3, .5, sp - F - .3, 'trim', LS); bk(x, y, sp - .3, .5, .74, .3, 'trim', LS, bot=True)
    panel(S, 25.95, 39.3, F, 3.1, 1.2); panel(N, .6, 11.2, F, 3.1, 1.2); panel(N, 13., 20.55, F, 3.1, 1.2)
    # the sanctuary: two steps, the altar, a carved screen under the window
    bk(31.35, 24.3, F, 3.3, 5.2, .24, 'trim', LS, ch=.03); bk(31.75, 24.3, F + .24, 2.5, 4., .24, 'trim', LS, ch=.03); col((31.35, 24.3, F + .12), (3.3, 5.2, .24), k='floor'); col((31.75, 24.3, F + .36), (2.5, 4., .24), k='floor')
    P = Matrix.Translation((32.74, 24.3, F + .48)) @ RZ(-pi / 2) @ Matrix.Rotation(pi / 2, 4, 'X'); bk(32.93, 24.3, F, .1, 5.4, 3.45, 'trim', (.3, .3, .33)); n = 7; w = .74
    sheet([rect(-2.7, -.4, 2.7, 2.95)] + [arch(w - .14, 2.1 + .35 * (i == 3), (i - 3) * w, .62 - .25 * (i == 3), 3) for i in range(n)], 'trim', LS, P, .24); bk(32.72, 24.3, F + 3.42, .4, 5.6, .16, 'trim', LS, bot=True)
    for i in range(9): bk(32.72, 24.3 - 2.6 + i * .65, F + 3.58, .2, .22, .5 if i % 2 else .3, 'trim', LS, tp=(.2, .2))
    for i in (0, 1, 2, 4, 5):                                             # six guardians once stood in the screen, two are gone
        with at(32.76, 24.3 + (i - 3) * w, F + 1.1, -pi / 2): guardian()
    with at(31.7, 24.3, F + .48, pi / 2):
        bk(0, 0, 0, 2.7, .9, .12, 'trim', LS, ch=.03); bk(0, 0, .12, 2.4, .7, .74, 'trim', (.8, .79, .8)); bk(0, 0, .86, 2.8, 1., .14, 'trim', LS, ch=.04, bot=True); hit(0, 0, 0, 2.8, 1., 1.); sd = 3
        grid_(lambda u, v: ((u - .5) * 1.3, (.53 - .06 * abs(math.sin(u * 14)) if v < .01 else .525 if v < .5 else -.1), [.42 + .1 * noise.noise((u * 9, 0, 0)), 1.012, 1.012][round(v * 2)]), 8, 2, 'cloth', RED)
        for x, h in ((-1.15, .5), (1.12, .42), (-.95, .3)): lathe(x, -.2, 1., ((0, .1), (.03, .1), (.06, .03), (h - .05, .025), (h, .07)), 'steel', BRASS, 6); candle(x, -.2, 1. + h, .18, .028)
        glow(0, .2, 1.9, power=1.8)
    stand(30.2, 22.3, F + .24, 1.7); stand(30.35, 26.3, F + .24, 1.7); splinters(30.4, 25.5, .7, 4)
    # pews: a few still in line, the rest dragged into barricades
    for x, y, rz, l in ((21.7, 25.2, -pi / 2 + .03, 2.0), (23.05, 25.15, -pi / 2 - .05, 2.0), (24.5, 25.05, -pi / 2 + .12, 2.0), (21.75, 21.5, .07, 2.2)):
        with at(x, y, rz=rz): pew(l); hit(0, 0, 0, l, .6, 1.)
    with at(19.9, 25.0, F + .3, -pi / 2 + .4, pi / 2): pew(2.2); hit(0, 0, 0, 2.2, .6, 1.)
    with at(14.0, 20.1, F, .1): pew(2.1)
    with at(13.95, 19.6, F + .5, .16, -.5): pew(2.1)
    with at(14.1, 19.35, F + 1.25, -.12, .5, .25): pew(2.1, ends=(1, 0))
    with at(13.2, 19.2, F + 1.05, 1.3, .2, -.5): pew(1.9)
    col((14., 19.6, F + 1.1), (2.4, 1.5, 2.2)); splinters(14.6, 20.8, .8, 7); splinters(20.6, 24.4, 1.3, 8)
    with at(19., 19.3, F, .05): pew(2.2); hit(0, 0, 0, 2.2, .7, 1.)
    # the founders' tombs, one broken open; stones fallen from the vaulting
    with at(21.72, 29.42, rz=0): tomb()
    with at(25.42, 29.42, rz=0): tomb(open_=True)
    with at(25.7, 28.55, F + .46, .1, 1.2): bk(0, 0, 0, 2.3, 1., .13, 'trim', LS, bot=True)
    skull(24.65, 29.42, F + .73, 1.2, .1); [bk(R.uniform(24.9, 26.1), R.uniform(29.25, 29.6), F + .73, R.uniform(.25, .42), .035, .035, 'bone', (.7, .66, .56), R.uniform(-.7, .7)) for _ in range(7)]; hit(25.7, 28.55, F, 2.3, .5, .8); stones(27.1, 29.6, .6, .35, 8, .3, .3)
    with at(23.6, 19.3, rz=0): tomb(2.2, .85)
    # the silent organ over the west door
    for y in (20.2, 25.8): beam((13.0, y, 6.2), (14.05, y, 7.1), .22, .26)
    bk(13.5, 23, 7.1, 1.3, 6.4, .3, 'wood', DARK, bot=True); bk(13.35, 23, 7.4, .9, 5.9, 1.1, 'wood', OAK)
    for i in range(6): bk(13.82, 20.2 + i * 1.12, 7.4, .08, .12, 1.12, 'wood', DARK)
    n = 21; lean = (5, 13, 14)
    for i in range(n):
        u = i / (n - 1) * 2 - 1; h = 1.7 + 1.15 * abs(math.cos(u * 4.5)) + .9 * (1 - abs(u)); y = 23 + u * 2.75; r = .1
        if i in (8, 17): continue
        with at(13.6, y, 8.5, 0, .13 * (i in lean) * (1 if i % 2 else -1)): lathe(0, 0, 0, ((0, .03), (.28, r), (h, r)), 'steel', (.62, .6, .56), 5); bk(r * .93, 0, .3, .03, .1, .13, 'iron', (.3, .3, .3))
    for u in (-1, -.36, .36, 1): bk(13.5, 23 + u * 2.95, 8.5, .34, .2, 3.1 - .5 * (abs(u) == 1), 'wood', DARK); bk(13.5, 23 + u * 2.95, 11.6 - .5 * (abs(u) == 1), .3, .2, .5, 'wood', DARK, tp=(.1, .1))
    for a, b, z in ((-1, -.36, 9.0), (-.36, .36, 9.1), (.36, 1, 9.0)): bk(13.75, 23 + (a + b) * 1.475, z, .07, (b - a) * 2.95, .1, 'wood', DARK, bot=True)
    # hangings, light, a runner up the nave
    for x in (16.6, 25.2): hang(x, 18.77, 11.8, 1.4, 4.6, INDIGO, pi, .4)
    grid_(lambda u, v: (15.2 + 14 * u, 23.55 + (v - .5) * (1.4 + .3 * noise.noise((u * 21, v * 2, 0))), F + .02 + .05 * max(0, noise.noise((u * 25, v * 3, 5)))), 18, 3, 'cloth', (.17, .06, .055))
    votive(17.4, 19.15, pi, power=1.2); votive(23.57, 29.75, 0, power=1.2); oil(19.85, 24.3, 5.6, 12.6, 1.4); oil(27.4, 24.3, 6.4, 12.6, 1.)
    cap((18.8, 19.1, F), 1.6, .5, .2); cap((31.8, 29.5, F), 2., 1., .3)

# ---------- z6: the infirmary ----------
def curtain(L, h=2.05, c=LINEN, drawn=1., torn=.25):
    """A ward curtain on an iron rod between two posts, along x."""
    for k in (-1, 1): rod((k * L / 2, 0, 0), (k * L / 2, 0, h + .08), .02, 'iron')
    rod((-L / 2, 0, h + .02), (L / 2, 0, h + .02), .014, 'iron'); w = L * drawn; hang(-L / 2 + w / 2, .05, h + .02, w, h - .22, c, 0, torn, max(5, int(w * 4)), 3, True, .055, False)
def cabinet(w=1.2, h=2.1, d=.45, doors=(1, .3), c=(.62, .68, .64)):
    """A medicine cabinet, its back at +y: drawers below, shelves of dark bottles above, doors hanging open."""
    bk(0, 0, 0, w, d, .8, 'wood', c); bk(0, d / 2 - .02, .8, w, .04, h - .8, 'wood', DARK); bk(0, 0, h - .06, w + .1, d + .08, .1, 'wood', c, bot=True)
    for k in (-1, 1): bk(k * (w / 2 - .02), 0, .8, .04, d, h - .84, 'wood', c)
    for i in range(3): bk(-w / 3 + i * w / 3, -d / 2 - .01, .1, w / 3 - .05, .03, .27, 'wood', vary(c)); bk(-w / 3 + i * w / 3, -d / 2 - .01, .44, w / 3 - .05, .03, .27, 'wood', vary(c))
    for z in (1.18, 1.56):
        bk(0, .02, z, w - .06, d - .1, .03, 'wood', c, bot=True)
        for i in range(5):
            if R.random() > .42: r = R.uniform(.03, .05); q = R.uniform(.12, .22); lathe(-w / 2 + .14 + i * (w - .28) / 4, R.uniform(-.06, .06), z + .03, ((0, r), (q * .65, r), (q * .8, r * .45), (q, r * .45)), *R.choice((('steel', (.35, .3, .22)), ('trim', PALE), ('steel', (.22, .3, .28)))), 5)
    for k, a in zip((-1, 1), doors):
        with at(k * w / 2, -d / 2, .84, a * k if a else 0): x = -k * w / 4; [bk(x + q * (w / 4 - .04), 0, 0, .07, .035, h - .92, 'wood', c) for q in (-1, 1)]; [bk(x, 0, z, w / 2, .035, .07, 'wood', c, bot=True) for z in (0, h - .99)]; bk(x, 0, .55, w / 2, .02, .03, 'wood', c, bot=True)
    hit(0, 0, 0, w, d, h)
def optable():
    """The operating table: a tilting iron top on one heavy column, leather pad, straps."""
    lathe(0, 0, 0, ((0, .36), (.06, .36), (.12, .12), (.66, .1), (.72, .2)), 'iron', (.8, .8, .8), 8, False); bk(0, 0, .72, .66, 1.9, .07, 'iron', (.8, .8, .8), bot=True); bk(0, -.18, .79, .56, 1.36, .07, 'leather', (.9, .8, .72), ch=.025); bk(0, .74, .84, .5, .46, .07, 'leather', (.9, .8, .72), ch=.025, rx=.3)
    for y in (-.55, .1): bk(0, y, .855, .6, .07, .012, 'leather', (.55, .4, .32)); bk(.32, y, .5, .015, .07, .36, 'leather', (.55, .4, .32)); 
    grid_(lambda u, v: (-.2 - .16 * u - (u > .7) * .02, -.7 + v * .8 + .1 * u, .87 - max(0, u - .35) * (.95 + .2 * math.sin(v * 7))), 3, 4, 'cloth', (.62, .57, .5), back=True); hit(0, 0, 0, .7, 1.95, .86)
def trolley():
    for x in (-.32, .32):
        for y in (-.2, .2): rod((x, y, .06), (x, y, .9), .013, 'iron', n=3); lathe(x, y, 0, ((0, .035), (.06, .035)), 'iron', n=5, top=False)
    for z in (.3, .82): bk(0, 0, z, .7, .46, .025, 'steel', (.6, .62, .62), bot=True)
    lathe(-.18, .04, .845, ((0, .07), (.05, .12), (.055, .1)), 'steel', (.8, .82, .84), 8); [bk(.02 + i * .07, -.02, .848, .016, .26 - .03 * (i % 2), .01, 'steel', (1.2, 1.2, 1.25), rz=R.uniform(-.1, .1)) for i in range(4)]; lathe(.1, .1, .325, ((0, .05), (.16, .05), (.2, .025), (.26, .025)), 'steel', (.32, .27, .2), 6)
    hit(0, 0, 0, .7, .46, .9)
def stretcher(c=(.62, .58, .48)):
    for x in (-.29, .29): rod((x, -1.1, .14), (x, 1.1, .14), .024, 'wood', OAK, 5)
    grid_(lambda u, v: ((u - .5) * .58, (v - .5) * 1.7, .14 - .07 * math.sin(u * pi) - .02), 4, 3, 'cloth', c, back=True); [rod((-.29, y, .1), (.29, y, .1), .014, 'iron', n=3) for y in (-.75, .75)]
def infirmary():
    zone('z6'); R.seed('infirmary'); FL[0] = 0.; W, E, G = WALLS['wing_e'], WALLS['outer_e'], WALLS['inf_ref']; TILE = (.92, .95, .92); X = lambda y: 18 - y; Y = lambda y: y + 18
    # limewash over the stone, a dado of painted boards below it, all of it coming away
    LW = (.82, .86, .86)
    for a, b, y0, y1, rag in ((.05, 5.1, 1.05, 9.1, .9), (5.1, 11.58, 1.05, 4.4, 0), (5.1, 11.58, 4.8, 9.1, .9), (11.58, 18.25, 1.05, 9.1, .9)): coat(W, a, b, y0, y1, LW, rag=rag); coat(E, 36. - b, 36. - a, y0, y1, LW, rag=rag)
    coat(G, .05, 10.1, 1.05, 10.2, LW, False, 1.6); coat(WALLS['hall_s'], 35.85, 45.95, 1.05, 8.2, (.76, .8, .8), False, 1.8, .02)
    for w, a, b, bk_ in ((W, .1, 18.2, True), (E, 17.75, 35.9, True), (G, .1, 3.55, False), (G, 6.45, 10.1, False)): skin(w, 'wood', [rect(a, 0, b, 1.05)], (.5, .58, .55), bk_, .025); strip(w, a, b, 1.08, d=.07, c=(.4, .46, .44), back=bk_); strip(w, a, b, .16, d=.05, h=.16, c=(.3, .34, .33), back=bk_)
    # the ward floor: beams on iron posts, railings at both ends, the stair
    for y in (6.6, 9.8, 13.0): bk(27.9, y, 4.1, 10.2, .26, .35, 'wood', DARK, bot=True); [(lathe(x, y, 0, ((0, .2), (.08, .2), (.12, .1), (3.8, .085), (3.95, .16), (4.1, .2)), 'iron', (.75, .75, .78), 7), col((x, y, 2.), (.3, .3, 4.)), [beam((x + q * .1, y, 3.55), (x + q * .62, y, 4.08), .06, .08, 'iron', None) for q in (-1, 1)]) for x in (25.1, 30.) if not (y == 9.8 and x > 30)]
    rail((22.85, 6.45), (31.2, 6.45), 4.8, [(3.4, 5.0)], (.5, .56, .53)); rail((22.85, 13.15), (33, 13.15), 4.8, [(6.2, 7.8)], (.5, .56, .53)); sl = lambda y: 4.8 * (y - 1) / 5.4
    beam((31.17, 1., sl(1.) + .05), (31.17, 6.4, 4.75), .07, .34, c=DARK); beam((31.17, 1.05, sl(1) + 1.1), (31.17, 6.4, 5.8), .11, .08, c=(.5, .56, .53)); bk(31.17, 1.05, 0, .15, .15, 1.25, 'wood', DARK, tp=(.8, .8)); [rod((31.17, 1.45 + i * .36, sl(1.45 + i * .36) + .1), (31.17, 1.45 + i * .36, sl(1.45 + i * .36) + 1.08), .024, 'wood', (.5, .56, .53)) for i in range(14)]
    for i in range(5): y = 1.54 + i * 1.08; col((31.17, y, (sl(y) + 1.35) / 2 if i < 3 else sl(y) + .5), (.12, 1.08, sl(y) + 1.35 if i < 3 else 1.6), k='bars')
    old = NOW[1]; NOW[1] = (.42, .5, .47); plate([[(1.3, 0), (4.1, 0), (4.1, sl(4.1) - .3)]], .05, 'wood', Matrix.Translation((31.24, 0, 0)) @ RZ(pi / 2) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0); NOW[1] = old
    # ground floor: the operating table under its lamp, beds along the walls with torn curtains
    with at(27.75, 9.3, rz=.12): optable()
    with at(26.6, 8.4, rz=.5): trolley()
    with at(28.75, 10.1, rz=.3): stool(.55)
    lathe(27.75, 9.3, 2.62, ((0, .42), (.1, .4), (.3, .12), (.36, .05)), 'steel', (.5, .53, .52), 10); lathe(27.75, 9.3, 2.6, ((0, .02), (.05, .32)), 'lamp', n=10, top=False); rod((27.75, 9.3, 2.98), (27.75, 9.3, 4.4), .025, 'iron'); light((27.75, 9.3, 2.5), (1., .74, .42), 2.2)
    for i, y in enumerate((7.35, 9.35, 11.3)):
        with at(31.95, y, rz=-pi / 2 + (0, .04, -.1)[i]): ibed(i == 2, vary(LINEN), blanket=(GREY, (.36, .4, .38), GREY)[i]); hit(0, 0, 0, .95, 2.05, .95)
    with at(31.6, 8.35, rz=.0): curtain(2.5, drawn=.8, c=(.66, .68, .62))
    with at(31.65, 10.4, rz=.03): curtain(2.5, drawn=.45, c=(.62, .6, .52), torn=.5)
    with at(31.95, 9.35, .55, -pi / 2): grid_(lambda u, v: ((u - .5) * .6, -.8 + v * 1.7, .05 + .16 * math.sin(u * pi) * (.7 + .4 * math.sin(v * 6 + 1))), 4, 5, 'cloth', (.7, .67, .6))
    with at(23.95, 7.5, rz=pi / 2 + .06): ibed(False, vary(LINEN), blanket=(.36, .4, .38)); hit(0, 0, 0, .95, 2.05, .95)
    with at(24.0, 6.35, rz=.05): curtain(2.2, drawn=.9, c=(.66, .68, .62), torn=.35)
    with at(24.3, 8.75, rz=-.1): curtain(2.1, drawn=.5, c=(.6, .6, .53), torn=.5)
    # south end: cabinets, and the stretchers they stopped bringing in
    with at(24.0, .02, rz=pi): cabinet()
    with at(25.35, .02, rz=pi): cabinet(1.2, 2.1, .45, (.9, 0))
    for i in range(4):
        with at(23.15 + i * .17, 1.35 + i * .05, .02, .04 * i, 0, -1.28 - .04 * i): stretcher()
    hit(23.35, 1.4, 0, 1.0, 2.2, .8)
    with at(29.9, 3.1, .02, .35): stretcher()
    with at(25.55, 2.1, .47, 1.2, 0, pi / 2 - .06): ibed(True); hit(0, 0, 0, .95, 2., .6)
    grid_(lambda u, v: (25.0 + u * 1.5 + .2 * v, 2.5 + v * .9 + .3 * u, .02 + .11 * max(0, noise.noise((u * 4, v * 4, 2)) + .25)), 6, 5, 'cloth', (.62, .59, .52), lambda i, j: (i, j) not in ((0, 0), (5, 4), (0, 4), (5, 0)))
    # north end, by the steps: wash stand, crates of stores, a bed on end against the wall
    with at(23.2, 14.6, rz=pi / 2): cabinet(1.5, 1.9, .45, (0, .5))
    with at(23.35, 16.7, rz=pi / 2 + .05): table(1.5, .6, .85, (.6, .66, .62)); lathe(-.35, 0, .85, ((0, .1), (.1, .2), (.12, .19)), 'steel', (.9, .9, .92), 9); lathe(.3, .05, .85, ((0, .07), (.12, .11), (.22, .06), (.3, .08)), 'trim', PALE, 8)
    crate(31.7, 17.4, s=.75, rz=.1); crate(32.5, 17.35, s=.7, rz=-.06); crate(32.2, 17.45, .68, .6, .25); hit(32.1, 17.4, 0, 1.9, .9, 1.2)
    for x in (26.3, 29.7): beam((x, 16.15, .85), (x, 17.95, 2.25), .08, .08); [rod((x, y, z), (x, y, z + .85), .022, 'iron') for y, z in ((16.2, .05), (17.1, .75), (17.85, 1.35))]; hit(x, 17.1, 0, .12, 1.8, 2.)
    # upstairs: the quiet ward
    FL[0] = 4.8
    for i, y in enumerate((9.4, 11.3)):
        with at(31.95, y, rz=-pi / 2 + (.03, -.06)[i]): ibed(i == 1, vary(LINEN), blanket=GREY); hit(0, 0, 0, .95, 2.05, .95)
    with at(31.65, 10.4, rz=.03): curtain(2.4, drawn=.75, c=(.66, .68, .62), torn=.35)
    for i, y in enumerate((7.35, 9.2)):
        with at(23.9, y, rz=pi / 2 + (.02, .08)[i]): ibed(i == 0, vary(LINEN), blanket=(.36, .4, .38)); hit(0, 0, 0, .95, 2.05, .95)
    with at(24.1, 8.3, rz=-.04): curtain(2.3, drawn=.9, c=(.62, .6, .52), torn=.4)
    with at(27.8, 9.9, rz=.2): table(1.5, .75, .76, (.6, .66, .62)); [bk(-.2 + i * .04, .03 * i, .76 + .035 * i, .34, .24, .035, 'leather', vary((.8, .6, .5), .3), rz=R.uniform(-.4, .4)) for i in range(4)]; lathe(.45, 0, .76, ((0, .09), (.03, .09), (.06, .04), (.13, .04)), 'iron', n=6); lathe(.45, 0, .89, ((0, .05), (.06, .065), (.17, .045)), 'lamp', n=6); glow(.45, 0, 1.15, power=1.4)
    with at(28.3, 9.0, rz=2.6): chair((.6, .66, .62))
    with at(31.2, 12.7, 4.82, 1.5): stretcher()
    FL[0] = 0.; oil(25.2, 2.8, 3.3, 9.3, 1.4); oil(29.6, 15.2, 3.4, 9.3, 1.4); oil(31.9, 5.6, 7.3, 9.3, .8); sconce(22.86, 13.1, 6.9, pi / 2, .8)

# ---------- z7: the refectory ----------
def pot(x, y, z, r=.16, hang_=False, c=COPPER):
    SN[0] = 0; pot_(x, y, z, r, hang_, c); SN[0] = 1
def pot_(x, y, z, r, hang_, c):
    """A copper pan. Hung ones show their dark inside and hang by the handle."""
    if hang_:
        with at(x, y, z, R.uniform(-.3, .3), pi / 2): lathe(0, -r - .3, -.06, ((0, r * .9), (.13, r), (.13, r * .9), (.02, r * .8)), 'steel', c, 9, False); bk(0, -.16, .04, .035, .34, .015, 'iron')
    else: lathe(x, y, z, ((0, r * .8), (.04, r), (r * 1.3, r), (r * 1.34, r * 1.12), (r * 1.3, r * .92), (r * .9, r * .85)), 'steel', c, 9); rod((x - r, y, z + r * 1.2), (x + r, y, z + r * 1.75), .012, 'iron', n=3)
def refectory():
    zone('z7'); R.seed('refectory'); SN[0] = 1; FL[0] = 0.; W, E, G, S = WALLS['wing_e'], WALLS['outer_e'], WALLS['inf_ref'], WALLS['gable_e']
    coat(G, .05, 10.1, .1, 8.2, (.66, .6, .56), rag=2.4); coat(E, .3, 17.05, .1, 5.5, (.62, .58, .55), rag=2.); coat(W, 27.6, 31.5, .1, 5.2, (.6, .55, .53), rag=1.6); coat(WALLS['well_e'], .5, 6.6, .1, 4.4, (.5, .46, .44), rag=1.8)
    # the kitchen range against the north wall, its breast climbing to the open sky
    with at(24.55, -.92):
        bk(0, -.45, 0, 3.3, .9, .86, 'iron', (.6, .58, .57), coll=True); bk(0, -.46, .86, 3.4, .98, .07, 'iron', (.45, .45, .46), bot=True); bk(0, -.5, 0, 3.4, 1.0, .1, 'trim', (.6, .6, .6))
        for x, w in ((-1.1, .8), (0, .9), (1.1, .8)): bk(x, -.91, .2, w, .05, .5, 'iron', (.42, .42, .43)); bk(x, -.955, .56, w * .55, .03, .035, 'steel', (.8, .8, .8)); [bk(x - w / 2 + .03, -.94, z, .05, .04, .06, 'iron') for z in (.26, .56)]
        bk(0, -.945, .27, .3, .02, .12, 'lamp')
        for x in (-1.1, 0, 1.1): lathe(x, -.45, .93, ((0, .26), (.015, .25)), 'iron', (.3, .3, .3), 10)
        pot(-1.1, -.45, .945, .23); pot(.08, -.5, .945, .17); pot(1.3, -.3, .94, .12)
        for k in (-1, 1): bk(k * 1.62, -.4, .86, .3, .82, 1.3, 'ashlar', (.55, .52, .52))
        bk(0, -.12, .9, 3.2, .2, 1.4, 'ashlar', (.26, .24, .24)); bk(0, -.55, 2.15, 3.7, 1.1, .22, 'trim', (.8, .78, .77), ch=.03, bot=True); bk(0, -.48, 2.37, 3.5, .95, 1.9, 'plaster', (.6, .54, .52), tp=(.42, .62)); bk(0, -.32, 4.27, 1.46, .6, 5.2, 'ashlar', (.75, .72, .72)); bk(0, -.32, 9.4, 1.75, .8, .25, 'trim', bot=True); cap((M0[-1] @ Vector((0, -.32, 9.64)))[:], 1.7, .8, .2)
        rod((-1.6, -1.16, 2.02), (1.6, -1.16, 2.02), .018, 'iron', n=5)
        for x, r in ((-1.25, .15), (-.85, .2), (-.35, .13), (.5, .18), (1.3, .14)): pot(x, -1.16, 2.02, r, True)
        glow(0, -1.35, .75, (1., .5, .2), 1.6); candle(1.45, -.62, .93, .16, .03); candle(-1.5, -.65, .93, .1, .03); glow(.2, -1.0, 1.75, power=1.5)
    with at(26.35, -1.25, rz=.1): lathe(0, 0, 0, ((0, .22), (.05, .26), (.4, .28), (.42, .24), (.2, .2)), 'iron', n=9); [bk(R.uniform(-.1, .1), R.uniform(-.1, .1), .2, .1, .1, .1, 'earth', CHAR, R.random(), jit=.02) for _ in range(4)]
    # the roof came down along the south side: burnt beams leaning on the stairwell wall, slates and snow over them
    SN[0] = 0      # charred timber and slate: the patchy dusting read as paint splashed over them
    for a, b, w, c in (((28.7, -11.5, .1), (28.2, -13.5, 4.9), .3, CHAR), ((27.3, -11.9, .08), (28.0, -13.7, 5.6), .26, (.32, .29, .28)), ((29.35, -11.3, .1), (28.9, -13.6, 5.2), .28, CHAR), ((26.6, -13.1, .3), (29.6, -12.3, .7), .28, CHAR), ((28., -12.9, 2.6), (29.6, -12.75, 2.3), .2, (.32, .29, .28))):
        beam(a, b, w, w * 1.1, c=c, jit=.02); top = Vector(b); d = (top - Vector(a)).normalized()      # each broke off ragged
        for q in range(4): o = Vector((R.uniform(-.3, .3) * w, R.uniform(-.3, .3) * w, 0)); beam(top + o - d * .12, top + o * .5 + d * R.uniform(.1, .42), w * R.uniform(.16, .34), w * R.uniform(.12, .26), c=(.58, .46, .34), jit=.015)
    J = [(0, .1), (.5, 0), (.9, .15), (1.4, -.05), (2.1, .1), (2.35, 1.2), (2.2, 2.6), (2.35, 3.9), (1.7, 4.5), (1.2, 4.2), (.7, 4.6), (.1, 4.1), (.2, 2.9), (-.1, 1.6)]
    T_ = Matrix.Translation((29.45, -11.6, .12)) @ RZ(pi) @ Matrix.Rotation(math.atan2(4.3, 1.5), 4, 'X'); sheet([J], 'wood', (.3, .28, .28), T_, .05, 1.6, True)      # a piece of the roof that slid down whole: boards, battens and what is left of its slates
    for k in range(4): beam(T_ @ Vector((-.05, .5 + k * 1.05, -.07)), T_ @ Vector((2.35, .5 + k * 1.05, -.07)), .09, .09, c=CHAR)
    for j in range(13):      # slates in courses, each lapping the one below, with chipped tails, gaps and a few slipped
        y0 = .2 + j * .31; x = .06 + (j % 2) * .13 + R.uniform(-.03, .03)
        while x < 2.05:
            w = R.uniform(.2, .29); x0, x = x, x + w + .008
            if noise.noise((x0 * 1.3 + 7, y0 * 1.1, 2.5)) < -.16 or x0 + w > 2.24 or (y0 > 3.9 and (x0 < .25 or x0 > 1.55)): continue
            slip = R.random() < .09; dy = -R.uniform(.08, .2) if slip else R.uniform(-.015, .015); turn = R.uniform(-.22, .22) if slip else R.uniform(-.03, .03)
            chip = R.uniform(.02, .09); left = R.random() < .5; tail = R.uniform(0, .035)
            P = [(0, chip if left else tail), (chip * 1.3 if left else w - chip * 1.3, 0), (w, tail if left else chip), (w, .44), (0, .44)]
            M = T_ @ Matrix.Translation((x0, y0 + dy, 0)) @ RZ(turn); top = [M @ Vector((u, v, .105 - v * .09 + (.012 if slip else 0))) for u, v in P]; low = [M @ Vector((u, v, .085 - v * .09)) for u, v in P[:3]]
            c = vary((.46, .51, .63), .34); emit(top, [(0, 1, 2, 3, 4)], 'rock', c); emit(top[:3] + low, [(0, 3, 4, 1), (1, 4, 5, 2)], 'rock', tuple(v * .55 for v in c))
    stones(28.5, -12.7, 1.3, .7, 22, .6, 1.); cap((28.6, -12.8, .3), 2.4, 1.2, .5, .1); cap((28.4, -14.8, 4.7), 2.4, 2.4, .35); cap((24.6, -15.2, 4.7), 3.2, 3.6, .4); col((28.35, -12.55, .9), (2.4, 1.6, 1.8)); splinters(27.2, -10.8, .9, 6, CHAR, .03); SN[0] = 1
    hit(28.6, -13.0, 1.8, 2., .8, 3.)
    # a whole truss came down across the middle: a centrepiece to fight round
    with at(28.0, -6.5, .0, .32):
        with at(0, 0, .42, 0, 0, .07): table(3.0, 1., .78, legs=(0, 1), c=(.62, .55, .5), coll=False)
        beam((-1.95, .35, .1), (1.5, -.15, 1.35), .3, .34, c=CHAR, jit=.02); beam((-1.2, -.75, .12), (1.9, .55, .95), .24, .26, c=CHAR, jit=.02); beam((-.3, -1.0, .14), (-.05, 1.0, 1.15), .2, .22, c=(.32, .29, .28))
        stones(0, 0, 1.4, .7, 14, .45, .4); hit(0, 0, 0, 3.4, 1.5, 1.2); p = M0[-1] @ Vector((.1, 0, .0))
    cap((p.x, p.y, p.z), 3.2, 1.7, .42, .32)
    # east side: tables on their edges under the windows, benches thrown on
    with at(32.15, -9.9, .48, pi / 2 - .05, -1.36): table(3.4, c=(.7, .62, .57), coll=False)
    with at(32.5, -10.4, .84, pi / 2 + .08, .2, .1): bench(2.8)
    with at(32.1, -11.9, .02, .5): bench(1.7)
    crate(32.5, -12.4, s=.75, rz=.15); col((32.3, -10.3, .7), (1.1, 4.6, 1.4)); cap((32.4, -9.6, 0), 1.2, 4.2, .5); cap((32.3, -10.3, 1.3), .5, 1.6, .2, pi / 2)
    with at(32.4, -6.0, .0, pi / 2 - .04): table(2.4, .85, .78, c=(.7, .62, .57)); lathe(-.6, .1, .78, ((0, .07), (.12, .1), (.2, .06), (.26, .07)), 'steel', BRASS, 7); [lathe(.1 + i * .35, -.1 + .1 * i, .78, ((0, .05), (.02, .1), (.03, .09)), 'steel', (.8, .8, .8), 8) for i in range(2)]
    cap((32.45, -6.3, .78), 1.0, .6, .1, 1.5)
    with at(32.3, -8.0 + .3, .02, .3): bench(1.3)
    # west side by the breach: low drift to run through, frozen stores further south
    cap((23.7, -6.7, 0), 3.2, 5., .16); cap((26., -7., 0), 2.6, 3.4, .1); cap((23.1, -10.9, 0), .9, 2.8, .7); cap((23.3, -3.2, 0), 1.2, 1.4, .3); cap((32.3, -7.5, 0), 1.3, 3., .5); cap((31.4, -16.6, 0), 3., 1.4, .5, .1); cap((30.2, -1.5, 0), 2., 1., .3)
    for x, y, h in ((23.4, -12.75, 0), (24.1, -12.95, 0), (23.75, -12.9, .92)): barrel(x, y, h)
    hit(23.75, -12.85, 0, 1.5, .8, 1.7); cap((23.75, -12.9, 1.84), .55, .55, .12); [cap((x, y, .92), .5, .5, .1) for x, y in ((23.35, -12.7), (24.2, -12.9))]
    crate(23.3, -11.5, s=.7, rz=.2); hit(23.3, -11.5, 0, .9, .8, .65); cap((23.3, -11.5, .63), .85, .7, .14, .2)
    # standing in the open roof: broken rafters along the east eaves, icicles
    for y in (-13, -9.2, -7.4, -5.4): bk(32.85, y, 7.6, .2, .3, .5, 'trim'); beam((32.9, y, 9.3), (32.9 - R.uniform(1.2, 2.6), y + R.uniform(-.2, .2), 9.3 + R.uniform(1., 2.4)), .2, .24, c=CHAR, jit=.02)
    G.icicles(4.6, -.9, 5, 10, 3, .5)
    for a, b in (((27.6, -4.2, 14.6), (26.1, -4.6, 11.2)), ((27.4, -9.3, 14.2), (25.6, -8.9, 11.9)), ((23., -9.7, 9.7), (24.7, -9.2, 11.0)), ((23., -3.9, 9.7), (24.4, -4.3, 10.6)), ((27.8, -6.9, 14.9), (27.2, -7.1, 12.4))): beam(a, b, .2, .24, c=CHAR, jit=.02)
    for x, y in ((29.6, -4.4), (30.0, -6.4), (26.8, -4.0), (27.6, -8.6), (31.2, -7.0), (25.0, -2.6)): lathe(x, y, 0, ((0, .05), (.03, .11), (.035, .09)), 'trim', PALE, 6)
    splinters(29.2, -4.6, 1.3, 7, OAK, .02); splinters(26.6, -8.9, 1.0, 6, CHAR, .02); splinters(31.3, -13.0, .9, 6, OAK, .02); stones(30.8, -11.2, 1., 1.2, 8, .2, .05)
    # what the kitchen left on the wall, a dresser and lamps
    with at(31.3, -1.15, rz=0): pass
    with at(32.65, -15.6, rz=-pi / 2): cabinet(1.6, 2.1, .5, (.4, .8), (.6, .54, .5))
    oil(31.6, -15.5, 2.9, 9.3, 1.3); oil(30.2, -3.4, 3.4, 9.3, 1.5); oil(24.6, -11., 3.2, 9.3, 1.1)
    with at(25.55, -13.33, 0): bk(0, -.0, 1.75, 1.8, .26, .05, 'wood', DARK, bot=True)
    SN[0] = 0

# ---------- z8: the vault ----------
def niches(x, y, n, w, rz, rows=2, d=.7):
    """A wall of burial niches, its back at +y: stone front with pointed openings, the dead laid behind them."""
    L = n * w; rh = 1.12; H = .3 + rows * rh + .2
    with at(x, y, rz=rz):
        hs = [[(q[0], q[1]) for q in arch2(w - .36, .84, (i - (n - 1) / 2) * w, .34 + r * rh)] for i in range(n) for r in range(rows)]
        sheet([rect(-L / 2, 0, L / 2, H)] + hs, 'trim', (.84, .83, .82), Matrix.Translation((0, -d + .11, 0)) @ Matrix.Rotation(pi / 2, 4, 'X'), .22, 2.6)
        bk(0, -.03, 0, L, .06, H, 'ashlar', (.3, .29, .29)); bk(0, -d / 2 - .02, H, L + .14, d + .1, .14, 'trim', (.8, .8, .8), ch=.03, bot=True); [bk(k * (L / 2 - .05), -d / 2, 0, .1, d, H, 'trim', (.8, .8, .8)) for k in (-1, 1)]
        for r in range(rows): bk(0, -d / 2 + .06, .26 + r * rh, L - .1, d - .2, .08, 'trim', (.55, .54, .53), bot=False)
        for i in range(n + 1): bk(-L / 2 + i * w, -d - .03, 0, .16, .12, H, 'trim', (.8, .8, .8)) if 0 < i < n else None
        for i in range(n):
            for r in range(rows):
                cx, z = (i - (n - 1) / 2) * w, .34 + r * rh; q = R.random()
                if q < .7:
                    with at(cx, -.32, z, R.choice((0, pi))): shroud(w - .5, c=vary((.5, .47, .4), .2), s=.95)
                elif q < .93: bones(cx - w * .36, cx + w * .36, -.5, z, 2); [skull(cx + k * .3 + R.uniform(-.05, .05), -.42, z + .13, R.uniform(-.5, .5), jaw=False) for k in R.choice(((-1, 0), (0,), (-1, 1)))]
                else: skull(cx - w * .2, -.38, z, .5, tilt=.3); bones(cx, cx + w * .3, -.45, z, 1)
        hit(0, -d / 2, 0, L, d, H)
def arch2(w, h, x, y):
    """A low pointed opening."""
    w /= 2; s = h * .5; return [(x - w, y), (x + w, y), (x + w, y + s), (x + w * .72, y + s + (h - s) * .55), (x + w * .36, y + s + (h - s) * .86), (x, y + h), (x - w * .36, y + s + (h - s) * .86), (x - w * .72, y + s + (h - s) * .55), (x - w, y + s)]
def coffin(L=2.15, w=.85, h=.72, lid=0, c=(.8, .79, .78)):
    """A stone coffin along x, wider at the shoulders. lid: 0 closed, else how far it was pushed aside."""
    s = lambda k, z: [(-L / 2 * k, -w * .34 * k, z), (L * .22, -w / 2 * k, z), (L / 2 * k, -w * .4 * k, z), (L / 2 * k, w * .4 * k, z), (L * .22, w / 2 * k, z), (-L / 2 * k, w * .34 * k, z)]
    def slab_(ks, m, cc, inner_=False): V = [p for k, z in ks for p in s(k, z)]; F = [(j * 6 + i, j * 6 + (i + 1) % 6, j * 6 + 6 + (i + 1) % 6, j * 6 + 6 + i) for j in range(len(ks) - 1) for i in range(6)] + [tuple(range(len(V) - 6, len(V)))]; emit(V, F, m, cc)
    slab_(((1.06, 0), (1.06, .1), (.98, .13), (1., h * .8), (1., h * .8), (.84, h * .8), (.8, .3)), 'trim', c)
    if lid:
        with at(.1, 0, .3): shroud(L * .72, c=(.42, .4, .35), s=.8)
        with at(.05, lid, h * .8 - .13, .13, -.52 if lid > 0 else .52): slab_(((1.03, 0), (1.03, .1), (.7, .2)), 'trim', c)
    else:
        with at(0, 0, h * .8): slab_(((1.04, 0), (1.04, .09), (.7, .2)), 'trim', c); bk(.0, 0, .19, L * .62, .07, .03, 'trim', c); bk(L * .14, 0, .19, .07, .42, .03, 'trim', c)
    hit(0, lid * .6, 0, L, w + abs(lid) * .8, h)
def gate(w=1.2, h=2.5, lean=0):
    """One leaf of an iron gate, hinged at 0, running along +x."""
    for x in (.03, w - .03): bk(x, 0, .05, .05, .05, h, 'iron')
    for z in (.12, 1.1, h - .25): bk(w / 2, 0, z, w, .035, .06, 'iron')
    for i in range(1, 8): x = i * w / 8; rod((x, 0, .1), (x, 0, h - .02), .012, 'iron', n=4); lathe(x, 0, h - .03, ((0, .03), (.14, .002)), 'iron', n=3, smooth=False)
    hit(w / 2, 0, 0, w, .08, h, 'bars')
def vault():
    zone('z8'); R.seed('vault'); FL[0] = F = -5.
    niches(0, -3.27, 5, 1.75, 0); niches(-10.73, -9.3, 3, 1.95, pi / 2); niches(10.73, -9.3, 3, 1.95, -pi / 2)
    # the founders' coffins
    for x, y, rz, l in ((-7.25, -9.9, pi / 2 + .04, 0), (7.3, -10.1, -pi / 2 - .06, .42), (-4.3, -16.2, 0, 0), (4.4, -16.22, pi, 0), (6.95, -16.25, pi, 0), (-6.9, -16.25, 0, -.0)):
        with at(x, y, rz=rz): coffin(lid=l)
    for x, h in ((-6.9, 1.25), (-4.3, 1.45), (4.4, 1.45), (6.95, 1.25)):      # a tablet on the wall over each of them, the name long gone
        with at(x, -16.74, F + 1.15, pi): bk(0, -.03, 0, 1.1, .08, h, 'trim', (.86, .85, .84), tp=(.86, 1)); bk(0, -.08, .14, .78, .04, h - .34, 'trim', (.5, .49, .48)); bk(0, -.11, .24, .05, .03, h - .5, 'trim', (.86, .85, .84), bot=True); bk(0, -.11, h - .46, .24, .03, .05, 'trim', (.86, .85, .84), bot=True)
    # iron gates standing open at both tunnels
    for s in (-1, 1):
        with at(s * 10.62, -14.3, rz=pi / 2 + s * .12): gate()
        with at(s * 10.62, -16.62, rz=pi / 2 + s * (pi / 2 - .1)): gate()
    # chains from the ribs, a lamp on each pier, braziers by the coffins
    for x, y, l in ((-2.75, -6.6, 1.1), (-2.55, -6.65, .7), (2.75, -13.4, .9)): chain((x, y, -1.05), (x, y, -1.05 - l), .02); ring(x, y, -1.05 - l - .14, .07, .02, .03, 'iron', n=7, tilt=Matrix.Rotation(pi / 2, 4, 'X'))
    for x, y, rz in ((-5.5, -6.17, pi), (5.5, -13.83, 0), (5.07, -6.6, pi / 2), (-5.07, -13.4, -pi / 2)): sconce(x, y, -3.1, rz + pi, .9)
    brazier(-9.9, -13.2, 1.6); brazier(9.9, -5.9 + 0, 1.4)
    # tunnels: arches of dressed stone, skulls set in the walls, a lamp at the foot of each stair
    for s in (-1, 1):
        for x in (13., 16.2, 19.4, 22.0):
            for y in (-14.42, -16.68): bk(s * x, y, F, .34, .14, 2.05, 'trim')
            pts = [(-1.2, 2.0), (-1.0, 2.36), (-.62, 2.62), (0, 2.76), (.62, 2.62), (1.0, 2.36), (1.2, 2.0)]; plate([[(-1.24, 2.0), (-1.24, 2.9), (1.24, 2.9), (1.24, 2.0)] + pts[::-1]], .34, 'trim', Matrix.Translation((s * x, -15.55, F)) @ RZ(pi / 2) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0)
        with at(s * 17.8, -14.36 if s > 0 else -16.74, rz=0 if s > 0 else pi):              # an ossuary let into the wall
            bk(0, -.09, .82, 2.5, .18, .1, 'trim', bot=True); bk(0, -.09, 1.62, 2.5, .18, .1, 'trim', bot=True); bk(0, -.01, .92, 2.4, .02, .7, 'trim', (.16, .15, .15)); [bk(k * 1.2, -.09, .92, .1, .18, .7, 'trim') for k in (-1, 1)]
            bones(-1.12, 1.1, -.2, .92, 4); [skull(-.96 + i * .32, -.11, 1.2, R.uniform(-.25, .25), .115, vary((.72, .67, .57), .15), jaw=False) for i in range(7) if i not in (2, 5)]
        sconce(s * 21.0, -14.38, -3.2, 0, 1.1); sconce(s * 14.7, -16.72 if s > 0 else -14.38, -3.2, pi if s > 0 else 0, 1.); sconce(s * 26.5, -14.38, -1.0, 0, 1.)
    stones(-10.2, -3.7, .5, .4, 10, .4, .4); stones(10.3, -12.9, .4, .5, 9, .4, .4); stones(-1.5, -16.5, .3, .2, 4, .2, .1); splinters(8.9, -7.6, .6, 4)
    skull(-9.6, -13.9 + .2, F, .8); skull(6.35, -15.55, F, 2.2, tilt=.5); skull(-3.6, -4.45, F, .4, tilt=1.2)

BURROWS = dict(z4=((-6.5, 24.6, 1.4), (6.5, 24.5, 1.4)), z5=((17.5, 28, 1.4), (29, 27.5, 1.4)), z6=((30.8, 14.2, 0),), z7=((25.6, -11.8, 0), (30.4, -8, 0)), z8=((-8, -4.8, -5), (8, -4.8, -5), (0, -15.6, -5)))
def build():
    hall(); chapel(); infirmary(); refectory(); vault(); FL[0] = 0
    for z, ps in BURROWS.items(): zone(z); R.seed('burrow' + z); [burrow(*p) for p in ps]
