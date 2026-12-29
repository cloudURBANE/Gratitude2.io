"""The bones of the school: ground, outer walls, floors, partitions, stairs, doors and the vault under the courtyard.
Rooms are dressed in rooms_west.py and rooms_east.py. The game data that must agree with these numbers is in shared/school.js."""
from kit import *

# room volumes: name of the chunk, x0, y0, z0, x1, y1, z1. A face that looks into one of these is drawn with that room.
ROOMS = [
    ('z8', -29.6, -17.4, -5.2, 29.6, -2.6, -.55), ('z8', -29.6, -17.4, -5.2, -22, -14.1, 4.4), ('z8', 22, -17.4, -5.2, 29.6, -14.1, 4.4),
    ('z0', -33, -17.4, -.1, -22.8, -4, 4.45), ('z2', -33, -17.4, 4.45, -22.8, -3.95, 16), ('z1', -33, -4, -.1, -22.8, 13.05, 16),
    ('z3', -33, 13.05, -.1, -22, 24.6, 16), ('z3', -22, 16.5, -.1, -13.4, 24.5, 6.05), ('z4', -22, 16.5, 6.05, -13, 24.5, 11.2),
    ('z4', -13.4, 18, 1.2, 12.62, 30.05, 20), ('z4', -.3, 16, 1.2, 8.3, 18.1, 6.4), ('z5', 12.62, 18, 1.2, 33.05, 30.05, 20), ('z6', 22.8, -.05, -.1, 33.05, 18.1, 16), ('z7', 22.8, -17.4, -.1, 33.05, -.05, 16)]

def ground():
    zone('court'); bm = bmesh.new(); nx, ny = 62, 56; V = []; amt = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -22.4 + 44.8 * i / nx, -21 + 39.4 * j / ny; n = noise.fractal((x * .22, y * .22, 3.1), 1, 2, 5); edge = min(22 - abs(x), 18 - y); dr = max(0, 1 - max(0, edge) / 2.0)**2 * .28
            pth = min(abs(x - 4 + 2.2 * noise.noise((y * .12, 7, 0))) / 3.0, 9); pth = min(pth, max(abs(y + 3 + 1.8 * noise.noise((x * .1, 3, 1))) / 2.2, 0)); w = max(0, min(1, (pth - .55) * 1.4 + n * .8))
            z = .015 + w * (.07 + .06 * n) + dr * (1 + .5 * n) if y > -19.5 else .1 + .1 * n - max(0, -19.8 - y) * .35; V.append(bm.verts.new((x, y, z))); amt.append(.30 + .70 * w)
    for j in range(ny):
        for i in range(nx): bm.faces.new((V[j*(nx+1)+i], V[j*(nx+1)+i+1], V[(j+1)*(nx+1)+i+1], V[(j+1)*(nx+1)+i]))
    g = add(frombm(bm), 'cobble', Matrix(), 1, True); g.data.color_attributes['snow'].data.foreach_set('color', np.repeat(np.array(amt, np.float32), 4)); col((0, 0, -.25), (44.2, 36.2, .5), k='floor')

def hall():
    zone('north'); N = WALLS['hall_s'] = Wall((-13, 18, 0), 0, 46.5, 12.6)
    for x in (2.6, 6.9, 11.2): N.window(x, 2.2, 1.9, 3.5, lit=x == 11.2); N.window(x, 7.2, 1.9, 4., lit=x == 2.6)
    for x in (23.2, 27.5, 31.8): N.window(x, 2.2, 1.9, 3.5, lit=x == 27.5); N.window(x, 7.2, 1.9, 4., lit=x == 31.8)
    N.door(17, 3.4, 3.6, 1.4); N.door(41, 2.6, 2.7, 1.4); N.build(); N.band(6.2, x1=35); N.band(12.4, .4, .35, x1=35)
    for x in (.5, 4.75, 9.05, 21., 25.35, 29.65, 34.): N.buttress(x, 9.4)
    N.parapet(12.6, 0, 12.8, .1); N.parapet(12.6, 21.2, 35, .1); N.icicles(12.2, .42, 0, 13); N.icicles(12.2, .42, 21, 35); N.icicles(6.1, .2, 0, 35, 3, .4)
    # the roof fell in over the west end of the hall: this is the hole a dragon can reach through
    hole = [(6.6, 3.2), (9.2, 2.7), (11.3, 3.6), (11.8, 5.6), (10.9, 7.4), (8.6, 7.9), (6.9, 7.1), (6.1, 5.2)]
    roof((-13, 18.6, 12.9), (33.5, 18.6, 12.9), (0, 1, 0), 6, 7, holes=[hole]); roof((33.5, 30.6, 12.9), (-13, 30.6, 12.9), (0, -1, 0), 6, 7); box((10.25, 24.6, 20), (46.8, .3, .3), 'trim'); cap((10.25, 24.6, 20.12), 46.5, .5, .28)
    for x in (-6, 14.5):
        box((x, 23, 19), (1.8, 1.1, 5), 'ashlar'); box((x, 23, 21.6), (2.1, 1.4, .3), 'trim', bev=.08); cap((x, 23, 21.75), 2., 1.3, .3)
        for k in (-.5, .5): cyl((x + k, 23, 21.7), .22, .18, .9, 'trim', 10)
    B = WALLS['hall_n'] = Wall((33.5, 30.6, 0), pi, 46.5, 12.6, .6)
    for x in (4.5, 9.5, 14.5): B.window(x, 4.2, 1.9, 5.6)
    for x in (25.5, 30.5, 35.5, 40.5): B.window(x, 8., 1.9, 3.6)
    B.build(); gab = lambda h: [(0, 0), (12.6, 0), (12.6, h), (6.3, 20), (0, h)]
    E = WALLS['chapel_e'] = Wall((33.5, 18, 0), pi / 2, 12.6, 20, .5); E.window(6.3, 5, 4.2, 8.); E.build(outer=gab(12.8))
    W = WALLS['hall_w'] = Wall((-13, 30.6, 0), -pi / 2, 12.6, 20, .8); W.door(9.1, 2.8, 2.9, 1.4); W.door(9.1, 2.2, 2.4, 6.4); W.build(outer=gab(12.8))
    # entrance gable
    G = Wall((-1, 15.6, 0), 0, 10, 13.4); G.cuts.append((3.7, 6.3, 1.4, 4.5)); d = arch(2.6, 4.3, 5, 1.4); G.holes.append(d); G.window(5, 7.3, 4.2, 6.1, lit=True); G.build(outer=[(0, 0), (10, 0), (10, 13.4), (5, 20.4), (0, 13.4)])
    for i, o in enumerate((.16, .42, .7)): plate([arch(2.6, 4.3, 5, 1.4, off=o + .22)[2:] + [(5 - 1.52 - o, 1.4), (5 - 1.27 - o, 1.4)] + arch(2.6, 4.3, 5, 1.4, off=o - .03)[2:][::-1] + [(5 + 1.27 + o, 1.4), (5 + 1.52 + o, 1.4)]], .3, 'trim', G.T(.02 + i * .16), .05)
    G.band(6.6, .3, .22); G.buttress(.4, 12.2, 1., .9); G.buttress(9.6, 12.2, 1., .9)
    for s_ in (-1, 1):
        L = math.hypot(5, 7); a = math.atan2(7, 5); c = G.at(5 + s_ * 2.5, 17., -.3); box(c + Vector((0, 0, .1)), (L + .5, 1.1, .26), 'trim', ry=s_ * a, bev=.06); cap(c + Vector((s_ * .16, 0, .25)), L + .3, 1.05, .16, ry=s_ * a)
        for q in range(1, 6): t = q / 6; box(G.at(5 + s_ * 5 * (1 - t), 13.6 + 7 * t, .1), (.3, .5, .42), 'trim', ry=s_ * a, jag=.05)
        roof((4 + s_ * 5, 15.4, 13.4) if s_ > 0 else (4 + s_ * 5, 24, 13.4), (4 + s_ * 5, 24, 13.4) if s_ > 0 else (4 + s_ * 5, 15.4, 13.4), (-s_, 0, 0), 5, 7)
        V = Wall((4 + s_ * 5, 15.6 if s_ > 0 else 18.2, 0), s_ * pi / 2, 2.6, 13.4, .7); V.build(); V.icicles(13.2, .4, 0, 2.6)
    box(G.at(5, 21, -.3), (.3, .3, 1.5), 'trim'); box(G.at(5, 21.2, -.3), (.95, .28, .28), 'trim'); lantern(G.at(2.6, 4.2, .75)); lantern(G.at(7.4, 4.2, .75))
    for x in (2.6, 7.4): G.bx(x, 4.62, .4, .05, .05, .8, 'iron')
    slab(-.3, 16.4, 8.3, 18, 6.2, 'wood', .2); slab(-.3, 16.1, 8.3, 18, 1.4)
    # floors: the hall and the chapel stand 1.4 above the yard on a solid base
    slab(-13, 18.05, 33, 30, 1.4, th=.5); slab(-13.95, 19.9, -12.95, 23.1, 1.4); GRATE = G; WALLS['porch'] = G
    # terrace and stairs
    box((4, 13.7, .7), (15, 3.8, 1.4), 'trim', bev=.05); col((4, 13.7, .7), (15, 3.8, 1.4), k='floor'); cap((-1, 13.6, 1.39), 4.4, 3.2, .1); cap((9.2, 13.6, 1.39), 4.2, 3.2, .1); stairs((4, 9.), (4, 11.8), 6.2, 0, 1.4)
    for x in (.55, 7.45): pier(x, 11.7, 0, 2.7); pier(x, 9., 0, 1.5); box((x, 10.4, .55), (.42, 2.4, 1.1), 'ashlar', coll=True)
    balustrade((-3.4, 11.95), (.2, 11.95), 1.4); balustrade((7.8, 11.95), (11.4, 11.95), 1.4); pier(-3.4, 11.95, 1.4, 1.3); pier(11.4, 11.95, 1.4, 1.3); balustrade((-3.4, 12.2), (-3.4, 15.4), 1.4); balustrade((11.4, 12.2), (11.4, 15.4), 1.4)
    # inside: the wall between hall and chapel, the gallery and its stair
    zone('z4'); D = WALLS['hall_chapel'] = inner((12.6, 18.8), (12.6, 30), 1.4, 11.4, .6); D.door(4.2, 2.8, 2.9, 0); D.build(outer=[(0, 0), (11.2, 0), (11.2, 11.3), (5.8, 18.4), (0, 11.3)])
    slab(-12.2, 27.3, 5.3, 30, 6.4, 'wood', .3); slab(-12.2, 18.8, -9.5, 27.3, 6.4, 'wood', .3); stairs((11., 29.1), (5.3, 29.1), 1.8, 1.4, 6.4, 'wood', solid=False); handrail((10.9, 28.15), (5.3, 28.15), 1.5, 6.4)
    for x in (-10.2, -5.2, -.2, 4.8): truss(x + .8, 18.8, 30, 12.6, 6.6)
    for x in (15.5, 19.5, 23.5, 27.5, 31): truss(x, 18.8, 30, 12.6, 6.6)
    zone('door4'); leaves(W, 9.1, 2.8, 2.9, 1.4); zone('door5'); leaves(D, 4.2, 2.8, 2.9, 0); zone('door6'); leaves(N, 41, 2.6, 2.7, 1.4)
    zone('door11'); plate([d], .16, 'wood', G.T(-.35), 0, 0)
    for y in (2.2, 3.5):
        for k in (-1, 1): G.bx(5 + k * .68, y, -.24, 1.1, .1, .05, 'iron', snow=0); G.bx(5 + k * .68, y, -.46, 1.1, .1, .05, 'iron', snow=0)
    G.bx(5, 3.1, -.25, .05, 3.4, .06, 'iron', snow=0); box(G.at(5, 2.9, -.62), (3.1, .16, .24), 'wood', snow=0); box(G.at(5, 4., -.62), (3.1, .16, .24), 'wood', snow=0)   # barred from inside

def handrail(a, b, z0, z1):
    """The rail on the open side of a timber stair. Keeps the horde on the steps."""
    a, b = Vector((*a, z0)), Vector((*b, z1)); d = b - a; L = math.hypot(d.x, d.y); n = max(2, round(L / 1.1)); rz = math.atan2(d.y, d.x)
    for k in range(n + 1): p = a + d * (k / n); box(p + Vector((0, 0, .5)), (.09, .09, 1.05), 'wood', rz, snow=0, bev=.01)
    for h, t in ((1.02, .1), (.55, .06)): box((a + b) / 2 + Vector((0, 0, h)), (d.length, .07, t), 'wood', rz, ry=-math.asin(d.z / d.length), snow=0, bev=.01)
    for k in range(2 * n): p, q = a + d * (k / 2 / n), a + d * ((k + 1) / 2 / n); c = (p + q) / 2; col((c.x, c.y, (p.z + q.z) / 2 + .35), (abs(q.x - p.x) + .08, abs(q.y - p.y) + .08, 1.5), k='body')

def truss(c, a, b, z, rise, ax='y'):
    """One open timber roof truss across a room."""
    m = (a + b) / 2; hw = (b - a) / 2; P = (lambda u, v: (c, u, v)) if ax == 'y' else (lambda u, v: (u, c, v)); S = lambda l, h, t: (t, l, h) if ax == 'y' else (l, t, h)
    box(P(m, z), S(2 * hw, .34, .28), 'wood', snow=0, bev=.02); box(P(m, z + rise * .42), S(.24, rise * .84, .24), 'wood', snow=0, bev=.02); an = math.atan2(rise, hw); ln = math.hypot(rise, hw)
    for k in (-1, 1):
        kw = dict(rx=-k * an) if ax == 'y' else dict(ry=k * an)
        box(P(m + k * hw / 2, z + rise / 2 - .2), S(ln, .3, .24), 'wood', snow=0, bev=.02, **kw)
        kw = dict(rx=k * .75) if ax == 'y' else dict(ry=-k * .75); box(P(m + k * hw * .3, z + rise * .27), S(hw * .62, .2, .18), 'wood', snow=0, bev=.02, **kw)

def tower():
    zone('tower'); tx, ty, tw = -17.5, 20.5, 9.; C = []
    for k in range(4):
        a = k * pi / 2; o = Vector((tx, ty, 0)) + Matrix.Rotation(a, 3, 'Z') @ Vector((-tw / 2, -tw / 2, 0)); W = Wall(o, a, tw, 34, .9); WALLS['tower_' + 'sent'[k] if k != 3 else 'tower_w'] = W
        if k == 0:
            W.window(tw / 2, 1.6, 2., 3.8); b = arch(3.2, 3.4, tw / 2, 7.35); W.holes.append(b); W.cuts.append((tw / 2 - 1.6, tw / 2 + 1.6, 7.35, 9.6))   # the lookout over the yard, where the gun stands
            for z in (.06, -.96): plate([arch(3.2, 3.4, tw / 2, 7.35, off=.26), arch(3.2, 3.4, tw / 2, 7.35, off=-.03)], .26, 'trim', W.T(z), .04, 0)
            W.bx(tw / 2, 7.27, -.2, 3.9, .2, 1.7, 'trim', bev=.05); col(W.at(tw / 2, 8.6, -.45), (3.2, .3, 2.5), W.rz, k='bars')
        if k == 1: W.door(5.5, 2.8, 2.9, 1.4, frame=None); W.door(5.5, 2.2, 2.4, 6.4, frame=None)
        if k == 2: W.window(tw / 2, 7.6, 1.5, 3.)
        if k == 3: W.door(4.5, 3., 2.9, 0, frame=None)
        if k != 2: W.window(tw / 2, 18.5, 1.5, 4.2, lit=k == 0)
        for x in (2.7, 6.3):
            W.holes.append(arch(2.3, 6., x, 26.4)); plate([arch(2.3, 6., x, 26.4, off=.24), arch(2.3, 6., x, 26.4, off=-.05)], 1.1, 'trim', W.T(-.4), .06); W.bx(x, 26.25, -.3, 2.8, .25, 1.4, 'trim', bev=.05); cap(W.at(x, 26.36, .15), 2.6, .5, .16, W.rz)
        W.build()
        for y in (6.1, 16.6, 24.6): W.band(y, .3, .2)
        for q in range(4): W.bx(.55, 4.2 + q * 6.1, .3, 1.3, 6.1, .7 - q * .1, 'ashlar'); W.bx(tw - .55, 4.2 + q * 6.1, .3, 1.3, 6.1, .7 - q * .1, 'ashlar')
        W.band(33.7, .5, .55); W.parapet(34, 0, tw, .2); W.icicles(33.4, .6, 0, tw, 6, 1.4); W.icicles(24.4, .22, 0, tw, 3, .6); W.icicles(32., .1, 1.6, 7.4, 4, .8)
        c, s_ = math.cos(a), math.sin(a)
        roof(Vector((tx, ty, 34.6)) + Vector((-c * 4 + s_ * 4, -s_ * 4 - c * 4, 0)), Vector((tx, ty, 34.6)) + Vector((c * 4 + s_ * 4, s_ * 4 - c * 4, 0)), (-s_, c, 0), 4, .1, 'copper', 0)
        bm = bmesh.new(); prev = None                                       # flared copper spire
        for q in range(9):
            t = q / 8; hw = 3.7 * (1 - t)**1.25 + .06; z = 34.7 + 10 * t; r = [bm.verts.new((tx + c * u * hw + s_ * hw, ty + s_ * u * hw - c * hw, z)) for u in (-1, -.5, 0, .5, 1)]
            if prev: [bm.faces.new((prev[i], prev[i+1], r[i+1], r[i])) for i in range(4)]
            prev = r
        add(frombm(bm), 'copper')
    cyl((tx, ty, 44.5), .07, .04, 2.2, 'iron', 8); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=.28); add(frombm(bm), 'copper', Matrix.Translation((tx, ty, 45)), 1, True)
    box((tx, ty, 26), (tw - 1.6, tw - 1.6, .5), 'wood', coll=True, snow=.7); col((tx, ty, 34.5), (tw, tw, .6)); col((tx, ty, 38), (4.6, 4.6, 7)); box((tx, ty, 32.2), (tw - 1, .45, .5), 'wood', snow=0); box((tx, ty, 31.7), (2.2, .5, .5), 'iron', snow=0)
    prof = ((0, 1.02), (.06, 1.12), (.3, .98), (.7, .8), (1.2, .68), (1.6, .6), (1.85, .45), (1.95, .1)); bm = bmesh.new(); rs = [[bm.verts.new((r * math.cos(k * pi / 16), r * math.sin(k * pi / 16), h)) for k in range(32)] for h, r in prof]
    for a, b in zip(rs, rs[1:]):
        for k in range(32): bm.faces.new((a[k], a[(k+1) % 32], b[(k+1) % 32], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); add(frombm(bm), 'copper', Matrix.Translation((tx, ty, 29.5)), 0, True); col((tx, ty, 30.4), (1.7, 1.7, 1.9), k='bell')
    slab(-21.1, 16.9, -13.9, 24.1, 6.4, 'wood', .35); slab(-21.1, 16.9, -13.9, 24.1, 11.2, 'wood', .25); slab(-22.8, 16.9, -13.9, 24.1, 0); stairs((-15.7, 21.5), (-13.9, 21.5), 3., 0, 1.4); slab(-13.95, 20.2, -12.2, 22.8, 6.4, 'wood', .2)

def wing(sgn):
    """The two long wings beside the yard. West: school rooms on two floors. East: infirmary and the ruined refectory."""
    E = sgn > 0; zone('east' if E else 'west'); y0, y1 = -18, (18 if E else 25.2); L = y1 - y0; W = Wall((sgn * 22, y1 if E else y0, 0), -pi / 2 if E else pi / 2, L, 9.2); X = (lambda y: y1 - y) if E else (lambda y: y - y0); WALLS['wing_e' if E else 'wing_w'] = W
    boards, sealed, butt = ((4, 11), (14.6, 7.5, -2.4, -12.2, -15.6), (17.4, 12.8, 9.2, 5.8, 1.9, -.6, -10.6, -13.9, -17.4)) if E else ((-11.5, -7.5, .8, 9.2), (-15.4, -3.7, 13.), (-17.4, -13.4, -9.5, -5.4, -1.5, 2.8, 7.2, 11.1, 14.9))
    W.door(X(8), 2.2, 2.5, 4.8)                                        # out onto the bridge
    for y in boards:
        W.boarded(X(y))
        if y != 9.2: W.window(X(y), 5.6, 1.6, 2.9, lit=y in (-7.5, 4))
    for y in sealed:
        if y != -3.7: W.window(X(y), 1.2, 1.6, 3.1)
        if y not in (-3.7, 7.5): W.window(X(y), 5.6, 1.6, 2.9, lit=y in (-15.4, 14.6))
    if E:                                                             # the breach
        st = 4.5; br = 5; n = 8; c = (br + .5) * st; jag = [(c - 2.6, 0), (c + 2.5, 0), (c + 2.1, 1.3), (c + 2.7, 2.2), (c + 2.2, 3.6), (c + 3.0, 4.7), (c + 2.4, 6), (c + 3.2, 7.4), (c + 2.9, 9.21), (c - 3.0, 9.21), (c - 2.5, 7.6), (c - 3.1, 6.6), (c - 2.2, 5.3), (c - 2.8, 3.9), (c - 2.1, 2.8), (c - 2.7, 1.4)]
        left = [(0, 0)] + [jag[0]] + jag[:8:-1] + [(0, 9.2)]; right = [jag[1], (L, 0), (L, 9.2)] + jag[8:1:-1]; W.holes_ = W.holes
        for out, hs in ((left, [h for h in W.holes if max(p[0] for p in h) < c]), (right, [h for h in W.holes if min(p[0] for p in h) > c])): plate([out] + hs, W.t, 'ashlar', W.T(-W.t / 2))
        W.cuts.append((c - 2.1, c + 2.1, 0, 9.2)); W.solid()
        for q in range(26): p = R.choice(jag[2:]); W.bx(p[0] + R.uniform(-.25, .25), p[1] + R.uniform(-.3, .3), -.4 + R.uniform(-.2, .2), R.uniform(.35, .75), .42, R.uniform(.5, .8), 'ashlar', jag=.07)
        for s_ in (-1, 1): p = W.at(c + s_ * 3.1, 0, .9); rubble(p.x, p.y, 1.6, 1.1, 34, 0, .9, 1.1); p = W.at(c + s_ * 2.7, 0, -1.6); rubble(p.x, p.y, 1.2, .8, 22, 0, .7, .7)
        segs = ((0, X(9.6)), (X(6.4), c - 3), (c + 3, L))
        zone('door10'); leaves(W, X(8), 2.2, 2.5, 4.8)
        zone('door13'); p = W.at(c, 0, -.3); rubble(p.x, p.y, .9, 2.0, 60, 0, 1.0, 2.6)
        for q in range(6): box(W.at(c - 1.7 + q * .68, 1.7 + .3 * math.sin(q * 2.3), -.35 + .25 * math.sin(q * 1.7)), (.26, .3, 4.6), 'wood', W.rz, rx=.35 * math.sin(q * 1.9), ry=.4 * math.cos(q * 2.7))
        zone('east')
    else:
        W.door(X(5), 2.6, 2.9, 0); W.door(X(20.5), 3., 2.9, 0, frame=None); W.window(X(5), 5.6, 1.6, 2.9, lit=True); W.build(); segs = ((0, X(6.4)), (X(9.6), X(16))); zone('door12'); leaves(W, X(5), 2.6, 2.9, 0)
        zone('door9'); leaves(W, X(8), 2.2, 2.5, 4.8); zone('west')
    for y in butt:
        if y not in (7.2, 9.2): W.buttress(X(y), 7.2, .8, .8)
    for a, b in segs:
        W.band(4.9, .24, .16, a, b); W.band(9.1, .36, .3, a, b); W.parapet(9.2, a, b, .05); W.icicles(8.9, .36, a, b, 5, .9); W.icicles(4.8, .2, a, b, 3, .35)
    # outer wall and gables
    O = WALLS['outer_e' if E else 'outer_w'] = Wall((sgn * 33.5, y0 if E else y1, 0), pi / 2 if E else -pi / 2, L, 9.4, .5); Y = (lambda y: y - y0) if E else (lambda y: y1 - y)
    for y in ((-12, -8.4, -4.4, 8.2, 13.8) if E else (-12.4, -6.6, 1.2, 6, 10.4, 19)): O.window(Y(y), 5.7, 1.6, 2.9); O.window(Y(y), 1.3, 1.5, 2.6) if y != -12.4 else O.boarded(Y(y))
    if not E: slab(-40, -18, -33.5, -6, 0, 'cobble', .5, snow=1); [box((-38.6 + R.uniform(-.6, .8), y, .7), (1.6, 2., 2.2 + R.random()), 'rock', R.random() * 6, jag=.4) for y in range(-18, -5, 2)]      # the ledge under the classroom's back window
    O.build(); gab = [(0, 0), (11.5, 0), (11.5, 9.4), (5.75, 15.4), (0, 9.4)]
    S = WALLS['gable_e' if E else 'gable_w'] = Wall((22 if E else -33.5, -18, 0), 0, 11.5, 15.4, .6)
    if E: S.window(8.8, 1.3, 1.6, 3.); S.window(5.75, 6., 2.5, 5.)
    else: S.window(5.75, 6., 2.5, 5.)
    S.build(outer=gab)
    if not E: Q = WALLS['gable_n'] = Wall((-22, 25.2, 0), pi, 11.5, 15.4, .6); Q.window(5.75, 5.2, 2.5, 5.6); Q.build(outer=gab)
    cx = 18.2 + 6.75; hole = [[(cx - 3.0, -.5), (cx + 2.8, -.5), (cx + 3.1, 1.2), (cx + 2.2, 2.6), (cx + 2.5, 3.9), (cx + .8, 5.2), (cx - 1.2, 4.7), (cx - 2.4, 3.2), (cx - 3.3, 1.9)]] if E else None
    a, b = (sgn * 22.5, y0 - .2, 9.4), (sgn * 22.5, y1 + .2, 9.4); roof(a if E else b, b if E else a, (sgn, 0, 0), 5.5, 6, holes=[[(L + .4 - x, y) for x, y in hole[0]][::-1]] if E else None); roof((sgn * 33.5, y1, 9.4), (sgn * 33.5, y0, 9.4), (-sgn, 0, 0), 5.5, 6); box((sgn * 28, (y0 + y1) / 2, 15.5), (.3, L + .4, .3), 'trim'); cap((sgn * 28, (y0 + y1) / 2, 15.6), .5, L, .25)
    for yy in (-9, 7): box((sgn * 28, yy, 16), (1.1, 1.7, 3.6), 'ashlar'); box((sgn * 28, yy, 17.9), (1.4, 2., .28), 'trim', bev=.08); cap((sgn * 28, yy, 18), 1.3, 1.9, .28)
    for y in ((-15.5, -11, -3.4, 3, 7, 11, 15) if E else (-15, -11, -7, -.5, 4, 8.5, 16, 20.5)): truss(y, sgn * 33 if not E else 22.8, -22.8 if not E else 33, 9.3, 5.6, 'x')

def inside():
    # west wing, ground floor and upstairs. Stairwell to the vault behind the classroom.
    zone('z0'); slab(-33, -17.4, -22, 13.6, 0, 'floor', holes=[(-29.2, -17, -22, -14.1)]); slab(-33, 13.6, -22, 25, 0)
    for x in (-32.97, -22.83):
        for y in (-4.02, 13.02): box((x, y, 5.6), (.2, .66, 11.2), 'ashlar', snow=0, bev=0)      # where the cross walls meet the outer ones
    P = WALLS['class_lib'] = inner((-22.8, -4), (-33, -4), 0, 9.4, .6); P.door(5.2, 2.6, 2.7, 0); P.door(1.4, 2., 2.5, 4.8); P.build(outer=[(0, 0), (10.2, 0), (10.2, 9.4), (5.1, 15), (0, 9.4)])
    K = WALLS['well_w'] = inner((-29.6, -13.6), (-22.8, -13.6), 0, 4.4, .5); K.build(snow=0); D = WALLS['well_door_w'] = inner((-29.2, -17.4), (-29.2, -13.6), 0, 4.4, .4); D.door(1.95, 2.3, 2.6, 0); D.build(snow=0)
    slab(-33, -17.4, -22.8, -4, 4.8, 'wood', .35, holes=[(-31.6, -11.2, -29, -8.6)])
    Q = WALLS['lib_rope'] = inner((-22.8, 13), (-33, 13), 0, 9.4, .6); Q.door(5.2, 2.6, 2.7, 0); Q.build(outer=[(0, 0), (10.2, 0), (10.2, 9.4), (5.1, 15), (0, 9.4)])
    zone('z1'); stairs((-32.2, -1.5), (-32.2, 3.9), 1.6, 0, 4.8, 'wood', solid=False); handrail((-31.35, -1.4), (-31.35, 3.9), .1, 4.8); slab(-33, 3.9, -30.2, 13, 4.8, 'wood', .3); slab(-30.2, 10.2, -25.6, 13, 4.8, 'wood', .3); slab(-25.6, -3.4, -22.8, 13, 4.8, 'wood', .3); slab(-25.3, -4.05, -23.1, -3.35, 4.8, 'wood', .2)
    zone('door0'); leaves(P, 5.2, 2.6, 2.7, 0); zone('door1'); leaves(D, 1.95, 2.3, 2.6, 0); zone('door2'); leaves(P, 1.4, 2., 2.5, 4.8); zone('door3'); leaves(Q, 5.2, 2.6, 2.7, 0)
    # east wing
    zone('z6'); slab(22, -17.4, 33, 18, 0, holes=[(22, -17, 29.2, -14.1)]); [box((x, -.58, 5.6), (.2, .66, 11.2), 'ashlar', snow=0, bev=0) for x in (32.97, 22.83)]; P = WALLS['inf_ref'] = inner((33, -.6), (22.8, -.6), 0, 9.4, .6); P.door(5., 2.6, 2.7, 0); P.build(outer=[(0, 0), (10.2, 0), (10.2, 9.4), (5.1, 15), (0, 9.4)])
    stairs((28, 16.2), (28, 18), 3., 0, 1.4); stairs((32.1, 1.), (32.1, 6.4), 1.8, 0, 4.8, 'wood', solid=False); handrail((31.15, 1.1), (31.15, 6.4), .1, 4.8); slab(22.8, 6.4, 33, 13.2, 4.8, 'wood', .35)
    zone('z7'); K = WALLS['well_e'] = inner((22.8, -13.6), (29.6, -13.6), 0, 4.4, .5); K.build(snow=0); D = WALLS['well_door_e'] = inner((29.6, -17.4), (29.6, -13.6), 0, 4.4, .4); D.door(1.95, 2.3, 2.6, 0); D.build(snow=0); slab(22.8, -17.4, 29.6, -13.6, 4.7, 'floor', .3)
    zone('door7'); leaves(P, 5., 2.6, 2.7, 0); zone('door8'); leaves(D, 1.95, 2.3, 2.6, 0)

def vault():
    zone('z8'); F = -5; T = -2.1                                           # floor and tunnel ceiling
    slab(-11, -17, 11, -3, F); slab(-23, -17, -11, -14.1, F); slab(11, -17, 23, -14.1, F); stairs((-29.2, -15.55), (-22.2, -15.55), 2.9, 0, F, 'floor'); stairs((29.2, -15.55), (22.2, -15.55), 2.9, 0, F, 'floor')
    def side(a, b, z0, h, name=None, door=None):
        w = inner(a, b, z0, h, .5)
        if door: w.door(*door)
        w.build(snow=0)
        if name: WALLS[name] = w
    side((11, -3), (-11, -3), F, 4.6, 'vault_n'); side((-11, -17), (11, -17), F, 4.6, 'vault_s')
    side((-11, -3), (-11, -17), F, 4.6, 'vault_w', (12.55, 2.4, 2.2, 0)); side((11, -17), (11, -3), F, 4.6, 'vault_e', (1.45, 2.4, 2.2, 0))
    for s_ in (-1, 1):
        for y, d in ((-14.1, 1), (-17, -1)):
            a, b = (s_ * 11.4, y), (s_ * 29.6, y); a, b = (a, b) if (s_ > 0) == (d < 0) else (b, a); side(a, b, F, 4.96)
        box((s_ * 17., -15.55, T + .15), (12.2, 3.2, .3), 'ashlar', snow=0, bev=0); col((s_ * 17., -15.55, T + .15), (12.2, 3.2, .3)); box((s_ * 22.7, -15.55, -.95), (.8, 2.95, 1.9), 'ashlar', snow=0, bev=0); col((s_ * 22.7, -15.55, -.95), (.8, 2.95, 1.9))
    box((0, -10, -.45), (22, 14, .1), 'ashlar', snow=0, bev=0)
    # groined vault on eight piers
    for x in (-5.5, 5.5):
        for y in (-13.4, -6.6):
            cyl((x, y, F), .62, .62, .35, 'trim', 8, False, 0); cyl((x, y, F + .35), .42, .42, 1.9, 'ashlar', 8, False, 0); cyl((x, y, F + 2.25), .42, .75, .4, 'trim', 8, False, 0); col((x, y, F + 1.6), (.86, .86, 3.4))
    def rib(a, b, h=1.55, w=.3):
        n = 9; p = [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, F + 2.5 + h * math.sqrt(max(0, 1 - (2 * i / n - 1)**2))) for i in range(n + 1)]; rz = math.atan2(b[1] - a[1], b[0] - a[0])
        for u, v in zip(p, p[1:]): u, v = Vector(u), Vector(v); d = v - u; box((u + v) / 2, (d.length + .06, w, .3), 'trim', rz, ry=-math.asin(d.z / d.length), snow=0, bev=.03)
    X, Y = (-11, -5.5, 5.5, 11), (-17, -13.4, -6.6, -3)
    for i in range(4):
        for j in range(4):
            if i < 3 and 0 < j < 3: rib((X[i], Y[j]), (X[i + 1], Y[j]))
            if j < 3 and 0 < i < 3: rib((X[i], Y[j]), (X[i], Y[j + 1]))
            if i < 3 and j < 3: rib((X[i], Y[j]), (X[i + 1], Y[j + 1]), 1.75, .22); rib((X[i + 1], Y[j]), (X[i], Y[j + 1]), 1.75, .22)

def yard():
    zone('court')
    # ---- south overlook, gate and corner turret
    for a, b in ((-22, 1), (7, 18.5)): balustrade((a, -18), (b, -18), 0.1, True)
    for x in (-14.3, -6.6): pier(x, -18, 0, 1.4)
    for x in (1.2, 6.8): pier(x, -18, 0, 5.2, 1.3, False)
    A = Wall((.6, -17.6, 0), 0, 6.8, 7.2, .8); A.holes.append(arch(4.3, 5.4, 3.4, 0)); 
    plate([[(0, 5.2), (1.25, 5.2)] + arch(4.3, 5.6, 3.4, 0)[2:][::-1] + [(5.55, 5.2), (6.8, 5.2), (6.8, 6.6), (3.4, 8.2), (0, 6.6)]], .8, 'ashlar', A.T(-.4)); col((4, -18, 6.9), (6.8, .8, 1.6))
    plate([arch(4.3, 5.6, 3.4, 0, off=.02), arch(4.3, 5.6, 3.4, 0, off=-.22)], 1., 'trim', A.T(-.4), .04)
    for s_ in (-1, 1): cap((4 + s_ * 1.7, -18, 7.43), 3.7, .9, .2, ry=s_ * math.atan2(1.6, 3.4)); A.icicles(5.2, .02, 1.3, 5.5, 6, .5)
    ox, oy, r = 22.5, -20., 3.4
    for k in range(8):
        a = k * pi / 4 + pi / 8; ln = 2 * r * math.tan(pi / 8); W = Wall(Vector((ox, oy, -4)) + Vector((math.cos(a) * r - math.sin(a) * -ln / 2, math.sin(a) * r + math.cos(a) * -ln / 2, 0)), a + pi / 2, ln, 17, .6)
        if k % 2 == 0: W.window(ln / 2, 10, .8, 2.6, tr=False, lit=k == 4)
        W.build(coll=False); W.band(16.9, .5, .4); W.parapet(17, 0, ln, .1); W.icicles(16.6, .4, 0, ln)
    cyl((ox, oy, 12.8), r, r, .3, 'trim', 8, False); col((ox, oy, 5), (6, 6, 16)); cap((ox, oy, 13.05), 5.2, 5.2, .4)    # ---- frozen fountain
    fx, fy = -7, -3
    for z, r1, r2, h in ((0, 3.3, 3.3, .22), (.2, 3., 3., .55)): cyl((fx, fy, z), r1, r2, h, 'trim', 8, False)
    cyl((fx, fy, .7), 2.75, 2.75, .02, 'ice', 32, snow=0); cyl((fx, fy, .3), .55, .38, 1.9, 'trim', 12); cyl((fx, fy, 2.1), .5, 1.5, .4, 'trim', 24); cyl((fx, fy, 2.4), .3, .2, 1.2, 'trim', 12); cyl((fx, fy, 3.5), .25, .8, .28, 'trim', 20); col((fx, fy, .4), (5.6, 5.6, .8)); col((fx, fy, 1.8), (1.4, 1.4, 3.6)); cap((fx, fy, 3.76), 1.4, 1.4, .35)
    for zz, rr, n, mx in ((2.47, 1.5, 84, 1.95), (3.74, .8, 54, 1.25)):      # the overflow froze as it fell: one uneven curtain with a ragged hem, thick where most water ran
        bm = bmesh.new(); rows = []
        for v in range(6):
            f = v / 5; row = []
            for q in range(n):
                a = q / n * 2 * pi; e = Vector((math.cos(a), math.sin(a), 0)); run = noise.noise(e * 1.5 + Vector((7, 0, rr))) * .5 + .5; fine = noise.noise(e * 7.5 + Vector((0, 3, rr))) * .5 + .5; tooth = noise.noise(e * 19 * rr + Vector((5, 1, 0))) * .5 + .5
                l = mx * min(1, max(.06, (run - .28) * 1.9)) * (.55 + .45 * fine) * (1 - .55 * tooth * f); r = rr + .03 + (fine - .4) * .16 * (1 - f * .4) + (tooth - .5) * .1 - f * f * .22 * l / mx
                row.append(bm.verts.new((fx + r * e.x, fy + r * e.y, zz - l * f)))
            rows.append(row)
        for u, w in zip(rows, rows[1:]):
            for q in range(n): bm.faces.new((u[q], w[q], w[(q + 1) % n], u[(q + 1) % n]))
        for fc in bm.faces: fc.smooth = True
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); add(frombm(bm), 'ice', Matrix(), 0, True)
    # ---- floodlight masts, field gear, containment crates
    for x, y, aim in ((17.5, -14.5, (-4, 6)), (-18.5, -13.5, (2, 8))):
        for a in range(3): cyl((x + .28 * math.cos(a * 2.1), y + .28 * math.sin(a * 2.1), 0), .035, .035, 9, 'iron', 6)
        for q in range(16): box((x, y, .4 + q * .56), (.5, .03, .03), 'iron', q * 2.1, bev=0, ry=.5)
        box((x, y, .1), (1.4, 1.4, .3), 'iron', coll=True); col((x, y, 4.5), (.6, .6, 9), k='metal'); rz = math.atan2(aim[1] - y, aim[0] - x)
        for k in (-1, 0, 1):
            c = Vector((x, y, 9.1)) + Matrix.Rotation(rz, 3, 'Z') @ Vector((.1, k * .75, 0)); box(c, (.35, .62, .5), 'iron', rz, ry=.35); box(c + Matrix.Rotation(rz, 3, 'Z') @ Vector((.18, 0, -.06)), (.03, .52, .4), 'lamp', rz, ry=.35, bev=0, snow=0); cap(c + Vector((0, 0, .26)), .35, .6, .12, rz)
        LAMPS.append(dict(k='flood', p=[x, y, 9.1], t=[aim[0], aim[1], 0]))
    for x, y, s_, rz in ((-19.5, 9, 1.3, .2), (-18.2, 9.4, 1.1, -.3), (-19.2, 9.2, .8, .7), (15.5, 9.8, 1.4, .15), (17, 10.4, 1.1, -.2), (-14, -15.5, 1.2, .4), (12.5, -15.8, 1.2, -.25), (13.9, -16, 1., .3)):
        z = 1.3 if s_ == .8 else 0; box((x, y, z + s_ / 2), (s_ * 1.3, s_, s_), 'wood', rz, coll=True); cap((x, y, z + s_), s_ * 1.3, s_, .2, rz)
        for k in (-.42, .42): box(Vector((x, y, z + s_ / 2)) + Matrix.Rotation(rz, 3, 'Z') @ Vector((k * s_ * 1.3, 0, 0)), (.09, s_ + .05, s_ + .05), 'iron', rz, bev=.01)
    for x, y in ((19.4, 8.2), (20.1, 8.9), (18.9, 9.2), (-20.3, -6), (-19.6, -5.3)):
        cyl((x, y, 0), .34, .34, 1.1, 'iron', 12); [cyl((x, y, h), .365, .365, .05, 'iron', 12) for h in (.05, .38, .72, 1.05)]; cap((x, y, 1.1), .62, .62, .14); col((x, y, .55), (.6, .6, 1.1), k='metal')
    # cliff under the overlook
    for i in range(46): x = -30 + i * 1.35; box((x, -24 + R.uniform(-1.2, .8), -3 + R.uniform(-2, .6)), (R.uniform(2, 4), R.uniform(2, 4), R.uniform(3.5, 7)), 'rock', R.random() * 6, jag=.7)

def skybridge():
    """A roofed stone bridge from the library's upper floor to the ward's, over the yard on two piers. Its arcade is open to shoot through."""
    zone('court'); D = 4.8; y0, y1 = 6.5, 9.5; cy = 8.
    slab(-22.9, y0, 22.9, y1, D, 'floor', .45)
    for x in (-8., 8.):
        box((x, cy, 2.2), (1.7, 3.3, 4.4), 'ashlar', coll=True); box((x, cy, .3), (2.1, 3.7, .6), 'trim', bev=.08); box((x, cy, 2.0), (1.86, 3.46, .2), 'trim', bev=.05)
        for k in (-1, 1): box((x, cy + k * 1.8, 1.45), (.9, .5, 2.9), 'ashlar', coll=True); box((x, cy + k * 1.8, 3.0), (1.0, .6, .24), 'trim', bev=.08); cap((x, cy + k * 1.8, 3.12), .9, .55, .14)
    for a, b, lo in ((-22., -8.85, 1.7), (-7.15, 7.15, 2.0), (8.85, 22., 1.7)):
        arc = [(a + (b - a) * t, lo + (4.0 - lo) * math.sqrt(max(0, 1 - (2 * t - 1)**2))) for t in (i / 18 for i in range(19))]
        plate([[(a, 4.38)] + arc + [(b, 4.38)]], 2.9, 'ashlar', Matrix.Translation((0, cy, 0)) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0)
        for k in (-1, 1):
            for (u, v), (s_, t_) in zip(arc, arc[1:]):
                d = math.hypot(s_ - u, t_ - v); box(((u + s_) / 2, cy + k * 1.5, (v + t_) / 2 + .08), (d - .03, .16, .34), 'trim', ry=-math.atan2(t_ - v, s_ - u), bev=.02, snow=0)
    for k, y in ((-1, y0 + .16), (1, y1 - .16)):
        box((0, y + k * .14, D - .22), (45.6, .12, .24), 'trim', bev=.04); col((0, y, D + 1.75), (45.6, .3, 3.5), k='bars')
        for i in range(16):
            x = -22 + 2.75 * i; m = x + 1.375; gone = -3. < m < 3.6
            box((m, y, D + .46), (2.75, .3, .92), 'ashlar', snow=0, bev=0); box((m, y, D + .99), (2.75, .46, .14), 'trim', snow=0, bev=.03); cap((m, y + k * .2, D + 1.05), 2.6, .2, .08)
            box((x, y, D + 2.05), (.26, .34, 2.0), 'trim', snow=0, bev=.04); box((x, y, D + 1.16), (.36, .44, .22), 'trim', snow=0, bev=.04)
            if gone: box((m, y, D + 1.55), (.055, .055, 1.0), 'iron', snow=0, bev=0); continue
            top = [(x + .13 + 2.49 * t, D + 2.05 + .68 * (1 - abs(2 * t - 1)**1.8)) for t in (j / 12 for j in range(13))]
            plate([[(x, D + 3.05), (x, D + 2.05)] + top + [(x + 2.75, D + 2.05), (x + 2.75, D + 3.05)]], .26, 'trim', Matrix.Translation((0, y, 0)) @ Matrix.Rotation(pi / 2, 4, 'X'), 0, 0)
            box((m, y, D + 1.9), (.09, .09, 1.7), 'trim', snow=0, bev=.02)
        box((22, y, D + 2.05), (.26, .34, 2.0), 'trim', snow=0, bev=.04)
    for i in range(17):                                                  # the roof's frame, whole even where the slates are gone
        x = -22 + 2.75 * i; box((x, cy, D + 3.12), (.18, 3.2, .18), 'wood', snow=0, bev=.02)
        box((x, cy, D + 3.65), (.14, .14, 1.0), 'wood', snow=0, bev=.01)
        for k in (-1, 1): box((x, cy + k * .8, D + 3.66), (.14, 2.05, .16), 'wood', rx=-k * .72, snow=0, bev=.02)
    box((0, cy, D + 4.3), (45.6, .2, .2), 'trim', snow=0)
    for a, b in ((-22.4, -3.2), (3.8, 22.4)):
        roof((a, y0 + .1, D + 3.1), (b, y0 + .1, D + 3.1), (0, 1, 0), 1.45, 1.25, over=.4, th=.14); roof((b, y1 - .1, D + 3.1), (a, y1 - .1, D + 3.1), (0, -1, 0), 1.45, 1.25, over=.4, th=.14)
        col(((a + b) / 2, cy, D + 3.45), (b - a, 3.2, .3), k='roof')
    for x, k in ((-2.6, -1), (-1.2, 1), (2.9, -1), (3.4, 1)): box((x, cy + k * 1.25, D + 3.4), (.9, .14, .16), 'wood', R.uniform(-.5, .5), ry=.45 * k, jag=.02)
    for x, y, sx, sy, h in ((-1.0, 8.9, 2.4, .8, .2), (1.8, 7.1, 2.0, .7, .16), (.4, 8.0, 2.6, 1.4, .06)): cap((x, y, D), sx, sy, h)

def lids():
    """What only stops bodies: nobody lands on a roof or leaves over the edge of the yard. And flat stand-ins for the sloping roofs."""
    global COL; COL[:] = [c for c in COL if c['k'] != 'slate']; b = lambda c, s: col(c, s, k='body')
    b((0, -18.6, 20), (46, .6, 44)); b((-22.6, 0, 24.6), (.6, 36.4, 30)); b((22.6, 0, 24.6), (.6, 36.4, 30)); b((0, 18.6, 26.4), (46, .6, 27)); b((-17.5, 15.9, 40), (9.6, .4, 60)); b((4, 15.4, 24), (10.6, .4, 21))
    for x0, x1, y0, y1, z in ((-13, -7.3, 18, 30.6, 12.6), (-7.3, -1, 24.6, 30.6, 12.6), (-1, 33.5, 18, 30.6, 12.6), (-33.5, -22, -18, 25.2, 9.4), (22, 33.5, -18, -9.8, 9.4), (26, 33.5, -9.8, -3.8, 9.4), (22, 33.5, -3.8, 18, 9.4)): col(((x0 + x1) / 2, (y0 + y1) / 2, z + .15), (x1 - x0, y1 - y0, .3), k='roof')
    b((22.6, -6.75, 11), (.6, 7, 4))

def build(): ground(); hall(); tower(); wing(-1); wing(1); inside(); vault(); yard(); skybridge()
