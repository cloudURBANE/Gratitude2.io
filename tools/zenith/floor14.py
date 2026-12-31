"""The fourteenth floor of the tower: eight small homes of old people on one corridor, and what the night did to them.
North, from the west: a retired ore boat engineer, a widow, a piano teacher, the last man on watch. South: the burnt flat, one being painted for the next tenant, and a flat with a hospital bed.
Furniture stands in a local frame (at): its back is at y 0, it looks to -y. FL is the floor. Cheap shapes come from the school's rooms."""
from kit import *
import importlib.util as _u
_s = _u.spec_from_file_location('school_east', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../school/rooms_east.py')); _m = _u.module_from_spec(_s); _s.loader.exec_module(_m)
from kit import *                                                                # the city's light() again, after the school's file
from doors import handprint, trail, wallm, gouges
bk, hit, rod, lathe, grid_, emit, vary, sheet, beam, M0, FL, RZ = [getattr(_m, n) for n in 'bk hit rod lathe grid_ emit vary sheet beam M0 FL RZ'.split()]
def bk(x, y, z, sx, sy, sz, m, c=None, rz=0, rx=0, ry=0, **k):
    """The school's block, but timber is sawn along its length: a table leg is one stick, not a stack of slats."""
    o = _m.bk(x, y, z, sx, sy, sz, m, c, rz, rx, ry, **k)
    if m == 'wood': q = (sx, sy, sz); e = Vector([float(i == q.index(max(q))) for i in range(3)]); o['grain'] = list((M0[-1].to_3x3() @ (RZ(rz) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')).to_3x3() @ e).normalized())
    return o
class at(_m.at):
    def __init__(s, x, y, z=0, rz=0, rx=0, ry=0): s.a = (x, y, z, rz, rx, ry)      # M0 starts at this floor, so z is always counted from it
LIT = ('z9',); H = 2.62; N_, S_, W_, E_ = 0, pi, pi / 2, -pi / 2                # which wall a thing has its back to
OAK, WAL, PINE, CHAR, WHT, BLK, PAPER, MAPLE, BASE = (1.28, 1.12, .92), (.92, .70, .55), (1.6, 1.4, 1.1), (.2, .19, .19), (1.1, 1.08, 1.02), (.2, .2, .21), (1.15, 1.1, .98), (1.62, 1.52, 1.32), (.95, .74, .58)
# room: x0, y0, x1, y1, walls, floor material and tint, ceiling tint
FLATS = dict(
    engineer=(-21.8, 1.1, -11, 11.6, (.84, .90, .92), 'carpet', (.92, .95, 1.0), 1.05), widow=(-11, 1.1, 0, 11.6, (1.04, .95, .88), 'carpet', (1.12, .98, .94), 1.05), piano=(0, 1.1, 11, 8.4, (.90, .93, .82), 'wood', (1.2, .98, .78), 1.), watch=(11, 1.1, 21.8, 8.4, (.94, .88, .77), 'carpet', (.92, .88, .82), .95),
    burnt=(-21.8, -8.4, -11, -1.1, (.46, .42, .39), 'floor', (.46, .43, .41), .34), paint=(-11, -8.4, -3, -1.1, (.94, .80, .54), 'concrete', (.86, .84, .80), 1.02), behind=(-3, -8.4, 3.4, -5.5, (.94, .80, .54), 'concrete', (.74, .72, .70), .75), family=(3.4, -11.6, 11, -1.1, (1.02, .97, .87), 'carpet', (.95, .93, .88), 1.05), sick=(11, -11.6, 19.4, -1.1, (.88, .95, .92), 'carpet', (.88, .94, .92), 1.05), nook=(19.4, -11.6, 21.8, -8.3, (.88, .95, .92), 'carpet', (.88, .94, .92), 1.05),
    hall=(-21.8, -1.1, 21.8, 1.1, (1.0, .97, .88), 'carpet', (.59,.58,.54), .95), stairs=(19.4, -8.4, 21.8, -1.1, (.72, .74, .74), None, None, None))
PX = dict(exit=(120, 0, 30, 14), shaft=(150, 0, 42, 20), lake=(0, 20, 56, 40), city=(56, 20, 64, 56), static=(120, 20, 32, 24), baro=(152, 20, 16, 16), clock=(168, 20, 16, 16), rose=(120, 44, 32, 32), crochet=(152, 36, 40, 24), boat=(0, 96, 48, 20), radio=(48, 96, 48, 20), heard=(96, 96, 40, 44), notice=(136, 96, 34, 44), music=(170, 96, 22, 28), march=(0, 116, 26, 32), hose=(26, 116, 40, 10), oxygen=(66, 116, 30, 12), quilt=(26, 128, 40, 20), water=(96, 142, 30, 12), beans=(128, 142, 30, 12), battery=(160, 142, 30, 12), group0=(128, 76, 24, 18), group1=(152, 76, 24, 18), **{f'face{i}': (i * 16, 76, 16, 20) for i in range(8)}, **{str(1401 + i): (i % 6 * 20, i // 6 * 10, 20, 10) for i in range(12)})

# ---------- small shapes ----------
def pic(n, x, y, z, w, h, rz=0, rx=0, ry=0, shine=0, tint=(1, 1, 1)):
    """A picture upright at the middle x, y, z looking to -y. rx leans it back, pi / 2 less lays it flat."""
    was = NOW[1]; paint(*tint); sign('floor14', M0[-1] @ Matrix.Translation((x, y, z)) @ RZ(rz) @ Matrix.Rotation(pi / 2 + rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Z'), w, h, PX[n], shine); paint(*was)
def afghan(n, w, *runs):
    """A crocheted throw over the back of a sofa: each run of (y, z) carries the picture once, and the wool gives where nothing holds it."""
    from kit import PARTS_OF
    X, Y, _, _ = PARTS_OF['floor14']; x, y, a, b = PX[n]; nu = 10
    for r_ in runs:
        L = [0.]; [L.append(L[-1] + math.dist(p, q)) for p, q in zip(r_, r_[1:])]; nv = len(r_) - 1; side = 1 if r_[0][0] > r_[-1][0] and r_[0][1] < r_[-1][1] else -1
        V = [((u / nu - .5) * w * (1 + .02 * math.sin(j * 1.7 + side)), py + (.006 if side > 0 else -.006) * math.sin(u * 1.9 + j), pz + .008 * math.sin(u * 1.3 + side)) for j, (py, pz) in enumerate(r_) for u in range(nu + 1)]
        me = emit(V, [(j * (nu + 1) + u + 1, j * (nu + 1) + u, (j + 1) * (nu + 1) + u, (j + 1) * (nu + 1) + u + 1) for j in range(nv) for u in range(nu)], 'sign', (1, 1, 1), True).data; uv = me.uv_layers.new(name='UVMap').data
        for l in me.loops: u, j = l.vertex_index % (nu + 1), l.vertex_index // (nu + 1); uv[l.index].uv = ((X + x + .4 + (a - .8) * u / nu) / 512, 1 - (Y + y + .4 + (b - .8) * L[j] / L[-1]) / 512)
def framed(n, x, z, w, h, c=WAL, ry=0, y=0, b=.03):
    with at(x, y, z, ry=ry): bk(0, -.012, -h / 2 - b, w + 2 * b, .024, h + 2 * b, 'wood', c, bot=True); pic(n, 0, -.034, 0, w, h)
def flat(pts, z, m, c):
    """A thin patch lying on the floor."""
    emit([(x, y, z) for x, y in pts], [tuple(range(len(pts)))], m, c)
def tag(x, y, z, w, h, m, c=None):
    """A small thing seen only from the front: handles, pulls, seams."""
    emit([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y, z + h), (x - w / 2, y, z + h)], [(0, 1, 2, 3)], m, c)
def blot(x, y, r, m, c, z=.006, n=10, sx=1., rz=0):
    with at(x, y, rz=rz): flat([(math.cos(i * 2 * pi / n) * r * sx * R.uniform(.7, 1.1), math.sin(i * 2 * pi / n) * r * R.uniform(.7, 1.1)) for i in range(n)], z, m, c)
def papers(x, y, r, n, c=PAPER, z=.01, s=.2):
    for i in range(n):
        a, d = R.random() * 6.3, r * math.sqrt(R.random())
        with at(x + d * math.cos(a), y + d * math.sin(a), rz=R.random() * 6): flat([(-s / 2, -s * .7), (s / 2, -s * .7), (s / 2, s * .7), (-s / 2, s * .7)], z + i * .0012, 'cloth', vary(c, .08))
def bits(x, y, r, n, m='drywall', c=(.8, .78, .74), s=(.06, .28)):
    for i in range(n): a, d, q = R.random() * 6.3, r * math.sqrt(R.random()), R.uniform(*s); bk(x + d * math.cos(a), y + d * math.sin(a), -.01, q, q * R.uniform(.4, .9), q * R.uniform(.15, .4), m, vary(c), R.random() * 6, R.uniform(-.2, .2), R.uniform(-.2, .2), bot=False)
def lamp(x, y, z, on=1., shade=(1., .80, .52), base=(.5, .4, .3), h=.42, rgb=WARM, fallen=False):
    """A table lamp: a foot, a shade that shines, the light."""
    with at(x, y, z, rx=1.45 if fallen else 0):
        lathe(0, 0, 0, ((0, .075), (.02, .07), (.05, .03), (h * .3, .055), (h * .55, .018), (h * .7, .012)), 'gloss', base, 7); q = (.78, .60, .37)
        lathe(0, 0, h * .55, ((0, .15), (h * .5, .095)), 'glow' if on else 'cloth', q if on else (.7, .66, .56), 10, top=False); lathe(0, 0, h * .555, ((h * .5, .092), (0, .147)), 'cloth', (.9, .8, .6), 10, top=False)
        if on: p = M0[-1] @ Vector((0, 0, h * 1.22)); light(p, rgb, on * .7, r=.12)
def floorlamp(x, y, on=1., rgb=WARM):
    lathe(x, y, 0, ((0, .15), (.025, .14), (.04, .015), (1.32, .012)), 'metal', (.5, .42, .3), 8); lathe(x, y, 1.3, ((0, .2), (.26, .12)), 'glow' if on else 'cloth', (.78, .60, .37) if on else (.7, .66, .56), 10, top=False); lathe(x, y, 1.3, ((.259, .118), (0, .197)), 'cloth', (.9, .8, .6), 10, top=False)
    if on: light(M0[-1] @ Vector((x, y, 1.68)), rgb, on * .7, r=.12)
def board(x, y, z, sx, sy, sz, c, k, twin=False):
    """One sawn board out of the wood scan, which shows thirteen: k says which. twin: two halves of one veneer opened like a book, for a panel."""
    o = bk(x, y, z, sx, sy, sz, 'wood', c, bot=True); me = o.data; uv = me.uv_layers.new(name='UVMap').data; S = (sx, sy, sz); q = ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))
    at_ = lambda v: (*q[v % 4], v // 4 - .5)
    for f in me.polygons:      # every face from the one board, its grain along the longer side
        P = [at_(v) for v in f.vertices]; n = next(a for a in range(3) if len({v[a] for v in P}) == 1); a, b = sorted({0, 1, 2} - {n}, key=lambda a: -S[a])
        for l, v in zip(f.loop_indices, P): uv[l].uv = ((v[a] + .5) * S[a] / 1.6 / (2 if twin else 1) + k * .37, k / 13 + v[b] * .062)
    return o
def joinery(w, h, c):
    """A panelled door: two stiles, three rails, two panels set back between them. A painted one has no grain to show."""
    J = .115; P = ((.20, .94), (1.10, h - .11))
    if min(c) > 1:
        t = tuple(v * .72 for v in c); bk(0, -.006, .01, w, .012, h, 'drywall', t); f = lambda x, z, sx, sz, k: bk(x, -.018, z, sx, .012, sz, 'drywall', t, bot=True)
    else:
        bk(0, -.004, .01, w, .008, h, 'wood', c); f = lambda x, z, sx, sz, k: board(x, -.015, z, sx, .018, sz, c, k); m = tuple(v * .93 for v in c)
        for z0, z1 in P: [board(s * (w / 2 - J) / 2, -.010, z0, w / 2 - J, .004, z1 - z0, m, 4, True) for s in (-1, 1)]
    for s in (-1, 1): f(s * (w - J) / 2, .01, J, h, 3 if s < 0 else 5)
    for z0, z1, k in ((.01, P[0][0], 8), (P[0][1], P[1][0], 9), (P[1][1], h + .01, 10)): f(0, z0, w - 2 * J, z1 - z0, k)
def leaf(x, z=0, w=.92, h=2.05, c=OAK, n=None, frame=True, knob=1):
    """A closed door on a wall: frame, leaf, two sunk panels, knob."""
    with at(x, 0, z):
        if frame: [bk(k * (w / 2 + .05), -.03, 0, .1, .06, h + .1, 'metal', (.75, .74, .72)) for k in (-1, 1)]; bk(0, -.03, h, w, .06, .1, 'metal', (.75, .74, .72), bot=True)
        joinery(w, h, c)
        rod((knob * (w / 2 - .08), -.02, 1.), (knob * (w / 2 - .08), -.07, 1.), .025, 'steel', None, 6, .018, True); bk(knob * (w / 2 - .13), -.07, .985, .13, .018, .022, 'steel', bot=True)
        for y in (.18,.95,1.76):
            bk(x= -knob*(w/2-.012),y=-.042,z=y,sx=.032,sy=.035,sz=.106,m='steel')
        if n: pic(n, 0, -.03, 1.6, .22, .11)
def switch(x, z=1.15): bk(x, -.006, z, .075, .012, .115, 'gloss', (1.6, 1.55, 1.45), bot=True); bk(x, -.014, z + .04, .02, .01, .035, 'gloss', (1.2, 1.15, 1.05), bot=True)
def heater(x, L=2.4):
    bk(x, -.045, .05, L, .09, .17, 'metal', (1.25, 1.2, 1.1), tp=(1, .6), bot=True); bk(x, -.093, .075, L - .1, .004, .03, 'metal', (.2, .2, .2))
def sill(x, w, c=WHT): bk(x, -.05, .72, w + .12, .13, .035, 'wood', c, bot=True)
def blind(x, w, drop=.16, tilt=0, c=(1.15, 1.1, 1.0)):
    """A slatted blind, pulled up, its slats bunched; or hanging crooked."""
    with at(x, -.05, 2.36, ry=tilt):
        bk(0, 0, 0, w, .05, .05, 'metal', c, bot=True); n = max(2, int(drop / .055))
        for i in range(n): bk(0, 0, -.055 * (i + 1), w - .03, .045, .03, 'metal', vary(c, .05), bot=i == n - 1)
        rod((w / 2 - .12, -.03, -.05), (w / 2 - .12, -.03, -.9), .004, 'cloth', (1, 1, .9), 3)
def curtain(x, w, side, c, W=.42, h=1.95, m='cloth', nu=7):
    """One curtain drawn to the side of a window w wide. side -1, 1, or 0 for the rail only."""
    if side:      # gathered on rings: narrow deep pleats at the rail that open as they fall, no two alike
        X = x + side * (w / 2 + .1 - W / 2 + .06); sd = round(X * 100) % 97; nu, nv = 34, 4; P = []; L = [0.]
        def f(u, v):
            d = 1 - v; a = 2 * pi * (5 * u + .16 * noise.noise((u * 4, d * 1.3, sd)) + .1 * d * noise.noise((u * 7, 5, sd))); g = math.cos(a) + .3 * math.cos(2 * a + 1.2)
            return (X + (u - .5) * W * (1 + .14 * d) + .012 * math.sin(a) * d, -.150 - (.020 + .022 * d) * g, 2.42 - d * h - (.012 * noise.noise((u * 5, sd, 2)) if v == 0 else 0))
        P = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
        for i in range(nu): L.append(L[-1] + math.dist(P[i], P[i + 1]))
        me = emit(P, [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], 'drywall', tuple(v * k for v, k in zip(c, (.86, .80, .70))), True).data; uv = me.uv_layers.new(name='UVMap').data
        for l in me.loops: uv[l.index].uv = (L[l.vertex_index % (nu + 1)] / .8, l.vertex_index // (nu + 1) / nv * h / .8)
    else: rod((x - w / 2 - .3, -.15, 2.44), (x + w / 2 + .3, -.15, 2.44), .013, 'metal', (.7, .55, .35), 5)
def window(x, w=2.6, cur=None, drop=.16, tilt=0, heat=True):
    for dx in (-w/2,0,w/2):
        bk(x+dx,-.023,.75,.044,.074,1.48,'metal',(.7,.72,.74))
    bk(x,-.02,2.19,w,.08,.048,'metal',(.65,.66,.68),bot=True)
    sill(x, w); heat and heater(x, w - .2); drop and blind(x, w - .05, drop, tilt)
    if cur: [curtain(x, w, s, cur) for s in (-1, 1, 0)]
def breach(x, y0, y1, h=2.3):
    """Where a dividing wall was broken through: split studs, torn board, rubble at the foot. The opening runs from y0 to y1."""
    with at(x, 0):
        bk(0,(y0+y1)/2,h,.19,y1-y0+.1,.09,'drywall',(.82,.78,.7),bot=True)
        for y, s in ((y0, 1), (y1, -1)):
            bk(0,y,0,.19,.07,h,'drywall',(.85,.8,.74),bot=True)
            bk(0, y + s * .02, 0, .1, .045, h, 'wood', PINE); z = 0
            while z < h - .1:
                q = R.uniform(.25, .6); t = R.uniform(.02, .16); e = R.choice((-1, 1)); emit([(e * .084, y - s * .02, z), (e * .084, y + s * t, z + q * .4), (e * .084, y + s * t * .5, z + q), (e * .084, y - s * .02, min(h, z + q + .05))], [(0, 1, 2, 3), (3, 2, 1, 0)], 'drywall', (1.1, 1.06, .98)); z += q
        for i in range(3): y = R.uniform(y0 + .3, y1 - .3); bk(R.uniform(-.03, .03), y, h - R.uniform(.05, .14), .05, .04, .2, 'wood', PINE, rx=R.uniform(-.3, .3), bot=True)
        rod((0, y0 + .5, h), (.02, y0 + .62, h - .17), .012, 'metal', (.3, .3, .3), 4)
    for s in (-1, 1): bits(x, y0 if s < 0 else y1, .55, 5); papers(x, (y0 + y1) / 2, .8, 1, (.9, .88, .8))
def bath(x0, y0, x1, y1, rz, dx, c, door_c=OAK):
    """The bathroom, shut: two walls out in the room and a closed door. rz: the way the door's wall looks."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; bk(cx, cy, 0, x1 - x0, y1 - y0, H, 'drywall', c, coll=True); X = {N_: (cx, y0), S_: (cx, y1), W_: (x1, cy), E_: (x0, cy)}[rz]
    for a, b, u, v in ((cx, y0 - .006, x1 - x0, .012), (cx, y1 + .006, x1 - x0, .012), (x0 - .006, cy, .012, y1 - y0), (x1 + .006, cy, .012, y1 - y0)): bk(a, b, 0, u, v, .09, 'wood', BASE)
    with at(*X, rz=rz): leaf(dx, w=.8, c=door_c); switch(dx + .62)
def claws(x, z, L=.9, a=.7, n=4, gap=.11):
    """Long rips in the board of a wall, looking to -y: black inside, a torn pale lip on one side."""
    ca, sa = math.cos(a), math.sin(a)
    for i in range(n):
        o = (i - n / 2) * gap; l = L * R.uniform(.7, 1.1) * (1 - .12 * abs(i - n / 2 + .5)); w = R.uniform(.018, .034); P = lambda t, s: (x + ca * t * l - sa * (o + s), z + sa * t * l + ca * (o + s)); a_, b, c, d = P(-.5, 0), P(-.1, w), P(.5, 0), P(.05, -w)
        emit([(p[0], -.015 if p == b else -.003, p[1]) for p in (a_, d, c, b)], [(0, 1, 2), (2, 3, 0)], 'drywall', (.49, .38, .28)); b2, m2 = P(-.1, w * 1.8), P(.2, w * 1.2); emit([(a_[0], -.005, a_[1]), (b[0], -.005, b[1]), (c[0], -.005, c[1]), (m2[0], -.03, m2[1]), (b2[0], -.035, b2[1])], [(0, 1, 4), (1, 3, 4), (1, 2, 3)], 'drywall', (1.1, 1.05, .95))

# ---------- furniture ----------
def kitchen(x, L, c=MAPLE, top=(.80, .76, .70), fridge=1, stove=.55, hood=True, uppers=True, coll=True, rag=0, app=1.):
    """A kitchenette on the wall: fridge at the left (1) or right (-1) end, sink, stove, cupboards above."""
    P = tuple(v * .6 for v in c); E = lambda v: tuple(q * app for q in v)      # painted doors; white enamel gone a little yellow
    def front(x, y, z, w, h, t):
        """A painted cupboard door or drawer: a sunk panel in a frame."""
        bk(x, y, z, w, .012, h, 'drywall', t, bot=True)
        if h > .3:
            for q in (-1, 1): bk(x + q * (w / 2 - .028), y - .0095, z, .056, .008, h, 'drywall', t, bot=True)
            for q in (z, z + h - .06): bk(x, y - .0095, q, w - .112, .008, .06, 'drywall', t, bot=True)
    with at(x, 0):
        f = .72 if fridge else 0; s = 1 if fridge >= 0 else -1; a, b = (-L / 2 + f, L / 2) if s > 0 else (-L / 2, L / 2 - f); w = b - a; m = (a + b) / 2; st = a + w * stove
        bk(m, -.29, .1, w, .56, .78, 'drywall', tuple(v * .8 for v in P), bot=False); bk(m, -.27, 0, w, .48, .1, 'wood', BLK); bk(m, -.019, .92, w, .02, .5, 'tile', (1.02, 1., .92))
        q = [(a, st - .31), (st + .31, b)]
        for u, v in q:
            bk((u+v)/2,-.305,.88,v-u+.02,.63,.04,'terrazzo',top,bot=True)
            n = max(1, round((v - u) / .48)); d = (v - u) / n
            for i in range(n):
                X = u + (i + .5) * d; o = R.uniform(.15, .5) if rag and R.random() < rag else 0; t = vary(P, .03)
                with at(X, -.578 - o * .2, .13, rz=-o): front(0, 0, 0, d - .012, .55, t)
                front(X, -.578, .69, d - .012, .165, vary(P, .03)); tag(X + d * .32 * (1 if i % 2 else -1), -.592 - o * .3, .5, .018, .12, 'steel', (.5, .5, .5))
        bk(st, -.31, .02, .6, .62, .9, 'gloss', E((.86, .84, .78))); bk(st, -.622, .2, .48, .012, .42, 'glassdark', (.5, .5, .5)); bk(st, -.635, .68, .5, .03, .03, 'steel', bot=True); bk(st, -.03, .92, .6, .06, .16, 'gloss', E((.84, .82, .76))); bk(st, -.315, .922, .56, .52, .006, 'gloss', (.4, .4, .42))
        for i in range(4):
            lathe(st-.21+i*.14,-.625,.81,((0,.034),(.035,.028)),'iron',(.58,.56,.54),8,M=Matrix.Rotation(pi/2,4,'X'))
        for i in range(4): flat([(st - .14 + i % 2 * .28 + .085 * math.cos(j * .785), -.2 - i // 2 * .25 + .085 * math.sin(j * .785)) for j in range(8)], .932, 'iron', BLK)
        X = (a + st - .31) / 2 if st - a > 1 else (st + .31 + b) / 2; bk(X, -.31, .921, .5, .4, .006, 'steel', (.55, .56, .58)); rod((X, -.1, .92), (X, -.1, 1.14), .013, 'steel', None, 5); rod((X, -.1, 1.14), (X, -.27, 1.1), .012, 'steel', None, 5)
        if uppers:
            bk(m, -.165, 1.46, w, .32, .68, 'drywall', tuple(v * .8 for v in P), bot=True); n = max(2, round(w / .5)); d = w / n
            for i in range(n):
                X = a + (i + .5) * d; o = R.random() * 1.3 if rag and R.random() < rag else 0
                with at(X - d / 2 + .01, -.33, 1.48, rz=-o): front(d / 2 - .01, -.01, 0, d - .012, .64, vary(P, .03)); rod((d - .06, -.03, .05), (d - .06, -.03, .16), .006, 'steel', (.6, .6, .6), 5)
        if hood: bk(st, -.22, 1.36, .6, .44, .1, 'gloss', E((.84, .82, .76)), tp=(1, .8), bot=True)
        if fridge:
            X = -s * (L / 2 - .35); bk(X, -.32, .03, .68, .62, 1.62, 'gloss', E((.82, .80, .74)), ch=.02)
            bk(X,-.634,1.13,.66,.012,.016,'iron',BLK)
            for bottom,height in ((.54,.52),(1.19,.26)):
                bk(X+.24*s,-.659,bottom,.032,.056,height,'steel',(.74,.72,.68),bot=True)
            for z, h in ((.08, 1.05), (1.15, .48)): bk(X, -.65, z, .67, .05, h, 'gloss', E((.88, .86, .80))); bk(X + .27 * s, -.69, z + (h - .4 if h > 1 else .04), .025, .035, .32, 'steel', bot=True)
        if coll: hit(m, -.3, 0, w, .6, .95); fridge and hit(-s * (L / 2 - .35), -.33, 0, .7, .66, 1.68)
def cushion(x, y, z, sx, sy, sz, c, rx=0, m='cloth', rz=0, ry=0, flat=False):
    if flat: bk(x, y, z, sx, sy, sz, m, vary(c, .06), rz, rx, ry, ch=min(sz * .3, .05), bot=False); return      # one with a printed cover keeps a level top
    was = NOW[1]; paint(*vary(c, .06)); M = M0[-1] @ Matrix.Translation((x, y, z + sz / 2)) @ RZ(rz) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    if sy < sz and sy < sx: M = M @ Matrix.Rotation(pi / 2, 4, 'X'); sy, sz = sz, sy      # it stands: the arched side looks to the front
    upholster(M, (sx, sy, sz * 1.08), m, min(.02, sz * .12), 20); paint(*was)
def stuffed(x, y, z, sx, sy, sz, c, m):
    """A padded body part: round at every edge, but it stands where the frame holds it."""
    was = NOW[1]; paint(*c); M = M0[-1] @ Matrix.Translation((x, y, z + sz / 2))
    if sy < sz and sy < sx: M = M @ Matrix.Rotation(pi / 2, 4, 'X'); sy, sz = sz, sy
    upholster(M, (sx, sy, sz), m, .008, 24); paint(*was)
def sofa(L, c, n=3, m='cloth', arm=.2, coll=True, bare=False):
    bk(0, -.43, .1, L - .07, .74, .2, m, c, bot=False); w = (L - 2 * arm) / n
    with at(0, -.12, .28, rx=.16): stuffed(0, .005, -.17, L - .05, .2, .77, c, m)
    for s in (-1, 1): stuffed(s * (L / 2 - arm / 2), -.44, .1, arm, .82, .52, c, m)
    for i in range(n):
        X = (i - (n - 1) / 2) * w
        if bare: [rod((X - w * .4 + j * w * .2, -.2, .32), (X - w * .4 + j * w * .2, -.78, .32 + R.uniform(-.03, .05)), .008, 'rust', None, 3) for j in range(5)]; continue
        cushion(X, -.52, .3, w - .015, .62, .15, c, m=m); cushion(X, -.25, .43, w - .02, .16, .42, c, .2, m)
    for s in (-1, 1): bk(s * (L / 2 - .1), -.74, 0, .06, .06, .1, 'wood', WAL)
    if coll: hit(0, -.42, 0, L, .84, .85)
def recliner(c, back=.45, foot=True, m='leather', coll=True):
    bk(0, -.5, .1, .62, .7, .26, m, c); cushion(0, -.52, .36, .56, .62, .13, c, m=m)
    with at(0, -.22, .4, rx=back): bk(0, 0, 0, .64, .18, .72, m, c, ch=.06, bot=False); cushion(0, -.13, .42, .5, .1, .22, c, m=m)
    for s in (-1, 1): bk(s * .4, -.5, .08, .18, .84, .5, m, c, ch=.05)
    if foot: bk(0, -1.08, .3, .52, .46, .1, m, c, ch=.03, bot=True); rod((-.2, -.8, .25), (-.2, -1., .3), .015, 'metal', BLK, 4); rod((.2, -.8, .25), (.2, -1., .3), .015, 'metal', BLK, 4)
    if coll: hit(0, -.55, 0, .98, 1., .95)
def chair(c=OAK, seat=None, coll=False):
    for a in (-1, 1): bk(a * .19, -.41, 0, .035, .035, .44, 'wood', c); bk(a * .19, -.03, 0, .035, .035, .92, 'wood', c, rx=0)
    bk(0, -.22, .43, .43, .42, .035, 'wood', c, bot=True); seat and cushion(0, -.22, .465, .38, .37, .04, seat)
    for z in (.58, .72, .85): bk(0, -.03, z, .36, .02, .055, 'wood', c, bot=True)
    if coll: hit(0, -.22, 0, .44, .44, .9)
def table(x, y, sx, sy, h=.74, c=OAK, coll=True, rz=0):
    with at(x, y, rz=rz):
        bk(0, 0, h - .035, sx, sy, .035, 'wood', c, bot=True); bk(0, 0, h - .12, sx - .12, sy - .12, .085, 'wood', tuple(v * .85 for v in c), bot=False)
        for a in (-1, 1):
            for b in (-1, 1): bk(a * (sx / 2 - .07), b * (sy / 2 - .07), 0, .055, .055, h - .035, 'wood', c)
        coll and hit(0, 0, 0, sx, sy, h)
def chest(w, d, h, rows, cols=2, c=WAL, coll=True, pulled=()):
    """A chest of drawers or sideboard."""
    board(0, -d / 2, .06, w, d, h - .09, c, 2); board(0, -d / 2, h - .03, w + .04, d + .02, .03, c, 9); bk(0, -d / 2 + .02, 0, w - .06, d - .06, .06, 'wood', BLK); q = (h - .13) / rows
    for i in range(rows):
        for j in range(cols):
            X = (j - (cols - 1) / 2) * (w - .04) / cols; o = .22 if (i, j) in pulled else 0; board(X, -d - .008 - o / 2, .08 + i * q, (w - .04) / cols - .02, .016 + o, q - .02, vary(c, .07), (3, 5, 9, 11, 4)[(i * 2 + j) % 5]); tag(X, -d - .02 - o, .08 + i * q + q * .45, .12, .02, 'metal', (1., .84, .5))
    if coll: hit(0, -d / 2, 0, w, d, h)
def books(x, y, z, w, h=.24, d=.17, lean=True):
    """A row of books, as few blocks."""
    e = x - w / 2
    while e < x + w / 2 - .03: t = min(R.uniform(.05, .22), x + w / 2 - e); q = h * R.uniform(.72, 1); bk(e + t / 2, y - d / 2, z, t - .004, d * R.uniform(.8, 1), q, 'cloth', vary(R.choice(((.42, .22, .2), (.22, .3, .4), (.5, .44, .32), (.24, .32, .24), (.62, .58, .5), (.3, .26, .3))), .15), bot=False); e += t * (1 if R.random() < .9 else 1.6)
def shelf(w, h, rows, c=WAL, full=.8, d=.28, coll=True):
    for s in (-1, 1): board(s * (w / 2 - .012), -d / 2, 0, .024, d, h, c, 5)
    bk(0, -.006, 0, w, .012, h, 'wood', tuple(v * .7 for v in c)); 
    for i in range(rows + 1): board(0, -d / 2, .06 + i * (h - .085) / rows, w - .04, d - .01, .024, c, 9)
    for i in range(rows):
        if R.random() < full: q = R.uniform(.5, .95) * (w - .1); books(-(w - .1 - q) / 2 * R.choice((-1, 1)), -.03, .085 + i * (h - .085) / rows, q, (h - .1) / rows * .82)
    if coll: hit(0, -d / 2, 0, w, d, h)
def tv(w=.8, on=True):
    bk(0, -.25, 0, w, .4, w * .72, 'gloss', (.34, .33, .34), ch=.02); bk(0, -.462, .05, w - .08, .02, w * .72 - .1, 'gloss', (.2, .2, .2))
    if on: pic('static', -.05, -.476, w * .37, w - .26, w * .72 - .17, shine=1.45, tint=(1, 1, 1)); light(M0[-1] @ Vector((0, -.85, w * .4)), (.5, .72, 1.), .75, r=.2)
    else: bk(-.05, -.474, .085, w - .26, .004, w * .72 - .17, 'glassdark')
    for i in range(3): bk(w / 2 - .09, -.476, .12 + i * .1, .04, .02, .04, 'metal', (.8, .8, .8))
def carton(x, y, z, s, rz, label=None, c=(.92, .72, .48), h=.7):
    with at(x, y, z, rz):
        C = tuple(v * k for v, k in zip(c, (.62, .60, .58))); W = s * .75      # board, not cloth: four flaps meet under the tape, and the lid gives a little
        bk(0, 0, 0, s, W, s * h - .004, 'drywall', C); [bk(0, k * W / 4, s * h - .004, s - .004, W / 2 - .003, .004, 'drywall', tuple(v * (.95 + .06 * k) for v in C), rx=k * .012) for k in (-1, 1)]
        bk(0, 0, s * h + .001, s + .003, .055, .0015, 'gloss', (.62, .50, .32)); [bk(k * (s / 2 + .001), 0, s * h - .08, .0015, .055, .08, 'gloss', (.62, .50, .32)) for k in (-1, 1)]; label and pic(label, 0, -s * .375 - .004, s * h * .55, s * .6, s * .24)
def suitcase(x, y, w, h, rz, c, down=False, coll=False):
    with at(x, y, rz=rz, rx=-pi / 2 if down else 0, z=.1 if down else 0):
        bk(0, 0, .02, w, .2, h, 'leather', c, ch=.02, bot=True); rod((-.07, 0, h + .02), (-.07, 0, h + .06), .01, 'metal', None, 3); rod((.07, 0, h + .02), (.07, 0, h + .06), .01, 'metal', None, 3); bk(0, 0, h + .055, .17, .03, .02, 'leather', BLK, bot=True)
        for s in (-1, 1): bk(s * w * .3, 0, .015, .035, .207, h + .012, 'leather', tuple(v * .6 for v in c))
        coll and hit(0, 0, 0, w, .24, h)
def oxygen(x, y):
    with at(x, y):
        lathe(0, 0, .06, ((0, .085), (.55, .085), (.62, .05), (.66, .025), (.72, .03)), 'metal', (.34, .62, .42), 10); bk(0, 0, 0, .24, .26, .05, 'metal', BLK); rod((0, .1, .04), (0, .16, 1.), .012, 'steel', None, 5); rod((-.12, .16, 1.), (.12, .16, 1.), .013, 'metal', BLK, 5)
        lathe(0, -.03, .76, ((0, .035), (.05, .035)), 'metal', (1.2, 1.1, .8), 8, M=Matrix.Rotation(.0, 4, 'X')); pic('oxygen', 0, -.088, .42, .13, .055)
def walker(x, y, rz):
    with at(x, y, rz=rz):
        for s in (-1, 1):
            rod((s * .27, -.2, 0), (s * .25, -.13, .86), .013, 'steel', None, 5); rod((s * .27, .22, 0), (s * .25, .12, .86), .013, 'steel', None, 5); rod((s * .25, -.13, .86), (s * .25, .12, .86), .017, 'leather', BLK, 5); rod((s * .26, -.17, .4), (s * .26, .18, .4), .011, 'steel', None, 4)
        for z in (.45, .72): rod((-.26, .16, z), (.26, .16, z), .012, 'steel', None, 5)
        for s in (-1, 1): bk(s * .27, .22, 0, .045, .045, .05, 'cloth', (.95, 1.05, .6))

# ---------- the bare rooms ----------
def whole(me):
    """Joins what lies in one plane again: the light of flat walls is on the sheet, they need no small triangles."""
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005); bmesh.ops.dissolve_limit(b, angle_limit=.01, verts=b.verts, edges=b.edges); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(me); b.free()
def repaint():
    """Every flat has its own paint: the shell's plaster is cut at the dividing walls and coloured by the room it looks into. The shell's floor and ceiling go, each room gets its own."""
    keep = []; zlo, zhi = HIGH - .02, HIGH + 2.72
    for o in PARTS:
        me = o.data; m = me.materials[0].name.split('.')[0] if me.materials else ''; z = o.get('zone')
        if z not in ('z9', 'tower') or m not in ('drywall', 'siding', 'carpet', 'concrete', 'ceiling'): keep.append(o); continue
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        if co[:, 2].max() < 35.8 or co[:, 2].min() > 39.15: keep.append(o); continue
        if m in ('carpet', 'ceiling') or m == 'concrete' and (z == 'z9' or np.ptp(co[:, 2]) < 1):
            if m == 'concrete' and np.ptp(co[:, 2]) > .3 or z == 'tower': keep.append(o)
            continue
        bm = bmesh.new(); bm.from_mesh(me)
        for k, vs in ((0, (-11, -3, 0, 3.4, 11, 19.4)), (1, (-1.1, 1.1, -5.5)), (2, (HIGH, HIGH + H))):
            for v in vs:
                n = [0, 0, 0]; n[k] = 1; c = [0, 0, 0]; c[k] = v
                if co[:, k].min() < v - .05 and co[:, k].max() > v + .05: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=n, dist=1e-4)
        S = {}; bm.normal_update()
        for f in bm.faces:
            q = f.calc_center_median() + f.normal * .12; r = 'rest'
            if HIGH < q.z < HIGH + H and abs(f.normal.z) < .5: r = next((k for k, v in FLATS.items() if v[0] < q.x < v[2] and v[1] < q.y < v[3]), 'shaft' if -3 < q.x < 3.4 and -5.5 < q.y < -1.1 else 'rest')
            elif z == 'z9': continue
            c = f.calc_center_median()
            if (r != 'rest' or m == 'drywall') and (abs(c.x) > 21.76 or abs(c.y) > 11.43): continue      # wall ends beyond the rooms: the shell already has them, and two there flicker
            S.setdefault(r, []).append([v.co.copy() for v in f.verts])
        for r, fs in S.items():
            V = [v for f in fs for v in f]; F = []; i = 0
            for f in fs: F.append(tuple(range(i, i + len(f)))); i += len(f)
            nm = bpy.data.meshes.new('w'); nm.from_pydata(V, [], F); r != 'rest' and z == 'z9' and whole(nm); nm.update(); was = NOW[:]; NOW[0] = z; NOW[1] = FLATS[r][4] if r in FLATS else (.45, .44, .43) if r == 'shaft' else tuple(o['tint']); add(nm, 'drywall' if r != 'rest' else m, Matrix(), 0 if r != 'rest' else 1.); keep.append(PARTS.pop()); NOW[:] = was
            if o.get('proxy'): keep[-1]['proxy'] = True
        bm.free()
    PARTS[:] = keep
def ground(x0, y0, x1, y1, m, c, z=0, step=4., up=True):
    """One face of floor, or of ceiling when up is false."""
    w, h = x1 - x0, y1 - y0; sheet([rect(-w / 2, -h / 2, w / 2, h / 2)], m, c, Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, z)) @ (Matrix() if up else Matrix.Rotation(pi, 4, 'X')), 0, step)
HOLE = [(8.55, -.35), (8.75, -.8), (9.3, -.72), (9.75, -.98), (10.3, -.8), (10.75, -.9), (11.05, -.3), (10.9, .15), (11.1, .5), (10.55, .92), (9.9, .7), (9.4, .95), (8.95, .6), (8.8, .2)]
def surfaces():
    for n, (x0, y0, x1, y1, w, m, c, ce) in FLATS.items():
        if n == 'stairs': ground(19.5, -2.2, 21.7, -1.1, 'concrete', (.8, .8, .8)); ground(19.4, -8.25, 21.75, -5.75, 'concrete', (.8, .8, .8), H + .1, up=False); continue
        a = .0; x0, x1 = max(x0, -21.75), min(x1, 21.75); y0, y1 = max(y0, -11.42 if x0 > 3 else -8.25), min(y1, 11.42 if x1 < 1 and y0 > 1 else 8.25)
        if n == 'hall': ground(x0, y0, x1, y1, m, c); ground(x0, y0, 8.4, y1, 'ceiling', (1.02, .98, .9), H, 4., False); ground(11.2, y0, x1, y1, 'ceiling', (1.02, .98, .9), H, 4., False); sheet([[(x, -y) for x, y in rect(8.4, -1.1, 11.2, 1.1)], [(x, -y) for x, y in HOLE]], 'ceiling', (.9, .84, .76), Matrix.Translation((0, 0, H)) @ Matrix.Rotation(pi, 4, 'X'), 0, 1.2); continue
        k = {'engineer': (1.1, 2.9), 'widow': (1.1, 2.9), 'piano': None, 'watch': (1.1, 2.9), 'family': (-2.9, -1.1)}.get(n)        # vinyl in front of the kitchenette
        if k: ground(x0, k[0], x1, k[1], 'wood', (1.25, 1.12, .96)); ground(x0, k[1] if k[0] > 0 else y0, x1, y1 if k[0] > 0 else k[0], m, c); bk((x0 + x1) / 2, k[1] if k[0] > 0 else k[0], 0, x1 - x0, .04, .008, 'metal', (1., .85, .55))
        else: ground(x0, y0, x1, y1, m, c)
        ground(x0, y0, x1, y1, 'drywall', (ce, ce * .985, ce * .95), H, 4., False)
        # skirting
        for (ax, ay, bx_, by_) in ((x0, y0, x1, y0), (x0, y1, x1, y1), (x0, y0, x0, y1), (x1, y0, x1, y1)):
            if n in ('burnt', 'behind', 'nook'): break
            cut_ = [(-20.25, -18.75), (-13.25, -11.75), (-8.25, -6.75), (-6.25, -4.75), (1.75, 3.25), (7.45, 8.95), (12.75, 14.25)] if ay == by_ and abs(ay) < 2 else [(-7.65, -6.05)] if abs(ax - 3.4) < .1 else [(-8.4, -5.5)] if abs(ax + 3) < .1 else [(-11.5, -8.3)] if abs(ax - 19.4) < .1 else [(4.7, 6.7), (-7., -5.)]
            horiz = ay == by_; L0, L1 = (ax, bx_) if horiz else (ay, by_); e = L0; o = (.095 if abs(ay) < 2 else .06) if horiz else (.095 if abs(ax) < 21 else .06); o = o if (horiz and ay == y0) or (not horiz and ax == x0) else -o
            for c0, c1 in sorted(cut_) + [(L1, L1)]:
                if c1 < L0 or c0 > L1 + .01: continue
                if c0 - e > .2: m_, l_ = (e + c0) / 2, c0 - e; bk(*((m_, ay + o) if horiz else (ax + o, m_)), 0, *((l_, .02) if horiz else (.02, l_)), .09, 'wood', BASE)
                e = max(e, c1)

# ---------- the corridor ----------
def corridor():
    doors_ = [(-19.5, 1), (-7.5, 1), (2.5, 1), (13.5, 1), (-12.5, -1), (-5.5, -1), (8.2, -1), (13.5, -1)]; shut = [(-14.5, 1, '1403'), (8.0, 1, '1409'), (-17.5, -1, '1402'), (17.2, -1, '1412')]
    num = {(-19.5, 1): '1401', (-7.5, 1): '1405', (2.5, 1): '1407', (13.5, 1): '1411', (-12.5, -1): '1404', (-5.5, -1): '1406', (8.2, -1): '1408', (13.5, -1): '1410'}
    for s in (-1, 1): bk(0 if s > 0 else -1.15, s * .82, 0, 43.4 if s > 0 else 41, .05, .006, 'carpet', (.92, .90, .66)); bk(0 if s > 0 else -1.15, s * .74, 0, 43.4 if s > 0 else 41, .02, .006, 'carpet', (.24, .36, .28))
    for s in (1, -1):
        gaps = sorted([(x - .77, x + .77) for x, q in doors_ if q == s] + [(x - .57, x + .57) for x, q, _ in shut if q == s] + ([(-3.05, 3.45), (19.4, 22)] if s < 0 else [(4.35, 5.25)]) + [(21.7, 21.7)])
        with at(0, s * 1.02, rz=N_ if s > 0 else S_):
            e = -21.7
            for a, b in gaps:
                if a - e > .25:
                    m, L = (a + e) / 2 * s, a - e; bk(m, -.008, 0, L, .016, .86, 'wood', (.66, .50, .38), bot=False); bk(m, -.014, .86, L, .03, .04, 'wood', (.8, .62, .46), bot=True); bk(m, -.016, 0, L, .02, .1, 'wood', (.42, .32, .26))
                    if L > .6:                              # the handrail old people hold on to
                        bk(m, -.085, .93, L - .16, .045, .07, 'wood', (.95, .70, .48), tp=(1, .7), bot=True); n = max(2, round(L / 1.3))
                        for i in range(n): X = m - L / 2 + .2 + i * (L - .4) / (n - 1); bk(X, -.04, .915, .035, .08, .035, 'metal', (.8, .66, .4), bot=True)
                e = max(e, b)
            for (x, q), n in num.items():
                if q == s: pic(n, (x + .98) * s if s > 0 else x * s - .98, -.02, 1.58, .24, .12)
            for x, q, n in shut:
                if q == s: leaf(x * s, n=n)
    # lamps on the wall: a glass bowl on a brass arm. Some still burn
    for x, s, on in ((-16.6, 1, .45), (-10.4, -1, 0), (-3.6, 1, 0), (4.2, -1, 0), (6.6, 1, 0), (15.6, -1, .5), (18.6, 1, 0)):
        with at(x, s * 1.02, 1.78, N_ if s > 0 else S_, ry=0 if on else R.choice((0, .5))):
            bk(0, -.012, -.08, .09, .024, .17, 'metal', (1., .8, .48), ch=.005, bot=True); rod((0, -.02, 0), (0, -.1, .0), .012, 'metal', (1., .8, .48), 5); lathe(0, -.11, -.02, ((0, .03), (.03, .075), (.14, .095)), 'glow' if on else 'gloss', (.84, .64, .40) if on else (.55, .53, .5), 9)
            on and light(M0[-1] @ Vector((0, -.17, .24)), WARM, on, r=.1)
    for x, on in ((-19.2, 0), (-13.2, 0), (-7.2, 0), (0, .45), (6.0, 0), (15.6, 0)):
        c = (1.02, .99, .90) if on else (.75, .75, .72); bk(x, 0, H - .018, .62, .62, .02, 'metal', (1.2, 1.2, 1.15), bot=True); emit([(x - .28, -.28, H - .03), (x + .28, -.28, H - .03), (x + .28, .28, H - .03), (x - .28, .28, H - .03)], [(3, 2, 1, 0)], 'glow' if on else 'gloss', c); on and light((x, 0, HIGH + H - .16), WHITE, on, r=.25)
    # emergency lamps: a box with two heads
    for x, s, on in ((-8.9, 1, 1), (11.9, -1, 1)):
        with at(x, s * 1.02, 2.22, N_ if s > 0 else S_):
            bk(0, -.05, 0, .3, .1, .16, 'metal', (1.3, 1.28, 1.2), bot=True)
            for k in (-1, 1): lathe(k * .09, -.1, .06, ((0, .03), (.06, .05)), 'glow' if on else 'glassdark', (.95, .95, .9), 8, M=Matrix.Rotation(pi / 2 + .5, 4, 'X'))
            on and light(M0[-1] @ Vector((0, -.35, -.02)), (.92, .97, 1.), .4, (0, -s * .55, -.8), .25)
    with at(19.0, 0): bk(0, 0, H - .06, .04, .3, .06, 'metal', bot=True); bk(0, 0, H - .28, .045, .5, .22, 'metal', (.4, .42, .42), bot=True); pic('exit', -.026, 0, H - .17, .45, .2, E_, shine=1.35); pic('exit', .026, 0, H - .17, .45, .2, W_, shine=1.35); light(M0[-1] @ Vector((-.4, 0, H - .35)), (.25, 1., .5), .16)
    with at(20.6, -1.07, H - .33, S_): bk(0, -.025, 0, .5, .05, .22, 'metal', (.4, .42, .42), bot=True); pic('exit', 0, -.058, .11, .45, .2, shine=1.35); light(M0[-1] @ Vector((0, -.5, -.05)), (.25, 1., .5), .2)
    # the lift, and the shaft beside it whose car fell: an old gate drawn across, a warning tied on
    with at(0, -1.08, rz=S_):
        for x0, w in ((1.5, 1.8), (-1.45, 1.6)): bk(x0, -.015, 2.25, w + .3, .03, .14, 'steel', (.8, .8, .82), bot=True); [bk(x0 + k * (w / 2 + .1), -.015, 0, .1, .03, 2.25, 'steel', (.8, .8, .82)) for k in (-1, 1)]
        bk(.02, -.012, 1.0, .12, .024, .26, 'steel', (.9, .9, .92), bot=True)
        for i in range(2): lathe(.02, -.026, 1.07 + i * .11, ((0, .022), (.008, .02)), 'glow' if i else 'steel', (1., .55, .2), 8, M=Matrix.Rotation(pi / 2, 4, 'X'))
        for i in range(9): x = -2.2 + i * .1875; rod((x, .09, .02), (x + (.12 if i == 5 else 0), .09 - (.1 if i == 5 else 0), 1.1), .013, 'rust', (.8, .8, .8), 5); rod((x + (.12 if i == 5 else 0), .09 - (.1 if i == 5 else 0), 1.1), (x, .09, 2.2), .013, 'rust', (.8, .8, .8), 5)
        for z in (.12, 1.05, 2.1): bk(-1.45, .09, z, 1.6, .03, .04, 'rust', (.8, .8, .8), bot=True)
        pic('shaft', -1.42, .055, 1.42, .72, .34, ry=.07)
        # the board opposite: a notice nobody took down
    with at(-1.2, 1.02): bk(0, -.012, 1.2, .62, .02, .74, 'wood', WAL, bot=True); pic('notice', -.12, -.031, 1.58, .34, .44); pic('march', .17, -.032, 1.62, .2, .25, ry=-.08)
    # hose cabinet, its glass broken, the hose pulled out
    with at(4.8, 1.02):
        bk(0, -.09, .72, .78, .18, .84, 'metal', (.86, .16, .13), bot=True); bk(0, -.186, .8, .62, .012, .6, 'iron', (.3, .3, .3)); pic('hose', 0, -.194, 1.48, .5, .12)
        lathe(-.02, -.19, 1.1, ((0, .24), (.05, .24)), 'cloth', (1.05, .95, .72), 12, M=Matrix.Rotation(pi / 2, 4, 'X')); lathe(-.02, -.245, 1.1, ((0, .07), (.02, .06)), 'metal', (.8, .2, .16), 8, M=Matrix.Rotation(pi / 2, 4, 'X'))
        p = [(.2, -.26, 1.0), (.24, -.3, .5), (.21,-.34,.114),(.165,-.36,.05)] + [(.116-t*1.816,-.39-.21*t-.08*math.sin(t*6.28),.029) for t in (j/16 for j in range(17))]; [rod(a, b, .03, 'cloth', (.76,.65,.47), 8) for a, b in zip(p, p[1:])]; rod(p[-1], (-1.95, -.7, .05), .03, 'metal', (1., .84, .4), 6, .018, True)
    # the end of the hall: a stretcher that never reached the lift, under the window that looks to the west
    with at(-21.25, 0, rz=pi / 2):
        for a in (-1, 1): rod((a * .9, -.22, .62), (a * .9, .22, .62), .016, 'steel', None, 5); rod((-.93, a * .25, .62), (.93, a * .25, .62), .018, 'steel', None, 5); rod((-.6, a * .23, .6), (.55, a * .23, .1), .014, 'steel', None, 5); rod((.6, a * .23, .6), (-.55, a * .23, .1), .014, 'steel', None, 5); [lathe(b * .58, a * .23, .0, ((0, .05), (.05, .05)), 'iron', BLK, 6) for b in (-1, 1)]
        cushion(0, 0, .64, 1.84, .5, .09, (.5, .3, .24), m='leather'); cushion(.68, 0, .73, .36, .42, .08, (1.3, 1.28, 1.2)); f = lambda u, v: (-.85 + u * 1.2, -.3 + v * .62, .755 + .03 * math.sin(u * 9) * math.sin(v * 5 + 1) - (.28 if v < .01 else .2 if v > .99 else 0)); grid_(f, 6, 4, 'cloth', (1.02, 1.0, .95)); bk(-.3, 0, .74, .06, .54, .03, 'cloth', (.8, .4, .1)); bk(.3, 0, .74, .06, .54, .03, 'cloth', (.8, .4, .1)); hit(0, 0, 0, 1.9, .55, .85)
    with at(-21.82, 0, rz=W_): sill(0, 1.5)
    # what they carried
    suitcase(-15.6, .78, .62, .42, .15, (.5, .30, .20)); suitcase(-15.0, .72, .46, .34, -.5, (.24, .30, .36), True); suitcase(16.6, .7, .7, .46, 2.9, (.30, .22, .2)); suitcase(11.9, .62, .52, .36, .6, (.42, .38, .3), True); papers(-15.1, .2, .7, 4, (.8, .84, .95)); papers(16.4, .1, .6, 3, (.75, .5, .45), s=.3)
    with at(-4.2, .72, rz=.3, rx=-1.45, z=.05): rod((0, 0, 0), (0, 0, .82), .012, 'wood', WAL, 5); rod((-.05, 0, .82), (.08, 0, .84), .014, 'wood', WAL, 5)
    # dragged away
    for i in range(48):
        x = i * .108
        blot(x-12.2,-.35+.06*math.sin(x*2),.13+.05*math.sin(3*x),'carpet',(.45,.22,.17),.006+i%5*.0008,9,.91)
        blot(x-12.15,-.35+.24*math.sin(x*22),.012+.031*(i%4)/3,'gloss',(.31,.13,.09),.011+i%3*.001,6)
    # torn open from above: broken slab, bent bars, dark; the cold comes down through it and the snow with it
    bk(9.8, 0, H+.235, 3.35, 2.32, .09, 'concrete', (.36,.34,.32), bot=True)
    for x in (8.85,9.65,10.55): bk(x,0,H+.105,.11,2.3,.14,'rust',(.46,.4,.38),bot=True)
    n = len(HOLE)
    for i in range(n):
        a, b = Vector((*HOLE[i], 0)), Vector((*HOLE[(i + 1) % n], 0)); c = Vector((9.85, 0, 0)); u, v = a + (a - c).normalized() * .03, b + (b - c).normalized() * .03; ia, ib = a + (c - a).normalized() * R.uniform(.03, .16), b + (c - b).normalized() * R.uniform(.03, .16)
        emit([(*a.xy, H), (*b.xy, H), (*ib.xy, H + .13), (*ia.xy, H + .12), (*ib.xy, H + .27), (*ia.xy, H + .27)], [(1, 0, 3, 2), (2, 3, 5, 4)], 'concrete', (.72, .70, .68))
        if i % 2 == 0: d = (c - a).normalized(); q = a + d * .35 + Vector((0, 0, H + .1)); rod((*a.xy, H + .14), q, .009, 'rust', None, 4); rod(q, q + d * R.uniform(.1, .3) + Vector((R.uniform(-.1, .1), R.uniform(-.1, .1), -R.uniform(.12, .32))), .009, 'rust', None, 4)
    beam((8.5, .3, H + .16), (9.7, .16, H - .16), .09, .16, 'metal', (.45, .4, .38)); beam((9.7, .16, H - .16), (10.2, .1, H - .36), .09, .14, 'metal', (.45, .4, .38)); beam((11.1, -.45, H + .16), (10.3, -.4, H - .06), .09, .16, 'metal', (.45, .4, .38))
    for x, y, t, q in ((8.75, -.62, .5, .4), (10.75, .7, -.6, .5), (9.2, .82, .35, -.5)):                          # hanging tiles
        with at(x, y, H - .02, rx=q, ry=t): bk(0, 0, -.3, .5, .02, .32, 'ceiling', (.85, .8, .72), bot=True)
    rod((9.0, -.4, H + .1), (9.05, -.38, H - .38), .012, 'iron', BLK, 4); light((9.9, 0, HIGH + H - .25), (.55, .74, 1.), .24, (0, 0, -1), .3)
    for x, y, r in ((9.8, .12, .95),):                                                       # what fell through
        sd = R.random() * 9; f = lambda u, v: (x + math.cos(-u * 2 * pi) * r * v * (1.1 + .18 * math.sin(u * 12 + sd)) * 1.15, y + max(-1 - y + .06, min(1 - y - .06, math.sin(-u * 2 * pi) * r * v * (.8 + .1 * math.cos(u * 9 + sd)))), .004 + .075 * r * (1 - v * v) * (1 + .3 * math.sin(u * 13 + v * 5))); grid_(f, 16, 4, 'gravel', (.48, .45, .4))
    bits(9.8, .1, 1.0, 14, 'concrete', (.7, .69, .67), (.1, .34)); bits(9.4, -.4, 1.2, 8, 'ceiling', (.8, .76, .68), (.12, .4))
    with at(0, 1.02, rz=N_): claws(9.75, 1.72, 1.3, -.75, 4, .15); claws(-13.2, 1.55, .6, -.9, 3)
    with at(0, -1.02, rz=S_): claws(-10.4, 1.5, 1.5, -.6, 4, .15); claws(14.3, 1.4, .8, .8, 4)
    for s, x in ((1, 10.55), (-1, 9.9)):                                                                      # scorched: soot licking up the wall, thinner toward its edge
        with at(x, s * 1.02, .92, N_ if s > 0 else S_):
            for k, (w, h, c) in enumerate(((1.5, 1.69, (.80, .76, .69)), (1.15, 1.45, (.62, .58, .53)), (.75, 1.1, (.45, .42, .38)))):
                n = 13; e = [(-w + 2 * w * i / n, max(.02, h * (1 - abs(2 * i / n - 1) ** 1.6) * R.uniform(.62, 1.) + .02)) for i in range(n + 1)]; top = 1.69; y = -.01 - k * .009
                for (a, u), (b, v) in zip(e, e[1:]): emit([(a, y, top - u), (b, y, top - v), (b, y, top), (a, y, top)], [(0, 1, 2, 3)], 'drywall', c)

# ---------- the homes ----------
def engineer():
    """1401. Forty years in the engine room of an ore boat. He kept the boat, the chart and the weather glass."""
    with at(-14.9, 1.18, rz=S_): kitchen(0, 3.1); pic('march', -1.2, -.68, 1.35, .2, .25)
    bath(-13.2, 1.16, -11.05, 3.3, S_, .3, FLATS['engineer'][4], OAK)
    with at(0, 11.4):
        window(-19.4, .95, drop=.22, heat=False); window(-16.05, 2., drop=.45, tilt=.03); window(-12.7, .95, drop=.3, heat=False)
    # his boat, a metre and a half long, in a glass case on the long cabinet
    with at(-21.72, 3.7, rz=W_):
        chest(2.0, .48, .74, 2, 3, WAL); z = .74; bk(0, -.24, z, 1.9, .4, .05, 'wood', (.4, .3, .24), bot=False)
        for a in (-1, 1): [rod((a * .93, -.24 + b * .18, z + .05), (a * .93, -.24 + b * .18, z + .55), .008, 'metal', (1., .82, .5), 4) for b in (-1, 1)]; rod((-.93, -.24 + a * .18, z + .55), (.93, -.24 + a * .18, z + .55), .008, 'metal', (1., .82, .5), 4); rod((a * .93, -.42, z + .55), (a * .93, -.06, z + .55), .008, 'metal', (1., .82, .5), 4)
        with at(0, -.24, z + .08):
            q = [(-.82, .02), (-.78, .07), (-.68, .085), (.66, .085), (.76, .07), (.84, .004)]; f = [(x, -w, .15) for x, w in q] + [(x, w, .15) for x, w in q[::-1]] + [(x * .985, -w * .82, .0) for x, w in q] + [(x * .985, w * .82, .0) for x, w in q[::-1]]; n = 12
            emit(f, [tuple(range(12))] + [(n + i, n + (i + 1) % 12, (i + 1) % 12, i) for i in range(12)], 'gloss', (.62, .20, .15)); bk(0, 0, .15, 1.5, .15, .006, 'gloss', (.5, .24, .2))
            for i in range(11): bk(-.52 + i * .1, 0, .155, .075, .11, .012, 'gloss', (.7, .66, .6))
            bk(.7, 0, .15, .1, .13, .07, 'gloss', (1.6, 1.55, 1.45)); bk(.71, 0, .22, .07, .1, .045, 'gloss', (1.6, 1.55, 1.45)); bk(-.68, 0, .15, .16, .13, .06, 'gloss', (1.6, 1.55, 1.45)); lathe(-.68, 0, .21, ((0, .024), (.09, .021)), 'gloss', (.4, .16, .12), 8); rod((.66, 0, .22), (.66, 0, .36), .004, 'metal', None, 3); rod((-.58, 0, .2), (-.58, 0, .36), .004, 'metal', None, 3)
            [bk(k * .4, 0, -.03, .05, .12, .04, 'wood', WAL) for k in (-1, 1)]
        framed('lake', -.35, 1.72, .98, .70, WAL); framed('baro', .56, 1.78, .24, .24, (.7, .5, .35)); framed('boat', .56, 1.45, .4, .17, BLK)
        bk(-.35, -.1, 2.14, .5, .035, .035, 'metal', (1., .82, .5), bot=True); bk(-.35, -.1, 2.135, .46, .025, .006, 'glow', (1., .84, .6), bot=True); rod((-.35, 0, 2.16), (-.35, -.1, 2.16), .01, 'metal', (1., .82, .5), 4); light(M0[-1] @ Vector((-.3, -.3, 2.08)), WARM, .85, r=.15)
    with at(-19.9, 10.3, rz=2.5): recliner((.34, .22, .16), .5); pic('quilt', 0, -.62, .515, .62, .5, rx=-pi / 2 + .02); pic('quilt', 0, -1.1, .425, .6, .5, rx=-pi / 2)
    oxygen(-20.95, 9.45); p = [(-20.95, 9.4, .8), (-20.8, 9.5, .35), (-20.55, 9.75, .3), (-20.4, 10.0, .62)]; [rod(a, b, .006, 'gloss', (1.2, 1.3, 1.25), 3) for a, b in zip(p, p[1:])]
    with at(-16.6, 11.4): chest(.62, .42, .62, 3, 1, WAL); lamp(-.05, -.2, .62, 1.3); books(.2, -.05, .62, .16, .2); pic('face3', -.24, -.33, .72, .1, .13, rx=-.2)
    table(-12.3, 7.75, .8, .8, .74, WAL); 
    with at(-12.3, 7.75, .74): bk(.1, .05, 0, .2, .28, .03, 'cloth', (.5, .2, .18)); lathe(-.18, -.1, 0, ((0, .04), (.09, .042)), 'gloss', (1.3, 1.25, 1.1), 8); lathe(-.02, -.2, .0, ((0, .1), (.012, .13)), 'gloss', (1.4, 1.35, 1.25), 10)
    with at(-13.25, 7.3, rz=1.9): chair(WAL)
    with at(-11.1, 3.95, rz=E_): shelf(.8, 1.7, 5, WAL, .9)
    papers(-16.5, 6.6, .8, 3, (.85, .82, .7)); dome(-16.4, 4.4); dome(-16.4, 9.); rug(-18.0, 9.7, 3.8, 2.3, (.34, .26, .24), (.55, .47, .36))
    with at(-16.3, 7.55, rz=S_): sofa(1.8, (.36, .40, .46), 2)
    with at(-11.09, 9.7, rz=E_): bed(.98, (.36, .42, .52)); framed('boat', 0, 1.6, .8, .34, WAL)
    with at(-11.09, 10.75, rz=E_): chest(.45, .4, .58, 2, 1, WAL); lamp(0, -.2, .58, .7, h=.36)
def widow():
    """1405. Everything in its place, and the table laid for two as it has been every evening since."""
    P = FLATS['widow'][4]
    with at(-4.3, 1.18, rz=S_): kitchen(0, 3.2)
    bath(-2.25, 1.16, -.05, 3.4, S_, .3, P)
    with at(0, 11.4): window(-9.35, 2., cur=(1.1, .66, .60)); window(-6., .95, cur=(1.1, .66, .60), heat=False); window(-2.65, 2., cur=(1.1, .66, .60))
    with at(-5.6, 11.4): chest(.95, .46, .5, 1, 2, WAL)
    with at(-5.6, 11.32, .5): tv(.72); rod((-.05, -.2, .52), (-.32, -.2, .85), .005, 'metal', None, 3); rod((.05, -.2, .52), (.28, -.2, .88), .005, 'metal', None, 3)
    with at(-5.75, 7.85, rz=S_):
        sofa(1.95, (.92, .82, .68), 3)
        with at(.35, -.13, .3, rx=.16): afghan('crochet', .84, ((.128, .05), (.132, .30), (.128, .50), (.095, .60), (.01, .645)), ((.01, .645), (-.10, .635), (-.20, .59), (-.275, .47), (-.30, .32), (-.31, .16)))
    with at(-7.35, 7.6): table(0, 0, .46, .46, .56, WAL); lamp(0, 0, .56, 1.05, base=(.9, .6, .5)); pic('face1', .14, -.16, .64, .11, .14, rz=.3)
    dome(-5.5, 9.4); rug(-5.7, 9.6, 3.0, 2.0, (.60, .36, .34), (.85, .76, .6)); dome(-5.5, 4.4)
    # the table for two
    table(-2.3, 6.35, .85, .85, .75, WAL)
    with at(-2.3, 6.35, .75):
        bk(0, 0, 0, .87, .5, .004, 'cloth', (1.25, 1.2, 1.1)); lathe(0, .05, .0, ((0, .05), (.02, .02), (.12, .015), (.13, .03)), 'metal', (1., .85, .5), 7); rod((0, .05, .13), (0, .05, .3), .011, 'bone', (1.1, 1.05, .9), 6, cap_=True)
        for s in (-1, 1): lathe(s * .24, 0, .004, ((0, .08), (.014, .125)), 'gloss', (1.45, 1.4, 1.3), 12); lathe(s * .24, 0, .012, ((0, .06), (.004, .08)), 'gloss', (1.2, .8, .74), 10); lathe(s * .2, -.19, .004, ((0, .03), (.005, .006), (.07, .006), (.09, .03), (.15, .034)), 'gloss', (.9, .95, 1.), 7, top=False); [bk(s * .24, q, .004, .16, .014, .004, 'steel') for q in (.15, -.145)]
    with at(-3.2, 6.35, rz=W_): chair(WAL, (.9, .5, .46))
    with at(-1.42, 6.3, rz=E_ - .1): chair(WAL, (.9, .5, .46))
    hit(-2.3, 6.35, 0, 2.0, .5, .9)
    with at(-.09, 4.55, rz=E_):                                                                             # the china cabinet, still whole
        chest(1.3, .42, .84, 1, 3, WAL, False); [bk(s * .635, -.17, .84, .03, .32, 1.1, 'wood', WAL) for s in (-1, 1)]; bk(0, -.008, .84, 1.28, .014, 1.1, 'wood', (.4, .3, .24)); bk(0, -.18, 1.92, 1.36, .38, .06, 'wood', WAL, bot=True); [bk(0, -.17, z, 1.24, .3, .018, 'wood', WAL, bot=True) for z in (1.2, 1.55)]; [bk(x, -.335, .84, .035, .02, 1.08, 'wood', WAL) for x in (-.62, 0, .62)]
        for z in (.85, 1.22, 1.57):
            for i in range(4): x = -.46 + i * .3; lathe(x, -.05, z + .11, ((0, .1), (.012, .06)), 'gloss', R.choice(((1.45, 1.4, 1.3), (1.1, 1.2, 1.35), (1.4, 1.1, 1.05))), 10, M=Matrix.Rotation(pi / 2 - .2, 4, 'X')) if (i + int(z * 9)) % 3 else lathe(x, -.17, z, ((0, .03), (.05, .06), (.1, .05), (.13, .02)), 'gloss', (1.35, 1.15, 1.05), 8)
        hit(0, -.21, 0, 1.36, .42, 1.95)
    with at(-.33, 9.75, rz=E_): bed(1.4, (.86, .66, .62), quilt='quilt'); framed('face1', -.35, 1.6, .3, .38); framed('face6', .3, 1.62, .26, .33)
    with at(-.33, 10.95, rz=E_): chest(.5, .4, .6, 2, 1, WAL); lamp(0, -.2, .6, .75, h=.36, base=(1.2, .9, .85))
    # her sewing, and the coat she was letting out
    with at(-10.91, 3.35, rz=W_):
        table(0, -.26, 1.05, .5, .74, WAL); bk(.0, -.26, .74, .46, .2, .05, 'gloss', BLK, bot=False); bk(.19, -.26, .79, .09, .12, .22, 'gloss', BLK, ch=.02); bk(-.0, -.26, .97, .46, .1, .085, 'gloss', BLK, ch=.02, bot=True); bk(-.2, -.26, .84, .06, .08, .15, 'gloss', BLK); lathe(.25, -.26, .98, ((0, .07), (.025, .07)), 'steel', None, 10, M=Matrix.Rotation(pi / 2, 4, 'Y')); rod((.1, -.26, 1.05), (.1, -.26, 1.12), .014, 'cloth', (.9, .3, .28), 5, cap_=True)
        f = lambda u, v: (-.5 + u * .62, -.12 - v * .5, .765 + .02 * math.sin(u * 8 + v * 3) - max(0, v - .7) * 1.4); grid_(f, 5, 4, 'cloth', (.30, .36, .46)); lamp(.42, -.12, .74, 0, h=.36)
    with at(-10.91, 2.35, rz=W_): lathe(0, -.35, 0, ((0, .17), (.03, .15), (.05, .02), (.78, .02), (.8, .15), (.95, .17), (1.12, .12), (1.3, .165), (1.4, .13), (1.44, .05), (1.52, .045)), 'cloth', (.86, .78, .66), 10); emit([(math.cos(a) * r, -.35 + math.sin(a) * r * .9, z) for z, r in ((.62, .23), (1.1, .15), (1.33, .185), (1.42, .13)) for a in [i * .55 - 1.2 for i in range(11)]], [(j * 11 + i, j * 11 + i + 1, j * 11 + i + 12, j * 11 + i + 11) for j in range(3) for i in range(10)], 'cloth', (.32, .38, .5), True); hit(0, -.3, 0, .4, .5, 1.5)
    with at(-10.2, 10.6, rz=.7): sofa(.86, (.92, .82, .68), 1, arm=.16)
    with at(-11 + .09, 4.2, rz=W_): framed('group1', 0, 1.6, .44, .33)
    with at(-9.35, 1.19, rz=S_): framed('face1', .3, 1.6, .28, .36); framed('face6', -.15, 1.62, .22, .28, (1., .82, .5)); chest(.8, .36, .8, 3, 1, WAL)
def piano():
    """1407. She taught three generations of the hill to play. The last lesson is still on the stand."""
    P = FLATS['piano'][4]
    with at(5.9, 1.18, rz=S_): kitchen(0, 2.9, fridge=-1)
    bath(8.75, 1.16, 10.95, 3.3, S_, .3, P, OAK)
    with at(0, 8.2): window(2.65, .95, cur=(.42, .46, .36), heat=False); window(6., 2., cur=(.42, .46, .36)); window(9.35, .95, cur=(.42, .46, .36), drop=.5, tilt=-.04, heat=False)
    with at(.09, 5.35, rz=W_):                                                                              # the upright
        c = (.34, .22, .17); bk(0, -.3, .06, 1.5, .5, .62, 'gloss', c); bk(0, -.18, .68, 1.5, .34, .62, 'gloss', c, bot=False); bk(0, -.19, 1.3, 1.56, .4, .035, 'gloss', c, bot=True); bk(0, -.52, .66, 1.5, .3, .05, 'gloss', c, bot=True); [bk(s * .715, -.5, 0, .07, .28, .82, 'gloss', c) for s in (-1, 1)]; [bk(s * .715, -.6, .1, .07, .07, .56, 'gloss', c) for s in (-1, 1)]
        bk(0, -.57, .71, 1.34, .15, .02, 'bone', (1.2, 1.15, 1.)); 
        for i in range(26):
            if i % 7 not in (2, 6): bk(-.645 + i * .0516, -.54, .73, .022, .09, .012, 'gloss', (.15, .15, .15))
        bk(0, -.375, .74, .7, .02, .3, 'gloss', c, rx=.1); pic('music', -.13, -.40, .92, .24, .30, rx=-.1); pic('music', .13, -.398, .92, .24, .30, rx=-.1); lamp(-.55, -.2, 1.335, .95, base=(1., .82, .5), h=.36); [bk(s * .09, -.6, .12, .05, .12, .012, 'metal', (1., .82, .5), bot=True) for s in (-1, 1)]
        with at(.5, -.18, 1.335): emit([(-.06, -.06, 0), (.06, -.06, 0), (.06, .06, 0), (-.06, .06, 0), (-.025, -.025, .2), (.025, -.025, .2), (.025, .025, .2), (-.025, .025, .2)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'wood', WAL); rod((0, -.065, .04), (.05, -.05, .19), .004, 'steel', None, 3)
        framed('group0', .35, 1.75, .5, .37); framed('face4', -.3, 1.72, .24, .3); hit(0, -.34, 0, 1.56, .68, 1.32)
    with at(1.55, 5.7, 0, .5, 0): bk(0, 0, .36, .8, .36, .08, 'leather', (.3, .16, .13), ch=.02, bot=True); [bk(a * .34, b * .13, 0, .05, .05, .36, 'wood', (.4, .28, .2)) for a in (-1, 1) for b in (-1, 1)]
    for i in range(6): a = R.random() * 6.3; pic('music', 2.1 + math.cos(a) * R.uniform(.2, 1.), 5.1 + math.sin(a) * R.uniform(.2, 1.1), .018 + i * .001, .22, .28, rz=R.random() * 6, rx=-pi / 2)
    rug(2.0, 5.3, 2.4, 2.8, (.44, .22, .2), (.70, .58, .38), .06); dome(5.3, 4.4)
    with at(1.0, 1.18, rz=S_): shelf(1.05, 2.0, 6, (.7, .52, .4), 1)
    with at(.09, 2.6, rz=W_): shelf(1.0, 2.0, 6, (.7, .52, .4), .85)
    with at(3.75, 4.55, rz=1.1): recliner((.46, .5, .36), .22, False, 'cloth')
    with at(4.25, 5.5): table(0, 0, .42, .42, .52, WAL); lathe(.02, .0, .52, ((0, .03), (.01, .06), (.05, .035)), 'gloss', (1.3, 1.25, 1.15), 8)
    with at(8., 8.13):                                                                                      # where she slept
        bk(0, -.46, .16, 2.0, .86, .1, 'wood', WAL, bot=False); cushion(0, -.46, .26, 1.96, .84, .2, (1.1, 1.05, .95)); f = lambda u, v: (-1. + u * 1.45, -.93 + v * .86, .475 + .03 * math.sin(u * 8 + v * 4) - (.26 if v < .01 else 0)); grid_(f, 6, 4, 'cloth', (.42, .34, .28)); cushion(.72, -.46, .46, .42, .62, .12, (1.3, 1.26, 1.15)); [bk(a * .98, -.46, 0, .05, .88, .62 if a < 0 else .8, 'wood', WAL) for a in (-1, 1)]; hit(0, -.46, 0, 2.04, .9, .55)
    lathe(10.35, 7.55, 0, ((0, .14), (.24, .19), (.26, .17)), 'gloss', (.6, .36, .26), 9)
    for i in range(7): a = i * .9; L = R.uniform(.5, .95); p = Vector((10.35, 7.55, .24)); t = Vector((math.cos(a) * .3, math.sin(a) * .25, L)); q = p + t; e = q + Vector((math.cos(a) * .22, math.sin(a) * .2, -.16)); w = Vector((-math.sin(a), math.cos(a), 0)) * .035; emit([p, q - w, e, q + w], [(0, 1, 2, 3), (3, 2, 1, 0)], 'cloth', (.44, .40, .22))
    with at(2.9, 7.3, rz=.4): [rod((0, 0, .5), (math.cos(i * 2.1) * .26, math.sin(i * 2.1) * .26, 0), .009, 'metal', BLK, 3) for i in range(3)]; rod((0, 0, .5), (0, 0, 1.1), .01, 'metal', BLK, 4); bk(0, -.03, 1.05, .46, .012, .32, 'metal', BLK, rx=-.3, bot=True); pic('music', 0, -.05, 1.22, .22, .28, rx=.3)
def rug(x, y, w, h, c, edge, rz=0):
    with at(x, y, rz=rz): ground(-w / 2, -h / 2, w / 2, h / 2, 'cloth', edge, .008, 9.); ground(-w / 2 + .12, -h / 2 + .12, w / 2 - .12, h / 2 - .12, 'cloth', c, .017, 9.); ground(-w / 2 + .3, -h / 2 + .3, w / 2 - .3, h / 2 - .3, 'cloth', tuple(v * .8 for v in c), .026, 9.)
def dome(x, y, on=0, askew=0):
    """The landlord's ceiling light: a glass bowl in a brass ring. None of them burn any more."""
    with at(x, y, H, rx=pi + askew): lathe(0, 0, 0, ((0, .17), (.03, .17), (.035, .15), (.09, .11), (.11, .03)), 'gloss', (1.15, 1.1, .98), 10)
def bed(w, c, L=1.98, quilt=None):
    for y, z, k in ((-.03, .98, 4), (-L, .55, 9)):      # head and foot: a panel between two posts under a cap
        board(0, y, .2, w - .06, .022, z - .24, tuple(v * .93 for v in WAL), k); board(0, y, z - .05, w + .09, .07, .05, WAL, 5)
        for s in (-1, 1): board(s * w / 2, y, 0, .065, .055, z - .05, WAL, 3)
    bk(0, -L / 2, .2, w, L - .06, .14, 'wood', WAL); cushion(0, -L / 2, .34, w - .02, L - .08, .2, (1.2, 1.18, 1.12))
    f = lambda u, v: ((u - .5) * (w + .07), -L + .05 + v * L * .66, .575 + .025 * math.sin(u * 7 + v * 9) - (.24 if u < .01 or u > .99 else 0)); grid_(f, 6, 4, 'cloth', c); quilt and pic(quilt, 0, -L * .66, .612, w * .9, L * .5, rx=-pi / 2)
    n = 2 if w > 1.2 else 1
    for i in range(n): cushion((i - (n - 1) / 2) * w / 2, -.3, .54, .55, .36, .12, (1.35, 1.3, 1.22))
    hit(0, -L / 2, 0, w + .06, L, .62)
def crate(x, y, z, rz, c=(.42, .48, .34), s=(.62, .4, .32)):
    with at(x, y, z, rz): bk(0, 0, 0, *s, 'metal', c, ch=.015); bk(0, 0, s[2] - .07, s[0] + .02, s[1] + .02, .02, 'metal', tuple(v * .7 for v in c)); bk(0, -s[1] / 2 - .01, s[2] - .11, .08, .02, .07, 'steel')
def jerry(x, y, rz, c=(.30, .44, .62)):
    with at(x, y, rz=rz): bk(0, 0, 0, .34, .18, .4, 'gloss', c, ch=.03); bk(0, 0, .42, .2, .03, .03, 'gloss', c, bot=True); lathe(.12, 0, .4, ((0, .03), (.04, .03)), 'gloss', (1.2, 1.2, 1.2), 6)
def watch():
    """1411. He shut the door on them with everything he had, and told anyone who would listen what he saw from the window."""
    P = FLATS['watch'][4]
    with at(16.9, 1.18, rz=S_): kitchen(0, 2.9, rag=.4)
    bath(19.6, 1.16, 21.75, 3.3, S_, .3, P, OAK)
    with at(0, 8.2): window(12.7, 2., drop=.3, tilt=.05); window(16.05, .95, drop=.2, heat=False); window(19.4, 2., drop=.12)
    # the door he shut: the dresser thrown back, the mattress ripped, boards still on the frame
    with at(14.95, 2.55, rz=S_ - .7, ry=0): chest(1.25, .5, 1.0, 3, 2, (.70, .5, .36), pulled=((2, 0), (1, 1), (0, 0)))
    with at(12.03, 1.26, .02, rz=S_, rx=-.10): bk(0, -.12, 0, 1.15, .2, 1.9, 'cloth', (1.02, .96, .84), ch=.05); [bk(0, -.224, .25 + i * .4, 1.1, .004, .03, 'cloth', (.5, .55, .7)) for i in range(4)]; [emit([(-.3 + i * .16, -.23, 1.5), (-.28 + i * .16 + .03, -.232, 1.), (-.1 + i * .16, -.23, .55)], [(0, 1, 2)], 'cloth', (.2, .16, .14)) for i in range(4)]; hit(0, -.15, 0, 1.15, .34, 1.9)
    with at(13.5, 1.19, rz=S_):
        for x, z, a, l in ((-.62, 1.75, .25, .55), (.7, 1.5, -.12, .4), (.66, .85, .3, .5), (-.68, .55, -.1, .35)): bk(x, -.06, z, l, .03, .13, 'wood', PINE, ry=a, bot=True)
    for i in range(5): bk(13.4 + R.uniform(-.7, .8), 2.4 + R.uniform(-.7, .9), .0, R.uniform(.4, .9), .12, .03, 'wood', vary(PINE), R.random() * 6)
    # his post: a turned table, and behind it what he had left
    with at(15.9, 5.0, rz=pi / 2 + .35): bk(0, 0, .02, 1.5, .045, .85, 'wood', OAK, rx=.06); [bk(a * .66, .33, b, .05, .62, .05, 'wood', OAK, bot=True) for a in (-1, 1) for b in (.1, .72)]; hit(0, .02, 0, 1.5, .14, .87)
    for i in range(9): a = R.random() * 6; x, y = 16.75 + R.uniform(-.5, .6), 5.1 + R.uniform(-.8, .8); rod((x, y, .011), (x + .05 * math.cos(a), y + .05 * math.sin(a), .011), .009, 'metal', (1.2, .9, .4), 4)
    dome(16.4, 4.4, askew=.0)
    crate(17.6, 4.75, 0, 1.4); crate(17.62, 4.78, .32, 1.6, (.46, .42, .30)); hit(17.6, 4.76, 0, .45, .66, .66); carton(17.55, 5.55, 0, .46, 1.3, 'beans'); 
    carton(15.9, 7.85, 0, .5, .1, 'water'); carton(16.45, 7.8, 0, .5, -.15, 'beans'); carton(16.1, 7.85, .35, .46, .3, 'battery'); hit(16.2, 7.85, 0, 1.1, .45, .7); jerry(16.95, 7.9, .2); jerry(17.35, 7.85, -.3)
    # the station
    with at(21.7, 5.55, rz=E_):
        table(0, -.36, 1.7, .7, .75, WAL)
        for x, y, w, h, s in ((-.42, .0, .56, .24, 1.35), (.1, .0, .42, .18, 1.35), (-.42, .001, .44, .16, 0)):
            z = .75 if s else .995; bk(x, -.22, z, w, .3, h, 'metal', (.36, .37, .38), ch=.01); pic('radio', x, -.373, z + h / 2, w - .04, h - .04, shine=s)
        lamp(.62, -.2, .75, .95, h=.4, base=(.3, .4, .32)); lathe(.12, -.5, .75, ((0, .05), (.02, .045), (.03, .012), (.2, .012), (.21, .03), (.27, .034), (.3, .015)), 'metal', (.5, .5, .52), 8); papers(0, -.52, .25, 3, z=.755); rod((-.15, -.5, .77), (.02, -.56, .77), .006, 'gloss', (.8, .2, .1), 4)
        for s in (-1, 1): lathe(-.62 + s * .07, -.5, .75, ((0, .04), (.035, .035)), 'gloss', BLK, 8)
        rod((-.69, -.5, .8), (-.62, -.42, .79), .008, 'metal', None, 3); rod((-.62, -.42, .79), (-.55, -.5, .8), .008, 'metal', None, 3)
        bk(-.18, -.008, 1.1 + .16, 1.14, .016, 1.0, 'wood', PINE, bot=True); pic('city', -.18, -.026, 1.76, 1.08, .94); pic('heard', .72, -.006, 1.72, .5, .55, ry=.03); p = [(-.42, -.1, 1.0), (-.8, -.05, 1.3), (-.82, -.03, 2.2), (-.82, -.03, H)]; [rod(a, b, .008, 'iron', BLK, 3) for a, b in zip(p, p[1:])]
    with at(20.35, 5.7, rz=W_ + .5): chair(OAK, (.4, .42, .4), True)
    with at(19.55, 7.25, rz=.2):                                                                            # the glass at the window
        [rod((0, 0, 1.15), (math.cos(i * 2.094 + .5) * .34, math.sin(i * 2.094 + .5) * .34, 0), .014, 'wood', WAL, 4) for i in range(3)]; rod((-.05, -.38, 1.12), (.02, .4, 1.3), .035, 'gloss', (.3, .3, .32), 8, .05, True); rod((-.07, -.5, 1.09), (-.05, -.38, 1.12), .022, 'metal', (1., .82, .5), 6, cap_=True); hit(0, 0, 0, .3, .3, 1.2)
    with at(14.05, 7.35, rz=.0): bk(0, 0, .3, 1.9, .7, .04, 'cloth', (.38, .42, .3), bot=True); [rod((a * .8, -.33, 0), (a * .8, .33, .32), .014, 'metal', None, 4) for a in (-1, 0, 1)]; [rod((a * .8, .33, 0), (a * .8, -.33, .32), .014, 'metal', None, 4) for a in (-1, 0, 1)]; cushion(-.7, 0, .34, .4, .5, .1, (.8, .78, .7)); f = lambda u, v: (-.4 + u * 1.3, -.36 + v * .72, .37 + .035 * math.sin(u * 9 + v * 6)); grid_(f, 6, 3, 'cloth', (.34, .30, .28)); hit(0, 0, 0, 1.9, .7, .45)
    with at(18.55, 5.2): lathe(0, 0, 0, ((0, .1), (.03, .1), (.06, .06), (.08, .055)), 'metal', (.34, .4, .3), 8); lathe(0, 0, .08, ((0, .055), (.06, .07), (.14, .05)), 'glow', (.92, .72, .4), 8); lathe(0, 0, .22, ((0, .08), (.04, .03)), 'metal', (.34, .4, .3), 8); light(M0[-1] @ Vector((0, 0, .5)), (1., .72, .38), .7)
def burnt():
    """1404. A pan left on when they ran. The kitchen went first; the window blew out and the storm put out what was left."""
    B = (.22, .2, .19)
    with at(-16.6, -1.18):
        kitchen(0, 3.3, B, (.16, .15, .15), 1, rag=0, uppers=True, hood=True, app=.3)
        lathe(.25, -.35, .94, ((0, .12), (.09, .13), (.09, .12), (.01, .11)), 'iron', (.3, .3, .3), 10, top=False); rod((.36, -.3, 1.0), (.58, -.2, 1.02), .012, 'iron', BLK, 4)
    # the bathroom wall, burnt back to its studs
    for i in range(5): z = R.uniform(1.6, 2.62) if i in (1, 3) else H; bk(-14.55, -1.3 - i * .48, 0, .09, .045, z, 'wood', vary(CHAR, .3), jit=.01)
    bk(-14.55, -2.3, 2.5, .09, 2.1, .08, 'wood', CHAR, bot=True); bk(-14.55, -2.3, 0, .09, 2.1, .05, 'wood', CHAR); emit([(-14.5, -1.18, 0), (-14.5, -2.9, 0), (-14.5, -2.7, .5), (-14.5, -2.1, .72), (-14.5, -1.9, 1.3), (-14.5, -1.5, 1.42), (-14.5, -1.18, 2.1)], [tuple(range(7)), tuple(range(7))[::-1]], 'drywall', (.42, .38, .35)); hit(-14.55, -2.25, 0, .12, 2.1, 2.5)
    with at(-13.45, -1.25): lathe(0, -.3, 0, ((0, .13), (.2, .1), (.36, .19), (.4, .2)), 'gloss', (.62, .58, .55), 10); bk(0, -.1, .38, .42, .18, .34, 'gloss', (.62, .58, .55), ch=.02) ; hit(0, -.22, 0, .44, .45, .7)
    # the ceiling came down: black joists, wire, lath
    for i in range(7): x = -20.6 + i * 1.45; bk(x, -4.7, H - .14, .045, 6.9, .16, 'wood', vary(CHAR, .3), jit=.015, bot=True)
    beam((-18.2, -2.2, H - .1), (-17.2, -3.5, .16), .06, .16, 'wood', CHAR, .02); [rod((x, y, H - .02), (x + .1, y + .05, H - l), .008, 'iron', BLK, 3) for x, y, l in ((-17., -5.2, .5), (-13.8, -3.6, .35), (-19.6, -3.2, .42))]
    # the blown window: twisted frame, glass teeth, the drift
    with at(-19.4, -8.2, rz=S_):
        sill(0, 2., CHAR); heater(0, 1.8); [bk(x, .05, .78 + h / 2 - h / 2, .02, .05, h, 'metal', (.4, .4, .42), ry=a, bot=True) for x, h, a in ((-.5, 1.4, .5), (.35, .8, -.3))]
        for x, z, w, h in ((-.85, .8, .3, .5), (-.5, .8, .3, .25), (.45, .8, .3, .32), (.87, .8, .22, .7), (.8, 2.3, .3, -.4), (-.75, 2.3, .4, -.3), (.1, 2.3, .4, -.22)): emit([(x - w / 2, .15, z), (x + w / 2, .15, z), (x + w * R.uniform(-.3, .4), .15, z + h)], [(0, 1, 2), (2, 1, 0)], 'ice', (.8, .9, 1.))
        f = lambda u, v: ((.5 - u) * 2.2 * (1.1 - .1 * v) + .1 * math.sin(v * 7), .2 - v * (1.35 + .5 * math.sin(u * 5 + 1) * math.sin(u * 3)), max(.006, (.82 if v < .12 else .80 * (1 - v) ** 1.7 * (.75 + .25 * math.sin(u * 7 + 2) + .1 * math.sin(u * 17))) * min(1, 6 * u + .15, 6 * (1 - u) + .15)) - (.02 if v > .99 else 0)); grid_(f, 14, 7, 'snow', (.93, .96, 1.))
        curtain(0, 2., 1, (.24, .2, .2), .3, 1.1); curtain(0, 2., 0, None)
    blot(-17.7, -6.9, .8, 'snow', (.70, .75, .84), .012, 26, 1.5, .4); blot(-19.7, -6.0, .5, 'snow', (.70, .75, .84), .010, 22, 1.3, 1.); blot(-15.6, -6.9, .8, 'water', (.5, .5, .55), .008, 12, 1.4, .1); blot(-14., -3.7, .7, 'water', (.5, .5, .55), .008, 12, 1.3, .5)
    with at(-12.7, -8.18, rz=S_): window(0, 2., drop=0); blind(0, 1.9, .3, .09, (.34, .32, .3)); window(3.35, .95, drop=0, heat=False)
    with at(-14.3, -7.75, rz=S_): sofa(1.9, (.17, .15, .15), 3, bare=True); [cushion(x, -.5, .33, .4, .4, .1, (.22, .19, .18)) for x in (-.5,)]
    with at(-21.72, -2.7, rz=W_): shelf(.9, 1.7, 5, CHAR, .4)
    with at(-18.4, -4.1, rz=.6, rx=-1.5, z=.24): chair(CHAR)
    bits(-16.7, -2.7, 1.4, 14, 'wood', (.22, .2, .2), (.08, .4)); bits(-13.4, -4.6, 1.1, 7, 'drywall', (.4, .37, .35)); bits(-17.4, -6.6, 1.2, 7, 'glassdark', (1, 1, 1), (.04, .12))
    # the torch somebody dropped
    with at(-13.3, -5.9, .035, 2.62): rod((0, .1, 0), (0, -.06, 0), .018, 'metal', BLK, 6, cap_=True); rod((0, -.06, 0), (0, -.1, .0), .02, 'metal', BLK, 8, .032, True); rod((0, -.1, 0), (0, -.103, 0), .028, 'glow', (1.3, 1.25, 1.1), 8, cap_=True); d = M0[-1].to_3x3() @ Vector((0, -1, .16)); light(M0[-1] @ Vector((0, -.2, .06)), (1., .95, .84), 6., tuple(d), .8)
    light((-19, -7.6, HIGH + 1.7), (.55, .74, 1.), 2.6, (0.25, 1, -.35), .1)
def dressed(x, y, sx, sy, h, rz, c=(.90, .87, .80), coll=True):
    """A sofa or an armchair under a dust sheet. Its back is at +y: the cloth sags into the seat, hangs from the arms in folds that open toward the floor, and lies out there."""
    q = random.Random(round(x * 100)); sd = q.random() * 50; n = 88 if sx > 1.2 else 60; st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - a) / (b - a)))); N = lambda *p: noise.noise((*p[:-1], p[-1] + sd))
    def top(X, Y):
        back, arm = st(sy / 2 - .36, sy / 2 - .12, Y), st(sx / 2 - .27, sx / 2 - .10, abs(X)) * st(-sy / 2 - .02, -sy / 2 + .1, Y)
        return h * max(.55 - .05 * math.cos(X / sx * pi) * (1 - st(.1, .4, abs(Y))), .55 + .45 * back, .55 + .22 * arm) + .012 * N(X * 5, Y * 5, 0)
    # round the outline at an even pace, corners rounded
    A = []
    for i in range(720): a = i / 720 * 2 * pi; e, d = math.cos(a), math.sin(a); k = (abs(e) ** 7 + abs(d) ** 7) ** (-1 / 7); A.append((e * k * sx / 2, d * k * sy / 2))
    L = [0.]; [L.append(L[-1] + math.dist(A[i], A[(i + 1) % 720])) for i in range(720)]; per = L[-1]; E = []; k = 0
    for i in range(n):
        while L[k + 1] < per * i / n: k += 1
        E.append(A[k])
    nf = round(per / .27); V, UV = [], []
    for v in (0, .02, .12, .3, .5, .7, .86, .97, 1.):                          # from the hem up to the edge
        for i, (X, Y) in enumerate(E):
            t = i / n; l = math.hypot(X, Y); a = 2 * pi * (nf * t + .55 * N(X * 1.6, Y * 1.6, 3)); f = math.cos(a) + .35 * math.cos(2 * a + 1); d = 1 - v; H = top(X * .97, Y * .97) - .012
            out = .02 + .06 * d + (.050 + .02 * N(X * 2, Y * 2, 5)) * d ** .75 * f + (.10 + .05 * N(X * 2.5, Y * 2.5, 9) if v == 0 else .02 if v < .03 else 0); nx, ny = X / l, Y / l
            V.append((X + nx * out, Y + ny * out, H * v + (.006 if v == 0 else 0))); UV.append((per * t / .8, (H * v - (.12 if v == 0 else 0)) / .8))
    rings = (.985, .93, .85, .75, .63, .48, .32, .16)
    for g in rings:
        for i, (X, Y) in enumerate(E): V.append((X * g, Y * g, top(X * g, Y * g))); UV.append((X * g / .8, Y * g / .8))
    V.append((0, 0, top(0, 0))); UV.append((0, 0)); m = 9 + len(rings); F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)] + [((m - 1) * n + i, (m - 1) * n + (i + 1) % n, m * n) for i in range(n)]
    with at(x, y, rz=rz):
        me = emit(V, F, 'drywall', c, True).data      # washed cotton: the cloth scan is sacking
        uv = me.uv_layers.new(name='UVMap').data
        for f in me.polygons:
            side = f.index < 9 * n; T = [UV[k] for k in f.vertices]
            if side: T = [(u + per / .8 if f.index % n == n - 1 and k % n == 0 else u, w) for k, (u, w) in zip(f.vertices, T)]
            if side and f.index >= 8 * n: T = [T[0], T[1], (T[1][0], T[1][1] + .08), (T[0][0], T[0][1] + .08)]
            for l, w in zip(f.loop_indices, T): uv[l].uv = w
        coll and hit(0, 0, 0, sx, sy, h)
def weave(w, h):
    """Lays the threads of the last 16 by 18 sheet along its own sides."""
    me = PARTS[-1].data; uv = me.uv_layers.new(name='UVMap').data
    for l in me.loops: uv[l.index].uv = (l.vertex_index % 17 / 16 * w / .8, l.vertex_index // 17 / 18 * h / .8)
def pail(x, y, c, paint_=None):
    lathe(x, y, 0, ((0, .11), (.22, .135)), 'metal', c, 10, top=False); lathe(x, y, 0, ((.22, .132), (.17, .125)), 'metal', c, 10, top=False); paint_ and lathe(x, y, .165, ((0, .126), (.004, .126)), 'gloss', paint_, 10)
def fresh():
    """1406. The last one died in January. It was to be let again by the first."""
    NEW = (1.12, 1.12, 1.08); O = FLATS['paint'][4]
    with at(-9.1, -1.18): kitchen(0, 3.3, fridge=0)
    with at(0, -8.2, rz=S_): window(6., 2., drop=0); window(9.35, .95, drop=0, heat=False)
    # new paint over the old: rolled on in strips, not yet finished
    def rolled(L, x0=0, hole=None):
        x = 0; top = [];
        while x < L: w = .24; e = R.uniform(.05, .5) if x < L * .75 else R.uniform(.7, 1.3); emit([(x0 + x, -.003, e), (x0 + x + w, -.003, e + R.uniform(-.05, .05)), (x0 + x + w, -.003, H - .005), (x0 + x, -.003, H - .005)], [(0, 1, 2, 3)], 'drywall', vary(NEW, .012)); x += w
    with at(-3.12, 0, rz=E_): rolled(2.6, 2.75); leaf(2.0, w=.82, c=WHT); switch(1.4)
    with at(-10.92, 0, rz=W_): rolled(2.7, -4.5)
    # the ladder, the tray, the roller left standing in the paint
    with at(-3.95, -4.2, rz=E_ + .25):
        for s in (-1, 1): beam((s * .24, -.38, 0), (s * .17, 0, 1.72), .06, .025, 'metal', (1.1, .9, .4)); beam((s * .24, .42, 0), (s * .17, .06, 1.7), .05, .025, 'metal', (.9, .9, .92))
        for i in range(5): z = .3 + i * .3; bk(0, -.38 + z * .22, z, .42, .09, .025, 'metal', (.95, .95, .97), bot=True)
        bk(0, .02, 1.7, .4, .2, .03, 'metal', (.85, .2, .14), bot=True); bk(0, .17, 1.38, .36, .26, .02, 'metal', (.9, .9, .92), bot=True); lathe(.0, .17, 1.4, ((0, .09), (.17, .1)), 'metal', (.9, .9, .92), 9); hit(0, .02, 0, .5, .85, 1.7)
    for x, y, c, p in ((-4.55, -5.6, (.95, .95, .98), NEW), (-4.2, -5.3, (.95, .95, .98), None), (-10.35, -4.5, (.9, .5, .3), None)): pail(x, y, c, p)
    with at(-5.1, -5.05, rz=.7): bk(0, 0, .0, .3, .42, .05, 'metal', (.8, .8, .82), tp=(1.1, 1.05)); bk(0, .02, .051, .28, .38, .002, 'gloss', NEW); rod((-.12, .05, .08), (.12, .05, .08), .035, 'cloth', NEW, 7, cap_=True); rod((.14, .05, .08), (.14, -.3, .2), .008, 'metal', None, 4); rod((.0, -.3, .2), (.0, -.75, .42), .016, 'wood', OAK, 5)
    for x, y, w, h, a in ((-4.6, -4.2, 2.6, 3.2, .1), (-9.6, -4.2, 2.1, 3.0, -.08)):                             # sheets on the floor
        with at(x, y, rz=a): f = lambda u, v: ((u - .5) * w + .06 * math.sin(v * 11) + .05 * noise.noise((v * 7, x, 1)), (v - .5) * h + .06 * math.sin(u * 9) + .05 * noise.noise((u * 7, y, 2)), .010 + .045 * max(0, 1 - 5 * abs(noise.noise((u * 3.1 + v * 1.4 + x, v * 2.2 - u, 4)))) * min(1, 6 * min(u, v, 1 - u, 1 - v) + .1)); emit([f(i / 16, j / 18) for j in range(19) for i in range(17)], [(j * 17 + i, j * 17 + i + 1, (j + 1) * 17 + i + 1, (j + 1) * 17 + i) for j in range(18) for i in range(16)], 'drywall', (.84, .82, .74), True); weave(w, h)
    for i in range(7): blot(-4.8 + R.uniform(-1, .9), -4.6 + R.uniform(-1.2, 1), R.uniform(.03, .1), 'gloss', NEW, .03 + i * .001, 7)
    dressed(-7.6, -5.0, 1.9, .95, .8, .12); dressed(-7.0, -3.9, .7, .7, .95, .5)
    # the work lamp they left burning
    with at(-10.1, -7.3, rz=-.85):
        [rod((0, 0, .9), (math.cos(i * 2.094) * .42, math.sin(i * 2.094) * .42, 0), .014, 'metal', (1.1, .85, .2), 5) for i in range(3)]; rod((0, 0, .85), (0, 0, 1.6), .014, 'metal', (1.1, .85, .2), 5)
        with at(.0, 0, 1.6, rx=0): bk(0, 0, 0, .3, .12, .22, 'metal', (1.1, .85, .2), bot=True); bk(0, .062, .03, .25, .005, .16, 'glow', (1.4, 1.3, 1.1), bot=True); [bk(x, .08, .02, .008, .008, .18, 'metal', BLK, bot=True) for x in (-.08, 0, .08)]
        light(M0[-1] @ Vector((0, .3, 1.7)), (1., .92, .74), 3.4, tuple(M0[-1].to_3x3() @ Vector((0, 1, -.1))), .05, r=.1)
    papers(-6.2, -6.9, .8, 4, (.9, .86, .7), s=.34)
    # behind the lifts: the walls went here first. Doors off their hinges, tins, a bulb
    with at(0, -8.19, rz=S_):
        for x, a, c in ((1.4, .10, WHT), (.35, .13, (.62, .46, .36)), (-1.6, .11, WHT)):
            with at(x, -.3, 0, rx=-a): leaf(0, frame=False, c=c)
        hit(-.1, -.2, 0, 4., .34, 2.)
    with at(-2.3, -5.63): [bk(0, -.18, z, .95, .32, .025, 'wood', PINE, bot=True) for z in (.4, .85, 1.3)]; [bk(s * .46, -.18, 0, .03, .32, 1.35, 'wood', PINE) for s in (-1, 1)]; [lathe(-.33 + i * .22, -.18, z + .025, ((0, .085), (.17, .085)), 'metal', vary(((.9, .9, .92), (.5, .6, .7), (.7, .4, .3))[(i + int(z * 7)) % 3]), 9) for z in (.4, .85) for i in range(3)]; hit(0, -.18, 0, .98, .34, 1.35)
    lathe(.4, -6.8, H - .42, ((0, .015), (.03, .04), (.1, .03)), 'glow', (1.15, .9, .55), 8); rod((.4, -6.8, H - .32), (.4, -6.8, H), .006, 'iron', BLK, 3); light((.4, -6.8, HIGH + H - .55), WARM, .8, r=.05); bits(1.2, -6.4, 1.6, 9); bits(-1.6, -7., 1.2, 6)
def family():
    """1408 and 1410. A bed by the wall, somebody always sitting beside it, and all of them on the wall."""
    P = FLATS['family'][4]
    with at(5.35, -1.18): kitchen(0, 3.0); pic('march', -1.1, -.68, 1.35, .2, .25)
    with at(0, -11.4, rz=S_): window(-6., .95, (.62, .66, .74), .2, heat=False); window(-9.35, 2., cur=(.62, .66, .74), drop=.35)
    # the wall of photographs
    with at(3.52, -4.2, rz=W_):
        L = [('group0', -.55, 1.62, .74, .55), ('face0', .1, 1.75, .3, .38), ('face1', .1, 1.28, .26, .32), ('face2', -1.18, 1.8, .26, .33), ('face3', -1.18, 1.36, .3, .38), ('group1', .68, 1.72, .56, .42), ('face4', .48, 1.27, .22, .28), ('face5', .86, 1.27, .26, .32), ('face6', -.72, 1.13, .22, .27), ('face7', -.36, 1.13, .22, .27), ('face1', -.8, 2.12, .22, .26), ('face5', -.35, 2.13, .2, .25), ('face0', .1, 2.18, .22, .27), ('face3', 1.2, 1.78, .24, .3), ('face6', 1.22, 1.32, .24, .3)]
        for i, (n, x, z, w, h) in enumerate(L): framed(n, x, z, w * .88, h * .88, R.choice((WAL, BLK, (1., .8, .48), OAK)), .09 if i in (4, 9) else 0, b=.022)
        chest(1.7, .4, .72, 2, 3, WAL); lamp(-.62, -.2, .72, 1.1); lathe(.3, -.2, .72, ((0, .05), (.1, .07), (.2, .035), (.22, .045)), 'gloss', (.8, .9, 1.05), 9); [rod((.3, -.2, .92), (.3 + math.cos(i * 1.3) * .12, -.2 + math.sin(i * 1.3) * .1, 1.18), .005, 'cloth', (.4, .36, .2), 3) for i in range(5)]; pic('face2', .62, -.2, .82, .14, .18, rx=-.2); pic('face7', .0, -.24, .81, .13, .16, rx=-.2)
    with at(6.75, -4.55, rz=E_ + .2): recliner((.5, .36, .30), .3, False, 'cloth'); pic('crochet', 0, -.52, .497, .52, .56, rx=-pi / 2)
    walker(6.5, -5.75, .5); dome(7.2, -4.4); dome(14.9, -4.4); rug(5.6, -4.4, 2.6, 2.4, (.40, .44, .5), (.72, .66, .52))
    with at(7.05, -3.4): table(0, 0, .45, .45, .55, WAL); bk(.05, .05, .55, .16, .22, .035, 'leather', (.2, .14, .12)); lathe(-.12, -.08, .55, ((0, .035), (.1, .038)), 'gloss', (1., 1.1, 1.2), 7, top=False)
    with at(10.9, -3.05, rz=E_): shelf(.9, 1.4, 4, WAL, .7); framed('face4', 0, 1.75, .3, .38, OAK)
    with at(10.1, -7.6, rz=-2.3): chair(OAK, (.5, .55, .6), True)
    # the table by the window, laid for the next meal: the long end of the room that looks to the lake
    with at(7.4, -9.6, rz=.08): table(0, 0, 1.5, .85, .74, WAL); [lathe(x, y, .74, ((0, .11), (.012, .125)), 'gloss', (1.25, 1.22, 1.12), 12) for x, y in ((-.45, -.2), (.4, .2), (.42, -.22))]; lathe(-.05, .05, .74, ((0, .04), (.16, .06), (.2, .035)), 'gloss', (.7, .8, .9), 9); hit(0, 0, 0, 1.5, .85, .74)
    for x, y, a in ((6.95, -10.45, .1), (7.9, -10.5, -.15), (7.0, -8.75, pi + .2)):
        with at(x, y, rz=a): chair(OAK, (.5, .55, .6))
    light((7.4, -9.6, HIGH + 2.1), WARM, 1.1, r=.15); rod((7.4, -9.6, H), (7.4, -9.6, 1.95), .008, 'iron', BLK, 4); lathe(7.4, -9.6, 1.72, ((0, .2), (.2, .07)), 'glow', (.80, .62, .38), 12, top=False)
    papers(8.6, -4.6, 1.2, 4, (.95, .92, .85))
    # the bed
    P = FLATS['sick'][4]
    with at(19.26, -5.9, rz=E_):
        W = .95; [bk(s * .47, -1.08, .3, .03, 1.95, .06, 'metal', (1.1, 1.08, 1.0), bot=True) for s in (-1, 1)]; [(board(0, y, .27, .94, .026, z - .02, (.8, .6, .44), 9), [bk(q * .485, y, .25, .032, .04, z + .02, 'metal', (1.1, 1.08, 1.0), bot=True) for q in (-1, 1)], bk(0, y, .25 + z, 1., .045, .035, 'metal', (1.1, 1.08, 1.0), bot=True)) for y, z in ((-.08, .85), (-2.1, .6))]
        for a in (-.25, -1.95): [rod((s * .42, a, .05), (s * .42, a, .34), .02, 'metal', (1.1, 1.08, 1.), 5) for s in (-1, 1)]; [lathe(s * .42, a, 0, ((0, .05), (.09, .05)), 'iron', BLK, 7) for s in (-1, 1)]
        with at(0, -.95, .40, rx=-.55): cushion(0, .38, 0, .9, .78, .13, (1.2, 1.2, 1.18)); cushion(0, .55, .13, .62, .38, .1, (1.35, 1.33, 1.28))
        cushion(0, -1.5, .37, .9, 1.12, .13, (1.2, 1.2, 1.18)); fold = lambda q: max(0, 1 - 6 * abs(q))      # a hospital blanket: smooth over the legs, creased where they moved, hanging in soft folds at the sides
        def f(u, v):
            d = max(0, abs(u - .5) - .44) / .06; k = u * 5; return ((u - .5) * 1.06 + .012 * math.sin(v * 16) * d, -2.02 + v * 1.0, .535 + .05 * math.sin(v * 3) + .035 * (math.exp(-((u - .34) * 9) ** 2) + math.exp(-((u - .66) * 9) ** 2)) + .018 * fold(noise.noise((k * .5 + v * 2, v * 2.4 - k * .3, 7))) - .27 * d ** 1.5 * (1 + .12 * math.sin(v * 13)))
        grid_(f, 22, 14, 'drywall', (.50, .60, .54))
        for s in (-1, 1): [rod((s * .52, -.5 - i * .3, .42), (s * .52, -.5 - i * .3, .74), .009, 'steel', None, 4) for i in range(4)]; rod((s * .52, -.48, .74), (s * .52, -1.42, .74), .013, 'steel', None, 5)
        hit(0, -1.08, 0, 1.06, 2.1, .85); framed('clock', 0, 2.02, .26, .26, BLK); bk(0, -.03, 1.36, 1.3, .06, .1, 'metal', (1.2, 1.2, 1.15), bot=True); bk(-.35, -.066, 1.375, .5, .01, .065, 'glow', (1.0, .92, .76), bot=True); light(M0[-1] @ Vector((-.2, -.4, 1.62)), WHITE, .34, r=.27)
        # the drip still hanging, the table across the bed
        rod((.75, -.35, .06), (.75, -.35, 1.95), .012, 'steel', None, 5); [rod((.75, -.35, .06), (.75 + math.cos(i * 1.257) * .24, -.35 + math.sin(i * 1.257) * .24, .04), .011, 'steel', None, 4) for i in range(5)]; rod((.63, -.35, 1.93), (.87, -.35, 1.93), .008, 'steel', None, 4); bk(.65, -.35, 1.62, .13, .04, .24, 'gloss', (1.1, 1.2, 1.25), ch=.015, bot=True); p = [(.65, -.35, 1.62), (.62, -.4, 1.1), (.55, -.7, .8), (.4, -.9, .62)]; [rod(a, b, .005, 'gloss', (1.1, 1.2, 1.2), 3) for a, b in zip(p, p[1:])]
    with at(19.26, -4.6, rz=E_): chest(.5, .42, .62, 2, 1, (.8, .6, .44)); [lathe(-.12 + i * .1, -.2 + .05 * (i % 2), .62, ((0, .022), (.07, .022), (.072, .024), (.095, .024)), 'gloss', (1.1, .5, .2) if i % 2 else (1.3, 1.28, 1.2), 7) for i in range(4)]; pic('face1', .14, -.12, .72, .13, .16, rx=-.15)
    with at(15.7, -4.2, rz=-.35):                                                                           # a folding screen, half fallen shut
        for i, (x, a) in enumerate(((-.68, .45), (0, -.45), (.68, .4))):
            with at(x, 0, rz=a): [bk(s * .36, 0, .1, .03, .03, 1.65, 'metal', (1., 1., 1.02), bot=True) for s in (-1, 1)]; [bk(0, 0, z, .7, .025, .03, 'metal', (1., 1., 1.02), bot=True) for z in (.14, 1.7)]; grid_(lambda u, v, i=i: ((u - .5) * .68, .011 * math.sin(u * 62 + .5 * math.sin(v * 3 + i)) * (1 + .35 * math.sin(u * 17 + i)), .17 + v * 1.53), 44, 2, 'drywall', (.56, .66, .58), back=True)
        hit(0, 0, 0, 2., .4, 1.75)
    with at(14.15, -11.38, rz=S_): chest(1.1, .46, .85, 3, 2, (.8, .6, .44), pulled=((2, 1),)); framed('group1', -.1, 1.45, .5, .37); [bk(-.3 + i * .2, -.2, .85, .16, .12, .06 + i * .03, 'cloth', (1.2, 1.2, 1.18)) for i in range(2)]
    with at(0, -11.4, rz=S_): window(-12.7, .95, cur=(.66, .80, .78), drop=.25, heat=False); window(-16.05, 2., cur=(.66, .80, .78), drop=.25); window(-19.4, .95, cur=(.66, .80, .78), drop=.3, heat=False)
    with at(18.6, -11.36, rz=S_): shelf(.9, 1.5, 4, WAL, .6)
    rug(16.2, -8.6, 2.4, 1.7, (.44, .48, .46), (.70, .68, .56))
    # a wheelchair turned toward the window
    with at(16.0, -9.9, rz=S_ - .2):
        for s in (-1, 1): T = Matrix.Rotation(pi / 2, 4, 'Y'); lathe(s * .3 - .012, .1, .3, ((0, .28), (0, .3), (.025, .3), (.025, .28)), 'iron', BLK, 16, M=T, top=False); [rod((s * .3, .1 + math.cos(i * pi / 4) * .28, .3 + math.sin(i * pi / 4) * .28), (s * .3, .1 - math.cos(i * pi / 4) * .28, .3 - math.sin(i * pi / 4) * .28), .004, 'steel', None, 3) for i in range(4)]; rod((s * .25, .2, .2), (s * .25, .24, .95), .013, 'steel', None, 5); rod((s * .25, -.3, .65), (s * .25, .22, .65), .013, 'leather', BLK, 5); rod((s * .25, -.3, .65), (s * .22, -.42, .1), .012, 'steel', None, 5); lathe(s * .25 - .012, -.3, .08, ((0, .07), (.025, .07)), 'iron', BLK, 8, M=T); bk(s * .14, -.46, .1, .16, .16, .015, 'metal', BLK, rx=.2, bot=True); rod((s * .25, .24, .95), (s * .25, .36, .95), .016, 'leather', BLK, 5)
        bk(0, -.03, .47, .47, .44, .035, 'leather', (.24, .28, .36), bot=True); bk(0, .21, .5, .47, .025, .42, 'leather', (.24, .28, .36), bot=True); f = lambda u, v: (-.26 + u * .5, -.32 + v * .5, .52 + .02 * math.sin(u * 9) - (.3 if v < .01 else 0)); grid_(f, 5, 3, 'cloth', (.52, .30, .28)); hit(0, 0, 0, .64, .75, .9)
    with at(15.95, -1.18): leaf(0, w=1.5, c=WHT, frame=True); bk(0, -.04, .02, .01, .01, 2., 'wood', BLK)
    with at(17.9, -2.4, rz=2.2): chair(OAK, (.5, .55, .6), True)
    with at(12., -1.19): framed('lake', .1, 1.55, .5, .36, OAK); switch(.72)
def dusk():
    """The last cold light of the day through the windows: the other half of every room's one warm lamp."""
    for x,y in ((-15,-4),(-6,-5),(14,-5),(4,4),(-5,4),(-15,5)):
        light((x,y,HIGH+1.93),(.66,.72,.8),.27,r=.48)
    for x, y, s in ((-19.3, 11.2, -1), (-14.0, 11.2, -1), (-7.3, 11.2, -1), (5.4, 8.0, -1), (17.5, 8.0, -1), (-17.5, -8.0, 1), (-7.3, -8.0, 1), (7.3, -11.2, 1), (17.5, -11.2, 1)):
        light((x, y, HIGH + 1.75), (.38, .55, 1.), 1.3, (0, s, -.42), .35, .15)
def traces():
    """Along the hall: a flat forced from inside, outward, and hands along the wall on the way to the stairs."""
    zone('z9')
    for x, h, q, a in ((-3.9, 1.35, .5, .4), (-3.55, 1.1, .25, -.2), (17.6, 1.3, .4, .15), (18.1, 1.0, .1, -.5)): handprint(wallm(x, HIGH + h, -1.002, 0, a), 1.1, q, left=x < -3.7)
    for i in range(11):      # the leaf of 1403 burst outward: its splinters lie fanned across the carpet, its chain torn from the frame
        a = R.uniform(-1.1, 1.1); d = R.uniform(.12, .85); paint(.85, .62, .44); box((-14.5 + math.sin(a) * d * 1.2, 1.0 - math.cos(a) * d, HIGH + .02 + R.random() * .02), (R.uniform(.12, .5), R.uniform(.012, .04), .014), 'wood', a + R.uniform(-.5, .5), bev=0, snow=0)
    paint(); gouges(wallm(-13.85, HIGH + 1.5, -1.002, 0, -.2), .6); trail([(-14.5, -.7), (-13.6, .1), (-11.6, .35)], .26, y=HIGH + .0075)
def build():
    zone('z9'); FL[0] = HIGH; M0[:] = [Matrix.Translation((0, 0, HIGH))]; repaint(); surfaces()
    # M0 carries the floor, so inside at() z counts from it
    corridor(); engineer(); widow(); piano(); watch(); burnt(); fresh(); family()
    for x, y0, y1 in ((-11, 4.75, 6.65), (11, 4.75, 6.65), (-11, -6.95, -5.05), (11, -6.95, -5.05), (3.4, -7.6, -6.1)): breach(x, y0, y1)
    for x, y in ((-17, 5), (7, 5), (-15, -5), (12, -5)): zone('z9'); burrow(x, y, HIGH + .004)
    dusk(); traces()
    pane = [o for o in PARTS if o['zone'] == 'panes' and (lambda c: abs(c.x + 19) < .5 and c.y < -8 and c.z > 30)(sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices))]; PARTS[:] = [o for o in PARTS if o not in pane]
    M0[:] = [Matrix()]; FL[0] = 0.; paint()
