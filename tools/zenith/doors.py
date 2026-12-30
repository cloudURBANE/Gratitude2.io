"""Every door of Zenith City, in the order of DOORS in shared/zenith.js. A pair of doors is two leaves of w each, meeting in the middle: the game hangs each on its own hinge."""
from kit import *
from mathutils import noise
def frame(i, x, z, axis, f):
    """Chunk door i. Its frame: x along the leaves, y up, z out of the face, in the middle of the doorway. (x, z) are the game's."""
    zone(f'door{i}'); return Matrix.Translation((x, -z, f)) @ Matrix.Rotation(0 if axis == 'x' else pi / 2, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X')
def bx(F, c, s, m, bev=.006): o = box((0, 0, 0), s, m, bev=bev, snow=0); o.data.transform(F @ Matrix.Translation(c)); return o
def pair(F, w, h, m='metal', tint=(.5, .55, .6), glass=0, bar=True):
    """Two steel leaves with push bars. glass: height of the glass in the upper part."""
    for s in (-1, 1):
        paint(*tint); c = s * w / 2; g = glass
        if g:
            for k in (-1, 1): bx(F, (c + k * (w / 2 - .055), h / 2, 0), (.11, h - .02, .045), m)
            bx(F, (c, .15, 0), (w, .28, .045), m); bx(F, (c, h - .07, 0), (w, .12, .045), m); bx(F, (c, 1.02, 0), (w - .1, .1, .045), m); paint(); bx(F, (c, h / 2 + .06, 0), (w - .2, h - .4, .012), 'glassdark', 0)
        else:
            bx(F, (c, h / 2, 0), (w, h - .02, .05), m)
            for k in (-1, 1): bx(F, (c, h * .5, k * .027), (w - .3, h - .34, .006), m, .003)
            paint(.6, .6, .62)
            for k in (-1, 1): bx(F, (c, .16, k * .031), (w - .06, .26, .004), 'steel', 0)
        paint(.52,.5,.46)
        for height in (.24,h/2,h-.24):
            bx(F,(s*(w-.025),height,0),(.04,.115,.085),'steel')
        paint(.8, .8, .82)
        for k in (-1, 1):
            if bar: bx(F, (c, 1.0, k * .075), (w - .22, .045, .03), 'steel', .01); [bx(F, (c + q * (w / 2 - .16), 1.0, k * .05), (.05, .07, .05), 'steel') for q in (-1, 1)]
            else: bx(F, (c - s * (w / 2 - .1), 1.05, k * .06), (.025, .26, .03), 'steel', .008)
    paint()
def build():
    B = (.42, .47, .54); pair(frame(0, -7, -3, 'z', 0), 1.3, 2.3, tint=(.62, .52, .40), glass=1); pair(frame(1, 9, -3, 'z', 0), 1.3, 2.3, tint=(.62, .52, .40), glass=1); pair(frame(2, 1, -8.35, 'x', 0), 1.3, 2.68, tint=(.3, .31, .33), glass=1)
    for i, x in ((3, -20.6), (4, 20.6)): pair(frame(i, x, 1, 'x', 0), 1., 2.28, tint=B)
    pair(frame(5, 2, 3, 'z', LOW), 1.3, 2.38, tint=(.55, .3, .2)); pair(frame(8, -3, -5.4, 'z', LOW), 1.1, 2.28, tint=(.45, .42, .3)); pair(frame(9, -14, 9.2, 'x', DEEP), 1.3, 2.38, 'rust', (1, 1, 1), bar=False)
    F = frame(6, 12, 8.35, 'x', LOW)                                            # the roll-up door: slats, and a heavy rail at the foot
    paint(.62, .64, .66)
    for s in (-1, 1):
        for k in range(20): bx(F, (s * .955, .075 + k * .15, 0), (1.912, .152, .05), 'metal', .02)
        paint(.9, .75, .1); bx(F, (s * .955, .05, 0), (1.9, .1, .09), 'metal'); paint(.62, .64, .66)
    F = frame(7, 33, 1, 'x', hill(-1))                                          # chain-link gate of a road block
    for s in (-1, 1):
        paint(.7, .7, .72); c = s * .8
        for k in (-1, 1): bx(F, (c + k * .76, 1.2, 0), (.05, 2.3, .05), 'metal', .015); bx(F, (c, 1.2 + k * 1.12, 0), (1.55, .05, .05), 'metal', .015)
        for k in range(15): bx(F, (c - .7 + k * .1, 1.2, 0), (.009, 2.2, .009), 'metal', 0)
        for k in range(22): bx(F, (c, .15 + k * .1, 0), (1.5, .009, .009), 'metal', 0)
        paint(.95, .95, .95); bx(F, (c, 1.35, .035), (1.1, .5, .01), 'metal', 0); paint(.85, .1, .08); bx(F, (c, 1.35, .042), (1.02, .09, .006), 'metal', 0)
    pair(frame(10, 20, 21.6, 'z', LOW), 1.1, 2.18, 'wood', (.8, .8, .8), bar=False); pair(frame(11, 20.6, 1.2, 'x', HIGH), 1., 2.18, tint=B)
    for i, z in ((13, 0), (14, HIGH)):                                          # elevator doors: brushed steel, they slide aside
        F = frame(i, -1.5, 1.2, 'x', z)
        for s in (-1, 1):
            paint(1.45, 1.45, 1.5); bx(F, (s * .452, 1.12, 0), (.9, 2.23, .04), 'steel', .004)
            for k in (-1, 1):      # a kick plate and the rubber where the leaves meet
                paint(.8, .8, .82); bx(F, (s * .452, .13, k * .022), (.88, .22, .004), 'metal', 0); paint(.16, .16, .17); bx(F, (s * .005, 1.12, k * .022), (.01, 2.2, .006), 'metal', 0)
    F = frame(15, 22.15, -4.5, 'z', TOP); paint(.95, .55, .12)                    # the gate in the parapet: a chain across
    for s in (-1, 1): bx(F, (s * .6, .95, 0), (1.18, .05, .05), 'metal', .012); bx(F, (s * .6, .5, 0), (1.18, .05, .05), 'metal', .012); bx(F, (s * 1.14, .5, 0), (.06, 1., .06), 'metal', .012)
    paint()

# ---------- marks people left on walls, doors and floors. Used by the files that furnish the rooms ----------
def _mesh(Vs, Fs, m, tint, M):
    was = NOW[1]; paint(*tint); me = bpy.data.meshes.new('k'); me.from_pydata(Vs, [], Fs); me.update(); add(me, m, M, 0); paint(*was)
def handprint(M, s=1., drag=0., tint=(.2, .08, .06), left=False):
    """A hand pressed flat on the x, z plane of M (seen from -y), fingers up. drag: how far it slid down before it let go, in metres."""
    k = -1 if left else 1; V = []; F = []
    def poly(p): n = len(V); V.extend((k * x * s, 0, z * s) for x, z in p); F.append(tuple(range(n, n + len(p)))[::k])
    poly([(-.038, -.045), (.030, -.048), (.045, -.005), (.040, .040), (-.040, .042), (-.048, .0)])
    for x, L, a, w in ((-.030, .072, -.16, .0085), (-.008, .086, -.04, .0092), (.015, .082, .07, .009), (.036, .064, .22, .008)):
        c, q = math.cos(a), math.sin(a); z = .048; poly([(x - w, z), (x + w, z), (x + q * L + w * .8, z + c * L), (x + q * L - w * .8, z + c * L)])
    poly([(.040, -.03), (.075, .0), (.092, .034), (.078, .042), (.058, .016), (.042, .008)])
    if drag:
        for i, x in enumerate((-.030, -.008, .015, .036)): n = drag / s * (1 - .16 * abs(i - 1.5)); poly([(x - .0016, -.052 - n), (x + .0016, -.052 - n), (x + .007, -.052), (x - .007, -.052)])
    _mesh(V, F, 'drywall', tint, M)
def trail(pts, w=.34, y=.0185, tint=(.2, .085, .062)):
    """Someone dragged along the floor through the points (game x, z): a smear that thins out, with two lines where the fingers caught."""
    P = []
    for a, b in zip(pts, pts[1:]): n = max(2, int(math.dist(a, b) / .25)); P += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    P.append(pts[-1]); N = len(P)
    # One smear with a soft outline: dark and dried in the middle, a browner film round it, and at the end only the streaks the cloth left.
    def path(u):
        k = u * (N - 1); i = min(N - 2, int(k)); q = k - i; p0, p1, p2, p3 = (P[min(N - 1, max(0, i + j))] for j in (-1, 0, 1, 2))
        f = lambda j: .5 * (2 * p1[j] + (p2[j] - p0[j]) * q + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * q * q + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * q ** 3)
        return f(0), f(1)
    seed = R.random() * 50
    def band(u0, u1, off, half, t, h, n=48):
        V = []; F = []
        for i in range(n + 1):
            v = i / n; u = u0 + (u1 - u0) * v; x, z = path(u); ax, az = path(max(0, u - .01)); bx_, bz = path(min(1, u + .01)); dx, dz = bx_ - ax, bz - az; L = math.hypot(dx, dz) or 1; nx, nz = -dz / L, dx / L
            o = off + .045 * math.sin(u * 9 + seed); ends = min(1, v * 7, (1 - v) * 5) ** .6
            for s_ in (-1, 1): q = o + s_ * half(u) * ends * (1 + .5 * noise.noise((u * 22 + seed, s_ * 3.1, off * 7))) ; V.append((x + nx * q, -(z + nz * q), h))
            if i: k = i * 2; F.append((k - 2, k - 1, k + 1, k))
        for j, f in enumerate(F):      # face up whichever way the path runs
            a, b, c = (Vector(V[f[i]]) for i in (0, 1, 2))
            if (b - a).cross(c - a).z < 0: F[j] = f[::-1]
        _mesh(V, F, 'drywall', t, Matrix())
    brown = tuple(v * 1.0 for v in tint); dark = tuple(v * .55 for v in tint)
    band(0, .66, 0, lambda u: w * .36 * (1 - .55 * u), brown, y)
    band(.03, .5, -w * .03, lambda u: w * .19 * (1 - .7 * u), dark, y + .009)
    for off, u0, u1, hw in ((-.08, .5, .9, .034), (.07, .58, .84, .022), (.0, .68, 1., .014)): band(u0, u1, off * w / .36, lambda u: hw * (1.3 - u * .6), brown, y + .0045, 30)
    for i in range(14):      # a few drops, close by
        u = R.random() * .5; x, z = path(u); q = R.choice((-1, 1)) * w * R.uniform(.55, .95); r = R.uniform(.008, .024); x += q * .7; z += q * .5
        _mesh([(x + math.cos(t) * r, -(z + math.sin(t) * r), y) for t in [j * pi / 4 for j in range(8)]], [tuple(range(7, -1, -1))], 'drywall', brown, Matrix())
def wallm(x, y, z, face, roll=0.):
    """A frame for a mark on a wall: (x, y, z) game metres, y up. face: which way the wall looks, 0 south, pi/2 east, pi north, -pi/2 west."""
    return Matrix.Translation((x, -z, y)) @ Matrix.Rotation(face, 4, 'Z') @ Matrix.Rotation(roll, 4, 'Y')
def gouges(M, L=.5, n=4, a=-.25, tint=(.16, .12, .1)):
    """Torn by nails: n cuts, each thin at both ends."""
    V = []; F = []
    for i in range(n):
        x = i * .055; l = L * R.uniform(.7, 1.1); dx = math.sin(a) * l; k = len(V); V += [(x, 0, 0), (x + dx * .5 - .008, 0, -l * .5), (x + dx, 0, -l), (x + dx * .5 + .008, 0, -l * .5)]; F.append((k, k + 1, k + 2, k + 3))
    _mesh(V, F, 'drywall', tint, M)
