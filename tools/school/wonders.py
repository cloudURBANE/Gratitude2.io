"""The one thing each room is remembered by: the old wyrm hung over the great hall, the young one over the lesson, the founders' colossi
in the chapel, the orrery in the library, the frozen breath through the refectory wall, the great bow on the overlook, the floors'
inlaid stone and the lamps of the covered bridge. Built after the rooms, with the same frames (G, from rooms_west)."""
from kit import *
from rooms_west import G, put, flush, lamp
BONE, OLD, BLACK = (.7, .62, .5), (.42, .35, .27), (.05, .045, .04)
V3 = lambda *p: Vector(p)

def spline(P, t):
    """A smooth line through the points P, t from 0 to 1."""
    n = len(P) - 1; i = min(int(t * n), n - 1); u = t * n - i; a, b, c, d = V3(*P[max(i - 1, 0)]), V3(*P[i]), V3(*P[i + 1]), V3(*P[min(i + 2, n)])
    return (b * 2 + (c - a) * u + (a * 2 - b * 5 + c * 4 - d) * u * u + (b * 3 - a - c * 3 + d) * u * u * u) * .5
def curve(g, P, r0, r1, m='bone', n=7, segs=10, knob=0):
    """A tapered bone or horn along P, thick at r0, r1 at its end. knob swells both ends."""
    pts = [spline(P, i / segs) for i in range(segs + 1)]; rr = [r0 + (r1 - r0) * (i / segs) for i in range(segs + 1)]
    if knob: rr = [r * (1 + knob * max(0, 1 - min(i, segs - i) / (segs * .16))) for i, r in enumerate(rr)]
    g.tube(pts, rr, m, n, True, True)

# ---------- the dragon ----------
def skull(g, s=1.):
    """A great dragon's skull about 2.6 s long, snout along +x, the base of the neck at the frame's middle."""
    paint(*BONE)
    # the upper skull: x, half width, top, bottom
    sec = [(.0, .30, .30, -.12), (.18, .46, .46, -.16), (.42, .52, .48, -.20), (.66, .44, .36, -.20), (.92, .32, .24, -.17), (1.24, .24, .20, -.15), (1.56, .19, .17, -.14), (1.86, .17, .21, -.12), (2.06, .14, .17, -.11), (2.18, .07, .06, -.09)]
    n = 12; V = []
    for x, w, t, b in sec:
        for i in range(n):
            a = i * 2 * pi / n; c, sn = math.cos(a), math.sin(a)
            V.append(g.at(x * s, math.copysign(abs(c)**.8, c) * w * s, (math.copysign(abs(sn)**.7, sn) * (t if sn > 0 else -b) ) * s))
    F = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(sec) - 1) for i in range(n)]
    put(V, F + [tuple(range(n))[::-1], tuple(range((len(sec) - 1) * n, len(sec) * n))], 'bone', True)
    # the crest and the two ridges down the snout
    curve(g, [(.2 * s, 0, .45 * s), (.6 * s, 0, .42 * s), (1.1 * s, 0, .25 * s), (1.85 * s, 0, .24 * s)], .05 * s, .018 * s)
    for k in (-1, 1):
        # deep eye socket under a heavy brow, a second hollow in front of it, the nostril
        paint(*BLACK)
        for c, r, ax in (((.55, k * .455, .08), (.17, .105), .12), ((.98, k * .287, .02), (.13, .07), .1), ((1.9, k * .15, .09), (.085, .045), .28)):
            cx, cy, cz = c; rim = [g.at((cx + math.cos(a) * r[0]) * s, (cy + k * .022 - k * math.cos(a) * r[0] * ax) * s, (cz + math.sin(a) * r[1]) * s) for a in (i * 2 * pi / 10 for i in range(10))]
            put(rim, [tuple(range(10))[::-k]], 'iron')
        paint(*BONE)
        curve(g, [(.22 * s, k * .46 * s, .2 * s), (.44 * s, k * .53 * s, .3 * s), (.72 * s, k * .47 * s, .22 * s), (.95 * s, k * .3 * s, .13 * s)], .07 * s, .025 * s)
        curve(g, [(.28 * s, k * .45 * s, -.08 * s), (.6 * s, k * .48 * s, -.09 * s), (1.0 * s, k * .29 * s, -.09 * s)], .055 * s, .035 * s)
        # the horns: two great ones swept back and up, two lesser under them, small ones along the cheek
        paint(*OLD)
        curve(g, [(.32 * s, k * .30 * s, .36 * s), (-.25 * s, k * .46 * s, .68 * s), (-.92 * s, k * .60 * s, .78 * s), (-1.5 * s, k * .52 * s, .66 * s), (-1.9 * s, k * .40 * s, .78 * s)], .115 * s, .012 * s, n=8, segs=14)
        curve(g, [(.22 * s, k * .46 * s, .14 * s), (-.25 * s, k * .68 * s, .2 * s), (-.72 * s, k * .78 * s, .08 * s), (-1.05 * s, k * .72 * s, .14 * s)], .075 * s, .008 * s)
        for i, (x, l) in enumerate(((.30, .46), (.44, .32), (.6, .2))):
            curve(g, [(x * s, k * .46 * s, -.13 * s), ((x - l * .6) * s, k * (.55 + l * .15) * s, -.2 * s), ((x - l) * s, k * (.54 + l * .2) * s, -.17 * s)], .04 * s, .004 * s, n=5, segs=5)
        paint(*BONE)
    # teeth of the upper jaw, the two fangs longest
    for k in (-1, 1):
        x = .62
        while x < 2.12:
            w = .40 - (x - .62) * .2 if x < 1.3 else .264 - (x - 1.3) * .12
            L = (.34 if 1.72 < x < 1.82 else .28 if 1.2 < x < 1.3 else R.uniform(.09, .17))
            curve(g, [(x * s, k * w * .9 * s, -.15 * s), ((x - .015) * s, k * w * .93 * s, (-.15 - L * .6) * s), ((x - .07) * s, k * w * .88 * s, (-.15 - L) * s)], .028 * s if L > .2 else .019 * s, .002, n=5, segs=4)
            x += R.uniform(.085, .13)
    # the lower jaw hangs a little open
    for k in (-1, 1):
        J = [(.22, k * .40, -.20), (.45, k * .42, -.52), (.95, k * .27, -.56), (1.5, k * .17, -.62), (2.02, k * .05, -.66)]
        curve(g, [(x * s, y * s, z * s) for x, y, z in J], .1 * s, .045 * s, n=8, segs=12, knob=.3)
        curve(g, [(.22 * s, k * .40 * s, -.2 * s), (.05 * s, k * .44 * s, -.38 * s), (-.34 * s, k * .48 * s, -.46 * s)], .065 * s, .006 * s)
        x = .8
        while x < 1.98:
            y = .31 - (x - .8) * .2; z = -.50 - (x - .8) * .10; L = .24 if 1.84 < x < 1.95 else R.uniform(.08, .14)
            curve(g, [(x * s, k * y * s, z * s), ((x - .02) * s, k * y * 1.04 * s, (z + L * .6) * s), ((x - .07) * s, k * y * s, (z + L) * s)], .018 * s, .002, n=5, segs=4)
            x += R.uniform(.1, .15)
    paint()

def vertebra(g, p, d, r, spine):
    """One drum of the backbone at p, the way it runs d, with its blade standing behind."""
    d = d.normalized(); up = V3(0, 0, 1); up = (up - d * up.dot(d)).normalized(); side = d.cross(up)
    g.tube([p - d * r * .85, p - d * r * .55, p, p + d * r * .55, p + d * r * .85], [r * .9, r * 1.12, r * .72, r * 1.12, r * .9], 'bone', 7, True, True)
    if spine > 0:
        base = p + up * r * .7
        curve(g, [base, base + up * spine * .6 - d * spine * .18, base + up * spine - d * spine * .55], r * .42, r * .08, n=4, segs=4)
    for k in (-1, 1): curve(g, [p, p + side * k * r * 1.9 - d * r * .4], r * .34, r * .12, n=4, segs=2)
    return up, side

def wyrm(g, spine, s=1., ribs=(.34, .66), rib=1.55, head=True, wings=None, legs=None, skin=False):
    """A dragon's bones along a line of points, head end first. s scales the thickness of everything."""
    paint(*BONE); L = sum((V3(*b) - V3(*a)).length for a, b in zip(spine, spine[1:])); n = int(L / (.2 * s))
    for i in range(n + 1):
        t = i / n; p, d = spline(spine, t), spline(spine, min(1, t + .01)) - spline(spine, max(0, t - .01))
        chest = max(0, 1 - abs(t - (ribs[0] + ribs[1]) / 2) / .34); tail = max(0, (t - ribs[1]) / (1 - ribs[1]))
        r = s * (.085 + .07 * chest) * (1 - .78 * tail); up, side = vertebra(g, p, d, r, s * (.12 + .34 * chest) * (1 - .9 * tail))
        if ribs[0] <= t <= ribs[1] and i % 2 == 0:
            u = (t - ribs[0]) / (ribs[1] - ribs[0]); w = rib * s * (.5 + .5 * math.sin(pi * min(.95, u * .8 + .12)))
            back = d.normalized()
            for k in (-1, 1):
                curve(g, [p, p + side * k * w * .55 - up * w * .08 + back * w * .12, p + side * k * w * .72 - up * w * .62 + back * w * .3, p + side * k * w * .42 - up * w * 1.08 + back * w * .42, p + side * k * w * .12 - up * w * 1.22 + back * w * .46], .06 * s, .016 * s, n=6, segs=12)
    # breast bone under the ribs
    a, b = spline(spine, ribs[0] + .02), spline(spine, ribs[1] - .08); drop = V3(0, 0, rib * s * 1.12)
    curve(g, [a - drop * .8, (a + b) / 2 - drop * 1.08, b - drop * .7], .07 * s, .035 * s)
    if head:
        p = V3(*spine[0]); d = (p - spline(spine, .04)).normalized(); q = g.sub(p, math.atan2(d.y, d.x), 0, -math.asin(max(-1, min(1, d.z))) * .8); skull(q, s * .98); paint(*BONE)
    for w in wings or ():
        paint(*BONE); sh, el, wr, tips = V3(*w[0]), V3(*w[1]), V3(*w[2]), [V3(*t) for t in w[3]]
        curve(g, [sh, sh.lerp(el, .5) + V3(0, 0, .1 * s), el], .11 * s, .085 * s, n=8, knob=.6)
        off = V3(0, 0, .09 * s)
        curve(g, [el + off, el.lerp(wr, .5) + off * 1.6, wr], .065 * s, .06 * s, knob=.6); curve(g, [el - off, el.lerp(wr, .5) - off * .9, wr], .05 * s, .05 * s, knob=.5)
        for j, t in enumerate(tips):
            mid = wr.lerp(t, .5) + V3(0, 0, .42 * s - .1 * j)
            curve(g, [wr, mid, t], .06 * s, .006 * s, segs=12, knob=.5)
            paint(*OLD); curve(g, [t, t + (t - mid).normalized() * .22 * s - V3(0, 0, .14 * s)], .025 * s, .002, n=4, segs=3); paint(*BONE)
        paint(*OLD); curve(g, [wr, wr + V3(.2 * s, 0, .32 * s), wr + V3(.46 * s, 0, .22 * s)], .045 * s, .003, n=5)   # the thumb's claw
        if skin:                                                                        # what is left of the membrane, in rags
            paint(.24, .17, .14)
            for j in range(len(tips) - 1):
                a, b = tips[j], tips[j + 1]; sd = R.random() * 9
                def f(u, v, a=a, b=b, sd=sd):
                    e = wr.lerp(a, v).lerp(wr.lerp(b, v), u); hang_ = math.sin(u * pi) * v
                    return tuple(e + V3(.04 * noise.noise((u * 3 + sd, v * 3, 0)), 0, -.45 * s * hang_ - .3 * s * max(0, noise.noise((u * 5 + sd, v * 2, 1))) * v))
                V = [g.at(*f(i / 6, j_ / 6 * .78)) for j_ in range(7) for i in range(7)]
                Q = [(j_ * 7 + i, j_ * 7 + i + 1, (j_ + 1) * 7 + i + 1, (j_ + 1) * 7 + i) for j_ in range(6) for i in range(6) if j_ < 2 or noise.noise((i * .9 + sd, j_ * .8, j)) < .14]
                put(V, Q, 'cloth', True); put(list(V), [q_[::-1] for q_ in Q], 'cloth', True)
            paint(*BONE)
    for hip, knee, heel, toe in legs or ():
        paint(*BONE); hip, knee, heel, toe = V3(*hip), V3(*knee), V3(*heel), V3(*toe)
        curve(g, [hip, knee], .12 * s, .09 * s, n=8, knob=.6); curve(g, [knee, heel], .085 * s, .06 * s, knob=.6); curve(g, [heel, toe], .055 * s, .045 * s, knob=.5)
        fwd = (toe - heel).normalized(); side = fwd.cross(V3(0, 0, 1)).normalized()
        for k in (-1, 0, 1):
            a = toe + fwd * .24 * s + side * k * .18 * s - V3(0, 0, .1 * s)
            curve(g, [toe, a], .04 * s, .03 * s, n=5, segs=3); paint(*OLD); curve(g, [a, a + fwd * .14 * s - V3(0, 0, .04 * s), a + fwd * .18 * s - V3(0, 0, .2 * s)], .03 * s, .002, n=5, segs=4); paint(*BONE)
    paint()

def links(g, a, b, r=.028):
    """A chain of real links from a to b."""
    a, b = V3(*a), V3(*b); d = b - a; L = d.length; d.normalize(); u = d.orthogonal().normalized(); v = d.cross(u); n = max(2, int(L / (r * 6)))
    paint(1.0, .94, .9)
    for i in range(n):
        c = a + d * (L * (i + .5) / n); e = u if i % 2 else v; l = L / n * .72
        g.tube([c + d * math.cos(q * pi / 4) * l + e * math.sin(q * pi / 4) * r * 2.1 for q in range(9)], r * .55, 'iron', 4, False)
    paint()

def great_hall():
    """The school's first kill, hung from the trusses over the long tables, its head lowered to whoever comes in."""
    zone('z4'); R.seed('wyrm'); g = G(0, 0, 0); y = 24.2
    spine = [(-4.3, y - .1, 8.15), (-3.0, y, 9.1), (-1.6, y + .35, 9.5), (-.1, y + .2, 9.55), (1.6, y, 10.05), (3.6, y, 10.15), (5.6, y, 9.85), (7.2, y - .2, 9.3), (8.8, y - .7, 8.75), (10.2, y - .3, 8.55), (11.2, y + .7, 8.9), (11.4, y + 1.5, 9.5)]
    wings = []
    for k in (-1, 1):
        sh = (.9, y + k * .45, 10.1)
        wings.append((sh, (2.3, y + k * 2.35, 11.15), (.3, y + k * 3.9, 11.55), [(-3.2, y + k * 5.0, 10.0), (-.7, y + k * 5.35, 8.55), (2.1, y + k * 4.9, 8.25), (4.2, y + k * 3.3, 8.75)]))
    legs = [((5.8, y + k * .45, 9.55), (4.7, y + k * 1.3, 8.6), (6.2, y + k * 1.5, 8.05), (5.5, y + k * 1.55, 7.6)) for k in (-1, 1)]
    wyrm(g, spine, 1.18, (.24, .5), 1.12, True, wings, legs, skin=True)
    # slung from the roof on chains, each with an iron collar round the bone
    for t in (.1, .3, .52, .68, .86):
        p = spline(spine, t); links(g, (p.x, p.y, p.z + .15), (p.x + .1, p.y, 12.6), .03)
        paint(*((1.0, .94, .9))); g.lathe((p.x, p.y, p.z), [(.24, -.07), (.27, -.04), (.27, .04), (.24, .07)], 'iron', 10, False, False, ry=pi / 2); paint()
    for w in wings:
        for p in (w[1], w[2]): links(g, (p[0], p[1], p[2] + .1), (p[0], p[1], 12.6), .022)
    flush()

def lesson():
    """A young one hung under the dormitory's beams, over the pupils' heads, and its sire's skull above the slate."""
    zone('z0'); R.seed('lesson'); g = G(0, 0, 0); x = -28.6
    spine = [(x - .3, -10.9, 3.5), (x + .35, -10.2, 3.82), (x + .4, -9.4, 3.82), (x - .2, -8.4, 3.86), (x - .5, -7.3, 3.84), (x - .2, -6.3, 3.74), (x + .5, -5.5, 3.68), (x + 1.4, -5.3, 3.74)]
    wings = []
    for k in (-1, 1):
        wings.append(((x - .15 + k * .2, -8.5, 3.88), (x + k * 1.1, -7.6, 4.02), (x + k * 1.9, -8.7, 4.05), [(x + k * 2.9, -10.7, 3.7), (x + k * 3.2, -8.9, 3.46), (x + k * 2.8, -7.2, 3.5), (x + k * 1.7, -6.3, 3.6)]))
    legs = [((x - .4 + k * .2, -6.6, 3.7), (x + k * .7, -7.0, 3.4), (x + k * .75, -6.3, 3.2), (x + k * .8, -6.6, 2.98)) for k in (-1, 1)]
    wyrm(g, spine, .46, (.3, .56), 1.0, True, wings, legs)
    for t in (.12, .42, .7):
        p = spline(spine, t); links(g, (p.x, p.y, p.z + .05), (p.x, p.y, 4.45), .014)
    # the sire, on an iron-bound oak shield over the board
    paint(.5, .42, .36); g.b((-26.6, -13.54, 3.62), (1.5, .08, 1.1), 'wood', .03); paint()
    skull(G(-26.6, -13.42, 3.66, pi / 2, 0, .5), .5)
    flush()

# ---------- the chapel's two keepers ----------
def colossus(g, h=6.2):
    """A hooded sword-bearer in weathered stone on a high plinth, facing +x of its frame."""
    stone = (.8, .79, .77); paint(*stone)
    g.b((0, 0, .18), (2.1, 2.1, .36), 'trim', .08); g.b((0, 0, .72), (1.7, 1.7, .72), 'ashlar', .03); g.b((0, 0, 1.16), (1.96, 1.96, .18), 'trim', .06)
    k = (h - 1.25) / 4.4; n = 40
    def ring_(z, w, d, fold, ph=0.):
        return [g.at(math.cos(a) * d * k * (1 + fold * (abs(math.sin(a * 8 + ph)) - .6)), math.sin(a) * w * k * (1 + fold * (abs(math.sin(a * 8 + ph)) - .6)), 1.25 + z * k) for a in (i * 2 * pi / n for i in range(n))]
    def loft(rows, m='trim'):
        V = [v for r in rows for v in r]; put(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)] + [tuple(range((len(rows) - 1) * n, len(rows) * n))], m, False)
    # the long robe in deep folds, the belt, the chest
    loft([ring_(0, .78, .66, .26), ring_(.16, .74, .6, .25), ring_(.9, .58, .46, .22), ring_(1.75, .45, .36, .16), ring_(2.16, .43, .32, .06)])
    paint(.56, .55, .55); loft([ring_(2.14, .47, .36, 0), ring_(2.36, .47, .36, 0)]); paint(*stone)
    loft([ring_(2.34, .43, .32, .04), ring_(2.95, .60, .40, .03), ring_(3.3, .68, .40, .02), ring_(3.48, .52, .34, 0), ring_(3.6, .22, .2, 0)])
    # the cloak down the back, spread wider than the robe
    for side in (-1, 1):
        V = []; nu, nv = 9, 12
        for j in range(nv + 1):
            v = j / nv; z = 3.45 - 3.4 * v
            for i in range(nu + 1):
                u = i / nu; y = side * (.02 + u * (.62 + .42 * v)); x = -.34 - .3 * v + .17 * u * u + .07 * abs(math.sin(u * 9)) * v
                V.append(g.at(x * k, y * k, 1.25 + z * k))
        Q = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
        put(V, Q, 'trim', False); put(list(V), [q[::-1] for q in Q], 'trim', False)
    # the hood: an open cowl with darkness in it
    m, rows = 20, []
    for z, rx, ry, cx in ((3.46, .34, .4, .0), (3.72, .34, .33, .02), (4.0, .35, .31, .05), (4.24, .28, .25, .06), (4.4, .13, .12, .02)):
        rows.append([g.at((cx + math.cos(a) * rx) * k, math.sin(a) * ry * k, 1.25 + z * k) for a in (.72 + i * (2 * pi - 1.44) / m for i in range(m + 1))])
    V = [v for r in rows for v in r]; Q = [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(len(rows) - 1) for i in range(m)]
    put(V, Q, 'trim', True); put(rows[-1], [tuple(range(m + 1))], 'trim')
    g.tube([rows[j][0] for j in range(5)] + [rows[j][-1] for j in range(4, -1, -1)], .05 * k, 'trim', 6)
    paint(.1, .095, .09); g.lathe((.02 * k, 0, 1.25 + 3.56 * k), [(.2 * k, 0), (.22 * k, .22 * k), (.17 * k, .44 * k), (.05 * k, .56 * k)], 'trim', 10); paint(*stone)
    # arms in wide sleeves, both hands folded on the pommel
    for side in (-1, 1):
        a = [(0, side * .6, 3.25), (.1, side * .74, 2.72), (.36, side * .5, 2.42), (.62, side * .09, 2.56)]
        pts = [spline([(x * k, y * k, 1.25 + z * k) for x, y, z in a], i / 10) for i in range(11)]
        g.tube(pts, [(.2, .19, .18, .17, .165, .17, .19, .2, .17, .09, .075)[i] * k for i in range(11)], 'trim', 9, True, True)
        g.lathe((.64 * k, side * .06 * k, 1.25 + 2.56 * k), [(.02, -.09 * k), (.09 * k, -.03 * k), (.08 * k, .06 * k), (.02, .1 * k)], 'trim', 7)
    # the great sword, point to the ground
    paint(.66, .67, .7)
    bx = .68 * k
    V = [g.at(bx + x, y, z) for x, y, z in ((0, -.13 * k, 1.25 + 2.3 * k), (.035 * k, 0, 1.25 + 2.3 * k), (0, .13 * k, 1.25 + 2.3 * k), (-.035 * k, 0, 1.25 + 2.3 * k), (0, -.1 * k, 1.25 + .35 * k), (.03 * k, 0, 1.25 + .35 * k), (0, .1 * k, 1.25 + .35 * k), (-.03 * k, 0, 1.25 + .35 * k), (0, 0, 1.25 + .02 * k))]
    put(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8), (3, 2, 1, 0)], 'trim', False)
    g.b((bx, 0, 1.25 + 2.34 * k), (.14 * k, .84 * k, .11 * k), 'trim', .03)
    for side in (-1, 1): g.tube([(bx, side * .4 * k, 1.25 + 2.34 * k), (bx, side * .52 * k, 1.25 + 2.26 * k), (bx, side * .55 * k, 1.25 + 2.14 * k)], [.055 * k, .04 * k, .012], 'trim', 6, True, True)
    paint(.4, .36, .34); g.lathe((bx, 0, 1.25 + 2.39 * k), [(.045 * k, 0), (.04 * k, .3 * k)], 'trim', 8)
    paint(*stone); g.lathe((bx, 0, 1.25 + 2.68 * k), [(.04 * k, 0), (.1 * k, .08 * k), (.02, .18 * k)], 'trim', 8)
    g.solid((0, 0, .65), (1.96, 1.96, 1.3)); g.solid((0, 0, 2.6), (1.3, 1.5, 2.8)); paint()

def chapel():
    zone('z5'); R.seed('colossus')
    for y in (22.05, 26.55):
        colossus(G(29.1, y, 1.4, pi))
        g = G(28.27, y + (.55 if y < 24 else -.55), 2.65)                                   # a fire bowl on each plinth, lighting the keeper from below
        paint(1.1, 1.05, 1.); g.lathe((0, 0, 0), [(.12, 0), (.06, .06), (.24, .18), (.28, .27), (.2, .25)], 'iron', 8, False); paint()
        g.lathe((0, 0, .22), [(.2, 0), (.12, .06), (.02, .08)], 'lamp', 8); light((27.95, y, 3.3), (1., .42, .14), 1.9); blaze((28.27, y + (.55 if y < 24 else -.55), 2.9), .4, .62)
    # the floor of the nave: dark and pale flags laid corner to corner
    g = G(0, 0, 0)
    for i in range(27):
        for j in range(8):
            if (i + j) % 2: continue
            x, y = 15.4 + i * .5, 22.55 + j * .5
            paint(.34, .29, .3) if 1 < j < 6 else paint(.42, .38, .37)
            V = [g.at(x, y - .34, 1.408), g.at(x + .34, y, 1.408), g.at(x, y + .34, 1.408), g.at(x - .34, y, 1.408)]; put(V, [(0, 1, 2, 3)], 'floor')
    paint(); flush()

# ---------- the great hall's floor ----------
def star(g, x, y, z, r, points=8):
    """A compass of inlaid stone: two rings and a star."""
    n = 48
    def annulus(r0, r1, zz, c, m):
        paint(*c); V = [g.at(x + math.cos(i * 2 * pi / n) * q, y + math.sin(i * 2 * pi / n) * q, zz) for q in (r0, r1) for i in range(n)]
        put(V, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    dark, red = (.3, .28, .3), (.62, .3, .22)
    annulus(r - .34, r, z, dark, 'floor'); annulus(r - .44, r - .38, z, (.9, .66, .32), 'copper'); annulus(r * .36, r * .43, z, dark, 'floor')
    for i in range(points * 2):
        a = i * pi / points; long_ = i % 2 == 0; L = r - .5 if long_ else r * .62
        tip = g.at(x + math.cos(a) * L, y + math.sin(a) * L, z + .002); mid = g.at(x, y, z + .002)
        for k, c in ((-1, dark), (1, red if long_ else (.5, .46, .44))):
            paint(*c); side = g.at(x + math.cos(a + k * pi / points) * r * .24, y + math.sin(a + k * pi / points) * r * .24, z + .002)
            put([mid, side, tip] if k < 0 else [mid, tip, side], [(0, 1, 2)], 'floor')
    paint()
def floors():
    g = G(0, 0, 0)
    zone('z4'); star(g, 1.6, 23.6, 1.409, 3.6); flush()
    zone('z8'); star(g, 0, -10, -4.991, 4.4); flush()

# ---------- the library's orrery ----------
def orrery():
    zone('z1'); R.seed('orrery'); g = G(0, 0, 0); c = V3(-27.95, 3.4, 6.75); brass = (1.05, .8, .46)
    def hoop(r, rx, ry, rz, t=.045, ticks=0):
        M = Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X'); n = 36
        pts = [c + M @ V3(math.cos(i * 2 * pi / n) * r, math.sin(i * 2 * pi / n) * r, 0) for i in range(n + 1)]
        paint(*brass); g.tube(pts, t, 'steel', 6, True)
        for i in range(ticks):
            a = i * 2 * pi / ticks; p = c + M @ V3(math.cos(a) * r, math.sin(a) * r, 0); q = c + M @ V3(math.cos(a) * (r + .14), math.sin(a) * (r + .14), 0); g.tube([p, q], .016, 'steel', 4)
        return M
    hoop(2.1, .0, 0, 0, .06, 48); hoop(2.1, pi / 2, 0, .3, .05); hoop(1.72, 1.1, .35, 1.2, .045, 24); hoop(1.3, -.6, .5, 2.2)
    for r, rx, ry, a, s, tn in ((.62, .12, .1, 1.2, .09, (.55, .5, .45)), (.98, -.18, .05, 3.9, .15, (.9, .5, .3)), (1.45, .1, -.22, .3, .2, (.4, .5, .62)), (1.9, -.08, .12, 2.6, .13, (.75, .68, .5))):
        M = hoop(r, rx, ry, 0, .012); p = c + M @ V3(math.cos(a) * r, math.sin(a) * r, 0)
        paint(*brass); g.tube([c, p], .014, 'steel', 4); paint(*tn); g.lathe(tuple(p), [(.01, -s), (s * .72, -s * .7), (s, 0), (s * .72, s * .7), (.01, s)], 'steel', 12)
    paint(); g.lathe(tuple(c), [(.02, -.3), (.19, -.23), (.28, 0), (.19, .23), (.02, .3)], 'lamp', 16)
    paint(*brass); g.tube([(c.x, c.y, c.z - 2.25), (c.x, c.y, c.z + 2.25)], .028, 'steel', 6)
    g.lathe((c.x, c.y, c.z - 2.5), [(.02, 0), (.12, .1), (.05, .25)], 'steel', 10)
    paint(); links(g, (c.x, c.y, c.z + 2.2), (c.x, c.y, 12.4), .03)
    light((c.x, c.y, c.z), (1., .74, .4), 2.4)
    flush()

# ---------- the breath that came through the wall ----------
def hummock(g, x, y, z, rx, ry, h, lean=0., n=28, seed=0.):
    """A frozen mound, dragged out along +x: low and smooth, like water that stopped as it ran."""
    V = []; rows = 9
    for j in range(rows):
        t = j / (rows - 1); k = math.cos(t * pi / 2)**.8
        for i in range(n):
            a = i * 2 * pi / n; e = 1 + .24 * noise.noise((math.cos(a) * 1.7 + seed, math.sin(a) * 1.7, t * 1.5)) + .05 * noise.noise((math.cos(a) * 9 + seed, math.sin(a) * 9, t * 2))
            V.append(g.at(x + math.cos(a) * rx * k * e + lean * t * t, y + math.sin(a) * ry * k * e, z - .02 + h * math.sin(t * pi / 2) * (1 + .18 * noise.noise((math.cos(a) + seed, math.sin(a), 2)) * (1 - t))))
    put(V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows - 1) for i in range(n)], 'ice', True)
def surge(g, x, y0, y1, h, seed=0.):
    """The breath where it broke against a wall: a ragged fluted curtain, thick at the foot, facing -x."""
    nu, nv = 70, 14; V = []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu; y = y0 + (y1 - y0) * u
            top = h * max(.05, math.sin(u * pi))**.6 * (.72 + .5 * noise.noise((u * 7 + seed, 0, 0)) + .3 * noise.noise((u * 23 + seed, 1, 0)))
            flute = abs(noise.noise((u * 19 + seed, v * .7, 3))) * .3 + abs(noise.noise((u * 47 + seed, v * 1.4, 5))) * .1
            thick = (.06 + .75 * (1 - v)**2.2 + flute * (1 - v * .7)) * (1 if 0 < i < nu else 0) * (1 if j < nv else .15)
            V.append(g.at(x - thick, y + .07 * noise.noise((u * 9, v * 6, seed)), v * top - .02))
    Q = [(j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1) for j in range(nv) for i in range(nu)]
    put(V, Q, 'ice', True)
def rime(g, x, y, z, L, r, up, side=0.):
    """One blade of wind-driven ice, leaning the way the breath went."""
    a = V3(x, y, z); d = V3(math.cos(up), side, math.sin(up)).normalized()
    mid = a + d * L * .55 + V3(0, R.uniform(-.06, .06), R.uniform(-.02, .08))
    g.tube([a, a + d * L * .22, mid, a + d * L * .82 + V3(0, 0, .05), a + d * L], [r, r * .82, r * .46, r * .2, .003], 'ice', 6, False, True)
def breath():
    zone('z7'); R.seed('breath'); g = G(0, 0, 0); by = -6.75
    # a sheet frozen across the flags, fanning from the breach: walk on it
    paint()
    nu, nv = 30, 26; V = []; keep = []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv; x = 22.6 + 10.2 * u; w = 1.6 + 4.6 * u**.8; y = by + (v - .5) * 2 * w
            z = .012 + .05 * max(0, noise.noise((x * 1.1, y * 1.9, .4))) * (1 - abs(v - .5) * 2)
            V.append(g.at(x, max(-13.5, min(-.7, y)), z)); keep.append(abs(v - .5) * 2 + .5 * noise.noise((x * .8, y * .8, 2)) + .25 * noise.noise((x * 3, y * 3, 5)) < .86 and u + .25 * noise.noise((y * 1.3, 1, 0)) < .97)
    Q = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    put(V, [q for q in Q if all(keep[k] for k in q)], 'ice', True)
    # banks run up along both edges of its path, and the curtain where it broke against the far wall
    paint()
    for x, y, rx, ry, h, s in ((24.0, by + 2.5, 1.0, .4, .42, 1), (25.4, by + 3.0, 1.3, .35, .22, 2), (27.0, by + 3.6, .9, .25, .12, 3), (24.0, by - 2.5, 1.0, .42, .48, 4), (25.7, by - 3.2, 1.4, .4, .24, 5), (27.6, by - 3.9, .8, .25, .12, 6)):
        hummock(g, x, y, 0, rx, ry, h, .6, seed=s); h > .4 and col((x, y, h * .4), (rx * 1.3, ry * 1.3, h * .8))
        for i in range(4): rime(g, x + R.uniform(0, .5) * rx, y + R.uniform(-.2, .2) * ry, h * .6, R.uniform(.3, .65), R.uniform(.025, .045), R.uniform(.25, .5), R.uniform(-.12, .12))
    surge(g, 32.98, by - 3.4, by + 3.4, 3.7, 3.)
    surge(g, 32.8, by - 2.2, by + 1.2, 1.9, 9.)
    col((32.5, by, .8), (1.0, 5.4, 1.6))
    for x, y, rx, ry, h, s in ((32.1, by - 1.9, .7, .9, .22, 11), (32.2, by + .6, .8, 1.0, .3, 12), (32.0, by + 2.4, .6, .7, .18, 13)): hummock(g, x, y, 0, rx, ry, h, .2, seed=s)
    # the jaws of the breach iced over, and combs of icicles off the broken edges
    for k in (-1, 1):
        for i in range(8):
            z = R.uniform(.3, 4.6); y = by + k * (2.6 + .3 * noise.noise((z * 1.4, k, 0)))
            rime(g, 22.55, y, z, R.uniform(.25, .7), R.uniform(.02, .05), R.uniform(-.15, .2), -k * R.uniform(.05, .3))
        hummock(g, 23.1, by + k * 2.35, 0, .65, .45, .7, .4, seed=20 + k)
    for i in range(70):
        x = R.uniform(23.0, 28.5); y = by + R.gauss(0, 1.9); z = 4.32; L = R.random()**2 * .9 * max(.2, 1 - (x - 23) / 7) + .08
        g.tube([(x, y, z), (x + L * .16, y, z - L * .6), (x + L * .3, y, z - L)], [.02 + L * .03, .012 + L * .014, .002], 'ice', 5, False)
    paint()
    light((24.2, by, 1.6), (.42, .68, 1.0), 1.1); light((31.2, by + .2, 2.0), (.42, .68, 1.0), 1.0)
    flush()

# ---------- the great bow on the overlook ----------
def ballista(g):
    """A wall bow for dragons, its arms of iron-bound timber bent back, a harpoon in the groove. Shoots along +x."""
    wood, iron = (1.05, .98, .9), (1.0, .96, .92)
    paint(*wood)
    g.b((0, 0, .14), (2.6, .34, .28), 'wood', .04); g.b((-.3, 0, .14), (.34, 2.0, .24), 'wood', .04)
    g.b((.1, 0, .72), (.42, .42, .9), 'wood', .05)
    for k in (-1, 1): g.tube([(-.95, 0, .28), (.05, 0, .95)], .09, 'wood', 6, False, True); g.tube([(-.3, k * .85, .26), (.1, k * .1, .95)], .085, 'wood', 6, False, True)
    paint(*iron); g.lathe((.1, 0, 1.15), [(.3, 0), (.3, .12), (.18, .2)], 'iron', 10, False)
    q = g.sub((.1, 0, 1.46), 0, 0, -.42)                                               # the stock, aimed at the sky
    paint(*wood); q.b((0, 0, 0), (3.5, .34, .24), 'wood', .04); q.b((.3, -.14, .15), (2.8, .08, .09), 'wood'); q.b((.3, .14, .15), (2.8, .08, .09), 'wood')
    q.b((1.55, 0, .02), (.36, .72, .5), 'wood', .05)
    for k in (-1, 1):
        paint(*wood); curve(q, [(1.55, k * .3, .05), (1.62, k * 1.05, .1), (1.35, k * 1.75, .1), (.85, k * 2.15, .08)], .14, .05, 'wood', 8, 12)
        paint(*iron)
        for t in (.12, .4, .68): p = spline([(1.55, k * .3, .05), (1.62, k * 1.05, .1), (1.35, k * 1.75, .1), (.85, k * 2.15, .08)], t); q.lathe(tuple(p), [(.14 - t * .07, -.05), (.155 - t * .08, 0), (.14 - t * .07, .05)], 'iron', 8, False, False, rx=pi / 2)
        paint(.8, .66, .45); q.tube([(.85, k * 2.15, .08), (-.9, 0, .2)], .022, 'cloth', 5)
    paint(*iron); q.b((1.55, 0, .3), (.42, .78, .07), 'iron'); q.b((-.95, 0, .16), (.3, .2, .16), 'iron', .02)
    for k in (-1, 1):
        q.lathe((-1.45, k * .26, 0), [(.26, -.04), (.26, .04)], 'iron', 12, False, rx=pi / 2)
        for i in range(6): a = i * pi / 3; q.tube([(-1.45, k * .32, 0), (-1.45 + math.cos(a) * .36, k * .32, math.sin(a) * .36)], .022, 'iron', 4)
    # the harpoon: a long iron-headed shaft with two barbs, its chain run down to a drum
    paint(*wood); q.tube([(-.95, 0, .24), (2.3, 0, .24)], .055, 'wood', 8, False, True)
    paint(.9, .92, .96)
    V = [q.at(*p) for p in ((3.15, 0, .24), (2.4, -.17, .24), (2.4, 0, .33), (2.4, .17, .24), (2.4, 0, .15), (2.2, 0, .24))]
    put(V, [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)], 'steel')
    for k in (-1, 1): curve(q, [(2.62, k * .09, .24), (2.3, k * .26, .24), (2.02, k * .26, .24)], .035, .004, 'steel', 4, 5)
    paint(*iron); links(g, (1.9, .18, 2.3), (.5, .95, .2), .022)
    g.lathe((.5, 1.1, .34), [(.33, -.28), (.34, -.24), (.2, -.2), (.2, .2), (.34, .24), (.33, .28)], 'wood', 12, False, rx=pi / 2)
    for i in range(4):                                                                  # spare bolts, racked
        x = -.9 + i * .05; y = -1.25 - i * .14
        paint(*wood); g.tube([(x - 1.1, y, .12), (x + 1.3, y, .12)], .045, 'wood', 6, False, True); paint(.85, .87, .9); g.tube([(x + 1.3, y, .12), (x + 1.48, y, .12), (x + 1.75, y, .12)], [.05, .09, .003], 'steel', 4, False)
    g.solid((0, 0, .8), (2.6, 2.0, 1.6)); paint()

def overlook():
    zone('court'); R.seed('bow')
    ballista(G(-10.2, -15.9, 0, pi * .62))
    flush()

# ---------- the covered bridge: its lamps and what lies on it ----------
def walk():
    zone('court'); R.seed('walk'); g = G(0, 0, 0)
    for x in (-19.25, -11., -5.5, 8.25, 16.5): lamp((x, 8., 7.15), 7.9, power=1.15)
    for x, y, w in ((-13.7, 9.05, .75), (-13.0, 9.1, .6), (13.8, 6.95, .7), (18.9, 9.05, .65)):
        q = G(x, y, 4.8, R.uniform(-.15, .15)); paint(.95, .9, .84); q.b((0, 0, w * .33), (w, w * .6, w * .66), 'wood', .02)
        for k in (-1, 1): paint(.55, .5, .47); q.b((k * w * .36, 0, w * .33), (.06, w * .62, w * .68), 'wood')
        q.solid((0, 0, w * .35), (w, w * .6, w * .7)); paint()
    for i in range(16):                                                                  # what fell with the roof, low enough to run over
        x, y = R.uniform(-2.6, 3.6), R.uniform(7.0, 9.0); paint(*R.choice(((.5, .42, .36), (.3, .27, .26), (.7, .7, .74))))
        G(x, y, 4.83 + .02 * (i % 3), R.random() * 6, R.uniform(-.06, .06), R.uniform(-.06, .06)).b((0, 0, 0), (R.uniform(.3, 1.1), R.uniform(.09, .2), .05), 'wood' if i % 4 else 'slate', jag=.02)
    paint(); flush()

def build():
    great_hall(); lesson(); chapel(); floors(); orrery(); breath(); overlook(); walk()
