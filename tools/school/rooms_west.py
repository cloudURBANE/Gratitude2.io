"""Dressing for the west half of the school: classroom, library, dormitory, rope room, tower room.
Furniture is built in a local frame G: x along its width, its back at y 0, its front towards -y, z up. rz 0 faces south, pi north, pi/2 east, -pi/2 west."""
from kit import *

# ---------- small tools: everything is gathered per material and tint and added as a few meshes ----------
B = {}
def put(V, F, m, smooth=False):
    v, f = B.setdefault((NOW[0], m, NOW[1], smooth), ([], [])); o = len(v); v += V; f += [tuple(o + i for i in q) for q in F]
def flush():
    z, t = NOW
    for (zz, m, tint, sm), (V, F) in B.items():
        NOW[0], NOW[1] = zz, tint; me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.update(); add(me, m, Matrix(), 0, sm)
    B.clear(); NOW[0], NOW[1] = z, t
CUBE = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]
FACES = dict(d=(0, 3, 2, 1), u=(4, 5, 6, 7), f=(0, 1, 5, 4), r=(1, 2, 6, 5), k=(2, 3, 7, 6), l=(3, 0, 4, 7))     # down up front right back left
rot = lambda rz=0, rx=0, ry=0: Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
class G:
    def __init__(s, x, y, z, rz=0, rx=0, ry=0, M=None): s.M = M or Matrix.Translation((x, y, z)) @ rot(rz, rx, ry); s.rz = rz
    def sub(s, c, rz=0, rx=0, ry=0): return G(0, 0, 0, s.rz + rz, M=s.M @ Matrix.Translation(c) @ rot(rz, rx, ry))
    def at(s, *p): return s.M @ Vector(p)
    def b(s, c, z, m, bev=0, rz=0, rx=0, ry=0, skip='', jag=0):
        """A box. bev takes the four long edges off; skip leaves out faces nobody sees (d u f r k l)."""
        M = s.M @ Matrix.Translation(c) @ rot(rz, rx, ry); h = Vector(z) / 2
        if not bev:
            j = (lambda: Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * jag) if jag else (lambda: Vector())
            put([M @ (Vector((q[0] * h.x, q[1] * h.y, q[2] * h.z)) + j()) for q in CUBE], [f for k, f in FACES.items() if k not in skip], m); return
        a = max(range(3), key=lambda i: z[i]); i, k = (a + 1) % 3, (a + 2) % 3; e = min(bev, min(h[i], h[k]) * .6); O = [(h[i], h[k] - e), (h[i] - e, h[k]), (e - h[i], h[k]), (-h[i], h[k] - e), (-h[i], e - h[k]), (e - h[i], -h[k]), (h[i] - e, -h[k]), (h[i], e - h[k])]; V = []
        for sg in (-1, 1):
            for p, q in O: v = Vector(); v[a] = sg * h[a]; v[i] = p; v[k] = q; V.append(M @ v)
        put(V, [(n, (n + 1) % 8, 8 + (n + 1) % 8, 8 + n) for n in range(8)] + [(7, 6, 5, 4, 3, 2, 1, 0), tuple(range(8, 16))], m)
    def lathe(s, c, prof, m, n=10, smooth=True, caps=True, rz=0, rx=0, ry=0, a0=0):
        """Turned shape from (radius, height) pairs, bottom to top."""
        M = s.M @ Matrix.Translation(c) @ rot(rz, rx, ry); V = [M @ Vector((r * math.cos(a0 + 2 * pi * i / n), r * math.sin(a0 + 2 * pi * i / n), h)) for r, h in prof for i in range(n)]
        put(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)], m, smooth)
        if caps:
            if prof[0][0] > .015: put(V[:n], [tuple(range(n))[::-1]], m)
            if prof[-1][0] > .015: put(V[-n:], [tuple(range(n))], m)
    def tube(s, pts, r, m, n=5, smooth=True, caps=False):
        P = [s.M @ Vector(p) for p in pts]; V = []; N = None; rr = r if isinstance(r, (list, tuple)) else [r] * len(P)
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); N = (N - t * N.dot(t)) if N else t.orthogonal(); N.normalize(); b = t.cross(N); V += [p + (N * math.cos(2 * pi * k / n) + b * math.sin(2 * pi * k / n)) * rr[i] for k in range(n)]
        put(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(P) - 1) for i in range(n)], m, smooth)
        if caps: put(V[:n], [tuple(range(n))[::-1]], m); put(V[-n:], [tuple(range(n))], m)
    def sheet(s, f, nu, nv, m, two=True):
        """Cloth: f(u, v) gives a local point, u and v from 0 to 1. The front is where u to the right and v upwards look at you."""
        V = [s.M @ Vector(f(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1; F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
        put(V, F, m, True)
        if two: put(list(V), [q[::-1] for q in F], m, True)
    def soft(s, path, w, t, m, sag=0):
        """A mattress or bolster: a rounded slab following (y, z) points, w wide and t thick."""
        n = len(path); V = []
        for i, (y, z) in enumerate(path):
            a, b = path[max(i - 1, 0)], path[min(i + 1, n - 1)]; d = Vector((0, b[0] - a[0], b[1] - a[1])).normalized(); u = Vector((0, -d.z, d.y)); u = -u if u.z < 0 and abs(d.y) > .3 and d.y > 0 else u; e = .82 if i in (0, n - 1) else 1
            for p, q in ((.5, .25), (.44, .5), (0, .56), (-.44, .5), (-.5, .25), (-.5, -.3), (-.45, -.5), (.45, -.5), (.5, -.3)): V.append(s.M @ (Vector((p * w * (e * .06 + .94), y, z)) + u * q * t * e + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))) * .012))
        fl = path[-1][0] < path[0][0]; F = [(j * 9 + i, j * 9 + (i + 1) % 9, (j + 1) * 9 + (i + 1) % 9, (j + 1) * 9 + i) for j in range(n - 1) for i in range(9)]; C = [tuple(range(9))[::-1], tuple(range((n - 1) * 9, n * 9))]
        a, b, c = V[0], V[1], V[9]; mid = sum(V[:9], Vector()) / 9; o = (b - a).cross(c - a).dot(a - mid) < 0
        put(V, [f[::-1] for f in F] if o else F, m, True); put(list(V), [f[::-1] for f in C] if o else C, m)
    def solid(s, c, z, k='stone'):
        """A collider round a local box, however the frame is tilted."""
        I = Matrix.Rotation(-s.rz, 3, 'Z'); Q = [I @ (s.M @ (Vector(c) + Vector((q[0] * z[0], q[1] * z[1], q[2] * z[2])) / 2)) for q in CUBE]; lo = Vector([min(q[i] for q in Q) for i in range(3)]); hi = Vector([max(q[i] for q in Q) for i in range(3)]); col(Matrix.Rotation(s.rz, 3, 'Z') @ ((lo + hi) / 2), hi - lo, s.rz, k=k)
O = lambda: G(0, 0, 0)
WOOD = (1.34, 1.3, 1.24); DARK = (.92, .87, .84); PALE = (1.95, 1.8, 1.55); IRON = (1.15, 1.1, 1.08); ROPE = (.86, .7, .48); STRAW = (.8, .7, .5); LINEN = (.72, .68, .6)
def tint(t, v=.12): k = 1 + R.uniform(-v, v); paint(*[min(2, c * k) for c in t])

# ---------- wall dressing ----------
def free(W, x0, x1, y0, y1, pad=.3):
    """Stretches of a wall between x0 and x1 with no door or window between heights y0 and y1."""
    cut = sorted((min(q[0] for q in h) - pad, max(q[0] for q in h) + pad) for h in W.holes if max(q[1] for q in h) > y0 - .1 and min(q[1] for q in h) < y1 + .1); out = []; at = x0
    for a, b in cut:
        if b < x0 or a > x1: continue
        if a - at > .1: out.append((at, a))
        at = max(at, b)
    if x1 - at > .1: out.append((at, x1))
    return out
def face(W, m, x0, y0, x1, y1, back=True, off=.015):
    """A lining on a wall like Wall.line, but only the side people see."""
    hs = [rect(x0, y0, x1, y1)]
    for h in W.holes:
        xs, ys = [q[0] for q in h], [q[1] for q in h]
        if min(xs) > x0 + .05 and max(xs) < x1 - .05 and max(ys) > y0 and min(ys) < y1: hs.append([(q[0], min(max(q[1], y0 + .01), y1 - .01)) for q in h])
    area = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1])) / 2; L = []
    for i, l in enumerate(hs): l = [q for k, q in enumerate(l) if abs(q[0] - l[k - 1][0]) + abs(q[1] - l[k - 1][1]) > 1e-5]; L.append(l if (area(l) > 0) == (i == 0) else l[::-1])
    fl = [q for l in L for q in l]; T = [t for t in tessellate_polygon([[(q[0], q[1], 0) for q in l] for l in L]) if abs(area([fl[k] for k in t])) > 1e-9]; T = [t if area([fl[k] for k in t]) > 0 else t[::-1] for t in T]
    me = bpy.data.meshes.new('m'); me.from_pydata([(*q, 0) for q in fl], [], T); me.update(); me = grid(me, 2.3); z = -W.t - off if back else off
    put([W.at(v.co.x, v.co.y, z) for v in me.vertices], [tuple(f.vertices)[::-1 if back else 1] for f in me.polygons], m); bpy.data.meshes.remove(me)
def wb(W, x, y, d, sx, sy, sz, m='wood', back=True, bev=0, skip=''):
    """A box on the inner face of a wall: d is how far its middle stands out."""
    G(0, 0, 0, M=W.F).b((x, y, -W.t - d if back else d), (sx, sy, sz), m, bev, skip='' if bev else ('u' if back else 'd') + skip)
def panel(W, x0, x1, h=1.25, y=0, back=True, st=1.15, miss=0, t=DARK):
    """Timber panelling with rails and stiles, cut round the openings. miss: how many of the stiles have been torn off."""
    tint(t, .05); face(W, 'wood', x0, y, x1, y + h, back); paint(*[c * 1.25 for c in t])
    for a, b in free(W, x0, x1, y + h - .1, y + h, .28): wb(W, (a + b) / 2, y + h, .06, b - a, .1, .12, back=back); wb(W, (a + b) / 2, y + h - .16, .03, b - a, .1, .05, back=back, skip='lrk')
    for a, b in free(W, x0, x1, y, y + .2, .28):
        wb(W, (a + b) / 2, y + .1, .04, b - a, .2, .07, back=back, skip='f'); n = max(1, round((b - a) / st))
        for i in range(n + 1):
            if R.random() >= miss: wb(W, min(max(a + (b - a) * i / n, a + .05), b - .05), y + h / 2, .035, .1, h - .1, .055, back=back, skip='fk')
    paint()
def course(W, x0, x1, y, back=True, h=.24, d=.2):
    paint(1.05, 1.02, 1.)
    for a, b in free(W, x0, x1, y - h, y + h, .3): wb(W, (a + b) / 2, y, d / 2, b - a, h, d, 'trim', back, .05)
    paint()
def pilaster(W, x, y0, y1, back=True, w=.56, d=.26):
    paint(1.02, 1., .98); wb(W, x, (y0 + y1) / 2, d / 2, w, y1 - y0, d, 'ashlar', back, .05); wb(W, x, y0 + .22, d / 2 + .05, w + .16, .44, d + .1, 'trim', back, .05); wb(W, x, y1 - .1, d / 2 + .06, w + .2, .24, d + .14, 'trim', back, .07); paint()
def snowbank(x, y, z, sx, sy, h, rz=0, n=13):
    """Snow blown in through a gap: a soft mound with a ragged edge that runs out on the floor."""
    g = G(x, y, z, rz); sd = R.random() * 90; paint(); V = [g.at(0, 0, h)]; F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for j, (q, k) in enumerate(((.42, .74), (.78, .2), (1., -.02))):
        for i in range(n): a = i * 2 * pi / n; e = 1 + q * .42 * noise.noise((math.cos(a) * 1.7 + sd, math.sin(a) * 1.7, j * .12)); V.append(g.at(math.cos(a) * sx / 2 * q * e, math.sin(a) * sy / 2 * q * e, h * k * (1 + .5 * noise.noise((math.cos(a) * 2 * q, math.sin(a) * 2 * q, sd))) if k > 0 else -.012))
    F += [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for j in range(2) for i in range(n)]; put(V, F, 'snow', True)
def hanging(x, y, z, w, h, rz, t=(.5, .16, .13), torn=.45, sway=.05):
    """A heavy torn hanging on an iron rod. x, y is the wall face, z the rod."""
    g = G(x, y, z, rz); sd = R.random() * 50; paint(*IRON); g.tube([(-w / 2 - .12, -.09, 0), (w / 2 + .12, -.09, 0)], .022, 'iron', 5, caps=True)
    for k in (-1, 1): g.b((k * (w / 2 + .05), -.05, 0), (.04, .12, .05), 'iron')
    paint(*t); nu = max(6, round(w / .18)); L = [h * (1 - torn * max(0, .5 + noise.noise((i * .55 + sd, 0, 0)) * 1.3)) for i in range(nu + 1)]
    def f(u, v): i = round(u * nu); k = L[i]; return ((u - .5) * w + .02 * math.sin(i * 1.7 + sd) * (1 - v), -.09 - .035 * math.sin(u * w * 11 + sd) * (.5 + .9 * (1 - v)) - sway * (1 - v)**2, -k * (1 - v))
    g.sheet(f, nu, 3, 'cloth', False); paint(*[c * .55 for c in t]); g.b((0, -.13, -.13), (w * .98, .012, .1), 'cloth'); paint()

# ---------- lights ----------
def lamp(p, up=0, rz=0, arm=0, power=1., rgb=(1., .62, .28)):
    """An iron oil lantern. up: height of the hook its chain hangs from. arm: length of a wall bracket, the wall lying behind it (local +y)."""
    g = G(*p, rz); paint(*IRON); g.lathe((0, 0, -.15), [(.12, 0), (.11, .035)], 'iron', 6, False); g.lathe((0, 0, .1), [(.145, 0), (.1, .06), (.03, .13)], 'iron', 6, False)
    for k in range(3): a = k * 2 * pi / 3; g.b((math.cos(a) * .115, math.sin(a) * .115, 0), (.016, .016, .28), 'iron', rz=a, skip='du')
    paint(); g.lathe((0, 0, -.11), [(.06, 0), (.08, .07), (.05, .19)], 'lamp', 6, caps=False); paint(*IRON)
    if arm: g.b((0, arm / 2, .34), (.035, arm + .05, .035), 'iron'); g.b((0, arm * .55, .2), (.025, arm * .95, .025), 'iron', rx=-.6); g.b((0, arm, .2), (.09, .03, .42), 'iron'); up = p[2] + .34
    if up: g.tube([(0, 0, .22), (0, 0, up - p[2])], .011, 'iron', 4)
    paint(); light(p, rgb, power)
def candle(g, x, y, z, h=.14, r=.026, lit=True):
    paint(.95, .9, .74); g.lathe((x, y, z), [(r * 1.2, 0), (r * .95, h), (.002, h - .004)], 'bone', 6, caps=False)
    if lit: paint(); g.lathe((x, y, z + h + .005), [(.004, 0), (.015, .02), (.002, .07)], 'lamp', 3, caps=False)
    paint()
def candles(g, x, y, z, n=4, power=.6, sp=.12):
    for i in range(n): a = i * 2.4; d = sp * math.sqrt(i / max(1, n - 1)) if n > 1 else 0; candle(g, x + math.cos(a) * d, y + math.sin(a) * d, z, R.uniform(.05, .2), R.uniform(.02, .032), i != 1)
    light(g.at(x, y, z + .28), (1., .58, .24), power)
def brazier(x, y, z, r=.38, h=.72, power=1.6):
    g = G(x, y, z, R.random() * 3); paint(*IRON); g.lathe((0, 0, h - .26), [(r * .45, 0), (r * .85, .1), (r, .26), (r * 1.08, .27), (r * 1.06, .3), (r * .92, .29), (r * .8, .16)], 'iron', 10, False)
    for k in range(3): a = k * 2 * pi / 3; g.tube([(math.cos(a) * r * 1.15, math.sin(a) * r * 1.15, 0), (math.cos(a) * r * .62, math.sin(a) * r * .62, h * .5), (math.cos(a) * r * 1.0, math.sin(a) * r * 1.0, h - .02)], .022, 'iron', 4)
    g.lathe((0, 0, h * .4), [(r * .72, 0), (r * .72, .03)], 'iron', 8, False)
    for i in range(11):
        a = i * 2.4; d = r * .78 * math.sqrt(i / 11); hot = i % 3 != 2; paint(*((.86, .4, .17) if hot else (.35, .3, .3))); g.b((math.cos(a) * d, math.sin(a) * d, h - .05 + .1 * (1 - d / r)), (R.uniform(.12, .17), R.uniform(.09, .13), .1), 'lamp' if hot else 'earth', rz=a, rx=R.uniform(-.5, .5), ry=R.uniform(-.5, .5), jag=.012, skip='d')
    paint(.4, .33, .3)
    for i in range(4): a = i * 1.7; g.b((math.cos(a) * r * .35, math.sin(a) * r * .35, h + .08), (.05, .06, R.uniform(.45, .62)), 'wood', rz=a, ry=R.uniform(.7, 1.1), jag=.008)
    paint(); g.solid((0, 0, h / 2), (r * 2, r * 2, h)); light((x, y, z + h + .25), (1., .5, .18), power); blaze((x, y, z + h - .02), r * 2., r * 2.6)

# ---------- furniture ----------
def plank(x, y, z, L, w=.17, rz=0, ry=0, rx=0, t=.035, c=WOOD, m='wood', jag=.012): tint(c, .22); G(x, y, z, rz, rx, ry).b((0, 0, 0), (L, w, t), m, jag=jag); paint()
def strut(p, q, w=.14, t=.05, c=WOOD, jag=.012, m='wood'):
    """A board or pole from one point to another, so nothing hangs in the air."""
    p, q = Vector(p), Vector(q); d = q - p; tint(c, .18); G(*((p + q) / 2), math.atan2(d.y, d.x), 0, -math.asin(d.z / d.length)).b((0, 0, 0), (d.length, w, t), m, jag=jag); paint()
def desk(g, bench=True, solid=True):
    """A heavy school desk for two, 1.35 wide, with its bench behind it."""
    tint(WOOD, .16); g.b((0, 0, .74), (1.35, .5, .055), 'wood', .02, rx=.09); g.b((0, .235, .775), (1.35, .1, .04), 'wood'); g.b((0, .17, .5), (1.2, .035, .4), 'wood', skip='lr'); g.b((0, -.02, .6), (1.2, .38, .03), 'wood', skip='lr')
    for k in (-.6, .6):
        g.b((k, .02, .38), (.07, .34, .68), 'wood', skip='du'); g.b((k, -.06 if bench else .0, .045), (.1, .95 if bench else .6, .09), 'wood', .025)
        if bench: g.b((k, -.45, .24), (.07, .2, .36), 'wood', skip='du')
    if bench: g.b((0, -.45, .44), (1.35, .28, .05), 'wood', .02)
    paint(.4, .35, .33); g.lathe((.5, .2, .795), [(.035, 0), (.035, .012)], 'iron', 6, False); paint()
    if solid: g.solid((0, -.1 if bench else 0, .4), (1.35, .95 if bench else .55, .8))
def table(g, w, d, h=.78, c=WOOD, solid=True, legs=4):
    tint(c, .1); n = max(2, round(d / .3)); q = d / n
    for i in range(n): g.b((R.uniform(-.015, .015), -d / 2 + q * (i + .5), h - .035), (w, q - .012, .07), 'wood', .012 if i in (0, n - 1) else 0)
    for a in (-1, 1):
        for b in (-1, 1)[:legs // 2 if a > 0 else 2]: g.b((a * (w / 2 - .14), b * (d / 2 - .12), h / 2 - .04), (.11, .11, h - .08), 'wood', .02)
        g.b((a * (w / 2 - .14), 0, h - .14), (.06, d - .3, .13), 'wood')
    for b in (-1, 1): g.b((0, b * (d / 2 - .12), h - .14), (w - .3, .05, .13), 'wood', skip='lr')
    g.b((0, 0, .16), (w - .3, .09, .07), 'wood', skip='lr'); paint()
    if solid: g.solid((0, 0, h / 2), (w, d, h))
def bench(g, w=1.8, c=WOOD):
    tint(c, .12); g.b((0, 0, .43), (w, .3, .06), 'wood', .02)
    for k in (-1, 1): g.b((k * (w / 2 - .2), 0, .2), (.07, .26, .4), 'wood', skip='du')
    g.b((0, 0, .2), (w - .4, .04, .1), 'wood', skip='lr'); paint()
def chair(g, c=DARK):
    tint(c, .15); g.b((0, 0, .45), (.44, .42, .05), 'wood', .015)
    for a in (-.19, .19): g.b((a, -.17, .22), (.045, .045, .43), 'wood'); g.b((a, .19, .5), (.045, .05, 1.0), 'wood')
    for z in (.68, .9): g.b((0, .19, z), (.36, .025, .1), 'wood', skip='lr')
    paint()
def crate(g, w=.8, d=.6, h=.55, c=WOOD, solid=True):
    tint(c, .18); g.b((0, 0, h / 2), (w - .04, d - .04, h - .03), 'wood', skip='d'); tint([q * 1.12 for q in c], .1)
    for k in (-1, 1):
        i, j = 'fk' if k > 0 else 'kf', 'lr' if k > 0 else 'rl'
        for z in (.05, h - .05): g.b((0, k * (d / 2 - .01), z), (w, .03, .1), 'wood', skip=i[0]); g.b((k * (w / 2 - .01), 0, z), (.03, d - .04, .1), 'wood', skip='fk' + j[0])
        for q in (-1, 1): g.b((q * (w / 2 - .05), k * (d / 2 - .002), h / 2), (.1, .03, h - .16), 'wood', skip='du' + i[0])
    g.b((0, d / 4, h), (w, .12, .025), 'wood', skip='d'); g.b((0, -d / 4, h), (w, .12, .025), 'wood', skip='d'); paint()
    if solid: g.solid((0, 0, h / 2), (w, d, h))
def barrel(g, r=.3, h=.85, solid=True):
    tint(WOOD, .15); g.lathe((0, 0, 0), [(r * .82, 0), (r, h * .3), (r * 1.02, h * .55), (r * .83, h), (r * .76, h), (r * .75, h - .04)], 'wood', 8, False); paint(*IRON)
    for z, q in ((.1, .9), (.36, 1.03), (.7, 1.02)): g.lathe((0, 0, h * z - .02), [(r * q + .008, 0), (r * q + .008, .045)], 'rust', 8, False, caps=False)
    paint()
    if solid: g.solid((0, 0, h / 2), (r * 1.9, r * 1.9, h))
def trunk(g, w=.95, d=.5, h=.42, open_=False, c=DARK, solid=True):
    tint(c, .2)
    if open_:
        for k in (-1, 1): g.b((k * (w / 2 - .015), 0, h / 2), (.03, d, h), 'wood', skip='d'); g.b((0, k * (d / 2 - .015), h / 2), (w, .03, h), 'wood', skip='d')
        g.b((0, 0, .04), (w - .04, d - .04, .04), 'wood', skip='d'); l = g.sub((0, d / 2, h), rx=-1.75)
    else: g.b((0, 0, h / 2), (w, d, h), 'wood', .02); l = g.sub((0, d / 2, h + .01))
    l.b((0, -d / 2, .05), (w + .03, d + .03, .11), 'wood', .035); paint(*IRON)
    for k in (-.32, .32): g.b((k * w, -d / 2 - .004, h / 2), (.05, .012, h), 'iron', skip='du'); l.b((k * w, -d / 2, .05), (.052, d + .05, .125), 'iron')
    g.b((0, -d / 2 - .012, h - .06), (.1, .02, .13), 'steel'); paint()
    if solid: g.solid((0, 0, h / 2), (w, d, h + .1))
def coil(g, r=.28, n=3, t=.028, c=ROPE):
    """A rope coiled flat on the ground."""
    tint(c, .12); g.tube([(math.cos(a) * r * k, math.sin(a) * r * k, t + .035 * (i / 8 % n) + R.uniform(0, .012)) for i in range(n * 8 + 1) for a in (i * 2 * pi / 8,) for k in (1 + .06 * math.sin(i * 1.3),)], t, 'cloth', 3); paint()
def ladder(g, h, w=.48, c=WOOD, gone=()):
    tint(c, .1)
    for k in (-1, 1): g.b((k * w / 2, 0, h / 2), (.05, .08, h), 'wood', skip='d')
    for i in range(1, int(h / .3)):
        if i not in gone: g.b((0, 0, i * .3), (w, .035, .045), 'wood', skip='lr')
    paint()
def sword(g, L=1.05, c=(1.75, 1.5, 1.15)):
    """A wooden training sword lying along x, gently curved, edge to -z."""
    tint(c, .2); q = L * .27; g.tube([(-L / 2, 0, 0), (-L / 2 + q, 0, .0)], [.017, .018], 'wood', 5, caps=True); g.tube([(-L / 2 + q, 0, 0), (0.05 * L, 0, .014), (L * .36, 0, .004), (L / 2, 0, -.022)], [.018, .018, .016, .005], 'wood', 4, False); paint(.6, .5, .45); g.b((-L / 2 + q, 0, 0), (.014, .075, .075), 'leather', skip='du'); paint()
def chain(g, a, b, sag, n=9, r=.011):
    paint(*IRON); a, b = Vector(a), Vector(b); g.tube([a + (b - a) * (i / n) - Vector((0, 0, sag * (1 - (2 * i / n - 1)**2))) for i in range(n + 1)], [r * (1.35 if i % 2 else .7) for i in range(n + 1)], 'iron', 4, False); paint()

# ---------- books ----------
LEATHER = ((1.5, 1.05, .75), (1.25, .5, .4), (.62, .85, .66), (.7, .62, .6), (1.75, 1.4, .95), (.62, .72, .95))
def books(g, x0, x1, y, z, hmax, fill=.8, d=.22, w=(.06, .15), hi=False):
    """Books on a shelf, their spines at y. Neighbours hide each other's covers, so those are left out."""
    x = x0 + .01; prev = 0
    while x < x1 - .05:
        if R.random() > fill:                                                                       # a gap, or a few lying flat
            gap = R.uniform(.12, .34)
            if gap > .2 and fill > .4 and not hi and x + gap < x1 and R.random() < .6:
                zz = z
                for _ in range(R.randint(1, 3)): t = R.uniform(.04, .07); paint(*R.choice(LEATHER)); g.b((x + gap / 2, y + d / 2 + R.uniform(-.02, .02), zz + t / 2), (gap * .86, d * .9, t), 'leather', rz=R.uniform(-.1, .1), skip='dk'); zz += t
            x += gap; prev = 0; continue
        t = min(R.uniform(*w), x1 - x); h = hmax * R.uniform(.68, .95); yy = y + R.uniform(0, .035); paint(*R.choice(LEATHER))
        if not prev and R.random() < .35: a = R.uniform(.1, .22); g.b((x + t / 2 + h * a / 2, y + d / 2, z + h / 2), (t, d, h), 'leather', ry=a, skip='dk'); x += t + h * a; prev = h * .9; continue
        s = 'dk' + ('r' if x + t < x1 - .1 and R.random() > .12 else '') + ('l' if prev > h - .05 else '')         # only the sides that show
        g.b((x + t / 2, yy + d / 2, z + h / 2), (t - .004, d, h), 'leather', skip=s + ('u' if hi else '')); x += t; prev = h
    paint()
def case(g, w, h, d=.36, n=5, fill=.8, c=DARK, two=False, y0=.12, top=True, solid=True, gone=(), under=None):
    """A bookcase standing with its back at y 0 (or a double one, its middle there, when two is set)."""
    tint(c, .1); D = d * 2 if two else d; end = [q * 1.35 for q in c]; cy = 0 if two else -d / 2
    for k in (-1, 1): g.b((k * (w / 2 - .03), cy, h / 2), (.06, D, h), 'wood', skip='du')
    if h > 4:                                                                                       # framed ends on the great stacks
        for k in (-1, 1):
            paint(*end)
            for q in (-1, 1): g.b((k * (w / 2 + .012), cy + q * (D / 2 - .05), h / 2), (.03, .1, h), 'wood', skip='du' + ('l' if k > 0 else 'r'))
            for i in range(6): g.b((k * (w / 2 + .01), cy, .2 + i * (h - .3) / 5), (.026, D - .18, .13 if i else .3), 'wood', skip='fk' + ('l' if k > 0 else 'r'))
        tint(c, .1)
    g.b((0, 0 if two else -.015, h / 2), (w - .1, .03, h), 'wood', skip='dulr' + ('' if two else 'k')); g.b((0, cy, y0 / 2), (w, D + .03, y0), 'wood', skip='d')
    if top: paint(*[q * 1.25 for q in c]); g.b((0, cy - (0 if two else .02), h + .03), (w + .12, D + .12, .09), 'wood', .03); g.b((0, cy, h - .05), (w + .04, D + .05, .09), 'wood', skip='ud')
    st = (h - y0 - .08) / n
    for i in range(n):
        z = y0 + i * st
        if i and i not in gone: tint(c, .06); g.b((0, cy, z), (w - .1, D - .02, .035), 'wood', skip='lr')
        for q, fill_ in (((g, fill),) if not two else ((g, fill), (g.sub((0, 0, 0), pi), fill if under is None else under))):
            if i not in gone and fill_: books(q, -w / 2 + .06, w / 2 - .06, -d + .05, z + .02, st - .05, fill_ - (.25 if R.random() < .25 else 0), min(.24, d - .1), (.08, .2) if z < 2.2 else (.12, .28), 1.7 < z and (h < 4 or z < 4.4))
    paint()
    if solid: g.solid((0, cy, h / 2), (w, D, h))
def spill(x, y, z, rx, ry, n, pile=0):
    """Books thrown on the floor, some fallen open."""
    for i in range(n):
        a = R.random() * 2 * pi; q = math.sqrt(R.random()); g = G(x + rx * q * math.cos(a), y + ry * q * math.sin(a), z + pile * (1 - q) * R.random(), R.random() * 6.3); w, d, t = R.uniform(.15, .24), R.uniform(.22, .32), R.uniform(.03, .07)
        if i % 4 == 0:
            paint(*R.choice(LEATHER)); g.b((0, 0, .008), (w * 2.1, d + .02, .012), 'leather', skip='d'); paint(1.05, .98, .82)
            for k in (-1, 1): g.b((k * w * .5, 0, .03), (w * .96, d, .03), 'bone', ry=k * .1, skip='d')
        else: paint(*R.choice(LEATHER)); tl = pile and R.uniform(-.5, .5) or 0; g.b((0, 0, t / 2 + .004 + abs(tl) * .1), (w, d, t), 'leather', ry=tl, skip='' if tl else 'd'); paint(.95, .88, .72); g.b((w * .02, 0, t / 2 + .004 + abs(tl) * .1), (w, d - .02, t * .7), 'bone', ry=tl, skip='dul')
    paint()
def papers(x, y, z, r, n):
    for i in range(n):
        a = R.random() * 6.28; q = r * math.sqrt(R.random()); tint((1.25, 1.18, 1.0), .2); g = G(x + math.cos(a) * q, y + math.sin(a) * q, z + .012 + .002 * (i % 4), R.random() * 6.3); w, d = R.uniform(.09, .14), R.uniform(.13, .19); e = R.uniform(0, .05)
        put([g.at(-w, -d, 0), g.at(w, -d, 0), g.at(w, d, e), g.at(-w, d, 0)], [(0, 1, 2, 3)], 'cloth')
    paint()

def rail(a, b, z, h=1.05, broken=(), solid=True, m='wood', posts=(1, 1)):
    """A timber railing between two points. broken: posts (by number) that have been smashed."""
    a, b = Vector((*a, z)), Vector((*b, z)); d = b - a; L = d.length; g = G(*a, math.atan2(d.y, d.x)); n = max(1, round(L / .5)); tint(WOOD, .06)
    for x in [q for q, on in zip((.05, L - .05), posts) if on]: g.b((x, 0, h / 2), (.13, .13, h + .12), m, .03); g.lathe((x, 0, h + .06), [(.085, 0), (.09, .03), (.05, .09)], m, 4, False, a0=pi / 4)
    g.b((L / 2, 0, h - .03), (L - .1, .1, .07), m, .02); g.b((L / 2, 0, .14), (L - .1, .07, .07), m, skip='lr')
    for i in range(1, n):
        if i in broken: g.b((i * L / n, 0, .3), (.045, .045, .28), m, jag=.02); continue
        g.b((i * L / n, 0, h / 2 + .05), (.045, .045, h - .24), m, skip='du')
    paint()
    if solid: g.solid((L / 2, 0, h / 2), (L, .12, h), 'bars')

# ================================================================ classroom
def classroom():
    zone('z0'); O_, E, N, S, D = WALLS['outer_w'], WALLS['wing_w'], WALLS['class_lib'], WALLS['well_w'], WALLS['well_door_w']; X = lambda y: 25.2 - y; Y = lambda y: y + 18
    # old lime plaster over the stone, dark panelling below
    paint(.95, .9, .82); face(O_, 'plaster', X(-4.3), 1.2, X(-13.6), 4.4); face(N, 'plaster', .02, 1.2, 10.18, 4.4); face(S, 'plaster', .05, 1.2, 6.78, 4.38); face(E, 'plaster', Y(-13.3), 1.2, Y(-4.3), 4.4); paint()
    panel(O_, X(-4.3), X(-17.4)); panel(N, .02, 10.18); panel(S, .02, 6.78); panel(E, Y(-13.3), Y(-4.3), .92); panel(D, .02, 3.8)
    # floor beams of the dormitory above, on stone corbels, and the place where it gave way
    g = O()
    for y in (-5.0, -6.7, -8.42, -11.38, -13.1):
        tint(WOOD, .08); g.b((-27.9, y, 4.28), (10.2, .26, .32), 'wood', .035); paint(1.1, 1.05, 1.)
        for x in (-32.86, -22.94): g.b((x, y, 4.0), (.3, .34, .26), 'trim', .06)
    paint(); hole_edge()
    # ---- the teacher's end
    tint(DARK, 0); g = G(-26.6, -13.35, 0, pi); g.b((0, -.78, .12), (4., 1.56, .24), 'wood', 0, skip='dk'); tint(WOOD, 0)
    for i in range(5): g.b((0, -.16 - .312 * i, .245), (4.08, .3, .03), 'wood', skip='d')
    g.b((0, -1.58, .12), (4.02, .05, .2), 'wood', skip='dk'); col((-26.6, -12.57, .13), (4.06, 1.6, .26), k='floor')
    h = g.sub((.1, 0, 2.15)); tint(WOOD, 0); w, t = 3.7, 1.5                                        # slate board, one corner of its frame dropped
    for k in (-1, 1): h.b((0, -.05, k * t / 2), (w + .16, .09, .11), 'wood', .02); h.b((k * w / 2, -.05, 0), (.11, .09, t), 'wood', skip='du')
    h.b((0, -.1, -t / 2 - .02), (w, .14, .03), 'wood'); paint(.3, .36, .35); h.b((0, -.03, 0), (w, .02, t), 'steel', skip='k'); paint(1.15, 1.15, 1.1); chalk(h)
    q = g.sub((.35, -.85, .26), .16); table(q, 1.7, .75, .8, DARK); tint(DARK, .05); q.b((0, .32, .42), (1.4, .04, .62), 'wood'); q.b((-.6, 0, .52), (.34, .6, .3), 'wood'); spill(-27.1, -12.55, 1.07, .3, .12, 3); candles(q, .62, .1, .81, 5, .9); papers(-26.8, -12.35, 1.06, .25, 3)
    chair(G(-25.55, -12.95, .5, 2.4, 1.45, .1))
    # ---- desks thrown up against the windows
    P = lambda x, y, z, rz, rx=0, ry=0, **k: desk(G(x, y, z, rz, rx, ry), solid=False, **k); U, F_, W_ = pi / 2, 1.59, -pi / 2
    P(-23.14, -9.8, 0, W_ + .03); P(-23.16, -8.5, .68, W_ - .05, 0, U); P(-23.1, -9.9, F_, W_ - .2, pi); P(-24.0, -9.55, .6, W_ + .16, U, 0); bench(G(-23.45, -9.0, 1.37, 1.15)); col((-23.75, -9.5, .85), (1.9, 1.9, 1.7))
    P(-23.62, -4.62, 0, .03); P(-23.14, -5.8, 0, W_); P(-23.62, -4.62, F_, .16, pi); P(-23.3, -5.35, 1.47, W_ - .2, 0, U); P(-24.5, -5.45, .6, W_ + .5, U, 0); bench(G(-23.8, -4.85, 1.63, .5, .1)); col((-23.9, -5.35, .85), (2.2, 2.1, 1.7)); col((-23.3, -5.2, 2.), (1., 1.7, .7))
    P(-23.72, -13.0, .69, 0, 0, U); col((-23.35, -13.0, .7), (.95, .75, 1.4))
    for a in (((-24.75, -8.75, 0), (-22.84, -9.9, 2.35)), ((-24.65, -10.2, 0), (-23.0, -8.75, 2.0)), ((-25.0, -5.9, 0), (-23.1, -4.35, 2.7)), ((-24.9, -4.7, 0), (-22.84, -6.1, 2.2)), ((-24.2, -12.7, 0), (-23.0, -13.3, 2.1))): strut(*a, .17, .045)
    # the pupils' name boards, some taken down for good
    plaques(G(-30.55, -4.3, 2.35), 1.35, 1.5)
    # two desks nobody had the time to move, still in their row, and one kicked over
    desk(G(-30.25, -4.95, 0, 0), bench=False); g = G(-30.25, -4.6, .8); spill(-30.4, -4.9, .82, .35, .1, 3)
    # ---- racks of wooden training swords
    rack(G(-25.55, -4.3, 0), 1.75); rack(G(-33, -15.2, 0, pi / 2), 2.6, 7, True)
    # practice mats, trodden to pieces
    for x, y, a, k in ((-27.1, -7.9, .04, 0), (-28.12, -7.95, .03, 0), (-27.15, -9.98, .02, 0), (-28.2, -10.05, .05, 1), (-26.0, -8.6, .22, 2), (-29.5, -7.2, -.5, 0), (-26.3, -10.9, 1.2, 2)): mat_(x, y, a, k)
    for x, y, a in ((-29.2, -11.7, .5), (-27.9, -9.0, 2.2), (-26.2, -6.7, 1.1), (-31.6, -12.6, .2)): sword(G(x, y, .06, a, pi / 2))
    # fallen boards under the hole, kept low
    for i in range(13): a = i * 2.4; q = .25 + 1.05 * math.sqrt(i / 13); plank(-30.4 + math.cos(a) * q, -9.9 + math.sin(a) * q * .9, .03 + .022 * (i % 3), R.uniform(.5, 1.5), R.uniform(.12, .2), R.uniform(-.7, .7) + (i % 2) * 1.2)
    papers(-26.6, -9.5, 0, 2.6, 16); papers(-30.8, -14.5, 0, 1.3, 7); grit(-30.3, -9.9, 1.5, 14, 0); grit(-24.4, -7.4, .8, 6, 0)
    # rolled mats and a striking post in the strip by the stair
    for i, (x, z) in enumerate(((-32.7, .17), (-32.36, .17), (-32.53, .46))): tint((.82, .7, .48), .1); G(x, -17.25, z).lathe((0, 0, 0), [(.165, 0), (.17, .95)], 'cloth', 9, True, rx=-pi / 2); paint(.4, .2, .16); G(x, -16.6, z).lathe((0, 0, 0), [(.176, 0), (.176, .05)], 'cloth', 9, True, False, rx=-pi / 2); paint()
    col((-32.53, -16.8, .32), (.7, .95, .64)); post(-30.4, -16.95); robes(G(-31.55, -17.4, 1.95, pi), 3)
    # hangings and light
    hanging(-26.1, -4.3, 3.95, .7, 1.6, 0, (.42, .13, .12)); hanging(-33, -10.55, 3.95, .8, 2.7, pi / 2, (.42, .13, .12), .3); hanging(-33, -15.2, 3.95, 1.5, 1.5, pi / 2, (.2, .24, .34), .6)
    lamp((-27.2, -7., 3.15), 4.15, power=1.5); lamp((-28.6, -11.38, 3.2), 4.15, power=1.1)
    lamp((-24.35, -13.0, 2.35), rz=pi, arm=.34, power=.9); lamp((-32.66, -13.72, 2.5), rz=pi / 2, arm=.34, power=1.); brazier(-32.35, -7.25, 0, .34, .66, 1.3)
def chalk(h):
    """What is left of the last lesson: a wing, its joints measured, half wiped away."""
    def line(p, w=.012):
        for a, b in zip(p, p[1:]): d = math.hypot(b[0] - a[0], b[1] - a[1]); h.b(((a[0] + b[0]) / 2, -.043, (a[1] + b[1]) / 2), (d + w * .6, .002, w), 'cloth', ry=-math.atan2(b[1] - a[1], b[0] - a[0]), skip='kudlr')
    J = [(-1.5, -.42), (-1.0, .1), (-.55, .52)]; line(J, .02); tips = [(.75, .42), (.9, .02), (.55, -.35), (-.05, -.5), (-.8, -.52)]
    for t in tips[:4]: line([J[2], ((J[2][0] + t[0]) / 2 + .06, (J[2][1] + t[1]) / 2 + .09), t])
    line(tips[:3], .008); line(tips[3:] + [J[0]], .008)
    for p in J: line([(p[0] + .06 * math.cos(a * pi / 4), p[1] + .06 * math.sin(a * pi / 4)) for a in range(9)], .008)
    for i, L in enumerate((.42, .5, .3, .46, .38)): line([(1.2, .5 - i * .12), (1.2 + L * .5, .505 - i * .12)], .016); line([(1.23 + L * .5, .5 - i * .12), (1.2 + L, .5 - i * .12)], .016)
    line([(1.12, -.35), (1.62, -.35)], .008); line([(1.15, -.5), (1.5, -.2)], .008); paint(.36, .41, .4)
    for x, z, a in ((.35, -.25, .3), (.5, -.12, .27), (.62, .02, .22), (.1, -.4, .35), (1.3, -.3, .5)): h.b((x, -.0445, z), (.75, .001, .1), 'cloth', ry=a, skip='kudlr')
    paint()
def plaques(g, w, h, nx=9, ny=4):
    paint(.5, .46, .44); g.b((0, -.02, 0), (w, .04, h), 'wood', skip='k'); g.b((0, -.05, h / 2), (w + .12, .1, .07), 'wood', skip='k')
    for j in range(ny):
        g.b((0, -.05, h / 2 - .06 - (j + .97) * (h - .1) / ny), (w, .04, .025), 'wood', skip='klrd')
        for i in range(nx):
            if noise.noise((i * .7, j * .9, 4)) > .16: continue
            tint((1.95, 1.85, 1.65), .1); g.b(((i + .5) * w / nx - w / 2, -.05, h / 2 - .06 - (j + .48) * (h - .1) / ny), (w / nx - .04, .02, (h - .1) / ny - .07), 'wood', skip='kdl', ry=R.uniform(-.03, .03) if i % 5 else .16)
        tint(DARK, 0)
    paint()
def mat_(x, y, a, k):
    g = G(x, y, 0, a); tint((.74, .66, .46), .14)
    if k == 1: g.soft([(1., .03), (.55, .03), (.3, .06), (.08, .09), (-.12, .05), (-.5, .03), (-.95, .03)], .98, .045, 'cloth')
    else:
        L = 2. if k == 0 else 1.25; g.b((0, 0, .022), (.98, L, .044), 'cloth', skip='d', jag=.006 if k == 0 else .05); paint(.2, .2, .24)
        for q in (-1, 1): g.b((q * .455, 0, .024), (.085, L + .004, .046), 'cloth', skip='d')
        if k == 2:
            tint((.8, .7, .46), .1)
            for i in range(7): g.b((R.uniform(-.4, .4), -L / 2 - .05, .02), (.012, R.uniform(.1, .3), .01), 'cloth', rz=R.uniform(-.6, .6), skip='d')
    paint()
def grit(x, y, r, n, z):
    for i in range(n): a = R.random() * 6.28; q = r * math.sqrt(R.random()); s = R.uniform(.03, .1); tint((1, 1, 1), .2); G(x + math.cos(a) * q, y + math.sin(a) * q, z + s * .25, a).b((0, 0, 0), (s * 1.4, s, s * .6), R.choice(('trim', 'plaster', 'wood')), jag=s * .15, skip='d')
    paint()
def rack(g, w, n=5, low=False):
    """A wall rack holding wooden swords level, some gone, one hanging by its tip."""
    tint(DARK, .05); H = 2.05
    for k in (-1, 1): g.b((k * (w / 2 - .2), -.07, H / 2 + .05), (.12, .1, H), 'wood', .02); g.b((k * (w / 2 - .2), -.2, .05), (.12, .4, .1), 'wood', .02)
    g.b((0, -.05, H + .1), (w + .05, .14, .12), 'wood', .03); g.b((0, -.03, .34), (w, .06, .3), 'wood')
    for i in range(n):
        z = .62 + i * (H - .72) / n
        for k in (-1, 1): tint(WOOD, .05); g.b((k * (w / 2 - .2), -.17, z), (.05, .16, .035), 'wood', skip='k'); g.b((k * (w / 2 - .2), -.245, z + .035), (.05, .025, .05), 'wood', skip='kd')
        if i == 2 and not low: sword(g.sub((-.3, -.2, z - .28), ry=.95)); continue
        if i == 4 and low: continue
        L = min(1.25, w * .62) if w < 2 else 1.9 if i % 2 else 1.25
        if L < w - .45: sword(g.sub((R.uniform(-.1, .1), -.17, z + .05), ry=0), max(L, w - .3))
        else: sword(g.sub((R.uniform(-.08, .08), -.17, z + .05), R.choice((0, pi))), max(L, w - .25))
    g.solid((0, -.15, 1.05), (w, .3, 2.1)); paint()
def post(x, y):
    g = G(x, y, 0, .2); tint(DARK, 0); g.b((0, 0, .85), (.2, .2, 1.7), 'wood', .04); g.b((0, 0, .07), (.8, .2, .14), 'wood', .03); g.b((0, 0, .07), (.2, .8, .14), 'wood', .03); tint(ROPE, 0)
    g.lathe((0, 0, .95), [(.13, 0), (.165, .03), (.15, .1), (.168, .17), (.15, .25), (.17, .33), (.152, .41), (.165, .5), (.13, .55)], 'cloth', 9); g.tube([(.15, 0, 1.0), (.2, -.05, .8), (.17, -.08, .55)], .012, 'cloth', 4); paint(); g.solid((0, 0, .85), (.4, .4, 1.7))
def hole_edge():
    """The torn edge of the dormitory floor, seen from both rooms: snapped boards and joists."""
    x0, y0, x1, y1 = -31.6, -11.2, -29, -8.6; y = y0 + .08
    while y < y1:
        for sg, x in ((1, x0), (-1, x1)):
            L = R.uniform(.06, .62) * (1 if R.random() < .75 else 1.6); a = R.choice((0, 0, 0, .12, .3, .75)) * R.random() if L > .3 else 0; tint(WOOD, .2); g = G(x - sg * .12, y, 4.77, 0 if sg > 0 else pi, 0, a); W2 = .15
            put([g.at(0, -W2 / 2, .02), g.at(0, W2 / 2, .02), g.at(L + .12, W2 / 2 * .7, .015), g.at(L + R.uniform(.12, .3), -W2 / 4, 0), g.at(0, -W2 / 2, -.03), g.at(0, W2 / 2, -.03), g.at(L + .1, W2 / 2 * .7, -.025), g.at(L + .16, -W2 / 4, -.02)], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 4, 7, 3), (3, 7, 6, 2), (2, 6, 5, 1)], 'wood')
        y += .165
    g = O(); tint(WOOD, .1)
    for x, L, a in ((-31.0, .9, .1), (-30.3, .5, 0), (-29.6, 1.15, .22)): G(x, y1 + .1, 4.55, -pi / 2, 0, a).b((L / 2 - .1, 0, 0), (L, .14, .2), 'wood', jag=.03); G(x, y0 - .1, 4.55, pi / 2, 0, 0).b((L * .3, 0, 0), (L * .5, .14, .2), 'wood', jag=.03)
    for a in ((-30.1, -9.0, 4.0, 1.4, .1, 1.1), (-31.2, -10.8, 4.15, 1.2, 1.3, 1.2)): plank(*a[:4], .16, a[4], a[5])
    paint()

# ================================================================ library
def library():
    zone('z1'); O_, E, N, S = WALLS['outer_w'], WALLS['wing_w'], WALLS['lib_rope'], WALLS['class_lib']; X = lambda y: 25.2 - y; Y = lambda y: y + 18; g = O()
    # posts and beams that carry the gallery
    def post_(x, y, br=(1, 1)):
        tint(DARK, .06); g.b((x, y, 2.2), (.22, .22, 4.4), 'wood', .04); g.b((x, y, .12), (.34, .34, .24), 'trim', skip='d'); g.b((x, y, 4.36), (.34, .34, .12), 'wood', skip='u'); col((x, y, 2.2), (.24, .24, 4.4))
        for k in br: g.b((x, y + k * .42, 4.02), (.12, 1.1, .13), 'wood', rx=k * .72)
    for y in (4.05, 7.15, 10.4): post_(-30.42, y, (1, -1) if 5 < y < 9 else (1,) if y < 5 else (-1,))
    for y in (-3.4, 3.1, 6.9, 10.4): post_(-25.38, y, (1, -1) if 0 < y < 9 else (1,) if y < 5 else (-1,))
    tint(DARK, 0); g.b((-30.4, 8.3, 4.52), (.2, 8.8, .24), 'wood', .03); g.b((-25.4, 4.5, 4.52), (.2, 16.4, .24), 'wood', .03); g.b((-27.9, 10.4, 4.52), (5., .2, .24), 'wood', .03); tint(WOOD, 0)
    g.b((-30.19, 7.05, 4.68), (.05, 6.3, .3), 'wood'); g.b((-25.61, 3.25, 4.68), (.05, 13.9, .3), 'wood'); g.b((-27.9, 10.19, 4.68), (4.6, .05, .3), 'wood')
    # the stair strings (its hand rail is in shell.py)
    a = math.atan2(4.8, 5.4); L = math.hypot(4.8, 5.4); tint(DARK, 0)
    for x in (-32.94, -31.42): G(x, 1.2, 2.3, 0, a).b((0, 0, 0), (.09, L + .1, .32), 'wood', .02)
    # railings with gaps to drop through, one stretch crushed by the falling stack
    zz = 4.8
    rail((-31.35, 3.95), (-30.25, 3.95), zz); rail((-30.25, 6.25), (-30.25, 8.3), zz); 
    rail((-30.25, 10.15), (-25.55, 10.15), zz, broken=(4,), posts=(1, 0)); rail((-25.55, 8.75), (-25.55, 10.15), zz); rail((-25.55, 6.2), (-25.55, 7.15), zz); rail((-25.55, 2.85), (-25.55, 4.2), zz, broken=(1,)); rail((-25.55, -3.68), (-25.55, -.85), zz, broken=(5,))
    # ---- the two great stacks in the well: one stands, one has gone over against the gallery
    case(G(-28., 8.35, 0, pi / 2), 2.8, 5.9, .32, 8, .8, two=True); stack_lean()
    chandelier(G(-28., 8.3, 6.1, .5, .16, .2))
    bridge(5.2)
    # ---- cases round the walls below
    C = lambda x, y, rz, w, h, n=5, z=0, **k: case(G(x, y, z, rz), w, h, n=n, **k)
    C(-24.75, -3.7, pi, 2.9, 3.6, 6); C(-31.4, -3.7, pi, 2.6, 2.7, 5, gone=(3,)); C(-22.8, 2.75, -pi / 2, 1.3, 2.7, 5); C(-22.8, 7.25, -pi / 2, 1.3, 2.7, 5); C(-24.55, 12.7, 0, 3.1, 3.6, 6); C(-33, 4.65, pi / 2, 1.05, 3.4, 6); C(-33, 11.95, pi / 2, 1.3, 3.4, 6)
    # and above
    C(-24.4, 12.7, 0, 3., 2.9, 4, zz, fill=.65); C(-31.6, 12.7, 0, 2.6, 2.9, 4, zz, fill=.6); C(-33, 8.2, pi / 2, 2.5, 2.6, 4, zz, gone=(2,), fill=.55); C(-22.8, 7.1, -pi / 2, 2., 2.7, 4, zz, fill=.6); C(-22.8, 2.9, -pi / 2, 2., 2.7, 4, zz, fill=.7); C(-28., 12.7, 0, 2.4, 2.2, 3, zz, fill=.6)
    # reading table and chained books
    table(G(-23.65, -1.75, 0, pi / 2 + .05), 2.1, 1.0, .8, DARK); spill(-23.6, -1.7, .81, .3, .75, 6); candles(G(-23.35, -2.35, .81), 0, 0, 0, 4, 1.1); chair(G(-24.55, -2.6, 0, 1.2)); chair(G(-24.6, -.95, .24, 2.6, -1.5))
    col((-24.55, -2.6, .5), (.45, .45, 1.))
    lectern(G(-24.0, 11.4, 0, .06)); trunk(G(-32.6, 6.15, 0, pi / 2), .9, .5)
    # under the foot of the stair, a wall of books and boxes
    crate(G(-32.2, -.35, 0, .1), .9, .7, .5, solid=False); crate(G(-32.3, .75, 0, -.1), .8, .7, .9, solid=False); spill(-32.1, .1, .5, .5, .5, 10, .3); col((-32.2, .8, .55), (1.5, .8, 1.1))
    # books everywhere
    spill(-26.6, 1.0, 0, .9, 1.7, 12); spill(-28.7, 1.5, 0, .4, 1.5, 5); spill(-28.1, 6.4, 0, 1., .5, 6); spill(-29.4, 9.5, 0, .6, 1.1, 5); spill(-29.6, -2.6, 0, .6, .5, 3); spill(-26., 11.6, 0, .6, .5, 6); spill(-24.7, 5.4, zz, .6, 1.3, 6); spill(-31.8, 10.9, zz, .8, .8, 6); spill(-24., -.8, zz, .7, 1.2, 6)
    papers(-28., 2.4, 0, 3.2, 20); papers(-28, 11, 0, 1.8, 8); papers(-24.2, 6, zz, 1.4, 8); papers(-31.6, 7, zz, 1.3, 6)
    runner(-28., -3.2, 2.3, 1.5); runner(-24.2, 7.5, 9.8, 1.3, zz)
    # ladders
    ladder(G(-28.46, 8.0, 0, pi / 2, .04), 5.6); ladder(G(-24.55, 11.6, zz, .1, -.3), 3.); 
    hanging(-29.95, -3.7, 9.1, 1.1, 3.4, pi, (.36, .12, .11)); hanging(-26.3, -3.7, 9.1, 1.1, 3.0, pi, (.36, .12, .11)); hanging(-25.5, 12.7, 11.2, 1.3, 3.2, 0, (.36, .12, .11), .3); hanging(-30.3, 12.7, 11.2, 1.3, 3.3, 0, (.36, .12, .11), .4); dig(-28.4, 4.5, 0)
    # light
    lamp((-30.15, -3.32, 2.75), rz=pi, arm=.36, power=1.1); lamp((-29.5, 10.8, 3.2), 4.5, power=1.3); lamp((-24.6, 5.0, 3.2), 4.5, power=1.3); lamp((-31.0, 5.4, 3.3), 4.5, power=1.); lamp((-29.4, -.5, 6.2), 9.2, power=1.9); lamp((-24.2, 4.0, 7.3), 9.2, power=1.4); lamp((-31.4, 8.5, 7.2), 9.2, power=1.3); candles(G(-23.05, 11.0, zz + .0), 0, 0, 0, 4, .8)
def dig(x, y, z): paint(.6, .66, .74); burrow(x, y, z); paint()
def stack_lean():
    """A double stack two floors high that has toppled onto the edge of the gallery."""
    H = 5.75; a = .4; g = G(-27.8, 1., 0, 0, 0, a); q = g.sub((0, 0, .02), pi / 2); case(q, 3.3, H, .3, 8, .2, two=True, solid=False, gone=(3, 6), under=.62)
    for i in range(5):
        z0, z1 = i * 1.05, (i + 1) * 1.05; xa, xb = z0 * math.tan(a), z1 * math.tan(a); col((-27.8 + (xa + xb) / 2, 1., (z0 + z1) / 2), (xb - xa + .55, 3.3, z1 - z0))
    for x, y, L, rz, ry in ((-25.4, -.75, 1.1, .3, .5), (-25.35, 2.75, .9, -.4, .7), (-24.7, 1.0, 1.3, 1.4, 0)): plank(x, y, 4.95, L, .1, rz, ry)
def bridge(y):
    """A wall case that fell flat across the well. Its back makes a floor between the two sides of the gallery."""
    x0, x1 = -30.75, -25.05; L = x1 - x0; g = G((x0 + x1) / 2, y, 4.8, .0); tint(DARK, 0); w = 1.9; t = .25
    for k in (-1, 1): g.b((0, k * (w / 2 - .03), t / 2), (L, .06, t), 'wood', .015); g.b((k * (L / 2 - .03), 0, t / 2), (.06, w, t), 'wood')
    for i in range(1, 9): g.b((-L / 2 + i * L / 9, 0, t / 2), (.04, w - .1, t - .04), 'wood', skip='fk')
    n = 8
    for i in range(n): tint(WOOD, .16); g.b((R.uniform(-.03, .03) if i not in (2, 5) else -.3, -w / 2 + (i + .5) * w / n, t - .012), (L if i not in (2, 5) else L - .6, w / n - .015, .03), 'wood')
    paint(); col((g.M.translation.x, y, 4.8 + t / 2), (L, w, t), k='floor')
    for x, yy, s in ((-29.2, y - .5, 1), (-27.2, y + .4, -1)):                                           # a shelf still hanging out of it, books long gone
        plank(x, yy, 4.6, .9, .24, .4 * s, .6)
def chandelier(g, r=1.25):
    """The great iron wheel, come down on top of the stack with its chain."""
    paint(*IRON); n = 12
    for q, z, h in ((r, 0, .1), (r * .55, .18, .07)): c = [(q * math.cos(2 * pi * i / n), q * math.sin(2 * pi * i / n)) for i in range(n)]; [g.b(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), (math.hypot(b[0] - a[0], b[1] - a[1]) + .02, .035, h), 'iron', rz=math.atan2(b[1] - a[1], b[0] - a[0]), skip='lr') for a, b in zip(c, c[1:] + c[:1])]
    for i in range(7):
        a = i * 2 * pi / 7; ca, sa = math.cos(a), math.sin(a); g.tube([(0, 0, .02), (ca * r * .5, sa * r * .5, -.05), (ca * r, sa * r, 0)], .022, 'iron', 4, False); g.tube([(ca * r, sa * r, .02), (ca * r * .5, sa * r * .5, .4), (0, 0, .95)], .014, 'iron', 4, False)
        g.lathe((ca * r, sa * r, .05), [(.03, 0), (.085, .05), ], 'iron', 6, False); paint(.85, .8, .66)
        if i % 3 != 1: g.lathe((ca * r, sa * r, .11), [(.03, 0), (.027, R.uniform(.06, .16))], 'bone', 5)
        paint(*IRON)
    g.lathe((0, 0, -.12), [(.03, 0), (.1, .08), (.07, .2), (.04, .9), (.07, 1.0), (.02, 1.08)], 'iron', 7)
    p = g.at(0, 0, 1.); q = [(p.x, p.y, p.z), (p.x + .3, p.y - .1, p.z - .3), (p.x + .75, p.y - .3, p.z - .8), (p.x + .8, p.y - .5, p.z - 1.8), (p.x + .78, p.y - .55, p.z - 2.7)]; O().tube([Vector(a).lerp(Vector(b), t) for a, b in zip(q, q[1:]) for t in (0, .33, .67)], [.02 + .012 * (i % 2) for i in range(12)], 'iron', 4, False)
    O().tube([(-28, 8.5, 9.3 - i * .13) for i in range(9)], [.02 + .012 * (i % 2) for i in range(9)], 'iron', 4, False); paint(); g.solid((0, 0, .1), (r * 1.7, r * 1.7, .5))
def lectern(g, w=2.1):
    """A reading desk with its books on chains."""
    tint(WOOD, .05); g.b((0, 0, 1.08), (w, .55, .045), 'wood', .015, rx=.42); g.b((0, -.27, .98), (w, .04, .08), 'wood')
    for k in (-1, 1): g.b((k * (w / 2 - .1), 0, .52), (.08, .42, 1.04), 'wood', skip='du'); g.b((k * (w / 2 - .1), 0, .05), (.12, .66, .1), 'wood', .03)
    g.b((0, 0, .3), (w - .2, .3, .04), 'wood', skip='lr'); paint(*IRON); g.tube([(-w / 2, .27, 1.34), (w / 2, .27, 1.34)], .014, 'iron', 5)
    for i, x in enumerate((-.7, 0, .68)):
        q = g.sub((x, -.02, 1.115), rx=.42); paint(*LEATHER[(1, 4, 3)[i]])
        if i == 1:
            q.b((0, 0, .005), (.56, .38, .012), 'leather', skip='d'); paint(1.05, .98, .82)
            for k in (-1, 1): q.b((k * .135, 0, .03), (.26, .35, .035), 'bone', ry=k * .07, skip='d')
        else: q.b((0, 0, .04), (.3, .38, .08), 'leather', skip='d')
        chain(g, (x + .12, .1, 1.2), (x + .3, .26, 1.33), .06, 6, .009); chain(g, (x - .1, -.2, 1.02), (x + .1, .0, .34), .02, 8, .008)
    g.solid((0, 0, .6), (w, .6, 1.2)); paint()
def runner(x, y0, y1, w, z=0, t=(.38, .13, .11)):
    """A worn carpet, thin enough to walk on, its ends frayed."""
    sd = R.random() * 40; g = G(x, y0, z); L = y1 - y0
    for t_, q, dz in ((t, w, .012), ([c * .5 for c in t], .1, .016)):
        paint(*t_)
        for o in ((0,) if q == w else (-1, 1)): g.sheet(lambda u, v: ((u - .5) * q + o * (w / 2 - .14) + .06 * math.sin(v * L * .9 + sd), v * L + (noise.noise((u * 6 + sd, v, 0)) * .35 if v in (0, 1) else 0), dz + max(0, noise.noise((u * 1.5, v * L * .8, sd))) * .045), 6 if q == w else 1, max(4, round(L / .5)), 'cloth', False)
    paint()

# ================================================================ dormitory
def dormitory():
    zone('z2'); Z = 4.8; O_, E, N, S = WALLS['outer_w'], WALLS['wing_w'], WALLS['class_lib'], WALLS['gable_w']; X = lambda y: 25.2 - y; Y = lambda y: y + 18; g = O()
    paint(.9, .87, .82); face(O_, 'plaster', X(-4.3), Z + 1.1, X(-17.4), 9.3); face(E, 'plaster', Y(-17.4), Z + 1.1, Y(-4.3), 9.15); paint(); panel(O_, X(-4.3), X(-17.4), 1.15, Z); panel(E, Y(-17.4), Y(-4.3), 1.0, Z, miss=.1); panel(N, .02, 10.18, 1.15, Z); panel(S, .5, 10.7, 1.15, Z)
    B_ = lambda x, y, rz, **k: bed(G(x, y, Z, rz), **k)
    B_(-32.95, -5.1, pi / 2, mat=2); bed(G(-32.95, -5.1, Z + 1.12, pi / 2), mat=1, solid=False); col((-31.95, -5.1, Z + 1.3), (2.05, 1., 1.6)); B_(-32.95, -6.85, pi / 2 + .05, mat=2); B_(-32.95, -12.35, pi / 2, mat=1); B_(-32.95, -14.0, pi / 2, mat=1); bed(G(-32.95, -14.0, Z + 1.12, pi / 2), mat=2, solid=False); col((-31.95, -14., Z + 1.3), (2.05, 1., 1.6))
    B_(-22.85, -13.45, -pi / 2, mat=2); B_(-22.85, -11.9, -pi / 2 + .04, mat=1); B_(-22.85, -7.35, -pi / 2 - .05, mat=1)
    # dragged towards the door and stood on end beside it
    bed(G(-26.35, -4.62, Z + .02, .12, -1.40), mat=0, solid=False); col((-26.35, -4.62, Z + 1.), (1., .7, 2.)); bed(G(-28.6, -4.95, Z, pi / 2 + .12), mat=3)
    G(-27.35, -4.3, Z).soft([(-.62, .06), (-.42, .5), (-.24, 1.1), (-.17, 1.7), (-.2, 1.95)], .88, .14, 'cloth'); col((-27.35, -4.6, Z + .9), (.9, .6, 1.8)); strut((-26.9, -5.3, Z), (-25.95, -4.35, Z + 2.1)); strut((-27.2, -5.35, Z), (-27.9, -4.35, Z + 1.7))
    # robes on their pegs, torn sheets strung between the beds
    robes(G(-33, -9.9, Z + 1.9, pi / 2), 4); robes(G(-22.8, -13.6, Z + 1.9, -pi / 2), 3); robes(G(-31.2, -4.3, Z + 1.9), 3)
    curtain((-32.98, -5.98, Z + 2.3), (-30.9, -5.98, Z + 2.25)); curtain((-32.98, -13.2, Z + 2.3), (-31.0, -13.2, Z + 2.2)); curtain((-22.82, -12.65, Z + 2.3), (-24.75, -12.65, Z + 2.2))
    # one went down with the floor and hangs in the hole
    bed(G(-31.05, -11.75, Z + .35, pi, .98), mat=0, solid=False); bed_sheet(-31.05, -10.4)
    # trunks
    for x, y, a, o in ((-30.6, -5.1, pi / 2, 0), (-30.55, -12.4, pi / 2 + .1, 1), (-25.2, -11.95, -pi / 2, 0), (-25.3, -13.6, -pi / 2 + .2, 1), (-25.1, -7.4, -pi / 2 - .3, 0)): trunk(G(x, y, Z, a), open_=o)
    trunk(G(-30.62, -5.1, Z + .53, pi / 2 + .2), .8, .42, .32, solid=False); trunk(G(-28.9, -16.95, Z, pi), 1., .5); trunk(G(-27.7, -16.9, Z, pi + .1), .9, .5, open_=True); locker(G(-30.45, -17.4, Z, pi), 3)
    stove(-27.4, -12.9, Z)
    # under the broken window and along the eaves the snow has blown in
    snowbank(-27.6, -16.7, Z, 3.6, 1.3, .3, 0); snowbank(-32.75, -9.3, Z, .6, 3.2, .2, 0); snowbank(-32.7, -15.3, Z, .55, 1.2, .16, 0); snowbank(-23.0, -9.6, Z, .4, 1.6, .1, 0); snowbank(-23.1, -15.4, Z, .5, 1.3, .16, 0)
    # blankets, boots, boards
    throw(G(-32.95, -12.35, Z, pi / 2), -1, (.3, .15, .13)); throw(G(-22.85, -7.35, Z, -pi / 2 - .05), 1, (.22, .25, .32)); throw(G(-22.85, -11.9, Z, -pi / 2 + .04), 1, (.3, .28, .25))
    for a in ((-28.3, -8.3, 1.2, .5), (-28.1, -10.9, 1.6, 1.2), (-26.9, -10.1, .8, 2.6), (-30.2, -7.9, 1.1, .1), (-25.8, -15.0, 1.3, 2.)): plank(a[0], a[1], Z + .025, a[2], .17, a[3])
    grit(-28.2, -9.8, 1.2, 14, Z); papers(-27.0, -7.5, Z, 1.8, 7)
    hanging(-29.35, -17.4, 11.2, .8, 4.0, pi, (.24, .26, .32), .5); hanging(-26.15, -17.4, 11.2, .8, 4.6, pi, (.24, .26, .32), .3); hanging(-29.6, -4.3, 9.2, 1.4, 2.2, 0, (.4, .13, .12)); hanging(-22.8, -5.3, 8.9, .8, 2.0, -pi / 2, (.24, .26, .32))
    lamp((-27.4, -7., 7.6), 9.2, power=1.6); lamp((-25.9, -11., 7.7), 9.2, power=1.1); lamp((-25.6, -4.66, 7.35), rz=0, arm=.36, power=1.); lamp((-30.2, -15., 7.5), 9.2, power=1.1); candles(G(-25.1, -7.4, Z + .53), 0, 0, 0, 4, .6, .1)
def bed(g, mat=1, solid=True, pillow=True):
    """An iron bedstead, head at the wall. mat 0 bare, 1 a mattress, 2 a mattress folded back, 3 slipped half off."""
    paint(*IRON); I = 'iron'; w = .46
    for y, h in ((-.03, 1.12), (-1.98, .82)):
        g.tube([(-w, y, 0), (-w, y, h - .12), (-w + .1, y, h), (w - .1, y, h), (w, y, h - .12), (w, y, 0)], .021, I, 4, False); g.b((0, y, .36), (w * 2, .03, .04), I); g.b((0, y, h - .2), (w * 2, .022, .022), I, skip='lr')
        for i in range(4): g.b((-w + (i + 1) * w * .4, y, (h + .16) / 2), (.016, .016, h - .52), I, skip='du')
    for k in (-1, 1): g.b((k * w, -1., .34), (.03, 1.94, .06), I, skip='fk')
    for i in range(5 if mat in (0, 2, 3) else 0): g.b((0, -.3 - i * .36, .35), (w * 2, .045, .012), I, skip='lr')
    paint(.62, .57, .47) if mat % 2 else paint(.5, .5, .47); z = .43
    if mat == 1: g.soft([(-.1, z), (-.7, z), (-1.35, z - .03), (-1.9, z)], .88, .15, 'cloth')
    if mat == 1 and pillow: paint(.8, .77, .7); g.soft([(-.12, z + .12), (-.28, z + .14), (-.42, z + .11)], .62, .12, 'cloth')
    if mat == 2: g.soft([(-1.9, z), (-1.4, z), (-1.1, z + .01), (-.88, z + .1), (-.84, z + .26), (-1.0, z + .36), (-1.45, z + .3)], .88, .13, 'cloth')
    if mat == 3: g.sub((.42, -.1, .12), ry=.62).soft([(0, .13), (-.6, .15), (-1.2, .1), (-1.7, .12)], .85, .14, 'cloth')
    paint()
    if solid: g.solid((0, -1., .3), (1., 2.05, .6)); g.solid((0, -.03, .55), (1., .1, 1.1))
def robes(g, n):
    tint(DARK, 0); w = n * .42; g.b((0, -.03, .06), (w + .1, .05, .13), 'wood', skip='k')
    for i in range(n):
        x = (i + .5) * .42 - w / 2; g.b((x, -.09, .06), (.03, .12, .03), 'wood', skip='kd'); q = (i * 7 + n) % 5
        if q == 3: continue
        paint(*((.2, .2, .24), (.28, .24, .22), (.17, .19, .22), 0, (.3, .14, .13))[q]); L = R.uniform(1.0, 1.25); sd = R.random() * 9
        def f(u, v): a = (u - .5) * pi; k = 1 - v; wd = .06 + .13 * min(1, k * 5) + .05 * k; return (x + math.sin(a) * wd, -.03 - math.cos(a) * (.05 + .07 * min(1, k * 4) + .025 * math.sin(u * 17 + sd) * k), .07 - L * k - .06 * math.sin(u * 5 + sd) * (k > .9))
        g.sheet(f, 6, 4, 'cloth', False)
    paint()
def curtain(a, b):
    """A torn sheet on a cord with a post at its free end."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; g = G(*a, math.atan2(d.y, d.x)); sd = R.random() * 30; fl = b.z - 4.8; tint(DARK, 0); g.b((L, 0, -fl / 2 + (b.z - a.z)), (.07, .07, fl), 'wood'); g.b((L, 0, b.z - a.z - fl + .03), (.4, .3, .06), 'wood'); tint(ROPE, 0); g.tube([(0, 0, 0), (L / 2, 0, -.07), (L, 0, b.z - a.z)], .012, 'cloth', 3); paint(.56, .54, .5)
    x0, x1 = R.uniform(.05, .3), L - R.uniform(.1, .5); H = [1.55 * (1 - .75 * max(0, noise.noise((i * .5 + sd, 0, 0)) + .1)) for i in range(9)]
    g.sheet(lambda u, v: (x0 + (x1 - x0) * u, .055 * math.sin(u * 19 + sd) * (.4 + .6 * (1 - v)), -.05 - .06 * math.sin(u * pi) - H[round(u * 8)] * (1 - v)), 8, 3, 'cloth'); paint()
def bed_sheet(x, y):
    paint(.6, .57, .5); G(x, y, 4.2).sheet(lambda u, v: ((u - .5) * .8 + .04 * math.sin(v * 7), -.1 * math.sin(u * 9 + 1) * (1 - v) + (v - .5) * .35, -1.1 + 1.3 * v - .25 * abs(math.sin(u * 5)) * (1 - v)), 6, 5, 'cloth'); paint()
def locker(g, n):
    """A row of narrow timber lockers, one door hanging open, one gone."""
    w, h, d = .52, 1.95, .5; W = n * w; tint(DARK, .05); g.b((0, -d - .0 + .0, .06), (W, .04, .12), 'wood')
    for i in range(n + 1): g.b((-W / 2 + i * w, -d / 2, h / 2), (.035, d, h), 'wood', skip='du')
    g.b((0, -.01, h / 2), (W, .02, h), 'wood', skip='k'); g.b((0, -d / 2, h + .02), (W + .08, d + .08, .07), 'wood', .02); g.b((0, -d / 2, .1), (W, d, .04), 'wood')
    for i in range(n):
        x = -W / 2 + i * w
        if i == 1: q = g.sub((x + .02, -d, 0), -1.9)
        elif i == n - 1: g.b((x + w / 2, -d / 2, 1.5), (w, d - .04, .03), 'wood', skip='lr'); blanket_roll(g, x + w / 2, -d / 2, 1.6); continue
        else: q = g.sub((x + .02, -d, 0))
        tint(WOOD, .1); q.b((w / 2 - .02, -.02, h / 2 + .05), (w - .05, .03, h - .16), 'wood')
        for z in (.35, h - .3): q.b((w / 2 - .02, -.04, z), (w - .08, .02, .09), 'wood')
        paint(*IRON); q.b((w - .1, -.045, 1.), (.03, .03, .14), 'iron')
    paint(); g.solid((0, -d / 2, h / 2), (W, d, h))
def blanket_roll(g, x, y, z): paint(.42, .4, .36); g.lathe((x - .2, y, z), [(.09, 0), (.1, .02), (.1, .38), (.09, .4)], 'cloth', 8, True, True, ry=pi / 2); paint()
def throw(g, k, c):
    """A blanket dragged off a bed, trailing on the floor on one side (k -1 left, 1 right)."""
    sd = R.random() * 50; paint(*c); P = ((-.38, .53), (-.05, .545), (.3, .54), (.47, .5), (.52, .3), (.58, .1), (.72, .02), (.95, .012))
    def f(u, v):
        if k < 0: u = 1 - u
        i = round(u * 7); x, z = P[i]; w = math.sin(v * 13 + i * .5 + sd); e = 1 if i < 7 else 1 + .35 * noise.noise((v * 3, sd, 0))
        return (k * (x * e + (.035 * w if i > 3 else 0)), -.75 - 1.05 * (1 - v) * (1 + .12 * (i - 3) / 4) + .1 * noise.noise((u * 3, sd, 0)), z + (.02 * w if i < 3 else .025 * abs(w) if i > 5 else 0))
    g.sheet(f, 7, 7, 'cloth', False); paint()
def stove(x, y, z):
    g = G(x, y, z, .2); paint(*IRON); I = 'iron'
    paint(.9, .88, .85); g.b((0, 0, .04), (1.25, 1.25, .08), 'trim', .03); paint(*IRON)
    for k in range(4): a = k * pi / 2 + pi / 4; g.b((math.cos(a) * .24, math.sin(a) * .24, .18), (.06, .06, .24), I, rz=a)
    g.lathe((0, 0, .28), [(.2, 0), (.3, .05), (.31, .1), (.27, .14), (.33, .34), (.34, .5), (.28, .68), (.32, .71), (.32, .76), (.22, .82), (.1, .84)], I, 12, False); g.b((0, -.32, .56), (.26, .05, .26), I, .02); g.b((0, -.29, .33), (.3, .14, .03), I); g.b((.15, -.355, .56), (.03, .03, .12), 'steel')
    H = 14.2 - z; tint(IRON, 0); g.lathe((0, .0, 1.1), [(.095, 0), (.095, 1.35)], 'rust', 8, True, False); g.lathe((0, 0, 1.55), [(.11, 0), (.11, .06)], I, 8, False, False)
    for q in (2.4, 5.4, 7.6): g.lathe((0, 0, q), [(.112, 0), (.112, .07)], I, 8, False, False)
    g.lathe((.0, .0, 2.47), [(.095, 0), (.095, H - 2.47)], 'rust', 8, True, False); paint(); g.solid((0, 0, .6), (.72, .72, 1.2)); col((x, y, z + 2), (.24, .24, 2))
    for i in range(5): plank(x + .75 + R.uniform(-.1, .1), y + .35 + R.uniform(-.2, .2), z + .05 + i * .035, .5, .09, R.uniform(-.4, .6), 0, 0, .06)

# ================================================================ rope room and foot of the tower
BRONZE = (.52, .4, .25)
def ropes():
    zone('z3'); O_, E, N, S = WALLS['outer_w'], WALLS['wing_w'], WALLS['gable_n'], WALLS['lib_rope']; g = O(); X = lambda y: 25.2 - y
    panel(O_, X(24.5), X(13.4), 1.3, st=2.2); panel(N, .85, 10.95, 1.3, st=2.2); panel(S, .02, 10.18, 1.3, back=False, st=2.2); course(O_, X(24.5), X(13.4), 5.0); course(N, .85, 10.95, 4.9); course(S, .02, 10.18, 5.0, False)
    pilaster(O_, X(20.5), 0, 9.2); pilaster(O_, X(16), 0, 9.2); pilaster(E, 16. + 18, 0, 9.2); pilaster(N, 1.4, 0, 9.4); pilaster(N, 8.6, 0, 9.4); dig(-30.3, 21.5, 0); dig(-17.5, 18.6, 0)
    bx, by = -27.6, 19.9
    spare_bell(bx, by)
    # the hoist: fall blocks on the roof truss, rope back to the windlass by the west wall
    windlass(G(-32.1, 16.4, 0, pi / 2))
    block(-27.6, 20.5, 8.85); block(-31.2, 16.05, 8.95); paint(); g = O(); rp = lambda p, r=.028, n=5: (paint(*ROPE), O().tube(p, r, 'cloth', n), paint())
    for k in (-.07, .07): rp([(bx + k, by, 4.15), (bx + k * .7, by, 3.2)]); rp([(bx + k, 20.5, 8.75), (bx + k, by + .3, 5.0)])
    rp([(bx, 20.5, 8.9), (-29.4, 18.3, 8.75), (-31.2, 16.05, 8.95)]); rp([(-31.2, 16.05, 8.9), (-31.75, 16.3, 4.8), (-32.0, 16.4, 1.15)])
    gantry(bx, by)
    # loose bell ropes let down from the dark over the north side
    for x, y, z in ((-31.9, 23.7, 2.5), (-31.2, 23.95, 2.9)): rope_hang(x, y, z, 12.6)
    # stores along the east wall
    crate(G(-23.35, 14.6, 0, .05), 1., .8, .8); crate(G(-23.45, 14.65, .82, .3), .75, .6, .5, solid=False); crate(G(-23.4, 15.75, 0, -.08), .95, .95, .62); barrel(G(-23.2, 16.85, 0)); barrel(G(-23.75, 17.15, 0, 1))
    crate(G(-24.35, 13.75, 0, .5), .6, .5, .45); coil(G(-23.4, 15.75, .64), .24); coil(G(-24.9, 15.2, 0), .33, 3); coil(G(-30.6, 14.2, 0), .4, 3, .034)
    shelf_store(G(-23.55, 24.6, 0), 1.4); barrel(G(-24.75, 24.2, 0)); barrel(G(-25.25, 23.85, .29, .5, 0, pi / 2)); trunk(G(-29.0, 24.3, 0, .05), 1.1, .5, .5)
    # timber and a spare bell wheel against the west wall
    for i in range(6): plank(-32.55 + .04 * i, 14.0 + i * .17, 1.95, 4.0, .2, R.uniform(-.05, .05), 1.42 + R.uniform(-.03, .03), 0, .09, DARK)
    col((-32.7, 14.45, 1.9), (.55, 1.2, 3.8)); pegs(G(-33, 22.6, 0, pi / 2)); pegs(G(-22.8, 14.75, .55, -pi / 2))
    crate(G(-32.4, 18.4, 0, pi / 2 + .1), .9, .7, .6); crate(G(-32.45, 18.35, .62, 1.3), .6, .5, .42, solid=False); lampbox = G(-32.4, 18.35, 1.05)
    papers(-26, 16.5, 0, 1.6, 5); grit(-29.8, 18.2, 1.4, 8, 0); grit(-24.8, 22.4, 1.2, 6, 0)
    for a in ((-25.5, 22.8, 1.6, .2), (-30.9, 19.6, 1.1, 1.1), (-25.2, 17.9, .9, 2.)): plank(a[0], a[1], .03, a[2], .18, a[3])
    # ---- foot of the bell tower
    zone('z3'); tower_foot()
    lamp((-26.0, 16., 3.3), 9.2, power=1.6); lamp((-29.6, 20.5, 3.6), 9.2, power=1.4); lamp((-30.2, 13.96, 2.6), rz=pi, arm=.34, power=1.); lamp((-23.2, 18.55, 2.6), rz=-pi / 2, arm=.36, power=1.1); candles(lampbox, 0, 0, 0, 4, .6, .1); brazier(-24.1, 22.9, 0, .36, .7, 1.4)
    hanging(-31.1, 24.6, 8.6, 1.1, 3.6, 0, (.2, .24, .33)); hanging(-24.9, 24.6, 8.6, 1.1, 2.9, 0, (.2, .24, .33))
def spare_bell(x, y, s=1.32):
    g = G(x, y, 0); tint(DARK, .05)
    for k in (-1, 1): g.b((0, k * .85, .16), (3.1, .34, .32), 'wood', .05); g.b((k * .85, 0, .45), (.32, 2.7, .28), 'wood', .05)
    paint(*IRON)
    for a in (-1, 1):
        for b in (-1, 1): g.b((a * .85, b * .85, .605), (.12, .42, .025), 'iron'); g.b((a * 1.42, b * .85, .16), (.06, .37, .35), 'iron')
    q = g.sub((0, 0, .6), .3, .05); paint(*BRONZE); P = [(1.0, 0), (1.09, .03), (1.1, .09), (1.02, .22), (.93, .36), (.82, .6), (.74, .86), (.68, 1.15), (.645, 1.4), (.6, 1.55), (.47, 1.68), (.25, 1.76)]; q.lathe((0, 0, 0), [(r * s, h * s) for r, h in P], 'steel', 20); paint(*[c * 1.25 for c in BRONZE])
    for z, r in ((.27, .99), (.36, .945), (.98, .722), (1.42, .65)): q.lathe((0, 0, z * s), [(r * s - .01, 0), (r * s + .02, .02), (r * s - .02, .055)], 'steel', 20, False, False)
    paint(*BRONZE)
    for k in range(3): q.sub((0, 0, 1.74 * s), k * pi / 3).tube([(-.2, 0, 0), (-.23, 0, .14), (-.1, 0, .27), (.1, 0, .27), (.23, 0, .14), (.2, 0, 0)], .045, 'steel', 5)
    paint(); g.solid((0, 0, 1.5), (2.5, 2.5, 3.0)); g.solid((0, 0, .3), (3.1, 2.1, .6))
def gantry(x, y, h=4.75):
    """Shear legs over the bell: two trestles and a head beam."""
    a = 1.52
    for k in (-1, 1):
        for s_ in (-1, 1): strut((x + k * a, y + s_ * 1.32, 0), (x + k * a, y + s_ * .16, h), .2, .2, DARK, 0)
        g = G(x + k * a, y, 0); tint(WOOD, 0); g.b((k * .13, 0, 2.6), (.07, 1.75, .18), 'wood'); g.b((0, 0, .08), (.3, 3., .16), 'wood', .03); paint(*IRON); g.b((0, 0, h - .1), (.26, .62, .1), 'iron'); col((x + k * a, y, 2.3), (.26, 2.7, 4.6)); strut((x + k * (a + .02), y, h - 1.), (x + k * .6, y, h + .02), .13, .13, DARK, 0)
    tint(DARK, 0); G(x, y, h + .12).b((0, 0, 0), (3.9, .3, .34), 'wood', .04); paint(*IRON); G(x, y, h + .12).b((0, 0, 0), (.3, .34, .38), 'iron'); paint(); block(x, y, h - .42)
def block(x, y, z):
    g = G(x, y, z); tint(DARK, 0)
    for k in (-1, 1): g.b((k * .1, 0, -.1), (.04, .2, .42), 'wood', .015)
    paint(*IRON); g.lathe((-.07, 0, -.12), [(.13, 0), (.1, .04), (.1, .1), (.13, .14)], 'iron', 8, False, True, ry=pi / 2); g.b((0, 0, .22), (.05, .05, .28), 'iron'); paint()
def rope_hang(x, y, z, top, sally=True, c=ROPE):
    """A bell rope with its thick woollen grip, looped up at the end."""
    sw = R.uniform(-.08, .08); g = O(); tint(c, .08); g.tube([(x, y, top), (x + sw * .4, y, (top + z) / 2), (x + sw, y, z)], .024, 'cloth', 4)
    if sally: paint(.45, .15, .13); g.lathe((x + sw, y, z - 1.0), [(.025, 0), (.05, .07), (.046, .5), (.052, .93), (.024, 1.02)], 'cloth', 6)
    tint(c, .08); zz = z - 1.; g.tube([(x + sw, y, zz), (x + sw + .03, y, max(.2, zz - .5)), (x + sw + .1, y - .06, max(.1, zz - .72)), (x + sw + .17, y - .03, max(.25, zz - .5)), (x + sw + .05, y, zz + .02)], .022, 'cloth', 4); paint()
def windlass(g):
    """The winch that lifted the bells: a rope drum between two trestles, turned by bars."""
    tint(DARK, .06)
    for k in (-1, 1):
        for s_ in (-1, 1): g.b((k * .8, s_ * .34, .62), (.12, .13, 1.35), 'wood', .025, rx=s_ * .42)
        g.b((k * .8, 0, .1), (.14, 1.5, .16), 'wood', .03); g.b((k * .8, 0, 1.2), (.16, .4, .26), 'wood', .04)
    g.b((0, .55, .1), (1.7, .13, .14), 'wood', .02); tint(WOOD, 0); g.lathe((-1.02, 0, 1.12), [(.1, 0), (.1, .3), (.16, .3), (.16, 1.74), (.1, 1.74), (.1, 2.04)], 'wood', 10, True, True, ry=pi / 2); tint(ROPE, 0)
    p = [(.165, .42)]
    for i in range(8): p += [(.215, .45 + i * .098), (.18, .5 + i * .098)]
    g.lathe((-1.02, 0, 1.12), p + [(.165, 1.25)], 'cloth', 9, True, False, ry=pi / 2); paint(*IRON)
    for k in (-1, 1):
        g.lathe((k * .55 - .02, 0, 1.12), [(.27, 0), (.27, .04)], 'iron', 12, False, True, ry=pi / 2)
        for a in range(4): t = a * pi / 2 + .4; g.b((k * 1.08, math.cos(t) * .36, 1.12 + math.sin(t) * .36), (.05, .72, .05), 'wood', rx=t)
    paint(); g.solid((0, 0, .7), (2.2, 1.2, 1.4))
def shelf_store(g, w):
    tint(WOOD, .05)
    for k in (-1, 1):
        for y in (-.05, -.5): g.b((k * w / 2, y, 1.05), (.07, .07, 2.1), 'wood')
    for z in (.3, .95, 1.6): g.b((0, -.28, z), (w + .05, .5, .04), 'wood')
    tint(WOOD, .1); g.sub((-.3, -.28, .32), .1).b((0, 0, .17), (.55, .4, .34), 'wood'); coil(g.sub((.32, -.28, .97)), .19, 2); barrel(g.sub((-.35, -.28, .97)), .16, .4, False); tint(WOOD, .1); g.sub((.2, -.28, 1.62), -.2).b((0, 0, .14), (.5, .35, .28), 'wood'); g.solid((0, -.28, 1.05), (w, .55, 2.1))
def pegs(g):
    """Coils of rope on a wall rail."""
    tint(DARK, 0); g.b((0, -.04, 1.95), (2.4, .07, .2), 'wood', .02)
    for i, x in enumerate((-.9, -.3, .3, .9)):
        tint(WOOD, 0); g.b((x, -.14, 1.97), (.04, .2, .04), 'wood', rx=-.2)
        if i == 2: continue
        tint(ROPE, .15); n = 1; h = R.uniform(.34, .52); g.tube([(x + math.sin(t) * .115 * (1 + .1 * math.sin(k)), -.13 - .012 * (k % 7), 1.97 - h + math.cos(t) * h) for k in range(n * 9 + 1) for t in (k * 2 * pi / 9,)], .03, 'cloth', 4)
    paint()
def wheel(g, r):
    """A bell wheel: grooved rim, crossed spokes."""
    n = 16; tint(WOOD, .04); c = [(r * math.cos(2 * pi * i / n), r * math.sin(2 * pi * i / n)) for i in range(n)]
    for i, (a, b) in enumerate(zip(c, c[1:] + c[:1])):
        if i != 5: g.b(((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), (math.hypot(b[0] - a[0], b[1] - a[1]) + .02, .14, .1), 'wood', ry=-math.atan2(b[1] - a[1], b[0] - a[0]))
    for a in (0, pi / 2): 
        for k in (-.3, .3): g.b((k * r * math.cos(a), .0, k * r * math.sin(a)), (.09, .06, 1.86 * r), 'wood', ry=a)
    paint()
def tower_foot():
    # beams under the ceiling, a frame that guides the ropes, the ropes drawn up out of the way
    g = O()
    for y in (18.2, 20.5, 22.8): tint(DARK, .05); g.b((-17.5, y, 5.88), (7.2, .28, .32), 'wood', .04); paint(); [g.b((x, y, 5.6), (.3, .34, .28), 'trim', .06) for x in (-20.96, -14.04)]
    for k in 'senw': course(WALLS['tower_' + k], .92, 8.08, 4.75)
    y = 23.45; tint(WOOD, 0); g.b((-18.3, y, 3.0), (3.6, .26, .16), 'wood', .03)
    for x in (-20.0, -16.6): g.b((x, y + .32, 1.55), (.16, .16, 3.1), 'wood', .03); g.b((x, y + .28, 2.6), (.1, .1, .8), 'wood', rx=.5)
    for i in range(5):
        x = -19.55 + i * .62; rope_hang(x, y, R.uniform(2.2, 2.75) if i != 3 else 1.75, 6.1); paint(*IRON); g.lathe((x, y, 3.08), [(.07, 0), (.07, .04)], 'iron', 6, False); tint(DARK, 0); g.b((x, y, 6.02), (.34, .34, .07), 'wood')
    coil(G(-17.7, 23.2, 0), .3, 3, .024)
    wheel(G(-20.62, 17.72, .98, pi / 2, .22), .8 + .12); col((-20.75, 17.75, .95), (.6, 1.7, 1.9))
    crate(G(-14.5, 17.55, 0, .08), .95, .9, .75); crate(G(-15.4, 17.3, 0, -.3), .65, .55, .5); coil(G(-15.4, 17.3, .53), .2, 2); barrel(G(-14.35, 23.65, 0)); trunk(G(-20.7, 23.0, 0, pi / 2), .9, .5)
    candles(G(-20.7, 23.0, .53), 0, 0, 0, 5, .7, .12)
    grit(-18.6, 19.6, 1.2, 6, 0); plank(-19.6, 18.3, .03, 1.3, .18, .8); 
    lamp((-18.2, 20.5, 3.7), 5.75, power=1.5); lamp((-14.26, 19.0, 2.5), rz=-pi / 2, arm=.34, power=1.)

# ================================================================ tower room over the yard
def tower_room():
    zone('z4'); Z = 6.4; g = O()
    for x in (-20.0, -17.5, -15.0): tint(DARK, .05); g.b((x, 20.5, 10.93), (.28, 7.2, .3), 'wood', .04)
    for x in (-20.95, -14.05):
        for y in (17.05, 23.95): g.b((x, y, 8.6), (.3, .3, 4.4), 'wood', .04); g.b((x, y, Z + .14), (.42, .42, .28), 'trim', .05); s_ = 1 if y < 20 else -1; strut((x, y, 9.2), (x, y + s_ * 1.45, 10.75), .16, .16, DARK, 0); k = 1 if x < -17 else -1; strut((x, y, 9.4), (x + k * 1.2, y, 10.75), .16, .16, DARK, 0)
        tint(DARK, .05); g.b((x, 20.5, 10.7), (.24, 7., .2), 'wood', .03)
    pikes(G(-21.1, 18.45, Z + 1.55, pi / 2)); hanging(-13.9, 23.1, 10.4, 1.1, 2.6, -pi / 2, (.42, .13, .12), .4)
    # the bell ropes pass through on their way down, in front of the north window
    for i in range(5):
        x = -19.55 + i * .62; tint(ROPE, .08); g.tube([(x, 23.45, 11.1), (x, 23.45, 6.35)], .024, 'cloth', 5); tint(WOOD, .06)
        for k in (-1, 1): g.b((x + k * .13, 23.45, Z + .05), (.06, .32, .1), 'wood'); g.b((x, 23.45 + k * .13, Z + .05), (.2, .06, .1), 'wood', skip='lr'); g.b((x + k * .13, 23.45, 10.8), (.06, .32, .1), 'wood')
    tint(WOOD, 0); [g.b((x, 23.45, Z + .45), (.09, .09, .9), 'wood', .02) for x in (-20.0, -16.6)]
    g.b((-18.3, 23.12, Z + .9), (3.5, .08, .1), 'wood', .02); [g.b((x, 23.12, Z + .45), (.09, .09, .9), 'wood', .02) for x in (-20.0, -16.6)]; col((-18.3, 23.5, Z + .5), (3.6, .9, 1.))
    clockwork(G(-21.1, 20.3, Z, pi / 2))
    ladder(G(-20.55, 22.3, Z, pi / 2, -.12), 4.7); col((-20.8, 22.3, Z + 1.2), (.5, .5, 2.4)); tint(DARK, 0); g.b((-20.4, 22.3, 11.0), (1., .9, .08), 'wood')
    # the lookout's things: shot and powder, a cot, a chart table
    crate(G(-20.4, 17.5, Z, .06), 1., .7, .55); crate(G(-20.45, 17.45, Z + .57, -.1), .8, .6, .45, solid=False); crate(G(-14.6, 17.45, Z, -.1), .9, .7, .5); barrel(G(-14.35, 18.3, Z), .27, .72); trunk(G(-20.6, 18.6, Z, pi / 2), .85, .5)
    sacks(-15.5, 17.15, Z); table(G(-14.45, 23.5, Z, .02), .95, .8, .8); papers(-14.45, 23.5, Z + .8, .2, 4); candles(G(-14.2, 23.7, Z + .8), 0, 0, 0, 3, .7, .07); stool(-15.35, 23.55, Z)
    papers(-16, 21.5, Z, 1.2, 4); grit(-17.8, 17.5, 1.4, 12, Z); snowbank(-17.5, 17.2, Z, 3.0, .7, .16, 0)
    lamp((-18.6, 20.5, 9.1), 10.8, power=1.2); lamp((-14.26, 19.3, 8.7), rz=-pi / 2, arm=.34, power=.7); lamp((-20.76, 21.45, 8.6), rz=pi / 2, arm=.34, power=.9)
def pikes(g):
    """Long iron-headed spears on wall pegs, for whatever climbs the tower."""
    for k in (-.85, .85):
        tint(DARK, 0); g.b((k, -.03, .35), (.12, .05, 1.0), 'wood', skip='k')
        for i in range(3): g.b((k, -.12, i * .32), (.05, .18, .05), 'wood', skip='k')
    for i in range(3):
        if i == 1: continue
        z = .05 + i * .32; tint(WOOD, .1); g.tube([(-1.25, -.14, z), (1.05, -.14, z)], .021, 'wood', 5); paint(); g.lathe((1.05, -.14, z), [(.03, 0), (.034, .12), (.055, .17), (.028, .36), (.002, .5)], 'steel', 4, False, False, ry=pi / 2)
    paint()
def stool(x, y, z):
    g = G(x, y, z, .3); tint(WOOD, .1); g.lathe((0, 0, .44), [(.19, 0), (.2, .02), (.19, .05)], 'wood', 8, False)
    for k in range(3): a = k * 2.1; g.b((math.cos(a) * .15, math.sin(a) * .15, .22), (.04, .04, .46), 'wood', rz=a, ry=-.18)
    paint()
def sacks(x, y, z):
    for i, (a, b, c) in enumerate(((0, 0, 0), (.06, .42, 0), (.03, .2, .2))): tint((.62, .55, .42), .1); G(x + a, y + b, z + c + .1, pi / 2 + R.uniform(-.2, .2)).soft([(-.32, 0), (-.2, .02), (0, .03), (.2, .02), (.32, 0)], .36, .2, 'cloth')
    paint(); col((x, y + .2, z + .2), (.75, .85, .42))
def gear(g, x, z, r, n, y, t=.05):
    p = []
    for i in range(n):
        a = 2 * pi * i / n; p += [(x + r * q * math.cos(a + d * 2 * pi / n), z + r * q * math.sin(a + d * 2 * pi / n)) for d, q in ((0, .9), (.22, 1.), (.5, 1.), (.72, .9))]
    m = len(p); o = [(x + r * .72 * math.cos(2 * pi * i / m), z + r * .72 * math.sin(2 * pi * i / m)) for i in range(m)]; V = [g.at(q[0], y, q[1]) for q in p + o] + [g.at(q[0], y + t, q[1]) for q in p]; put(V, [f for i in range(m) for k in ((i + 1) % m,) for f in ((i, k, m + k, m + i), (k, i, 2 * m + i, 2 * m + k))], 'iron')
    for k in range(2): g.b((x, y + t / 2, z), (r * 1.5, t * .6, .05), 'iron', ry=k * pi / 2 + .3, skip='lrk')
    g.lathe((x, y - .04, z), [(.05, 0), (.05, .16)], 'steel', 6, False, True, rx=-pi / 2)
def clockwork(g):
    """The movement that once drove the tower's clock and struck the bell: an iron bed with its trains stopped."""
    paint(*IRON); I = 'iron'; w = 1.9
    for k in (-1, 1):
        for y in (-.12, -.8): g.b((k * w / 2, y, .95), (.09, .07, 1.9), I); g.lathe((k * w / 2, y, 1.9), [(.06, 0), (.07, .05), (0, .16)], I, 6, False, False)
        g.b((k * w / 2, -.46, .55), (.07, .7, .07), I, skip='fk'); g.b((k * w / 2, -.46, 1.7), (.07, .7, .07), I, skip='fk')
    for y in (-.12, -.8):
        for z in (.55, 1.7): g.b((0, y, z), (w, .06, .09), I, skip='lr')
    g.b((-.3, -.8, 1.12), (.06, .05, 1.15), I, skip='du'); g.b((.42, -.8, 1.12), (.06, .05, 1.15), I, skip='du')
    paint(1.5, 1.25, .95); gear(g, -.3, 1.05, .42, 15, -.74); gear(g, .28, 1.28, .27, 11, -.70); gear(g, .62, .98, .2, 8, -.66); paint(*IRON)
    for x, L in ((-.62, .9),): tint(WOOD, 0); g.lathe((x, -.62, .82), [(.15, 0), (.15, .42)], 'wood', 9, True, True, rx=-pi / 2)
    tint(DARK, 0); g.b((0, -.46, .06), (w + .3, 1.0, .14), 'wood', .03); paint(*IRON); g.tube([(-.62, -.35, .67), (-.62, -.35, .2)], .012, 'cloth', 4); g.tube([(.95, -.45, 1.75), (1.15, -.4, 3.2), (1.2, -.35, 4.6)], .014, I, 4); paint(); g.solid((0, -.46, 1.), (w + .2, .95, 2.))

def build():
    for f in (classroom, library, dormitory, ropes, tower_room): f(); flush(); paint()
