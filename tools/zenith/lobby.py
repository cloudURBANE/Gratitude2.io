"""The ground floor of Gateway Tower: the lobby (z0), the community room (z1), the beauty salon and the fitness corner (z2).
Places are given in the game's metres, x and z (south), by at(x, z, turn, height); rz 0 faces south, pi north, pi/2 east, -pi/2 west, as in tools/school/rooms_west.py, whose small tools are used here."""
from kit import *
import importlib.util
import vending
from doors import handprint, trail, wallm, gouges
_s = importlib.util.spec_from_file_location('rooms_west', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../school/rooms_west.py')); rw = importlib.util.module_from_spec(_s); _s.loader.exec_module(rw)
G, put, flush, O, free, wb, spillsnow = rw.G, rw.put, rw.flush, rw.O, rw.free, rw.wb, rw.snowbank
LIT = ('z0', 'z1', 'z2'); N, S, E, Wt = pi, 0, pi / 2, -pi / 2
WALNUT, HONEY, STEEL, DARKM, BLACK, RUBBER = (.78, .74, .74), (1.12, 1.12, 1.08), (.92, .93, .95), (.42, .44, .47), (.2, .2, .22), (.34, .28, .25)
YELLOW, WINE, ALU, BROWN = (1.05, .94, .68), (.62, .2, .27), (.84, .86, .88), (.4, .32, .27)
CREAM, GREIGE, SLATE = (1.02, .99, .9), (.95, .91, .84), (.74, .78, .8)
at = lambda x, z, rz=0, y=0, rx=0, ry=0: G(x, -z, y, rz, rx, ry)
def pic(x, y, z, ang, w, h, px, shine=0, tilt=0, roll=0): sign('lobby', facing((x, -z, y), ang, tilt) @ Matrix.Rotation(roll, 4, 'Z'), w, h, px, shine)
def lampat(x, y, z, rgb, p, d=None, cone=0., r=.2): light((x, -z, y), rgb, p, (d[0], -d[2], d[1]) if d else None, cone, r)
def flat(x0, z0, x1, z1, y, m, st=1.3, down=False, cut=()):
    """A sheet lying on the floor or under a ceiling, in squares, so that shade has corners to live in. cut: rectangles left open."""
    def ax(a, b, q): n = max(1, round((b - a) / st)); return sorted({a, b, *[a + (b - a) * i / n for i in range(n + 1)], *[min(max(v, a), b) for c in cut for v in c[q::2]]})
    X, Z = ax(x0, x1, 0), ax(z0, z1, 1); V = [(x, -z, y) for z in Z for x in X]; w = len(X); F = []
    for j in range(len(Z) - 1):
        for i in range(w - 1):
            cx, cz = (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2
            if any(a < cx < c and b < cz < d for a, b, c, d in cut): continue
            q = (j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1); F.append(q[::-1] if down else q)
    put(V, F, m)
def splat(x, z, r, t=(.36, .075, .06), n=18, sx=1., rz=0., y=.0165):
    """Blood that has dried: a pool with a wandering edge, drops thrown out along it."""
    g = at(x, z, rz, y); k = R.random() * 90; paint(*t)
    def pool(cx, cy, r, sx, n): put([g.at(cx + math.cos(b) * q * sx, cy + math.sin(b) * q, 0) for b, q in [(i * 2 * pi / n, r * (.8 + .55 * noise.noise((math.cos(i * 2 * pi / n) * 1.6 + k, math.sin(i * 2 * pi / n) * 1.6, r)))) for i in range(n)]], [tuple(range(n))], 'drywall')
    pool(0, 0, r, sx, n)
    for _ in range(6): a = R.random() * 6.3; q = r * R.uniform(1.05, 1.7); pool(math.cos(a) * q * sx, math.sin(a) * q, r * R.uniform(.04, .13), sx, 6)
    paint()

# ---------- walls and ceilings ----------
def face(W, m, x0, y0, x1, y1, back=True, off=.012):
    """A finish on the side of a wall people see, cut cleanly round its openings: squares, so that no strip is left across a doorway."""
    H = [(min(q[0] for q in h), min(q[1] for q in h), max(q[0] for q in h), max(q[1] for q in h)) for h in W.holes]; H = [h for h in H if h[2] > x0 and h[0] < x1 and h[3] > y0 and h[1] < y1]
    ax = lambda a, b, k: (lambda c: [c[0], *[v for p, q in zip(c, c[1:]) for v in [p + (q - p) * i / max(1, round((q - p) / 1.6)) for i in range(1, max(1, round((q - p) / 1.6)) + 1)]]])(sorted({a, b, *[min(max(h[j], a), b) for h in H for j in (k, k + 2)]}))
    X, Y = ax(x0, x1, 0), ax(y0, y1, 1); w = len(X); z = -W.t - off if back else off; F = []
    for j in range(len(Y) - 1):
        for i in range(w - 1):
            cx, cy = (X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2
            if any(a < cx < c and b < cy < d for a, b, c, d in H): continue
            q = (j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i); F.append(q[::-1] if back else q)
    put([W.at(x, y, z) for y in Y for x in X], F, m)
def boards_(W, m, *a):
    """face, with the grain of timber standing upright."""
    if m != 'wood': return face(W, m, *a)
    was = dict(rw.B); rw.B.clear(); face(W, m, *a); (V, F), = rw.B.values(); rw.B.clear(); rw.B.update(was); me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.update(); add(me, m, Matrix(), 0)['grain'] = [0, 0, 1]
def lining(W, x0, x1, back, up, low, lm='wood', h=1.0, rail=STEEL, rm='steel', base=.12, top=3.5, off=.012, um='drywall', stile=0):
    """The finish of one wall: base board, a wainscot, a rail, paint above."""
    paint(*up); boards_(W, um, x0, h, x1, top, back, off); paint(*low); boards_(W, lm, x0, 0, x1, h, back, off)
    for a, b in free(W, x0, x1, h - .03, h + .04, .08): paint(*rail); wb(W, (a + b) / 2, h, .025, b - a, .07, .05, rm, back, skip='lr' if b - a > .5 else '')
    for a, b in free(W, x0, x1, 0, base, .08):
        paint(*RUBBER); wb(W, (a + b) / 2, base / 2, .02, b - a, base, .04, 'metal', back)
        if stile:
            n = max(1, round((b - a) / stile)); paint(*[c * .55 for c in low])
            for i in range(1, n): x = a + (b - a) * i / n; any(x0_ < x < x1_ for x0_, x1_ in free(W, x0, x1, 0, h, .1)) and wb(W, x, h / 2 + .04, .014, .014, h - .16, .008, 'metal', back, skip='du')
    paint()
def bare(W, x0, x1, back=True):
    """The walls as the photographs show them: off-white, a brown rubber base, a flowered paper border under the ceiling."""
    paint(*CREAM); face(W, 'drywall', x0, 0, x1, 3.5, back, .012); paint(*BROWN)
    for a, b in free(W, x0, x1, 0, .11, .08): wb(W, (a + b) / 2, .055, .012, b - a, .11, .024, 'metal', back)
    paint(); n = max(1, round((x1 - x0) / 1.2)); w = (x1 - x0) / n
    for i in range(n): sign('lobby', W.F @ (Matrix.Translation((x0 + (i + .5) * w, 3.17, -W.t - .02)) @ Matrix.Rotation(pi, 4, 'Y') if back else Matrix.Translation((x0 + (i + .5) * w, 3.17, .02))), w, .19, (108, 172, 84, 14))
def blinds(x, z, ang, w, y0=.86, y1=3.06, gone=.12, side=0):
    """Upright slats before a window, some of them torn down. side: the part of the width, 0 to 1, they are drawn back from."""
    g = at(x, z, ang); paint(.8, .8, .78); g.b((0, -.05, y1), (w + .1, .07, .06), 'metal', .01); n = int(w / .115)
    for i in range(n):
        if R.random() < gone or i / n < side: continue
        a = R.uniform(.5, 1.0) if i % 5 else R.uniform(-.2, .3); q = g.sub((-w / 2 + (i + .5) * w / n, -.05, 0), a, 0, R.choice((0, 0, 0, 0, .03, -.05))); k = R.uniform(.86, 1); paint(k, k * .98, k * .92); q.b((0, 0, (y0 + y1) / 2), (.1, .003, y1 - y0 - .04), 'gloss', skip='du')
    paint()
def fan(x, z, y, a):
    """A brass ceiling fan with dark blades, standing still."""
    g = at(x, z, a, y); paint(1.15, .86, .42); g.lathe((0, 0, -.3), [(.03, 0), (.06, .03), (.13, .07), (.14, .13), (.08, .17), (.05, .2), (.09, .26), (.1, .3)], 'steel', 14)
    for i in range(4): q = g.sub((0, 0, -.21), i * pi / 2, .0); paint(1.15, .86, .42); q.b((.19, 0, 0), (.16, .04, .012), 'steel'); paint(.42, .36, .34); q.b((.52, 0, 0), (.56, .14, .012), 'wood', rx=.2)
    paint(.8, .65, .3); g.b((.03, 0, -.45), (.005, .005, .3), 'steel'); paint()
def extinguisher(x, y, z, ang): g = G(x, -z, y, ang); paint(.95, .16, .12); g.lathe((0, -.09, -.2), [(.065, 0), (.068, .02), (.068, .32), (.03, .39)], 'gloss', 10); paint(*BLACK); g.b((0, -.1, .22), (.05, .12, .05), 'metal', .01); g.tube([(.02, -.12, .21), (.09, -.11, .1), (.08, -.1, -.1)], .011, 'metal', 4); paint()
def bookcase(x, z, rz, w=1.3, h=1.55):
    g = at(x, z, rz); paint(*HONEY); [g.b((s * (w / 2 - .015), -.15, h / 2), (.03, .3, h), 'wood') for s in (-1, 1)]; g.b((0, -.01, h / 2), (w, .02, h), 'wood'); [g.b((0, -.15, .08 + i * (h - .1) / 4), (w - .06, .29, .025), 'wood') for i in range(5)]; g.solid((0, -.16, h / 2), (w, .32, h))
    for i in range(4):
        q = -w / 2 + .05; z0 = .093 + i * (h - .1) / 4
        while q < w / 2 - .1: t = R.uniform(.03, .06); H = R.uniform(.2, .29); paint(*R.choice(((.6, .25, .22), (.3, .36, .46), (.36, .46, .36), (.8, .74, .6), (.5, .4, .3)))); R.random() < .85 and g.b((q + t / 2, -.17, z0 + H / 2), (t - .004, .2, H), 'cloth', skip='dk'); q += t
    paint()
def plain(a, b, holes=()):
    """A wall that stands already, only to hang things on: its face looks to the right of a to b (game x, z)."""
    a, b = Vector((a[0], -a[1], 0)), Vector((b[0], -b[1], 0)); d = b - a; W = Wall(a, math.atan2(d.y, d.x), d.length, 3.5, .001); W.holes = [rect(*h) for h in holes]; return W
def hung(x0, z0, x1, z1, y, gone=(), t=(1, 1, 1)):
    """A hung ceiling of 60 cm tiles that lie on the lines of the picture. gone: (x, z) of tiles that have come down."""
    s = .6; holes = [(math.floor(a / s) * s, math.floor(b / s) * s, math.floor(a / s) * s + s, math.floor(b / s) * s + s) for a, b in gone]; paint(*t); flat(x0, z0, x1, z1, y, 'ceiling', 2.4, True, holes)
    for i, (a, b, c, d) in enumerate(holes):
        paint(.8, .8, .8)
        for k in ((a, (b + d) / 2, .02, s), (c, (b + d) / 2, .02, s), ((a + c) / 2, b, s, .02), ((a + c) / 2, d, s, .02)): O().b((k[0], -k[1], y + .005), (k[2], k[3], .025), 'metal', skip='u')
        if i % 3 == 0: paint(*t); at(a + .3, d - .02, 0, y - .17, .0).b((0, 0, 0), (.58, .015, .32), 'ceiling', rx=R.uniform(-.25, .25), rz=R.uniform(-.1, .1))      # still hanging by one edge
        elif i % 3 == 1: paint(.12, .12, .13); q = R.uniform(.3, .8); O().tube([(a + .15, -b - .2, y + .2), (a + .2, -b - .25, y - q * .7), (a + .32, -b - .3, y - q), (a + .4, -b - .34, y - q * .5), (a + .45, -b - .4, y + .2)], .009, 'metal', 3)
    paint()
def debris(x, z, n=5, r=.6):
    for _ in range(n): a, q = R.random() * 6.3, r * math.sqrt(R.random()); s = R.uniform(.08, .3); paint(.85, .84, .8); at(x + math.cos(a) * q, z + math.sin(a) * q, a, .022).b((0, 0, 0), (s, s * R.uniform(.5, 1), .015), 'ceiling', rx=R.uniform(-.03, .05), jag=.012, skip='d')
def duct(a, b, y, w=.45, h=.2):
    a, b = Vector((a[0], -a[1], y)), Vector((b[0], -b[1], y)); d = b - a; g = G(*((a + b) / 2), math.atan2(d.y, d.x)); paint(.7, .72, .74); g.b((0, 0, 0), (d.length, w, h), 'metal', skip='u'); n = int(d.length / 1.4)
    for i in range(1, n): g.b((-d.length / 2 + i * d.length / n, 0, 0), (.04, w + .05, h + .05), 'metal', skip='u')
def troffer(x, z, y, rz=0, rgb=WHITE, p=2., on=True, hang=0, L=1.2, w=.6):
    """A light panel set in a hung ceiling. hang: how far one end has dropped."""
    g = at(x, z, rz, y - .012 - hang / 2, 0, math.asin(hang / L) if hang else 0); paint(.82, .82, .8)
    if hang: g.b((0, 0, .03), (L, w, .07), 'metal'); paint(.1, .1, .1); [O().tube([g.at(L / 2 - .1, k, .05), (*g.at(L / 2 - .1, k, 0).xy, y + .1)], .006, 'metal', 3) for k in (-.2, .2)]
    for s in (-1, 1): g.b((0, s * (w / 2 - .02), 0), (L, .04, .03), 'metal'); g.b((s * (L / 2 - .02), 0, 0), (.04, w, .03), 'metal')
    for s in (-1, 1): paint(*(rgb if on else (.5, .52, .54))); g.b((0, s * w * .22, -.008), (L - .1, w * .36, .012), 'glow' if on else 'gloss', skip='u')
    paint(); on and light(tuple(g.at(0, 0, -.2)), rgb, p, r=.3)
def can(x, z, y, rgb=WARM, p=1., aim=None, on=True, cone=.55):
    paint(.3, .3, .31); at(x, z, 0, y - .07).lathe((0, 0, 0), [(.075, 0), (.085, .07)], 'metal', 10, caps=False); paint(*(rgb if on else BLACK)); at(x, z, 0, y - .06).lathe((0, 0, 0), [(.07, 0), (.03, .004)], 'glow' if on else 'glassdark', 8, caps=True); paint(); on and lampat(x, y - .12, z, rgb, p, aim or (0, -1, 0), cone)
def exit_(x, y, z, ang, arrow=0, on=True):
    g = G(x, -z, y, ang); paint(.7, .7, .7); g.b((0, 0, 0), (.44, .07, .2), 'metal'); g.b((0, 0, .15), (.05, .05, .12), 'metal'); paint(); f = facing((x, -z, y), ang); sign('lobby', f @ Matrix.Translation((0, 0, .037)), .4, .16, (0, 0, 40, 16), 1.7 if on else .5)
    if on: q = f @ Vector((0, -.05, .3)); light(tuple(q), (.25, 1., .5), .07)
def flood(x, y, z, ang, p=1.6, red=False):
    """A battery lamp for when the mains fail: a box with two heads."""
    g = G(x, -z, y, ang); paint(.8, .8, .76); g.b((0, -.05, 0), (.34, .1, .16), 'metal', .02); c = (1., .2, .1) if red else (1., .9, .72)
    for s in (-1, 1): paint(.3, .3, .3); g.lathe((s * .12, -.09, .1), [(.03, 0), (.055, .07)], 'metal', 8, rx=pi / 2 + .5); paint(*c); g.lathe((s * .12, -.155, .067), [(.05, 0), (.02, .006)], 'glow', 8, rx=pi / 2 + .5)
    paint(); q = g.at(0, -.35, 0); d = g.at(0, -1, -.75) - g.at(0, 0, 0); LAMPS.append(dict(k='fire', p=list(q), c=list(c), w=p, d=list(d), cone=.35, r=.1))
def sprinkler(x, z, y): paint(.7, .68, .62); at(x, z, 0, y - .07).lathe((0, 0, 0), [(.035, 0), (.01, .02), (.035, .07)], 'steel', 5, caps=False); paint()
def heater(x, z, ang, L=1.7):
    """A hot water radiator along the foot of a wall."""
    g = at(x, z, ang); paint(.72, .72, .68); g.b((0, -.045, .14), (L, .08, .16), 'metal', .015); g.b((0, -.05, .235), (L, .1, .014), 'metal'); paint(*BLACK); g.b((0, -.087, .1), (L - .1, .006, .03), 'metal', skip='kudlr'); paint()
def thermostat(x, y, z, ang): g = G(x, -z, y, ang); paint(.85, .84, .8); g.b((0, -.015, 0), (.12, .03, .085), 'metal', .01); paint(.35, .4, .38); g.b((0, -.032, .01), (.07, .004, .03), 'glassdark'); paint()
def plateon(x, y, z, ang, w=.08, h=.12): g = G(x, -z, y, ang); paint(.88, .86, .8); g.b((0, -.006, 0), (w, .012, h), 'gloss', skip='k'); paint(.3, .3, .3); g.b((0, -.014, 0), (.02, .01, .03), 'metal', skip='k'); paint()
def framed(x, y, z, ang, w, h, px, t=WALNUT, b=.03, roll=0):
    g = G(0, 0, 0, ang, M=Matrix.Translation((x, -z, y)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(roll, 4, 'Y')); paint(*t)
    for s in (-1, 1): g.b((s * (w + b) / 2, -.015, 0), (b, .03, h + 2 * b), 'wood', skip='k'); g.b((0, -.015, s * (h + b) / 2), (w, .03, b), 'wood', skip='k')
    paint(); sign('lobby', facing((x, -z, y), ang) @ Matrix.Translation((0, 0, .012)) @ Matrix.Rotation(-roll, 4, 'Z'), w, h, px)

# ---------- things ----------
def suitcase(x, z, rz, c, w=.62, h=.42, d=.2, lie=False, y=0):
    g = at(x, z, rz, y, *((-pi / 2,) if lie else ())); g = g.sub((0, 0 if not lie else -h / 2, 0) if not lie else (0, -d / 2 * 0, 0)); paint(*c); g.b((0, 0, h / 2), (w, d, h), 'cloth', .035); paint(*[v * .6 for v in c]); [g.b((s * w * .3, 0, h / 2), (.03, d + .012, h + .012), 'cloth') for s in (-1, 1)]
    paint(.75, .68, .5); g.b((0, 0, h + .02), (.14, .025, .025), 'leather'); paint(.95, .93, .85); g.b((.12, -d / 2 - .008, h * .72), (.09, .004, .05), 'gloss', skip='k', ry=.2); paint()
def wheelchair(g, c=(.24, .3, .42), solid=False):
    paint(*STEEL)
    for s in (-1, 1):
        paint(*BLACK); g.tube([(s * .29, math.cos(a) * .3, .31 + math.sin(a) * .3) for a in [i * pi / 7 for i in range(15)]], .018, 'leather', 3); paint(*STEEL)
        g.lathe((s * .3 - .03, 0, .31), [(.03, 0), (.03, .06)], 'steel', 6, ry=pi / 2)
        for i in range(4): g.b((s * .29, 0, .31), (.005, .56, .008), 'steel', rx=i * pi / 4)
        g.tube([(s * .23, .3, .92), (s * .23, .2, .9), (s * .23, .16, .5), (s * .23, -.27, .48), (s * .23, -.33, .15), (s * .2, -.42, .1)], .012, 'steel', 3); g.tube([(s * .23, .18, .7), (s * .23, -.2, .7), (s * .23, -.24, .48)], .012, 'steel', 3)
        paint(*BLACK); g.b((s * .23, 0, .715), (.05, .3, .03), 'leather', .012); g.lathe((s * .23 - .012, -.3, .075), [(.07, 0), (.07, .025)], 'leather', 8, ry=pi / 2); g.b((s * .14, -.45, .1), (.13, .15, .012), 'metal', rx=.15); g.tube([(s * .23, .24, .92), (s * .23, .36, .93)], .017, 'leather', 4, caps=True); paint(*STEEL)
    paint(*c); g.b((0, -.04, .49), (.45, .42, .035), 'leather', .015); g.b((0, .19, .7), (.45, .03, .42), 'leather', .012, rx=-.08); paint()
    if solid: g.solid((0, 0, .45), (.7, .95, .9))
def walker(g, tb=True):
    paint(.95, .95, .97)
    for s in (-1, 1):
        g.tube([(s * .29, .22, .03), (s * .25, .18, .86), (s * .25, -.02, .9), (s * .28, -.24, .03)], .014, 'steel', 5); g.tube([(s * .27, .2, .4), (s * .27, -.15, .4)], .011, 'steel', 4)
        paint(*BLACK); g.tube([(s * .25, .17, .885), (s * .25, 0, .912)], .02, 'leather', 5, caps=True)
        if tb: paint(.85, .9, .3); [g.b((s * .285, q, .035), (.055, .055, .06), 'cloth', .02) for q in (-.24, .22)]
        paint(.95, .95, .97)
    g.tube([(-.27, .2, .62), (.27, .2, .62)], .012, 'steel', 4); g.tube([(-.275, .21, .36), (.275, .21, .36)], .012, 'steel', 4); paint()
def pad(g, c, z, m, rx=0, rz=0, crown=.0, n=16):
    """An upholstered cushion: corners rounded all ways, a seam round its middle, the top arched by what it is filled with."""
    M = g.M @ Matrix.Translation(c) @ rw.rot(rz, rx); h = Vector(z) / 2; pw = lambda v, e: math.copysign(abs(v) ** e, v); V = []
    prof = ((-pi / 2 + .02, 1), (-1.05, 1), (-.45, 1), (-.06, 1), (0, .985), (.06, 1), (.45, 1), (1.05, 1), (1.4, 1), (pi / 2 - .02, 1))
    for t, k in prof:
        e = pw(math.cos(t), .42) * k; q = pw(math.sin(t), .75)
        for i in range(n): a = 2 * pi * (i + .5) / n; x, y = pw(math.cos(a), .36) * e, pw(math.sin(a), .36) * e; V.append(M @ Vector((x * h.x, y * h.y, q * h.z + (crown * (1 - x * x) * (1 - y * y) if q > 0 else 0))))
    J = len(prof); me = bpy.data.meshes.new('pad'); me.from_pydata(V, [], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(J - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range((J - 1) * n, J * n))]); me.update()
    add(me, m, Matrix(), 0, True)['grain'] = list((M.to_3x3() @ Vector((1, 0, 0))).normalized())      # the hide is cut in one piece: its grain runs one way
def chair(g, c=WINE, m='leather'):
    """A stacking chair as they stand there: black sled legs, wine-red pads."""
    paint(*BLACK)
    for s in (-1, 1): g.tube([(s * .2, .2, .44), (s * .24, -.24, .43), (s * .24, -.27, .012), (s * .24, .29, .012), (s * .21, .17, .46), (s * .19, .25, .84)], .011, 'metal', 4)
    paint(*[v * 1.5 for v in c]); pad(g, (0, -.03, .462), (.46, .44, .06), m, crown=.012); pad(g, (0, .232, .73), (.44, .28, .05), m, rx=pi / 2 - .16, crown=.01); paint()
def folding(x, z, rz, L=2.4, w=.76, t=(1.35, 1.2, 1.), solid=True, h=.74):
    g = at(x, z, rz); paint(*t); g.b((0, 0, h - .015), (L, w, .03), 'gloss', .01); paint(.5, .5, .52); g.b((0, 0, h - .05), (L - .1, w - .1, .035), 'metal', skip='u')
    for s in (-1, 1):
        for k in (-1, 1): g.tube([(s * (L / 2 - .3), k * (w / 2 - .08), h - .05), (s * (L / 2 - .22), k * (w / 2 - .08), .012), (s * (L / 2 - .22), 0, .012)], .014, 'metal', 4)
    paint()
    if solid: g.solid((0, 0, h / 2), (L, w, h))
    return g.sub((0, 0, h))
def papers(g, w, d, n):
    for i in range(n): paint(*R.choice(((.92, .9, .84), (.86, .84, .74), (.95, .94, .9)))); g.b((R.uniform(-w, w) / 2, R.uniform(-d, d) / 2, .002 + i * .0006), (.21, .29, .0014), 'drywall', rz=R.uniform(-.8, .8), skip='d')
    paint()
def mug(g, x, y, c=(.8, .78, .72)): paint(*c); g.lathe((x, y, 0), [(.035, 0), (.04, .09)], 'gloss', 7); paint()
def bottle(g, x, y, h=.2, c=(.5, .3, .25), r=.03): paint(*c); g.lathe((x, y, 0), [(r, 0), (r, h * .7), (r * .45, h * .82), (r * .45, h)], 'gloss', 6); paint()
def carton(x, z, rz, w=.45, d=.35, h=.3, y=0, open_=False, c=(1.25, 1.02, .72)):
    c = [v * .75 for v in c]; g = at(x, z, rz, y); paint(*c); g.b((0, 0, h / 2), (w, d, h), 'drywall', skip='d'); paint(.9, .8, .6); g.b((0, 0, h + .001), (w + .002, .05, .003), 'gloss', skip='d')
    if open_: paint(*c); [g.b((0, s * (d / 2 + .06), h + .03), (w, .15, .006), 'drywall', rx=s * -.6) for s in (-1, 1)]
    paint(); return g
def cot(g, c, blanket=1, pillow=True, strewn=0):
    """A camp bed as the city hands them out: canvas on a steel frame, a gray blanket."""
    L, w = 1.9, .72; paint(.55, .57, .58)
    for s in (-1, 1): g.tube([(s * w / 2, -L / 2, .42), (s * w / 2, L / 2, .42)], .015, 'metal', 5, caps=True)
    for y in (-.75, 0, .75):
        for s in (-1, 1): g.b((0, y, .21), (w * 1.12, .02, .02), 'metal', ry=s * .55)
    paint(.8, .84, .64); q = R.random(); g.sheet(lambda u, v: ((u - .5) * w, (v - .5) * L, .435 - .035 * math.sin(pi * u) * (.6 + .4 * math.sin(v * 9 + q))), 4, 5, 'cloth', False); put([g.at(sx * w / 2, sy * L / 2, .42) for sx, sy in ((-1, -1), (-1, 1), (1, 1), (1, -1))], [(0, 1, 2, 3)], 'cloth')
    if pillow: paint(.84, .82, .76); g.soft([(L / 2 - .4 + i * .11, .47 + .02 * (i in (1, 2))) for i in range(4)], .5, .12, 'cloth')
    if blanket:
        paint(*c); q = R.uniform(0, 9); e = R.uniform(.1, .45) if strewn else .0
        def f(u, v): x = (u - .5) * (w + .34) + e * (1 - v); a = abs(x) - w / 2; z = .455 + .02 * math.sin(v * 13 + q + u * 3) + .012 * math.sin(u * 17 + q); return (x if a < 0 else math.copysign(w / 2 + .02 + a * .12, x), -L / 2 + v * (1.25 if not strewn else .95) + .05 * math.sin(u * 5 + q), z if a < 0 else max(.03, z - a * 1.5))
        g.sheet(f, 8, 6, 'cloth')
    paint()
def armchair(g, c, w=.78, solid=True):
    paint(*c); g.b((0, 0, .27), (w, .74, .24), 'leather', .03); g.b((0, -.03, .43), (w - .26, .62, .12), 'leather', .04); g.b((0, .32, .62), (w, .16, .5), 'leather', .05, rx=-.12); [g.b((s * (w / 2 - .06), -.02, .5), (.13, .7, .22), 'leather', .04) for s in (-1, 1)]; paint(.5, .4, .3); [g.b((a * (w / 2 - .08), b * .3, .075), (.05, .05, .15), 'wood') for a in (-1, 1) for b in (-1, 1)]; paint()
    if solid: g.solid((0, .02, .4), (w, .8, .8))
def bag(x, z, y, rz, L=.52):
    c = R.uniform(.8, 1.); paint(.98 * c, .88 * c, .66 * c); g = at(x, z, rz + pi / 2, y); g.soft([(-L / 2, .06), (-L / 4, .085), (L / 4, .085), (L / 2, .06)], .3, .16, 'cloth'); paint()
def monitor(g, x, y, w=.5, rz=0, dead=True):
    q = g.sub((x, y, 0), rz); paint(*BLACK); q.b((0, .02, .008), (.22, .16, .016), 'metal'); q.b((0, .04, .1), (.04, .03, .2), 'metal'); q.b((0, 0, .3), (w, .035, .32), 'metal', .008); paint(.5, .55, .6); q.b((0, -.019, .302), (w - .04, .004, .28), 'glassdark', skip='k'); paint()
def rag(g, c, w=.5, d=.5, n=6):
    """A blanket or coat let fall: folds standing up, hem on the floor."""
    paint(*c); q = R.random() * 9
    def f(u, v): e = min(1, 5 * min(u, 1 - u, v, 1 - v)); k = 1 - .3 * math.sin(pi * u) * math.sin(pi * v); return ((u - .5) * w * (.8 + .25 * math.sin(v * 5 + q)) + .05 * math.sin(v * 11 + q), (v - .5) * d * (.8 + .25 * math.sin(u * 6 + q * 2)), .012 + e * (.022 + .05 * abs(noise.noise((u * 3.1 + q, v * 3.1, q)))) * k * 1.6)
    g.sheet(f, n + 2, n + 2, 'cloth', False); paint()
def tape(pts, h=.075, sag=.0):
    """Barrier tape through the points (x, y, z of the game)."""
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); n = max(2, round(L / .5))
        for i in range(n):
            P = []
            for t in (i / n, (i + 1) / n): p = [a[k] + (b[k] - a[k]) * t for k in range(3)]; P.append(Vector((p[0], -p[2], p[1] - sag * math.sin(pi * t))))
            u = (i % 3) * 36 + .5
            for f in (1, -1):
                p, q = (P[0], P[1]) if f > 0 else (P[1], P[0]); me = bpy.data.meshes.new('q'); zz = Vector((0, 0, h / 2)); me.from_pydata([p - zz, q - zz, q + zz, p + zz], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='uv')
                for j, (s, t) in enumerate(((u, 163.5), (u + 35, 163.5), (u + 35, 150.5), (u, 150.5))): uv.data[j].uv = (s / 512, 1 - t / 512)
                me.update(); add(me, 'sign', Matrix(), 0)
def twig(g, z, h, n=7):
    """A weeping fig that has had no water for a long while: a forked trunk, thin hanging twigs, the last leaves dry and curled, the rest on the soil under it."""
    for _ in range(n * 21): R.random()      # what stands after it in the room keeps its place
    q = random.Random(int(h * 1000) + n); U = q.uniform; BARK = (.60, .66, .66); V3 = lambda *a: Vector(a)
    def leaf(p, d, l):
        """Pointed, folded along its rib and rolled in at the tip, as fig leaves dry."""
        d = d.normalized(); sd = d.cross(V3(U(-.3, .3), U(-.3, .3), 1)); sd = sd.normalized() if sd.length > .05 else V3(1, 0, 0); up = sd.cross(d).normalized(); sd = (sd + up * U(-.7, .7)).normalized(); up = sd.cross(d).normalized(); w, f, c = l * U(.17, .24), U(.25, .7), U(.05, .3)
        rib = [p, p + d * l * .3 + up * l * .04, p + d * l * .68, p + d * l * .97 - up * l * c]; e = [[rib[k] + sd * x * w * v + up * w * f * v for k, v in ((1, 1), (2, .72))] for x in (-1, 1)]; P = [g.at(*v) for v in rib + e[0] + e[1]]
        T = q.random(); k = U(.5, .85); paint(*[v * k for v in ((.62, .47, .27) if T < .5 else (.50, .36, .20) if T < .8 else (.50, .50, .26))]); F = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (0, 6, 1), (1, 6, 7, 2), (2, 7, 3)]; put(list(P), F, 'drywall', True); put(list(P), [v[::-1] for v in F], 'drywall', True)
    def limb(p, d, l, rad, fall, k=5, side=5):
        P = [p]; d = d.normalized()
        for i in range(k): d = (d + V3(U(-.16, .16), U(-.16, .16), U(-.10, .10) - fall * (i / k))).normalized(); P.append(P[-1] + d * l / k)
        paint(*BARK); g.tube(P, [rad * (1 - .72 * i / k) for i in range(k + 1)], 'wood', side); return P
    T = limb(V3(0, 0, z - .03), V3(.05, .02, 1), h, .036, 0, 9, 8); paint(*BARK); g.lathe((0, 0, z - .02), [(.062, 0), (.045, .035), (.036, .08)], 'wood', 8, caps=False)
    for i in range(n + 2):
        t = .34 + .62 * i / (n + 1); j = t * 9; b = T[int(j)].lerp(T[min(int(j) + 1, 9)], j % 1); a = i * 2.4 + U(-.3, .3); L = U(.42, .62) * (1.25 - .65 * t); B_ = limb(b, V3(math.cos(a), math.sin(a), 1.1 + t), L, .013 * (1.35 - .6 * t), .55)
        for m_ in range(4):
            u = 1.6 + m_ * 1.1; c = B_[int(u)].lerp(B_[min(int(u) + 1, 5)], u % 1); a2 = a + (-1) ** m_ * U(.5, 1.1); C = limb(c, V3(math.cos(a2), math.sin(a2), U(.1, .6)), U(.16, .3), .0042, 1.3, 4, 3)
            for v in range(1, 5):
                if q.random() < .62: leaf(C[v], (C[v] - C[v - 1]).normalized() * .5 + V3(U(-.5, .5), U(-.5, .5), -1), U(.065, .10))
    for _ in range(16): a, d = U(0, 6.3), U(.08, .3); leaf(V3(math.cos(a) * d, math.sin(a) * d, z + .022), V3(U(-1, 1), U(-1, 1), U(-.05, .05)), U(.06, .09))
    paint()

# ---------- the lobby ----------
def relief():
    """The landmark: the ore docks, the lift bridge and a laker, cut from plate and hung over the elevators when the tower opened."""
    F = facing((.2, -1.066, 2.42), N); P = lambda pts, z, t, m='steel', c=STEEL: (paint(*c), plate([pts], t, m, F @ Matrix.Translation((0, 0, z)), 0, 0)); B_ = lambda x, y, w, h, z, m='steel', c=STEEL, r=0: (paint(*c), G(0, 0, 0, M=F).b((x, y, z), (w, h, .02), m, rz=r, skip='d'))
    P(rect(-3.3, 0, 3.3, 1.02), .015, .03, 'floor', (.42, .5, .6))
    for y in (-.01, 1.03): B_(0, y, 6.68, .05, .04, 'steel', (.6, .6, .62))
    for x in (-3.32, 3.32): B_(x, .51, .05, 1.08, .04, 'steel', (.6, .6, .62))
    P([(-3.3, .3), (-3.3, .74), (-2.8, .82), (-2.1, .7), (-1.5, .78), (-.9, .66), (-.2, .7), (.5, .56), (1.2, .5), (1.9, .38), (3.3, .32), (3.3, .3)], .04, .02, 'floor', (.75, .9, 1.05))      # the hill
    for i, x in enumerate((-2.95, -2.6, -2.25, -1.85, -1.4, -1.05)): B_(x, .52 + (i * 7 % 3) * .05, .12, .2 + (i * 5 % 4) * .07, .056, 'metal', (.62, .64, .62))
    # water, in long bright bars
    for i in range(6):
        y = .27 - i * .045; x = -3.25
        while x < 3.1: L = min(R.uniform(.5, 1.5), 3.25 - x); B_(x + L / 2, y, L - .07, .022, .05 + .004 * i, 'steel', (.55 + .05 * i, .62 + .04 * i, .68 + .03 * i)); x += L
    # the dock: a long deck on trestles, its pockets and chutes
    B_(-.95, .72, 3.0, .07, .09, 'metal', (1.0, .72, .5)); B_(-.95, .6, 3.0, .035, .085, 'metal', (.9, .62, .42))
    for i in range(15): x = -2.4 + i * .207; B_(x, .47, .028, .46, .08, 'metal', (1.0, .74, .52)); B_(x + .1, .47, .016, .5, .075, 'metal', (.7, .5, .36), .38 if i % 2 else -.38); i % 2 == 0 and B_(x + .05, .54, .03, .3, .1, 'steel', (.8, .8, .82), -.5)
    # the laker, low and long
    P([(.0, .3), (.1, .19), (2.0, .19), (2.12, .22), (2.12, .34), (1.98, .315), (.12, .31)], .115, .03, 'metal', (.62, .16, .12)); B_(.2, .37, .16, .1, .115, 'steel', (1, 1, 1)); B_(.2, .435, .1, .04, .115); B_(1.86, .38, .24, .13, .115, 'steel', (1, 1, 1)); B_(1.9, .49, .06, .11, .115, 'metal', BLACK)
    for i in range(8): B_(.45 + i * .16, .325, .1, .025, .12)
    # the bridge that lifts
    for x in (2.32, 3.02):
        for s in (-.045, .045): B_(x + s, .56, .02, .68, .09, 'metal', (1.2, 1.22, 1.25))
        for i in range(6): B_(x, .27 + i * .115, .13, .013, .09, 'metal', (1.05, 1.08, 1.1), .7 if i % 2 else -.7)
    B_(2.67, .87, .74, .03, .1, 'metal', (1.2, 1.22, 1.25)); B_(2.67, .62, .72, .022, .1, 'metal', (1.2, 1.22, 1.25)); B_(2.67, .54, .72, .03, .1, 'metal', (1.2, 1.22, 1.25))
    for i in range(6): B_(2.37 + i * .12, .58, .013, .1, .1, 'metal', (1.1, 1.1, 1.12), .8 if i % 2 else -.8)
    paint(); flush()
def desk():
    """The front desk: whoever sat here had the cameras, the keys and the telephone."""
    g = at(7.12, -.65, N); w = 3.46; paint(*WALNUT); g.b((0, 0, .53), (w, .5, 1.06), 'wood', skip='du'); paint(.5, .52, .54); g.b((0, 0, 1.08), (w + .04, .62, .045), 'terrazzo', .012); paint(*RUBBER); g.b((0, 0, .05), (w + .01, .51, .1), 'metal', skip='du'); paint(*STEEL); g.b((0, -.253, .84), (w, .012, .02), 'steel'); g.b((0, -.253, .22), (w, .012, .02), 'steel')
    for i in range(1, 6): paint(.4, .34, .3); g.b((-w / 2 + i * w / 6, -.252, .53), (.012, .008, .6), 'wood')
    pic(7.12, .53, -.912, N, 1.9, .245, (96, 0, 124, 16))
    paint(*HONEY); b = at(7.12, -.05, N); b.b((0, 0, .73), (w, .7, .035), 'wood', .01); paint(.36, .36, .38)
    for x in (-1.5, .2, 1.5): b.b((x, 0, .36), (.42, .6, .7), 'metal', .008); paint(*STEEL); [b.b((x, .305, z), (.12, .015, .015), 'steel') for z in (.2, .42, .62)]; paint(.36, .36, .38)
    t = b.sub((0, 0, .75), pi); monitor(t, -.75, -.02, .52, .1); monitor(t, -.15, .03, .52, -.08); papers(t.sub((.8, -.05, 0)), .6, .3, 6); paint(*BLACK); t.b((-.45, -.24, .012), (.44, .15, .022), 'metal', .006); t.b((.42, .0, .03), (.2, .22, .05), 'metal', .01); t.b((.62, -.22, .03), (.06, .22, .04), 'metal', .015); t.tube([(.42, -.08, .05), (.5, -.2, .06), (.6, -.14, .04)], .006, 'metal', 3); mug(t, 1.1, .1)
    c = at(7.12, -.65, N, 1.105); papers(c.sub((.9, .0, 0)), .5, .15, 4); paint(.2, .24, .3); c.b((.3, -.02, .015), (.36, .26, .03), 'leather', .006); pic(5.95, 1.25, -.8, N, .32, .15, (220, 0, 36, 16), 0, .2); paint(.3, .3, .3); c.b((1.17, -.12, .05), (.34, .012, .16), 'metal', rx=-.2)
    # the lamp still burns on the building's battery
    paint(.25, .3, .28); c.lathe((-1.3, .12, 0), [(.09, 0), (.08, .02), (.012, .03), (.012, .32)], 'metal', 10); c.lathe((-1.3, .05, .3), [(.13, 0), (.05, .1), (.03, .13)], 'metal', 10, rx=.3); paint(*WARM); c.lathe((-1.3, .03, .31), [(.1, 0), (.03, .02)], 'glow', 8, rx=.3); paint(); light(tuple(c.at(-1.3, .02, .24)), WARM, 1.7, r=.12); halo(tuple(c.at(-1.3, .02, .3)), WARM, .45)
    g.solid((0, .0, .55), (w, .6, 1.1)); b.solid((0, .02, .37), (w, .72, .75))
    # an office chair, pushed over as they ran
    q = at(6.1, 1.05, .7, .26, 0, 1.45); office(q)
    # on the wall behind: key cabinet, cameras, the order
    e = G(8.88, -.62, 1.55, Wt); paint(.5, .54, .56); e.b((0, -.05, 0), (.5, .1, .6), 'metal', .008); e.sub((.25, -.1, 0), -1.9).b((-.25, 0, 0), (.5, .02, .6), 'metal', .005); paint(1.1, .9, .5)
    for i in range(5):
        for j in range(4): R.random() < .5 and e.b((-.18 + i * .09, -.104, .2 - j * .13), (.018, .008, .05), 'steel', skip='k')
    for i, z in enumerate((-.35, .35)): m = G(8.86, -z - .35 + .3, 2.62, Wt, .0); paint(*BLACK); m.b((0, -.16, 0), (.62, .05, .4), 'metal', .012); m.b((0, -.07, 0), (.06, .16, .06), 'metal'); paint(.5, .55, .6); m.b((0, -.188, 0), (.57, .006, .35), 'glassdark', skip='k')
    paint()
def office(g):
    paint(*BLACK); [g.b((math.cos(a) * .16, math.sin(a) * .16, .06), (.32, .045, .035), 'metal', rz=a) for a in [i * 2 * pi / 5 for i in range(5)]]; g.lathe((0, 0, .06), [(.03, 0), (.025, .36)], 'steel', 6); paint(.26, .3, .34); g.b((0, 0, .46), (.48, .46, .08), 'cloth', .03); g.b((0, .25, .78), (.44, .06, .5), 'cloth', .025, rx=-.12); paint(*BLACK); [g.b((s * .27, .02, .62), (.05, .26, .03), 'leather') for s in (-1, 1)]; [g.b((s * .27, .06, .53), (.03, .05, .18), 'metal') for s in (-1, 1)]; paint()
def mail():
    """The mail lounge: brushed aluminium units, each in a frame of its own, a small door for every apartment and larger lockers for parcels."""
    x, z0 = -6.868, 1.55; W, H, B = 2.85, 1.42, .52; g = G(x, -(z0 + W / 2), B, E); AL = (.86, .87, .88)
    paint(.40, .30, .23); g.b((0, -.05, -.2), (W + .3, .10, .64), 'wood', .01); paint(.30, .23, .18); g.b((0, -.065, .135), (W + .34, .14, .035), 'wood', .008)      # the units sit on a brown base with a ledge
    U = [(-1.065, 4, 11, 0), (-.355, 4, 11, 0), (.355, 4, 11, 0), (1.065, 2, 5, 1)]; uw = .706
    for ux, nx, ny, parcel in U:
        y0 = .17; paint(*[v * .72 for v in AL]); g.b((ux, -.02, y0 + H / 2), (uw, .04, H), 'metal', 0)
        paint(*AL)      # the frame stands proud of the doors
        for s in (-1, 1): g.b((ux + s * (uw / 2 - .016), -.05, y0 + H / 2), (.032, .10, H), 'steel', .006); g.b((ux, -.05, y0 + H / 2 + s * (H / 2 - .016)), (uw, .10, .032), 'steel', .006)
        iw, ih = uw - .07, H - .07; cw, ch = iw / nx, ih / ny
        for i in range(nx):
            for j in range(ny):
                q = R.random(); X, Y = ux + (i + .5 - nx / 2) * cw, y0 + .035 + (j + .5) * ch; v = R.uniform(.78, .94)
                if q > (.06 if not parcel else .15):
                    paint(v, v * 1.0, v * 1.0); g.b((X, -.062, Y), (cw - .007, .018, ch - .007), 'steel', .002, skip='kd'); paint(.16, .16, .17); g.b((X + cw * .5 - .026, -.073, Y), (.015, .006, .015), 'metal', skip='kdulr')
                    if not parcel: paint(.93, .93, .9); g.b((X - cw * .16, -.0725, Y + ch * .2), (.05, .003, .017), 'drywall', skip='kdulr')
                else:
                    paint(.07, .07, .08); g.b((X, -.044, Y), (cw - .01, .004, ch - .01), 'metal', skip='kdulr'); paint(v, v, v); g.sub((X - cw / 2 + .006, -.062, Y), R.uniform(-2.3, -1.2), 0, 0).b((cw / 2 - .006, 0, 0), (cw - .01, .012, ch - .01), 'steel')
                    if q < .04: paint(.9, .88, .8); g.b((X, -.075, Y - .02), (.12, .09, .012), 'drywall', rx=.25, rz=R.uniform(-.3, .3))
    paint(.36, .38, .41); g.b((0, -.05, H + .33), (W + .12, .1, .26), 'metal', .01); pic(x + .102, B + H + .33, z0 + W / 2, E, .66, .22, (60, 0, 36, 12))
    paint(*COOL); g.b((0, -.14, H + .185), (W - .2, .05, .02), 'glow'); paint(.6, .6, .6); g.b((0, -.14, H + .205), (W - .1, .08, .025), 'metal'); light((x + .4, -(z0 + .8), 1.98), COOL, .2, r=.2); light((x + .4, -(z0 + 2.05), 1.98), COOL, .2, r=.2)
    for i in range(26): a, d = R.uniform(0, 6.3), R.random(); paint(*R.choice(((.92, .9, .82), (.9, .84, .66), (.8, .86, .9)))); at(x + .2 + d * 1.5, z0 + R.uniform(0, 3), a, .014 + i * .0004).b((0, 0, 0), (.22, .11, .002), 'drywall', skip='d')
    # sorting shelf across from the boxes, parcels nobody fetched
    s = at(-3.13, 3.1, Wt); paint(*WALNUT); s.b((0, -.22, .86), (1.9, .44, .04), 'wood', .01); [s.b((k * .92, -.21, .43), (.04, .4, .85), 'wood') for k in (-1, 1)]; s.b((0, -.2, .3), (1.82, .38, .03), 'wood'); s.solid((0, -.22, .45), (1.9, .44, .9)); pic(-3.137, 1.5, 3.1, Wt, .42, .3, (192, 80, 28, 20)); paint()
    carton(-3.36, 2.5, .1, .4, .3, .24, .88); carton(-3.33, 3.0, -.2, .28, .24, .18, .88); carton(-3.36, 3.7, .05, .5, .34, .3, .88, True); carton(-3.36, 2.7, 1.6, .36, .5, .32, .315); carton(-3.36, 3.5, 1.5, .34, .6, .25, .315)
def shaft():
    """The right-hand elevator fell. What is left: rails, slack cable, and the crushed roof of the car jammed under the sill, its hatch forced from below."""
    paint(.38, .38, .4)
    for a, b in (((.32, 5.38), (.32, 1.32)), ((3.28, 1.32), (3.28, 5.38)), ((3.28, 5.38), (.32, 5.38))): W = plain(a, b); face(W, 'concrete', 0, 0, W.L, 3.6, False, .012)
    paint(.05, .05, .055); flat(.32, 1.32, 3.28, 5.38, 3.56, 'metal', 1.5, True)                                                   # nothing but dark above
    paint(.5, .5, .52); flat(.34, 1.3, 3.26, 5.36, .02, 'metal', .8); paint(.6, .55, .5); g = at(1.65, 2.7)
    for s in (-1, 1): g.b((s * .78, -.4, .05), (.12, 2.9, .07), 'rust', skip='d'); g.b((s * 1.48, -.3, 1.8), (.07, .12, 3.5), 'steel'); g.b((s * 1.56, -.3, 1.8), (.1, .05, 3.5), 'metal')
    for x, y, a, b in ((0, -1.55, 1.5, .08), (0, -2.0, 1.4, -.05), (0, 1.0, 1.3, .07)): paint(.55, .52, .5); g.b((x, y, .05), (a, .1, .06), 'rust', rz=b)
    paint(.07, .06, .06); put([g.at(math.cos(i * pi / 6) * .62 * (1 + .1 * math.sin(i * 5)), math.sin(i * pi / 6) * .55, .026) for i in range(12)], [tuple(range(12))], 'earth')
    for i in range(12): a = i * pi / 6; paint(.5, .5, .52); g.sub((math.cos(a) * .66, math.sin(a) * .6, .07), a, 0, -R.uniform(.25, .8)).b((0, 0, 0), (.24, .3, .012), 'metal', jag=.02)      # the plate peeled up round the hole
    paint(.2, .19, .18)
    for i, (x, y) in enumerate(((-.25, -.95), (-.05, -.95), (.15, -.95), (.33, -.95))): g.tube([(x, y, 3.55), (x + .02, y, 2.0 - i * .25), (x + .06 * (i - 1), y + .04, 1.2 - i * .1), (x + .22 * (i - 1), y - .15, .6), (x + .3 * (i - 1), y - .3, .09), (x + .5 * (i - 1.4), y - .62, .06)], .013, 'metal', 4)
    paint(.45, .45, .47); g.b((0, -1.3, .22), (.7, .5, .35), 'metal', .03, rz=.2, rx=.1); paint(1., .22, .12); g.b((1.2, 1.2, 2.55), (.1, .12, .16), 'glow'); paint(.3, .3, .3); g.b((1.2, 1.2, 2.66), (.14, .16, .05), 'metal'); g.b((1.27, 1.2, 2.55), (.05, .16, .2), 'metal'); light((2.75, -1.5, 2.45), (1., .16, .08), 1.1, r=.1); paint()
    # its doors: one torn out on the floor, one buckled in the frame
    d = at(3.05, .1, .5, .035, 0, .02); paint(.8, .8, .82); bent(d, .8, 2.1, True); d = at(2.42, 1.2, 0, 0); bent(d.sub((-.09, .02, 0), 1.25), .3, 2.18, False)
def bent(g, w, h, lie):
    f = lambda u, v: ((u - .5) * w, (v - .5) * h, .012 + .07 * math.exp(-((v - .55) * 6)**2) * (1 - .6 * u)) if lie else ((u - .5) * w, .16 * math.exp(-((v - .42) * 5)**2) * (.4 + u), v * h)
    g.sheet(f, 3, 9, 'steel', True)
def vestibule():
    """The draught lobby inside the street doors. The sliding pair stands open; the glass on the west side is gone."""
    x0, x1, z0, z1, H = -1.1, 3.1, -8.2, -6.7, 2.7; paint(*ALU); g = O()
    P = lambda x, z, y, a, b, c: g.b((x, -z, y), (a, b, c), 'metal')
    for x in (x0, x1):
        for z in (-8.13, -7.45, z1): P(x, z, H / 2, .08, .08, H)
        for y in (.1, 1.05, H - .06): P(x, (z0 + z1) / 2, y, .07, 1.5, .2 if y < .2 else .06 if y < 2 else .12)
        col((x, -(z0 + z1) / 2, H / 2), (.09, 1.55, H), k='bars'); zone('panes')
        for z in (-7.79, -7.07):
            if x > 0 or z < -7.5: quad(Matrix.Translation((x, -z, 1.4)) @ Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X'), .66, 2.5, 'pane')
        zone('z0')
    for s, x in ((-1, -.5), (1, 2.5)): P(x, z1, H / 2, .08, .1, H); P((x + (x0 if s < 0 else x1)) / 2, z1, .1, .6, .07, .2); P((x + (x0 if s < 0 else x1)) / 2, z1 + .07, .06, .62, .05, .1); P(x - s * .04, z1 + .07, H / 2, .06, .05, H - .1); P((x0 if s < 0 else x1), z1 + .07, H / 2, .06, .05, H - .1); col(((x + (x0 if s < 0 else x1)) / 2, -z1, H / 2), (.66, .14, H), k='bars'); zone('panes'); quad(facing(((x + (x0 if s < 0 else x1)) / 2, -z1, 1.4), S), .55, 2.5, 'pane'); zone('z0')
    P(1, z1 + .02, H + .06, 4.3, .24, .22); paint(*STEEL); P(1, z1 + .145, H + .06, 4.3, .01, .16); paint(*BLACK); P(1, z1 + .16, H + .02, .16, .05, .06); paint(*GREIGE)
    for x in (x0, x1): P(x, (z0 + z1) / 2, H + .42, .12, 1.5, .8)
    P(1, z1, H + .52, 4.3, .12, .7); hung(x0, z0, x1, z1, H + .05); troffer(1, -7.45, H + .05, 0, COOL, .6); exit_(1, 2.95, -6.6, S)
    paint(.26, .27, .29); flat(x0 + .05, z0, x1 - .05, z1, .012, 'carpet', .8); flat(-.4, z1, 2.4, -4.6, .013, 'carpet', .9); paint(*STEEL); P(1, z1 + .07, .012, 4.1, .12, .02)
    spillsnow(-.72, 7.6, .0, .75, 1.1, .13); spillsnow(2.7, 7.4, .0, .7, 1.4, .16); spillsnow(.6, 8.0, .0, 1.5, .4, .04)
    for i in range(34): a = R.random() * 6.3; paint(.55, .7, .72); q = at(-1.15 + R.gauss(-.25, .28), -7.05 + R.gauss(.1, .28), a, .014); s = R.uniform(.02, .09); put([q.at(0, 0, 0), q.at(s, 0, 0), q.at(s * .3, s * .8, .002)], [(0, 1, 2)], 'gloss')
    paint()
def lobby():
    zone('z0'); n = lambda x: 22 - x; wx = lambda z: 8.2 - z
    WN, WS, WC, WL, C = WALLS['n0'], WALLS['s0'], WALLS['w_community'], WALLS['w_salon'], WALLS['core0']; wal = dict(up=GREIGE, low=WALNUT, stile=.82)
    north = {**wal, 'up': YELLOW}; lining(WN, n(9) + .12, n(3.1), True, **north); lining(WN, n(-1.1), n(-7) - .12, True, **north); lining(WN, n(3.1), n(-1.1), True, (.5, .52, .55), (.42, .44, .47), 'metal'); lining(WS, 15.12, 30.88, True, **wal); lining(WC, 0, 16.4, False, **wal); lining(WL, 0, 16.4, True, **wal)
    lining(C, -.12, 6.52, True, up=WALNUT, low=WALNUT, h=.95, um='wood', stile=0, top=2.4); paint(*STEEL)
    for x in (.0, 3.1, 3.72, 5.6): x and wb(C, x if x != 5.6 else 5.58, 1.2, .016, .02, 2.36, .012, 'steel', True)
    core_ = dict(up=SLATE, low=WALNUT, stile=.82); lining(plain((-3.12, 1.08), (-3.12, 5.62)), 0, 4.54, False, **core_); lining(plain((3.52, 5.62), (3.52, 1.08)), 0, 4.54, False, **core_); lining(plain((-3.12, 5.62), (3.52, 5.62)), 0, 6.64, False, **core_)
    paint(*STEEL); [O().b((x, -z, 1.75), (.05, .05, 3.5), 'steel') for x in (-3.12, 3.52) for z in (1.08, 5.62)]
    # floor: the terrazzo of 1972 with a dark border and a dark field before the elevators
    paint(.52, .54, .58)
    for a in ((-6.88, -8.2, -6.2, 8.2), (8.2, -8.2, 8.88, 8.2), (-6.2, 7.5, 8.2, 8.2), (-6.2, -8.2, -1.1, -7.5), (3.1, -8.2, 8.2, -7.5), (-3.12, .55, 3.52, 1.08), (-3.65, .55, -3.12, 6.15), (3.52, .55, 4.05, 6.15), (-3.12, 5.62, 3.52, 6.15)): flat(*a, .01, 'terrazzo', 2.)
    paint(.95, .78, .42)
    for a in ((-6.2, -7.5, -6.17, 7.5), (8.17, -7.5, 8.2, 7.5), (-6.2, 7.47, 8.2, 7.5)): flat(*a, .012, 'steel', 4)
    # ceiling: low round the edge, a raised field in the middle with ducts showing where tiles have gone
    lo, x0, x1, z0, z1 = 3.28, -3.6, 4.2, -6.0, 1.08; gone = ((-5.2, -4.9), (-4.6, -4.9), (-4.6, -4.3), (-5.0, 5.1), (6.6, 5.0), (6.6, 5.6), (7.2, 5.6), (1.5, 6.8), (2.1, 6.8), (5.1, -6.8), (-5.4, .2))
    for a in ((-6.88, -8.2, x0, 8.2), (x1, -8.2, 8.88, 8.2), (x0, -8.2, -1.1, z0), (3.1, -8.2, x1, z0), (-1.1, -6.6, 3.1, z0), (x0, 5.62, x1, 8.2), (x0, z1, -3.12, 5.62), (3.52, z1, x1, 5.62)): hung(*a, lo, [q for q in gone if a[0] < q[0] < a[2] and a[1] < q[1] < a[3]], (.95, .94, .9))
    paint(*GREIGE)
    for c, s in (((x0, -(z0 + z1) / 2), (.05, z1 - z0)), ((x1, -(z0 + z1) / 2), (.05, z1 - z0)), (((x0 + x1) / 2, -z0), (x1 - x0, .05))): O().b((*c, 3.42), (*s, .3), 'drywall', skip='u')
    duct((-5.6, -8), (-5.6, 8), 3.47); duct((6.9, -8), (6.9, 8), 3.47); duct((-6, 6.9), (8, 6.9), 3.48, .3, .16); paint(.7, .2, .15); O().tube([(-4.9, 8, 3.42), (-4.9, -8, 3.42)], .03, 'metal', 6); O().tube([(5.3, 8, 3.42), (5.3, -8, 3.42)], .03, 'metal', 6)
    for x, z in ((-5, -5.8), (6, -5), (-5, 3.5), (6, 2.5), (-2, 7), (5, 7)): sprinkler(x, z, lo)
    for x, z in ((-1.2, -3), (2, -3)): sprinkler(x, z, 3.6)
    flush()
    # light: the raised field, the relief, islands along the edge, dead panels between them
    troffer(-1.5, -4.2, 3.59, 0, WHITE, .75); troffer(2.2, -1.8, 3.59, 0, on=False); lampat(2.2, 3.3, -1.8, COOL, .55); troffer(2.2, -4.2, 3.59, 0, on=False);      # the second is the failing one: the game lights it (client/zenith.js)
    troffer(-1.5, -1.8, 3.59, 0, on=False, hang=.34)
    for x in (-2.2, .2, 2.6): can(x, -.35, 3.6, WARM, 1.7, (0, -.42, 1.35), cone=.45); paint(*BLACK)
    for x, z, o, p in ((-5.1, -6.3, 0, 0), (6.6, -5.7, 0, 0), (6.3, -2.7, 1, .5), (-5.1, -.9, 0, 0), (-5.1, 6.9, 0, 0), (6.3, 3.3, 0, 0), (.3, 6.9, 0, 0)): troffer(x, z, lo, 0 if abs(x) < 4 else pi / 2, WHITE if p != 1. else COOL, p, bool(o))
    exit_(-6.8, 2.62, -3, E); exit_(8.8, 2.62, -3, Wt); flood(-6.87, 2.8, -5.1, E, .55); flood(3.53, 2.75, 4.4, E, .9, True); flood(-3.13, 2.75, 5.0, Wt, .8, True)
    relief(); desk(); mail(); shaft(); vestibule(); flush()
    for x in (-4.6, 6.4): lampat(x, 2.1, -7.85, (.42, .58, 1.), .7, (0, -.45, 1), .25, .1)
    for x in (-5.2, 6.1): lampat(x, 2.4, 7.9, (.42, .58, 1.), .45, (0, -.55, -1), .3, .1)
    # the lifts' front: indicator, call plate, directory, notice
    for x in (-1.5, 1.65): pic(x, 2.375, 1.03, N, .26, .13, (40, 0, 20, 12), .75); paint(*BLACK); at(x, 1.075, N, 2.375).b((0, -.02, 0), (.3, .04, .17), 'metal')
    plateon(.13, 1.15, 1.06, N, .13, .3); framed(-2.78, 1.6, 1.05, N, .45, .6, (0, 16, 48, 64), STEEL); pic(.1, 1.62, 1.045, N, .28, .36, (192, 16, 28, 36), 0, 0, .06)
    # two columns: one in a planter, one with the Guard's sandbags at its foot
    def column(x, z, r=.29):
        g = at(x, z); paint(*SLATE); g.lathe((0, 0, 0), [(r, 0), (r, 3.6)], 'metal', 32, caps=False); paint(*RUBBER); g.lathe((0, 0, 0), [(r + .02, 0), (r + .02, .14), (r, .14)], 'metal', 32, caps=False); paint(*STEEL); g.lathe((0, 0, 3.4), [(r + .03, 0), (r + .03, .2)], 'steel', 32); [g.lathe((0, 0, q), [(r + .006, 0), (r + .006, .02)], 'steel', 32, caps=False) for q in (1.2, 2.4)]
    column(-3.2, -2.2); column(4.6, -3.4); col((4.6, 3.4, 1.8), (.6, .6, 3.6)); col((-3.2, 2.2, 1.8), (.6, .6, 3.6)); col((-3.2, 2.2, .26), (1.7, 1.7, .52)); g = at(-3.2, -2.2)
    paint(.7, .72, .75)
    for s in (-1, 1): g.b((s * .78, 0, .26), (.14, 1.7, .52), 'terrazzo', .015); g.b((0, s * .78, .26), (1.43, .14, .52), 'terrazzo', .015)
    paint(.42, .34, .27); flat(-3.92, -2.92, -2.48, -1.48, .43, 'earth', .5); twig(g.sub((-.5, .5, 0)), .42, 1.7); twig(g.sub((.52, .48, 0), 2), .42, 1.3, 6); twig(g.sub((.5, -.5, 0), 4), .42, 1.55); pass
    for lay, (n_, o) in enumerate(((4, 0), (4, .06), (3, .24), (3, .2), (2, .5))):
        for i in range(n_): x = 5.15 + o + i * .5; bag(x, -3.4 - .1 * math.sin((x - 5) * 1.6), .0 + lay * .14, R.uniform(-.12, .12))
    for i in range(3): bag(5.02 + .03 * i, -3.02 + .05 * i, i * .14, 1.45)
    col((5.95, 3.42, .36), (2.05, .42, .72)); bag(7.35, -3.75, 0, .9); g = at(5.6, -2.85, .3); paint(.42, .46, .3); g.b((0, 0, .1), (.32, .18, .2), 'metal', .01); g.b((0, .12, .2), (.32, .02, .18), 'metal', rx=-.4)
    for i in range(26): paint(1.4, 1.1, .5); at(5.6 + R.gauss(0, .5), -2.7 + R.gauss(0, .35), R.random() * 6, .02).b((0, 0, 0), (.045, .009, .009), 'steel', skip='d')
    # a sofa, a low table; walkers and bags left at the door
    s = at(-6.42, .2, E); paint(.34, .4, .46); s.b((0, 0, .26), (1.9, .8, .22), 'cloth', .03); s.b((0, .3, .6), (1.9, .2, .52), 'cloth', .05, rx=-.1); [s.b((k * .88, -.02, .46), (.16, .78, .3), 'cloth', .04) for k in (-1, 1)]; [s.b((k * .39, -.06, .42), (.76, .62, .14), 'cloth', .04, rz=k * .02) for k in (-1, 1)]; s.solid((0, 0, .42), (1.9, .84, .84)); rag(s.sub((.3, -.2, .49), .4), (.62, .3, .28), .7, .6); framed(-6.865, 1.95, .2, E, 1.05, .66, (108, 102, 56, 36), WALNUT, .035)
    walker(at(-1.75, -7.75, .2)); walker(at(-2.5, -7.8, -.1)); col((-2.12, 7.8, .45), (1.4, .6, .9)); q = at(-1.2, -1.0, .6, .27, 0, pi / 2); walker(q)
    for a in ((3.55, -7.85, .1, (.55, .4, .32)), (4.15, -7.8, -.15, (.3, .36, .42)), (4.75, -7.85, .05, (.62, .3, .26))): suitcase(*a)
    suitcase(3.7, -7.8, .2, (.34, .4, .34), .56, .38, .18, y=.45); suitcase(4.4, -7.35, .5, (.5, .46, .4), .5, .36, .18); col((4.2, 7.75, .42), (1.75, .8, .84)); suitcase(3.0, -5.2, .8, (.42, .34, .3), .6, .4, .2, lie=True, y=.11); rag(at(3.35, -5.55, .3, .01), (.5, .52, .6), .7, .5); rag(at(2.75, -4.75, 1.3, .01), (.75, .7, .62), .5, .45)
    for x, z in ((4.7, -5.2), (-5.4, -4.6), (6.9, 5.3), (1.8, 6.6), (-5.2, .1)): debris(x, z)
    # the south side, over the lake: wheelchairs in a row, waiting for a bus that did not come back
    for i, x in enumerate((-1.9, -.75, .5)): wheelchair(at(x, 7.72, E if i != 2 else E + .25), R.choice(((.24, .3, .42), (.3, .2, .2), (.2, .22, .24)))); 
    col((-.7, -7.8, .45), (3.5, .74, .9)); q = at(6.9, 6.4, .9, .3, 0, pi / 2); wheelchair(q); col((6.75, -6.4, .3), (1.0, .95, .6)); rag(at(6.2, 5.7, .3, .01), (.38, .5, .44), .9, .8, 6); pic(0, 1.75, 5.65, S, .75, .54, (96, 16, 56, 40)); framed(-1.6, 1.72, 5.65, S, 1.0, .64, (164, 102, 56, 36)); pic(1.9, 1.7, 5.65, S, .48, .64, (48, 16, 48, 64), 0, 0, -.03)
    for x in (-5.2, 6.1): heater(x, 8.18, N, 2.3); blinds(x, 8.17, N, 2.4, gone=.2, side=.25 if x > 0 else 0)
    for x in (-4.6, 6.4): heater(x, -8.18, S, 1.8)
    # boards and small things on the walls
    g = G(8.865, 5.6, 1.6, Wt); pic(8.862, 1.62, -5.6, Wt, .6, .8, (48, 16, 48, 64)); thermostat(8.87, 1.45, -1.35, Wt); plateon(8.87, 1.15, -4.75, Wt); plateon(-6.87, 1.15, -1.35, E); thermostat(-6.87, 1.5, -4.65, E); framed(8.862, 1.95, 6.3, Wt, 1.0, .64, (164, 102, 56, 36), WALNUT); paint(.85, .1, .08); G(8.86, 4.7, 1.4, Wt).b((0, -.03, 0), (.12, .05, .14), 'metal', .008); paint()
    q = at(-6.45, 7.75); paint(.45, .47, .5); q.lathe((0, 0, 0), [(.2, 0), (.27, .5), (.24, .5), (.23, .44)], 'terrazzo', 12); paint(.4, .32, .26); q.lathe((0, 0, .43), [(.23, 0), (.01, .02)], 'earth', 10, caps=False); twig(q, .43, 1.5); q.solid((0, 0, .3), (.55, .55, .6))
    light((-6.32,-2.98,2.39),(.98,.79,.56),1.1,(-.6,0,-.8),.56)
    flush(); lobby_traces(); vending.build()

def lobby_traces():
    """What happened here: somebody dragged toward the open shaft, hands that caught at its frame, a barricade by the street doors thrust aside from outside."""
    zone('z0')
    trail([(-.2, -6.3), (.5, -4.6), (1.2, -2.6), (1.7, -.9), (1.65, .7)], .36)
    for x, y, a, q in ((.62, 1.22, -.35, .32), (.5, .92, .2, .0), (2.72, 1.05, .5, .42)): handprint(wallm(x, y, 1.045 if x < 1 else 1.04, pi, a), 1.1, q, left=x > 1)
    handprint(wallm(-6.872, 1.35, -1.45, E, .2), 1.1, .5); handprint(wallm(-6.872, 1.18, -1.2, E, -.4), 1.05, .2, left=True)
    gouges(wallm(-6.872, 1.75, -4.52, E, .1), .65)
    flush()

# ---------- the community room ----------
def piano(x, z, rz):
    g = at(x, z, rz); w = 1.5; c = (.62, .46, .36); paint(*c); g.b((0, .06, .62), (w, .36, 1.24), 'wood', .012); g.b((0, .04, 1.26), (w + .05, .44, .04), 'wood', .01); [g.b((s * (w / 2 - .03), -.24, .36), (.06, .34, .72), 'wood', .01) for s in (-1, 1)]; g.b((0, -.24, .68), (w, .36, .06), 'wood', .01); [g.b((s * (w / 2 - .03), -.24, .76), (.06, .34, .12), 'wood', .01) for s in (-1, 1)]
    paint(.95, .92, .84); g.b((0, -.3, .725), (w - .14, .16, .03), 'gloss'); paint(*BLACK)
    for i in range(36):
        if i % 7 not in (2, 6): g.b((-w / 2 + .1 + i * .0365, -.262, .748), (.017, .095, .016), 'gloss', skip='dk')
    for i in range(1, 12): g.b((-w / 2 + .07 + i * .113, -.381, .73), (.004, .002, .03), 'metal', skip='kdulr')
    paint(.75, .56, .44); g.b((0, -.135, .98), (w - .1, .03, .42), 'wood', .008, rx=-.06); g.b((0, -.17, .84), (.7, .06, .02), 'wood'); papers(g.sub((.05, -.165, .98), 0, pi / 2 - .1), .3, .06, 2); paint(1.2, 1., .5); [g.b((s * .07, -.2, .09), (.05, .14, .02), 'steel') for s in (-1, 0, 1)]
    paint(.55, .42, .33); b = at(x - .95, z + .1, rz + .15); b.b((0, 0, .47), (.75, .34, .06), 'leather', .02); [b.b((a * .32, c_ * .12, .22), (.05, .05, .44), 'wood') for a in (-1, 1) for c_ in (-1, 1)]; g.solid((0, -.06, .63), (w, .7, 1.26)); paint(); return g
def kitchen():
    """Behind the pass-through: a small kitchen that fed the shelter until the gas went off. Nobody gets in, one only looks."""
    zone('z1'); H = 3.5; x = -19.4; W = WALLS['w_kitchen'] = inner((x, -8.2 + 16.4 - 0), (x, 2.4), 0, H, .16)      # its face looks west
    W.holes.append(rect(1.1, 1.06, 4.5, 2.3)); W.cuts.append((1.1, 4.5, 1.06, 2.3)); W.build('drywall'); col((x, 5.4, 1.68), (.1, 3.4, 1.24), k='bars'); D = inner((-21.7, 2.4), (x + .08, 2.4), 0, H, .16); D.build('drywall')
    bare(W, 0, 5.8); bare(D, 0, 2.38, False)
    paint(.9, .92, .88); face(W, 'tile', 0, 0, 5.8, 3.3, False, .01); w = plain((-21.7, -2.48), (-21.7, -8.2)); face(w, 'tile', 0, 0, 5.72, 3.3, False, .012); w = plain((-21.7, -8.2), (-19.48, -8.2)); face(w, 'tile', 0, 0, 2.2, 3.3, False, .012); paint(.8, .74, .66); flat(-21.7, -8.2, -19.48, -2.48, .01, 'lino'); hung(-21.7, -8.2, -19.48, -2.48, 3.28)
    paint(*STEEL); g = at(x, -5.4, E); g.b((0, 0, 1.04), (3.5, .78, .045), 'metal', .01); [g.b((s * 1.72, 0, 1.68), (.06, .22, 1.24), 'metal') for s in (-1, 1)]; g.b((0, 0, 2.33), (3.5, .26, .3), 'metal', .01)
    paint(.72, .74, .76)
    for i in range(5): g.b((0, 0, 2.14 - i * .055), (3.36, .03, .05), 'metal', skip='')                                              # the shutter, stuck part way down
    # on the counter: soup pots, trays, a stack of bowls
    paint(.62, .63, .65); q = at(x, -4.4, 0, 1.065); q.lathe((0, 0, 0), [(.19, 0), (.2, .3), (.21, .3), (.19, .3), (.18, .2)], 'metal', 12); q.b((.2, 0, .24), (.06, .1, .02), 'metal'); q.b((-.2, 0, .24), (.06, .1, .02), 'metal'); paint(.35, .22, .1); q.lathe((0, 0, .2), [(.18, 0), (.01, .001)], 'gloss', 10, caps=False)
    for i, z in enumerate((-5.1, -5.4, -5.75)): q = at(x + .08, z, 0, 1.065); paint(.86, .84, .78); [q.lathe((0, 0, k * .022), [(.045, 0), (.08, .05)], 'gloss', 8, caps=False) for k in range(4 + i)]
    paint(.4, .5, .46); at(x + .1, -6.4, .1, 1.075).b((0, 0, 0), (.36, .48, .02), 'gloss', .006); paint(.4, .5, .46); at(x + .1, -6.38, -.2, 1.097).b((0, 0, 0), (.36, .48, .02), 'gloss', .006)
    # range with its hood, a steel fridge, shelves
    r = at(-21.35, -5.2, E); paint(.5, .5, .52); r.b((0, 0, .46), (1.2, .66, .92), 'metal', .012); paint(*BLACK); r.b((0, -.335, .4), (1., .01, .45), 'glassdark', skip='k'); [r.lathe((a * .3, b * .17, .92), [(.11, 0), (.11, .02)], 'metal', 8) for a in (-1, 1) for b in (-1, 1)]; [r.lathe((-.45 + i * .18, -.34, .8), [(.025, 0), (.02, .03)], 'metal', 6, rx=pi / 2) for i in range(6)]; paint(.75, .76, .78); r.b((0, .02, 2.05), (1.5, .72, .34), 'metal', .03); r.b((0, .15, 2.7), (.5, .4, 1.1), 'metal'); paint(.3, .3, .32); r.lathe((-.3, .17, .94), [(.15, 0), (.15, .24)], 'metal', 10); r.lathe((.3, -.17, .94), [(.14, 0), (.16, .07)], 'metal', 10); paint(*WARM); r.b((0, -.1, 1.875), (.5, .12, .02), 'glow'); light(tuple(r.at(0, -.35, 1.75)), WARM, .3, r=.2)
    f = at(-21.3, -7.3, E); paint(.78, .8, .82); f.b((0, 0, 1.0), (.95, .75, 2.0), 'metal', .02); paint(.3, .3, .3); f.b((0, -.378, 1.25), (.93, .004, .015), 'metal'); paint(*STEEL); f.b((-.38, -.41, 1.5), (.025, .04, .4), 'metal'); f.b((-.38, -.41, 1.0), (.025, .04, .35), 'metal'); s = at(-21.45, -3.6, E); paint(.6, .62, .64)
    for y in (.3, .8, 1.3, 1.8): s.b((0, 0, y), (1.2, .42, .025), 'metal'); [carton(-21.45, -3.6 + R.uniform(-.1, .1) + k * .32, 1.57, .24, .3, R.uniform(.16, .3), y + .015, c=R.choice(((1.2, 1., .7), (.8, .5, .4), (.7, .8, .75)))) for k in (-1, 0, 1) if R.random() < .7]; paint(.6, .62, .64)
    for a in (-1, 1): [s.b((a * .58, b * .19, 1.), (.03, .03, 2.), 'metal') for b in (-1, 1)]
    # its door, and beside it the board
    d = at(-20.55, -2.305, 0); paint(*HONEY); d.b((0, 0, 1.03), (.92, .05, 2.05), 'wood', .008); [d.b((0, -.03, .3 + i * .05), (.6, .016, .03), 'wood', rx=.5, skip='k') for i in range(10)]; paint(*BROWN); [d.b((k * .5, 0, 1.05), (.08, .07, 2.12), 'metal') for k in (-1, 1)]; d.b((0, 0, 2.1), (1.08, .07, .08), 'metal'); paint(*STEEL); d.b((.36, -.06, 1.03), (.12, .025, .025), 'metal'); paint(); flush()
def aid():
    """The aid station along Superior Street, between the windows."""
    x = -14.5; t = folding(x, -7.75, 0, 3.3, .74); paint(.86, .87, .84); q = R.random(); g = at(x, -7.75, 0, .745)
    g.sheet(lambda u, v: ((u - .5) * 3.36, (-.5 + v) * .8 if v > .3 else -.4 - .02 * math.sin(u * 40), 0.004 if v > .3 else -.55 * (1 - v / .3) - .03 * math.sin(u * 13 + q)), 22, 4, 'cloth', True); paint()
    pic(x, 1.95, -8.183, S, .95, .95, (152, 16, 40, 40)); pic(x + 1.15, 1.75, -8.183, S, .72, .5, (152, 56, 40, 28), 0, 0, .04); pic(x - 1.05, 1.8, -8.183, S, .42, .5, (136, 138, 28, 34), 0, 0, -.03)
    r = t.sub((-1.15, .05, .01), .15); paint(.3, .32, .32); r.b((0, 0, .15), (.44, .18, .3), 'metal', .015); pic(*[(lambda v: (v.x, v.z, -v.y))(r.at(0, -.094, .15))][0], .15, .4, .27, (0, 164, 36, 28), .95); paint(*STEEL); r.tube([(.18, .05, .3), (.3, .1, .95)], .004, 'steel', 3); r.tube([(-.16, 0, .3), (-.16, 0, .36), (.16, 0, .36), (.16, 0, .3)], .009, 'metal', 4)      # the shelter's radio
    carton(x - .55, -7.7, .1, .42, .3, .26, .75, True, (1.3, 1.25, 1.15)); [bottle(t, .1 + i * .085, .1 + .05 * (i % 2), .17, R.choice(((.62, .32, .2), (.8, .8, .76), (.36, .46, .5)))) for i in range(6)]
    for i in range(5): paint(.88, .87, .82); t.lathe((.8 + i * .1, .12, .01), [(.045, 0), (.045, .09)], 'cloth', 7)
    paint(.8, .82, .84); t.b((.95, -.16, .02), (.4, .26, .03), 'steel', .01); papers(t.sub((.35, -.17, .008)), .5, .15, 4); paint(.9, .5, .12); t.b((1.4, 0, .13), (.34, .22, .24), 'gloss', .02); paint(.9, .9, .86); t.b((1.4, -.112, .13), (.14, .004, .04), 'gloss'); t.b((1.4, -.112, .13), (.04, .005, .14), 'gloss')
    # under and beside it: oxygen, a drip stand, a screen
    for i in range(3): paint(.25, .5, .34); at(x + 1.95 + i * .0, -8.0 + i * .19, 0).lathe((0, 0, 0), [(.085, 0), (.085, .72), (.03, .82), (.03, .88)], 'metal', 9)
    s = at(-16.45, -7.6, .1); paint(*STEEL); s.tube([(0, 0, .05), (0, 0, 1.95), (.14, 0, 1.98)], .012, 'steel', 5); [s.b((0, 0, .04), (.5, .03, .03), 'steel', rz=a) for a in (.3, 1.87)]; paint(.75, .8, .78); s.b((.14, 0, 1.82), (.12, .03, .22), 'gloss', .02); s.tube([(.14, 0, 1.7), (.1, -.05, 1.2), (.22, -.1, .8)], .005, 'gloss', 3)
    col((-14.45, 7.78, .5), (4.3, .78, 1.)); carton(x - 1.2, -7.75, .1, .5, .4, .35); carton(x + .3, -7.8, -.1, .55, .42, .38, 0, True); flush()
def water(x, z, rz, h=4, w=1.1, d=.95):
    g = at(x, z, rz); paint(1.1, .95, .75)
    for s in (-1, 0, 1): g.b((0, s * .4, .05), (w, .09, .08), 'wood')
    for i in range(6): g.b((-w / 2 + .08 + i * (w - .16) / 5, 0, .115), (.11, d, .02), 'wood')
    H = .235 * h; paint(.6, .66, .7); g.b((0, 0, .125 + H + .002), (w - .04, d - .04, .004), 'gloss', skip='d')
    for a, L, o in ((0, w - .04, d / 2 - .02), (pi, w - .04, d / 2 - .02), (pi / 2, d - .04, w / 2 - .02), (-pi / 2, d - .04, w / 2 - .02)):
        for i in range(2): M = g.M @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation(((i - .5) * L / 2, -o, .125 + H / 2)) @ Matrix.Rotation(pi / 2, 4, 'X'); paint(); sign('lobby', M, L / 2, H, (220, 48, 36, 32))
    g.solid((0, 0, (.125 + H) / 2), (w, d, .125 + H)); paint(); return H + .13
def community():
    zone('z1'); n = lambda x: 22 - x; WN, WS, WC = WALLS['n0'], WALLS['s0'], WALLS['w_community']; 
    bare(WN, n(-7.12), n(-19.32)); bare(WS, 2.6, 14.88); bare(WC, 0, 16.4); bare(plain((-21.7, 1), (-21.7, -2.32)), 0, 3.3, False)
    ST = inner((-21.7, -1), (-19.28, -1), 0, 3.5); ST.holes = [rect(.1, 0, 2.1, 2.3)]; bare(ST, 0, 2.42); bare(plain((-19.28, 8.2), (-19.28, .88)), 0, 7.32, False)
    # green carpet from wall to wall
    paint(.72, .9, .85); flat(-19.28, 1.0, -7.12, 8.2, .01, 'carpet'); flat(-21.7, -2.32, -19.32, .88, .01, 'carpet'); flat(-19.32, -8.2, -7.12, 1.0, .01, 'carpet')
    lo = 3.28; gone = ((-15.3, 3.4), (-15.9, 3.4), (-15.3, 4.0), (-9.5, -5.4), (-10.1, -5.4), (-17.7, -.7), (-12.0, 6.9)); hung(-19.32, -8.2, -7.12, .88, lo, gone[3:6], (.98, .97, .9)); hung(-19.28, .88, -7.12, 8.2, lo, gone[:3] + gone[6:], (.98, .97, .9)); hung(-21.7, -2.32, -19.32, .88, lo, (), (.98, .97, .9))
    duct((-18.6, 3.7), (-7.3, 3.7), 3.47, .5); duct((-9.8, -8), (-9.8, 3.4), 3.47); paint(.7, .2, .15); O().tube([(-17.4, 8, 3.42), (-17.4, -8, 3.42)], .03, 'metal', 6)
    for x in (-17, -13, -9.4):
        for z in (-5.6, -.3, 5.2): sprinkler(x, z, lo)
    for x, z, rz, o, p, h in ((-14.4, -6.3, 0, 1, .75, 0), (-9.0, -5.1, 0, 0, 0, 0), (-16.2, .9, 0, 0, 0, 0), (-12.0, .9, 0, 0, 0, .3), (-17.4, 4.5, 0, 0, 0, 0), (-12.6, 4.5, 0, 0, 0, .4), (-8.4, 5.1, 0, 0, 0, 0), (-20.4, -.6, 0, 0, 0, 0), (-18.0, -4.5, 0, 0, 0, 0)): troffer(x, z, lo, rz, WHITE, p, bool(o), h)
    exit_(-7.2, 2.62, -3, Wt); exit_(-20.6, 2.62, .85, N); flood(-7.13, 2.75, .2, Wt, .12); flush()
    kitchen(); aid(); t = water(-8.15, -7.45, 0, 4)
    q = at(-8.3, -7.45, .2, t); paint(.5, .54, .58); q.b((0, 0, .05), (.4, .3, .1), 'cloth', .02); carton(-9.35, -7.8, .3, .5, .4, .4)
    # the long tables, set for supper, then for lists of names
    SEATS = WINE, WINE
    for x, z in ((-12.0, .85), (-16.25, .85)):
        t = folding(x, z, 0, 2.4, .76, solid=False); col((x, -z, .42), (2.4, 1.62, .84))
        for i in range(3):
            for s in (-1, 1):
                if R.random() < .84: chair(at(x - .75 + i * .75 + R.uniform(-.06, .06), z + s * (.52 + R.uniform(0, .1)), (0 if s < 0 else pi) + pi + R.uniform(-.2, .2)), SEATS[(i + (x < -14)) % 2])
        papers(t.sub((.3, 0, 0)), 1.1, .3, 7); mug(t, -.8, .15); mug(t, -.5, -.2, (.4, .3, .28)); mug(t, .95, .2); bottle(t, -.95, -.12, .22, (.6, .7, .74), .035)
    pic(-12.6, .84, .52, N, .4, .18, (220, 16, 36, 16), 0, .25); pic(-11.4, .84, .52, N, .4, .18, (220, 32, 36, 16), 0, .25); q = at(-14.15, 2.1, .4, .23, 0, pi / 2); chair(q, SEATS[0]); q = at(-10.2, -5.0, 2, .24, 0, -pi / 2); chair(q, SEATS[1])
    # beds: two rows by the stair wall, two by the lobby wall
    GRAY = (.78, .78, .8); blankets = (GRAY, (.6, .68, .84), (.85, .42, .36), GRAY, (.72, .76, .58), GRAY, (.6, .68, .84), GRAY); k = 0
    for z, e in ((4.7, 0), (7.1, pi)):
        for i, x in enumerate((-18.78, -17.78, -16.78)): cot(at(x, z, e), blankets[k], 1, R.random() < .8, k in (1, 5)); k += 1
    col((-17.8, -5.9, .28), (2.95, 4.4, .56)); suitcase(-18.28, 5.9, 1.4, (.34, .28, .26), .5, .36, .18); suitcase(-17.25, 3.9, .1, (.3, .38, .44), .44, .34, .16); rag(at(-16.05, 3.25, .5, .01), GRAY, 1.1, .8, 6)
    for x in (-8.7, -7.65): cot(at(x, 2.1, pi), blankets[k], 1, True, k == 7); k += 1
    col((-8.17, -2.1, .28), (1.85, 1.95, .56)); q = at(-13.4, 3.55, 1.1, .36, 0, pi / 2); cot(q, GRAY, 0, False); col((-13.4, -3.55, .3), (1.9, .9, .6), .45); lantern_(-18.28, 4.1, 0, .35); lantern_(-8.17, 1.25, 0, .25); lantern_(-11.6, .95, .76, .4); lantern_(-16.0, .75, .76, .15)
    for x in (-18, -11): lampat(x, 2.0, -7.9, (.3, .5, 1.), .85, (0, -.45, 1), .25, .1)      # the night outside the boards
    for x in (-14, -10): lampat(x, 2.4, 7.9, (.3, .5, 1.), .7, (0, -.55, -1), .3, .1)
    handprint(wallm(-19.262, 1.3, 1.25, E, .15), 1.1, .35); gouges(wallm(-7.135, 1.8, -1.35, Wt, -.15), .55)
    # the small stage, its curtain and the piano
    paint(1.1, .95, .8); g = at(-8.66, 6.35); g.b((0, 0, .1), (3.08, 3.7, .2), 'wood', .012, skip='d'); paint(.62, .22, .2); flat(-10.12, 4.58, -7.14, 8.12, .212, 'carpet', 1.2); col((-8.66, -6.35, .1), (3.08, 3.7, .2), k='floor'); piano(-7.45, 6.3, Wt); 
    paint(.56, .16, .16)
    for a, b in ((4.6, 5.35), (7.25, 8.1)): z = (a + b) / 2; c = G(-7.2, -z, .22, Wt); c.sheet(lambda u, v, L=b - a: ((u - .5) * L, -.06 - .045 * math.sin(u * L * 26), v * 2.85), 14, 2, 'cloth', False)
    paint(.7, .66, .5); O().tube([(-7.26, -4.5, 3.1), (-7.26, -8.15, 3.1)], .02, 'steel', 6, caps=True); l = at(-9.6, 7.6, .5 + pi, .2); paint(.75, .56, .42); l.b((0, 0, .55), (.5, .36, 1.1), 'wood', .012); l.b((0, 0, 1.14), (.58, .46, .04), 'wood', .01, rx=.25); l.solid((0, 0, .55), (.55, .42, 1.15)); chair(at(-9.4, 5.1, 2.2, .2), SEATS[1])
    # the folding wall that used to part the room, pushed together against the lobby side
    paint(.62, .52, .4); O().b((-13.2, -1.02, 3.24), (12.1, .09, .07), 'wood'); paint(.84, .82, .74); [O().b((-7.2 - i * .075, -1.02, 1.62), (.012, .24, 3.16), 'gloss', rz=.35 if i % 2 else -.35) for i in range(12)]; paint(.6, .6, .58); O().b((-8.1, -1.02, 1.62), (.05, .26, 3.16), 'metal'); col((-7.62, -1.02, 1.62), (1., .26, 3.2))
    bookcase(-19.3, -3.05, E); fan(-14.7, -.9, lo, .3); fan(-14.6, 6.3, lo, .8); extinguisher(-19.25, 1.45, 2.9, E); q = G(-7.14, 5.2, 2.72, Wt); paint(*BLACK); q.b((0, -.12, 0), (.34, .24, .52), 'metal', .03); paint(.5, .5, .5); q.b((0, -.243, .2), (.3, .006, .04), 'gloss'); q.b((0, -.243, -.2), (.3, .006, .04), 'gloss')
    for x, k in ((-10, 0), (-14, .35), (-18, 0)): blinds(x, 8.17, N, 2.6, side=k)
    # chairs in stacks, a dead television over them, boards
    for i in range(6): chair(at(-7.5, -.75, Wt, i * .085), SEATS[0])
    col((-7.5, .75, .7), (.6, .55, 1.4)); m = G(-19.27, -2.3, 2.35, E); paint(*BLACK); m.b((0, -.25, 0), (1.05, .06, .62), 'metal', .015, rx=.0); m.b((0, -.1, 0), (.1, .25, .1), 'metal'); paint(.5, .55, .6); m.b((0, -.284, .0), (.99, .006, .56), 'glassdark', skip='k')
    pic(-19.268, 1.65, 1.45, E, .7, .55, (96, 56, 56, 44)); framed(-7.135, 1.9, 3.45, Wt, 1.05, .67, (108, 102, 56, 36), HONEY); pic(-7.135, 1.75, -5.3, Wt, .56, .75, (48, 16, 48, 64), 0, 0, .02); pic(-7.135, 1.7, -6.2, Wt, .46, .56, (164, 138, 28, 34), 0, 0, -.05); thermostat(-7.135, 1.5, -1.3, Wt); plateon(-7.135, 1.15, -4.65, Wt)
    pic(-12, 2.78, 8.18, N, .36, .36, (192, 52, 28, 28)); paint()
    for x in (-10, -14, -18): heater(x, 8.18, N, 2.5)
    for x in (-11, -18): heater(x, -8.18, S, 1.8)
    # blankets in heaps, bottles, the burrow through the floor
    burrow(-13.5, -6, 0); debris(-15.4, 3.4, 7, .7); debris(-9.8, -5.3, 5); debris(-12, 6.9, 4)
    for x, z in ((-11.6, -1.2), (-16.9, -4.2), (-9.9, 3.5), (-15.6, 2.4)): rag(at(x, z, R.random() * 6, .012), R.choice((GRAY, (.84, .76, .64), (.6, .68, .84))), .8, .6)
    for i in range(9): bottle(at(R.uniform(-17, -9), R.uniform(-5.5, -.2), R.random() * 6, .035, pi / 2), 0, 0, .2, (.62, .7, .74), .032)
    for i in range(10): paint(.9, .88, .82); at(R.uniform(-15, -9), R.uniform(-4.5, 3), R.random() * 6, .016).b((0, 0, 0), (.21, .29, .002), 'drywall', skip='d')
    splat(-12.6, 4.7, .35, sx=1.7, rz=.8); splat(-11.4, 3.7, .2, sx=2.2, rz=.8); splat(-15.3, -.9, .28); splat(-10.8, -3.3, .26, sx=1.8); flush()
def lantern_(x, z, y=0, p=1.):
    g = at(x, z, .3, y); paint(.3, .36, .32); g.lathe((0, 0, 0), [(.08, 0), (.085, .06), (.06, .07)], 'metal', 8); g.lathe((0, 0, .21), [(.07, 0), (.075, .02), (.03, .06)], 'metal', 8); paint(1., .84, .6); g.lathe((0, 0, .07), [(.05, 0), (.052, .14)], 'glow', 8, caps=False); paint(.3, .3, .3); g.tube([(-.07, 0, .22), (-.05, 0, .33), (.05, 0, .33), (.07, 0, .22)], .005, 'metal', 3); [g.b((math.cos(a) * .07, math.sin(a) * .07, .14), (.007, .007, .15), 'metal') for a in (.6, 2.2, 3.8, 5.4)]; paint(); light((x, -z, y + .42), (1., .78, .5), p, r=.1)

# ---------- the salon and the fitness corner ----------
PINK, TEAL = (1.0, .72, .7), (.8, 1., .98)
def styling(x, z, rz):
    g = at(x, z, rz); paint(*STEEL); g.lathe((0, 0, 0), [(.29, 0), (.29, .012), (.27, .028), (.12, .045), (.062, .07), (.056, .2)], 'steel', 28, caps=False); g.lathe((0, 0, .2), [(.036, 0), (.036, .18)], 'steel', 14, caps=False); paint(*BLACK); g.lathe((0, 0, .2), [(.06, 0), (.06, .02), (.036, .03)], 'metal', 16, caps=False); g.b((0, 0, .395), (.4, .38, .03), 'metal', .01); [g.b((s * .17, .27, .5), (.035, .03, .3), 'metal', .008, rx=-.14) for s in (-1, 1)]
    paint(.62, .24, .26); pad(g, (0, -.01, .475), (.52, .5, .14), 'leather', crown=.018, n=24); pad(g, (0, .275, .79), (.5, .5, .10), 'leather', rx=pi / 2 - .14, crown=.018, n=24); paint(*STEEL)
    for s in (-1, 1): g.tube([(s * .24, .2, .42), (s * .285, .215, .47), (s * .295, .215, .66), (s * .295, .18, .695), (s * .295, -.17, .705), (s * .295, -.215, .675), (s * .285, -.215, .47), (s * .24, -.2, .42)], .012, 'steel', 8); paint(*BLACK); pad(g, (s * .295, 0, .722), (.055, .32, .034), 'leather', n=12); paint(*STEEL)
    g.tube([(-.16, -.2, .42), (-.16, -.4, .16), (.16, -.4, .16), (.16, -.2, .42)], .012, 'steel', 4); paint(*BLACK); g.b((0, -.4, .175), (.3, .08, .02), 'leather'); paint()
def dryer(x, z, rz, tilt=0, down=0):
    g = at(x, z, rz); paint(*STEEL); [g.b((s * .28, -.0, .2), (.03, .6, .4), 'steel') for s in (-1, 1)]; paint(*TEAL); pad(g, (0, -.03, .42), (.58, .58, .17), 'leather', crown=.02, n=24); pad(g, (0, .27, .8), (.58, .66, .13), 'leather', rx=pi / 2 - .12, crown=.02, n=24); [pad(g, (s * .32, -.04, .62), (.085, .5, .07), 'leather', n=12) for s in (-1, 1)]; paint(*STEEL)
    g.tube([(0, .36, .3), (0, .4, 1.55), (0, .3, 1.76)], .02, 'steel', 6); h = g.sub((0, .1, 1.4 - down), 0, .12 + tilt); paint(.9, .84, .74); h.lathe((0, 0, 0), [(.225, 0), (.25, .03), (.252, .10), (.243, .17), (.222, .24), (.185, .305), (.135, .35), (.07, .378), (.01, .386)], 'gloss', 28); paint(.25, .25, .26); h.lathe((0, 0, .004), [(.215, 0), (.03, .14)], 'metal', 12, caps=False); paint(*STEEL); h.lathe((0, 0, .03), [(.2545, 0), (.2545, .025)], 'steel', 28, caps=False); paint(*BLACK); h.b((.0, -.245, .1), (.1, .03, .06), 'metal', .008); paint()
def island():
    """The mirrors: three places in a row on a tiled wall, bulbs round the glass, just as they were in 1972."""
    x0, x1, z = 12.2, 17.2, -1.55; cx = (x0 + x1) / 2; g = at(cx, z, N); w = x1 - x0; paint(*PINK); g.b((0, 0, .55), (w, .16, 1.1), 'tile', skip='du'); paint(*CREAM); g.b((0, 0, 1.68), (w, .155, 1.16), 'drywall', skip='du'); paint(.3, .28, .3); g.b((0, 0, 1.1), (w + .02, .18, .05), 'tile'); g.b((0, 0, 2.28), (w + .03, .2, .05), 'wood'); [g.b((s * w / 2, 0, 1.14), (.05, .2, 2.28), 'wood') for s in (-1, 1)]
    for i, x in enumerate((-1.65, 0, 1.65)):
        paint(.86, .8, .72); g.b((x, -.26, .78), (1.3, .36, .05), 'gloss', .012); paint(*HONEY); g.b((x, -.22, .64), (1.2, .28, .22), 'wood', skip='u'); paint(*STEEL); [g.b((x + s * .3, -.37, .64), (.14, .02, .02), 'steel') for s in (-1, 1)]
        paint(.8, .78, .74); g.b((x, -.105, 1.54), (1.12, .05, 1.02), 'gloss', .01); paint(1.5, 1.6, 1.7); g.b((x, -.134, 1.54), (.84, .01, .74), 'glassdark', skip='k')
        for a, b in [(sx * .49, -.38 + j * .19) for sx in (-1, 1) for j in range(5)] + [(-.25 + .25 * j, .44) for j in range(3)]:
            dead = R.random() < (.2 if i == 0 else .92); paint(.5, .48, .45) if dead else paint(1., .82, .58); g.lathe((x + a, -.13, 1.54 + b), [(.018, 0), (.034, .022), (.037, .038), (.033, .056), (.019, .068), (.004, .072)], 'gloss' if dead else 'glow', 12, rx=pi / 2)
        if i == 0: light(tuple(g.at(x, -.42, 1.62)), (1., .72, .46), 2.4, tuple(g.at(x, -1.42, .85) - g.at(x, -.42, 1.62)), .35, .4)
        t = g.sub((x, -.26, .806)); [bottle(t, R.uniform(-.55, .55), R.uniform(-.02, .12), R.uniform(.12, .22), R.choice(((.72, .4, .42), (.4, .5, .5), (.85, .8, .6), (.8, .8, .8)))) for _ in range(5)]; paint(.35, .5, .6); t.lathe((-.3, -.06, 0), [(.035, 0), (.035, .15)], 'gloss', 7); paint(*BLACK); [t.b((-.3 + .012 * k, -.06, .16), (.008, .02, .1), 'metal', ry=.15 * k) for k in (-1, 0, 1)]; t.b((.25, -.08, .02), (.2, .035, .03), 'metal', .01, rz=.5)
        styling(cx - x + (0, .12, -.1)[i], z - 1.18, (pi + pi, pi + .6, pi - .5)[i] + (0 if i else 0))
    col((cx, 1.55, 1.15), (w, .2, 2.3)); col((cx, 2.32, .5), (w - .5, 1.4, 1.0)); paint()
def salon():
    zone('z2'); n = lambda x: 22 - x; WN, WS, WL = WALLS['n0'], WALLS['s0'], WALLS['w_salon']; MAUVE = (.93, .8, .76); wal = dict(up=MAUVE, low=PINK, lm='tile', h=1.5, rail=(.32, .26, .3), rm='tile'); gym = dict(up=(.9, .91, .9), low=(.36, .46, .56), lm='metal', h=1.0, rail=STEEL)
    lining(WN, n(21.7), n(9.12), True, **wal); lining(WL, wx_(2.15), 16.4, False, **wal); lining(plain((21.7, -8.2), (21.7, .88)), 0, 9.08, False, **wal)
    lining(WL, 0, wx_(2.15), False, **gym); lining(WS, 31.12, 41.28, True, **gym); ST = inner((19.28, -1), (21.7, -1), 0, 3.5); ST.holes = [rect(.32, 0, 2.32, 2.3)]; lining(ST, 0, 2.42, True, **wal); lining(plain((19.28, .88), (19.28, 8.2)), 0, 7.32, False, **gym)
    # floors: checkerboard as far as the fitness corner, rubber there
    s = .45; X = [9.12 + min(i * s, 12.58) for i in range(29)]; Z = [-8.2 + min(i * s, 8.5) for i in range(20)]; Z += [.75, 1.2, 1.65, 2.15]; V = [(x, -z, .01) for z in Z for x in X]
    for c in (0, 1): paint(*((1.18, 1.1, 1.0), (.42, .33, .35))[c]); put(V, [(j * 29 + i, (j + 1) * 29 + i, (j + 1) * 29 + i + 1, j * 29 + i + 1) for j in range(23) for i in range(28) if (j < 19 or i < 3) and (i + j) % 2 == c and X[i + 1] > X[i] and not (X[i] > 19.2 and Z[j] > .8)], 'concrete')
    paint(.36, .38, .42); flat(9.12, .3, 19.28, 8.2, .008, 'carpet', cut=[(9.12, .3, 10.47, 2.15)]); flat(19.28, .3, 21.7, .9, .013, 'carpet'); paint(*STEEL); O().b((16.08, -.3, .015), (11.22, .05, .012), 'steel', skip='d'); O().b((10.47, -1.22, .015), (.05, 1.86, .012), 'steel', skip='d'); O().b((9.8, -2.15, .015), (1.36, .05, .012), 'steel', skip='d')
    lo = 3.28; gone = ((10.5, -5.0), (11.1, -5.0), (18.3, 2.7), (18.3, 3.3), (17.7, 3.3), (13.5, 5.8), (19.5, -3.1)); hung(9.12, -8.2, 21.7, .88, lo, [q for q in gone if q[1] < 0], (1, .95, .92)); hung(9.12, .88, 19.28, 8.2, lo, [q for q in gone if q[1] > 0], (.96, .97, .97))
    duct((10.8, -8), (10.8, 8), 3.47); duct((18.2, -8), (18.2, 8), 3.47); paint(.7, .2, .15); O().tube([(13.7, 8, 3.42), (13.7, -8, 3.42)], .03, 'metal', 6); [sprinkler(x, z, lo) for x in (12, 16.5, 20) for z in (-5.6, -.2)]; [sprinkler(x, 5.2, lo) for x in (12, 17)]
    for x, z, rz, o, p, h in ((12.6, -5.7, 0, 0, 0, 0), (16.8, -5.7, 0, 0, 0, 0), (20.4, -3.3, pi / 2, 0, 0, .3), (11.4, 3.3, 0, 0, 0, 0), (15.0, 3.3, 0, 0, 0, .22), (20.4, -.3, 0, 0, 0, 0)): troffer(x, z, lo, rz, WHITE if z < 0 else COOL, p, bool(o), h)
    exit_(9.2, 2.62, -3, E); exit_(20.6, 2.62, .85, N); flood(9.13, 2.75, 3.0, E, .45, True); flush()
    island(); [dryer(9.62, z, E, t, d) for z, t, d in ((-.42, 0, .0), (.55, .5, .02), (1.52, 0, .12))]; col((9.58, -.55, .75), (.92, 2.95, 1.5)); paint()
    # washing place between the windows
    g = at(15.0, -7.86, S); paint(*HONEY); g.b((0, 0, .4), (2.2, .6, .78), 'wood', skip='du'); paint(.8, .74, .68); g.b((0, 0, .81), (2.26, .66, .05), 'gloss', .012)
    for s_ in (-1, 1):
        x = s_ * .55; paint(.92, .88, .82); g.lathe((x, -.12, .8), [(.2, 0), (.27, .1), (.28, .14), (.25, .14), (.16, .05), (.02, .04)], 'gloss', 14); paint(*STEEL); g.tube([(x, .18, .83), (x, .18, 1.05), (x, .08, 1.12), (x, -.02, 1.06)], .014, 'steel', 6); g.tube([(x + .1, .16, .84), (x + .16, .05, .98), (x + .2, -.16, .97)], .01, 'steel', 4)
        q = at(15 + x, -7.05, S); paint(.62, .24, .26); q.b((0, -.05, .4), (.52, .55, .13), 'leather', .04); q.b((0, .22, .72), (.5, .1, .55), 'leather', .04, rx=-.35); paint(*STEEL); q.b((0, -.05, .17), (.4, .42, .34), 'steel')
    paint(.9, .84, .74); [bottle(g.sub((0, .2, .835)), -.14 + i * .09, 0, .2, R.choice(((.72, .4, .42), (.4, .5, .5), (.85, .8, .6)))) for i in range(4)]; g.solid((0, -.35, .5), (2.3, 1.35, 1.)); paint(*HONEY); g.b((0, .2, 1.62), (2.1, .24, .04), 'wood'); [bottle(g.sub((0, .18, 1.64)), -.95 + i * .13, 0, R.uniform(.14, .24), R.choice(((.72, .4, .42), (.4, .5, .5), (.85, .8, .6), (.3, .24, .3)))) for i in range(15) if R.random() < .8]
    pic(15, 2.45, -8.183, S, 1.9, .58, (0, 80, 72, 22)); can(14.3, -7.55, lo, WARM, .25, (.15, -.8, -.45), cone=.6); can(15.7, -7.55, lo, WARM, .25, (-.15, -.8, -.45), cone=.6)
    # the corner by the door: where one waited and paid
    g = at(9.95, -7.7, S); paint(*HONEY); g.b((0, 0, .5), (1.4, .5, 1.), 'wood', skip='du'); paint(.86, .8, .72); g.b((0, 0, 1.02), (1.48, .6, .045), 'gloss', .012); t = g.sub((0, 0, 1.045)); paint(.5, .44, .38); t.b((-.35, .02, .09), (.36, .36, .18), 'metal', .02); t.b((-.35, .12, .24), (.34, .12, .16), 'metal', .02, rx=-.3); papers(t.sub((.3, -.05, 0)), .3, .15, 3); g.solid((0, 0, .53), (1.4, .56, 1.06)); chair(at(9.45, -5.4, E), (.62, .24, .26), 'leather'); chair(at(9.45, -6.0, E - .1), (.62, .24, .26), 'leather'); col((9.42, 5.7, .4), (.55, 1.15, .8)); pic(9.137, 1.95, -5.7, E, .55, .73, (36, 102, 36, 48)); pic(10.4, 2.05, -8.183, S, .55, .73, (0, 102, 36, 48))
    # colors and curlers, in the far corner; a trolley knocked over
    g = at(20.65, -7.92, S); paint(*HONEY); g.b((0, 0, .45), (1.9, .5, .9), 'wood', skip='du'); paint(.86, .8, .72); g.b((0, 0, .92), (1.96, .56, .045), 'gloss', .012); paint(*HONEY); [g.b((0, .1, z), (1.9, .28, .03), 'wood') for z in (1.35, 1.75, 2.15)]; [g.b((s_ * .95, .1, 1.55), (.03, .3, 1.26), 'wood') for s_ in (-1, 1)]; paint(*STEEL); [g.b((x, -.26, .7), (.14, .02, .02), 'steel') for x in (-.6, 0, .6)]; g.solid((0, 0, 1.), (1.95, .56, 2.))
    for z in (.945, 1.365, 1.765):
        for i in range(13):
            if R.random() < .72: q = g.sub((-.85 + i * .14, .08, z)); (bottle(q, 0, 0, R.uniform(.14, .26), R.choice(((.72, .4, .42), (.4, .5, .5), (.85, .8, .6), (.3, .24, .3)))) if R.random() < .7 else (paint(*R.choice(((.8, .5, .5), (.7, .74, .7)))), q.b((0, 0, .07), (.11, .13, .14), 'bone')))
    q = at(18.6, -3.7, .5, .3, 0, pi / 2); paint(.8, .74, .66)
    for z in (.1, .4, .7): q.b((0, 0, z), (.4, .34, .05), 'gloss', .012)
    paint(*STEEL); [q.b((a * .19, b * .16, .4), (.015, .015, .75), 'steel') for a in (-1, 1) for b in (-1, 1)]
    for i in range(26): paint(*R.choice(((.85, .5, .52), (.5, .62, .7), (.8, .74, .5)))); at(18.2 + R.gauss(0, .55), -4.2 + R.gauss(0, .45), R.random() * 6, .03).lathe((0, 0, 0), [(.018, 0), (.018, .06)], 'gloss', 5, rx=pi / 2)
    paint(.8, .76, .7)
    for x, z in ((13.1, -3.6), (16.6, -3.4)): rag(at(x, z, R.random() * 6, .012), (.36, .3, .32), .7, .7, 6)
    pic(21.683, 1.95, -2.2, Wt, .62, .82, (36, 102, 36, 48)); pic(21.683, 1.95, -1.3, Wt, .62, .82, (72, 102, 36, 48)); plateon(9.135, 1.62, -4.65, E); thermostat(9.135, 1.72, -1.25, E)
    # ---- fitness: two treadmills at the lake windows, a bench, weights ----
    tread(12.3, 6.75); tread(17.75, 6.75, .06); g = at(15.2, 1.85, pi / 2); paint(.24, .25, .27); g.b((0, 0, .45), (.28, 1.15, .09), 'leather', .025); paint(.55, .57, .6); g.b((0, 0, .36), (.07, 1.2, .07), 'metal'); [g.b((0, s_ * .5, .17), (.45, .07, .05), 'metal') or g.b((0, s_ * .5, .25), (.07, .07, .2), 'metal') for s_ in (-1, 1)]
    for s_ in (-1, 1): g.b((s_ * .5, .5, .5), (.06, .06, 1.), 'metal'); g.b((s_ * .5, .42, .02), (.06, .7, .05), 'metal'); g.b((s_ * .5, .44, 1.0), (.05, .12, .06), 'metal')
    g.b((0, .54, .3), (1., .05, .05), 'metal'); paint(*STEEL); g.lathe((-.9, .43, 1.06), [(.014, 0), (.014, 1.8)], 'steel', 6, ry=pi / 2); paint(*BLACK)
    for s_ in (-1, 1): g.lathe((s_ * .68 - .02, .43, 1.06), [(.21, 0), (.21, .045)], 'metal', 14, ry=pi / 2); g.lathe((s_ * .74 - .02, .43, 1.06), [(.15, 0), (.15, .035)], 'metal', 12, ry=pi / 2)
    g.solid((0, .0, .55), (1.75, 1.3, 1.1)); g.lathe((-1.1, -.6, .003), [(.21, 0), (.21, .045)], 'metal', 14)
    g = at(14.7, -1.36, S); paint(.36, .38, .42)                                                                       # dumb-bells on a rack, on the back of the mirrors
    for z in (.32, .68): g.b((0, -.24, z), (2.2, .3, .04), 'metal', rx=.25); [weight(g.sub((-.95 + i * .27, -.24, z + .09)), .05 + .006 * i) for i in range(8) if R.random() < .8]; paint(.36, .38, .42)
    [g.b((s_ * 1.08, -.22, .42), (.05, .36, .84), 'metal') for s_ in (-1, 1)]; g.solid((0, -.2, .42), (2.25, .42, .85)); weight(at(13.0, .4, .8, .075), .075); weight(at(17.0, 3.2, 2.2, .07), .07)
    pic(12.7, 1.72, -1.46, S, .5, .66, (220, 80, 36, 48)); paint(1.3, 1.4, 1.5); at(15.2, -1.47, S, 1.65).b((0, 0, 0), (3.6, .012, .95), 'glassdark', skip='k'); paint(*STEEL); [at(15.2, -1.47, S, z).b((0, -.004, 0), (3.66, .02, .03), 'steel') for z in (1.17, 2.13)]
    g = at(19.27, 3.2, Wt)                                                                                            # mats and a rack of towels by the stair wall
    for i in range(4): paint(*((.3, .42, .46), (.42, .3, .32))[i % 2]); g.lathe((-.45, -.14 - .0 * i, .1 + i * .17), [(.082, 0), (.082, .62)], 'cloth', 9, ry=pi / 2)
    paint(.36, .38, .42); [g.b((x, -.14, .4), (.03, .3, .8), 'metal') for x in (-.5, .24)]; g.solid((-.13, -.15, .4), (.8, .34, .8)); pic(19.268, 1.75, 4.6, Wt, .5, .4, (96, 16, 56, 40)); framed(19.268, 1.9, 6.4, Wt, 1.05, .67, (164, 102, 56, 36), HONEY)
    for x in (12, 16): heater(x, 8.18, N, 2.5); blinds(x, 8.17, N, 2.6, side=.5 if x < 13 else 0)
    for x in (12.4, 17.6): heater(x, -8.18, S, 1.8)
    burrow(15, -6, 0); debris(10.8, -5.0, 5); debris(18.2, 3.1, 7, .7); debris(13.7, 5.6, 4); splat(14.2, 4.4, .3); flush()
    for x in (12.4, 17.6): lampat(x, 2.0, -7.9, (.3, .5, 1.), .85, (0, -.45, 1), .25, .1)
    for x in (12, 16): lampat(x, 2.4, 7.9, (.3, .5, 1.), .7, (0, -.55, -1), .3, .1)
    for dx, y, a, q in ((-.3, 1.5, .25, .3), (-.12, 1.66, -.2, .1)): handprint(wallm(14.7 + dx, y, -1.698, pi, a), 1.0, q)
    handprint(wallm(9.135, 1.2, -1.55, E, -.3), 1.1, .45)
wx_ = lambda z: 8.2 - z
def weight(g, r): paint(.2, .2, .21); [g.lathe((s * .085 - .03, 0, 0), [(r, 0), (r, .06)], 'metal', 6, False, ry=pi / 2) for s in (-1, 1)]; paint(*STEEL); g.lathe((-.07, 0, 0), [(.014, 0), (.014, .14)], 'steel', 5, caps=False, ry=pi / 2); paint()
def tread(x, z, a=0):
    g = at(x, z, N + a); g = at(x, z, a); paint(.3, .31, .33); g.b((0, 0, .1), (.74, 1.75, .13), 'metal', .02); paint(.16, .16, .17); g.b((0, .08, .168), (.48, 1.5, .012), 'leather'); paint(.3, .31, .33); g.b((0, -.78, .2), (.7, .3, .16), 'metal', .04)
    for s in (-1, 1): paint(.55, .57, .6); g.tube([(s * .34, -.72, .2), (s * .34, -.82, 1.2), (s * .34, -.74, 1.28)], .025, 'metal', 6); paint(*BLACK); g.tube([(s * .34, -.8, 1.0), (s * .34, -.25, .96)], .02, 'leather', 5, caps=True)
    paint(.3, .31, .33); g.b((0, -.8, 1.24), (.72, .08, .34), 'metal', .02, rx=-.35); paint(.4, .5, .5); g.b((0, -.765, 1.27), (.34, .006, .16), 'glassdark', rx=-.35); g.solid((0, 0, .7), (.78, 1.85, 1.4)); paint()
def build(): lobby(); community(); salon()
