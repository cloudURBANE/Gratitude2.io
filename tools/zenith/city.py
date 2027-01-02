"""What stands round the Gateway Tower, laid out after its photographs and the map: the library across Sixth Avenue, the Depot, the mural hall and the brown high rise over the way,
downtown to the east, the hill to the north, and toward the lake the rail yard, the freeway, the arena, the aquarium, the harbor and the Aerial Lift Bridge.
city: what stands close, lit like the streets. far: the rest, drawn and lit by client/zenith.js, which also puts windows into walls of block, brick and tile."""
from kit import *
from street import kerb, jersey, tree, bank, line, YELLOW
from tower import text
from vehicles import car, tiny
SEA = -11.
L0 = 45.6      # the bow of the library; its name is in signage.py
def star(x, y, z, rgb=(1., .80, .55), p=1.): LAMPS.append(dict(k='star', p=[round(x, 1), round(y, 1), round(z, 1)], c=list(rgb), w=p))      # a lamp too far off to see anything but its light. p below 0: a red beacon that comes and goes
def wins(x, y, z, count, rows, step, n, w=1.4, h=1.6, rise=3.2, kind=0, frame=True, snow=1):
    """Windows in a wall at (x, y, z), the middle of the first one. n: the way out (x, y). Each has a room behind it."""
    t = Vector((-n[1], n[0], 0)); o = Vector((n[0], n[1], 0)); rz = math.atan2(t.y, t.x); was = NOW[1]
    for j in range(rows):
        for i in range(count):
            a = Vector((x, y, z + j * rise)) + t * i * step; me = bpy.data.meshes.new('w'); me.from_pydata([a + t * (s * w / 2) + o * .035 + Vector((0, 0, v)) for s, v in ((-1, 0), (1, 0), (1, h), (-1, h))], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='uv')
            for k, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[k].uv = q
            me.update(); paint(kind, w / 3, h / 3); add(me, 'win', Matrix(), R.random())
            if frame:
                paint(*(frame if isinstance(frame, tuple) else (.2, .2, .21))); c = a + o * .07
                box(c + Vector((0, 0, -.03)), (w + .24, .2, .08), 'concrete', rz, bev=0, snow=snow)      # the sill; client/horizon.js draws the frame
    paint(*was)
def pave(x0, y0, x1, y1, z, m, st=4.4):
    """Ground seen from a distance: a sheet in large panes."""
    nx, ny = max(1, round((x1 - x0) / st)), max(1, round((y1 - y0) / st)); return mesh([(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z) for j in range(ny + 1) for i in range(nx + 1)], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], m, 0)
def near():
    zone('city'); paint()
    # Superior Street and the avenue go on past the barriers
    pave(42.5, 12.4, 118, 25, 0, 'asphalt'); pave(42.5, 8.4, 118, 12.4, .02, 'sidewalk'); pave(42.5, 25, 118, 29.5, .02, 'sidewalk'); pave(-92, 12.4, -30.5, 25, 0, 'asphalt'); pave(-92, 25, -30.5, 29.5, .02, 'sidewalk'); pave(-92, 8.4, -30.5, 12.4, .02, 'sidewalk')
    for x in (58, 76, 94): [(pole_(x, y), light((x, y, 7.6), STREETLED, 24, (0, 0, -1), STREETCUT), halo((x, y, 7.55), STREETLED, 1.7)) for y in (13.5, 24.5)]
    for x in (-42, -60): [(pole_(x, y), light((x, y, 7.6), STREETLED, 24, (0, 0, -1), STREETCUT), halo((x, y, 7.55), STREETLED, 1.7)) for y in (13.5, 24.5)]
    kerb(45.6, 118, 12.4, -1); kerb(45.6, 118, 25, 1); kerb(-92, -31, 12.4, -1); kerb(-92, -31, 25, 1)
    for x in (*range(-88, -30, 5), *range(46, 116, 5)): line(x, 18.58, .008, 4.6, .11, YELLOW); line(x, 18.86, .008, 4.6, .11, YELLOW)
    car('sedan', 52, 14.9, 0, 0, (.75, .76, .77), coll=False); car('van', 66, 23.1, 0, pi, (.20, .24, .30), coll=False); car('sedan', -38, 23., 0, pi + .05, (.24, .25, .27), coll=False); car('suv', 82, 14.9, 0, .02, (.62, .62, .60), coll=False)
    M = rise_(30, 122, 26.8, 42.5, 'asphalt', 0); rise_(30, 122, 24.2, 26.8, 'sidewalk', .03); rise_(30, 122, 42.5, 45.2, 'sidewalk', .03)
    for y in (42, 62, 84): z = up(y); pole_(28.3, y, z); light((28.3, y, z + 7.4), STREETLED, 24, (0, 0, -1), STREETCUT); halo((28.3, y, z + 7.5), STREETLED, 1.7); pole_(43.6, y + 9, z + 1); light((43.6, y + 9, z + 8.4), STREETLED, 22, (0, 0, -1), STREETCUT); halo((43.6, y + 9, z + 8.5), STREETLED, 1.7)
    car('sedan', 30.6, 38, up(38), pi / 2, (.50, .13, .12), rx=-.10, coll=False, near=True); car('sedan', 40.4, 52, up(52), -pi / 2, (.34, .38, .42), rx=.10, coll=False, near=True)
    for y in range(45, 118, 5): [line(x, y, up(y) + .014, .11, 4.5, YELLOW, math.atan(.1)) for x in (34.5, 34.78)]
    pave(-70, 29.5, 23.6, 30.45, .02, 'sidewalk')      # the walk reaches the walls
    mural(); brown(); library(); corner()
def up(y): return 0 if y < 31 else (y - 31) * .1      # how the avenue climbs beyond Superior Street
def rise_(y0, y1, x0, x1, m, dz):
    n = 12; V = [(x, y0 + (y1 - y0) * i / n, up(y0 + (y1 - y0) * i / n) + dz) for i in range(n + 1) for x in (x0, x1)]; me = bpy.data.meshes.new('r'); me.from_pydata(V, [], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)]); me.update(); return add(me, m, Matrix(), .5 if m == 'asphalt' else .8)
def pole_(x, y, z=0, h=7.6):
    paint(.20, .205, .215); cyl((x - 1.55, y, z), .105, .065, h + .1, 'metal', 8, snow=0); box((x - .98, y, z + h + .13), (1.2, .075, .07), 'metal', bev=0); box((x - .02, y, z + h + .12), (.78, .27, .075), 'metal', bev=0); paint(1.05, 1., .92); box((x + .03, y, z + h + .076), (.52, .17, .016), 'lamp', bev=0); paint()
def ringed(cx, cz, r0, r1, n=40, a0=0, a1=2 * pi):
    o = [(cx + math.cos(a0 + (a1 - a0) * i / n) * r1, cz + math.sin(a0 + (a1 - a0) * i / n) * r1) for i in range(n + 1)]; q = [(cx + math.cos(a0 + (a1 - a0) * i / n) * r0, cz + math.sin(a0 + (a1 - a0) * i / n) * r0) for i in range(n + 1)]; return o, q
def strip(M, a, b, m, z=0):
    V = [(*p, z) for p in a] + [(*p, z) for p in b]; n = len(a); me = bpy.data.meshes.new('s'); me.from_pydata(V, [], [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)]); me.update()
    if sum(p.normal.z * p.area for p in me.polygons) < 0: me.flip_normals(); me.update()
    return add(me, m, M, 0)
def mural():
    """The low hall across the street: dark walls, two pale waves running into a ring with an ore boat in it."""
    x0, x1, y0, h = -13, 23.4, 30.4, 6.6; paint(.66, .74, .84); box(((x0 + x1) / 2, y0 + 11, h / 2), (x1 - x0, 22, h), 'concrete', bev=0); paint(1.12, 1.13, 1.12); box(((x0 + x1) / 2, y0 + 11, h + .3), (x1 - x0 + .5, 22.5, .62), 'concrete', bev=.03)
    F = facing((0, y0 - .012, 0), 0); c, z = 4.6, 3.35; pale = (1.02, 1.05, 1.06); paint(*pale)
    o, q = ringed(c, z, 2.02, 2.42); strip(F, q, o, 'drywall', .012); o, q = ringed(c, z, 0, 1.98); paint(.60, .70, .78); strip(F, q, o, 'drywall', .012)
    paint(*pale)
    for s in (-1, 1):      # the waves
        L = (x1 - c - .3) if s > 0 else (c - x0 - .3); P = lambda t, k: (c + s * (2.3 + t * (L - 2.3)), z + (1.9 - t * 1.5 if k else -1.2 + t * .9) + math.sin(t * 5.2) * (.5 if k else .35))
        for k in (0, 1): a = [P(t / 28, k) for t in range(29)]; b = [(p[0], p[1] + (.62 if k else .4) * (1 - i / 34)) for i, p in enumerate(a)]; strip(F, *((a, b) if s > 0 else (b, a)), 'drywall', .012)
    paint(.12, .13, .16); hull = [(c - 1.6, z - .1), (c - 1.35, z - .62), (c + 1.35, z - .62), (c + 1.62, z - .02)]; plate([hull], .01, 'metal', F @ Matrix.Translation((0, 0, .022)), 0, 0)
    for a, w, t in ((-1.3, .42, .62), (.95, .5, .5), (1.05, .14, .85)): plate([rect(c + a, z - .08, c + a + w, z - .08 + t)], .01, 'metal', F @ Matrix.Translation((0, 0, .022)), 0, 0)
    # what a wall like this carries: a plinth, the joints between its slabs, rain pipes with their brackets, a louvre with ice under it, the frame and the closer of the door
    paint(.52, .55, .58); box(((x0 + x1) / 2, y0 - .02, .19), (x1 - x0, .10, .38), 'concrete', bev=.02)
    for i in range(1, 8): x = x0 + (x1 - x0) * i / 8; paint(.16, .18, .19); box((x, y0 - .012, 3.5), (.022, .012, 6.2), 'metal', bev=0, snow=0)
    for x in (-12.55, -4.1, 9.4, 22.9):
        paint(.23, .26, .27); pipe([(x, y0 - .13, 6.35), (x, y0 - .13, .42), (x, y0 - .30, .16)], .055, 'metal', 8); box((x, y0 - .15, 6.42), (.30, .24, .26), 'metal', bev=.02)
        for z_ in (1.4, 3.1, 4.8): box((x, y0 - .10, z_), (.17, .16, .035), 'metal', bev=0)
    paint(.20, .21, .22); box((14.6, y0 - .04, 2.55), (1.7, .10, 1.0), 'metal', bev=.01); paint(.34, .36, .37)
    for i in range(8): box((14.6, y0 - .10, 2.14 + i * .115), (1.56, .09, .018), 'metal', bev=0, rx=.6, snow=0)
    paint(.42, .44, .46); pipe([(-8.2, y0 - .05, .35), (-8.2, y0 - .05, 2.9), (-9.7, y0 - .05, 2.9)], .017, 'metal', 6); box((-8.2, y0 - .07, 1.35), (.16, .10, .24), 'metal', bev=.01)
    paint(.17, .18, .19)
    for s in (-1, 1): box((-10 + s * 1.0, y0 - .05, 1.27), (.10, .16, 2.58), 'metal', bev=.008)
    box((-10, y0 - .05, 2.56), (2.1, .16, .10), 'metal', bev=.008); box((-10, y0 - .075, 1.25), (.02, .03, 2.46), 'metal', bev=0, snow=0)
    for s in (-1, 1): box((-10 + s * .14, y0 - .10, 1.08), (.035, .06, .34), 'steel', bev=0, snow=0); box((-10 + s * .48, y0 - .078, .24), (.86, .012, .30), 'steel', bev=0, snow=0)
    paint(.3, .3, .32); box((-10, y0 - .02, 1.25), (1.9, .1, 2.5), 'metal', bev=0); wins(18.5, y0, 1.0, 1, 1, 2.6, (0, -1), 2.6, 1.9, kind=2); paint(.6, .62, .64)
    for x in (-8, 2, 12, 19): box((x, y0 + 8, h + 1.1), (1.7, 1.3, 1.), 'metal', bev=.03)
    paint()
def brown():
    """The brown brick high rise to the north-west, its ends in pale concrete, behind a bank of rock and its parking."""
    rise_(29.5, 47, -92, -13, 'snow', .0)
    X, Y, h = -44, 50, 41; paint(.80, .68, .62); box((X, Y + 7.5, h / 2 + 1), (27, 15, h), 'brick', bev=0); paint(1.42, 1.28, 1.18)
    for x in (X - 15.6, X + 15.6): box((x, Y + 8.4, h / 2 + 1), (4.4, 15.5, h + .7), 'concrete', bev=0)
    paint(1.05, 1.02, .95); box((X, Y + 7.4, 2.4), (27.3, 15.4, 3.2), 'concrete', bev=0); box((X + 15.6, Y + 9, h + 3.), (4.2, 8, 4), 'concrete', bev=0); paint(.25, .25, .26); box((X, Y + 7.5, h + 1.2), (27.5, 15.4, .5), 'metal', bev=0)
    paint(.32, .33, .35)
    for f in range(14):
        for x in (X - 15.6, X + 15.6): box((x, Y + .62, 3 + f * 2.76), (4.44, .1, .06), 'metal', bev=0, snow=0)
    for i, c in enumerate((-11.6, -8.4, -4.2, -1., 3.2, 6.4, 10.6)): wins(X + c, Y, 5.4, 1, 13, 1, (0, -1), 1.9 if i % 2 == 0 else 1.2, 1.35, 2.76, frame=(1.2, 1.2, 1.18))
    for i in range(5): wins(X + 13.42 + 4.4, Y + 3 + i * 2.6, 5.4, 1, 13, 1, (1, 0), 1., 1.3, 2.76)
    wins(X - 9, Y - .3, 1.3, 4, 1, 6, (0, -1), 4.4, 2., kind=2)
    for i, (x, k, c) in enumerate(((-54, 'suv', (.7, .71, .72)), (-49.6, 'hatch', (.3, .1, .1)), (-41, 'sedan', (.62, .63, .65)), (-32.6, 'suv', (.16, .2, .3)), (-24, 'pickup', (.35, .36, .38)))): car(k, x, 41.6, up(41.6) + .02, pi / 2 + R.uniform(-.05, .05), c, rx=-.09, coll=False, near=k in ('pickup', 'suv') and x > -40)
    # the bank of blasted rock along the walk
    hb = lambda x, y: up(y) + .95 * math.sin(min(1, max(0, (y - 30.2) / 2.9)) * pi / 2) * (1 - max(0, y - 34.4) / 3.4) * (.86 + .3 * noise.noise((x * .3, y * .5, 2))); ROCKS = []
    Q = random.Random(41)      # worn boulders, sunk to the middle and blown half clear, so each one reads whole against the white
    for i in range(130):
        s = R.uniform(.24, .66) * (1.35 if i % 9 == 0 else 1); x, y = R.uniform(-67, -14.5), R.uniform(30.3, 34.9); [R.gauss(0, 1) for _ in range(42)]; [R.random() for _ in range(14)]; g = R.uniform(.50, .78); a = R.random() * 6
        if i % 2: continue
        s *= 1.25; y = min(y, 34.6); w = Vector((Q.uniform(.5, .74), Q.uniform(.42, .56), Q.uniform(.36, .52))) * s; off = Vector((i * 3.7, i * 1.3, 5)); fine = x > -37 and w.x > .22; floor = hb(x, y)
        # broken out of the hill along a dozen planes, then worn: the nearest planes share the edge between them, so it is round
        cuts = [(Vector((Q.gauss(0, 1), Q.gauss(0, 1), Q.gauss(0, 1) + .25)).normalized(), Q.uniform(.74, .98)) for _ in range(13)]; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4 if fine and x > -29 and y < 32.6 and w.x > .4 else 3 if fine else 2, radius=1)
        for q in bm.verts:
            v = q.co.normalized(); t = sum(max(0, v @ n / d) ** 14 for n, d in cuts); r = min(1.18, t ** (-1 / 14) if t > 1e-6 else 1.18); r *= 1 + .07 * noise.noise(v * 2.3 + off) + .035 * noise.noise(v * 6 + off) + (.016 * noise.noise(v * 15 + off) if fine else 0); q.co = Vector((v.x * w.x, v.y * w.y, v.z * w.z)) * r
        M = Matrix.Translation((x, y, floor - w.z * .02)) @ Matrix.Rotation(a, 4, 'Z'); paint(g * .93, g * .97, g * 1.03); add(frombm(bm), 'concrete', M, .62, True)
        ROCKS.append((x, y, a, w, i))
    # the snow over the bank, and blown against the foot of every boulder, higher on the side the wind left alone: one sheet, so no drift has an edge
    def drift(x, y):
        d = 0
        for rx, ry, a, w, i in ROCKS:
            if abs(x - rx) > 2.2 or abs(y - ry) > 2.2: continue
            c, s_ = math.cos(a), math.sin(a); u, v = ((x - rx) * c + (y - ry) * s_) / w.x, ((y - ry) * c - (x - rx) * s_) / w.y; q = math.hypot(u, v); lee = .66 + .34 * math.cos(math.atan2(y - ry, x - rx) - 2.2); t = max(0, 1 - max(0, q - .75) / 1.6); d = max(d, w.z * .46 * lee * t * t * (3 - 2 * t))
        return d
    X = [-68 + i for i in range(32)] + [-36 + 22.6 * i / 70 for i in range(71)]; Y = [30.1 + 7.7 * j / 22 for j in range(23)]; ny = len(Y); paint(.8, .78, .78)
    mesh([(x, y, hb(x, y) + .02 + drift(x, y) - (.1 if j in (0, ny - 1) else 0)) for x in X for j, y in enumerate(Y)], [(i * ny + j, i * ny + ny + j, i * ny + ny + 1 + j, i * ny + 1 + j) for i in range(len(X) - 1) for j in range(ny - 1)], 'gravel', .8, True)
    paint(); [tree(x, 36.5, up(36.5), R.uniform(5, 6.4), 30 + i, False, 3) for i, x in enumerate((-20, -34))]
def library():
    """Duluth Public Library, built long and low like an ore boat: grey metal over a dark glass ground floor, the roof in three steps, its bow to the avenue."""
    G = (.60, .63, .66); L1 = 112; m, L = (L0 + L1) / 2, L1 - L0
    paint(.24, .25, .27); box((m + 2.5, -3, 0), (L - 6, 15, 9.2), 'concrete', bev=0)
    paint(*G); prof = [(-12.4, 3.9), (8.2, 3.9), (8.2, 10.4), (2.6, 10.4), (2.6, 12.), (-4.6, 12.), (-4.6, 13.4), (-13.4, 13.4), (-14.4, 6.2)]      # seen from the avenue: y, z
    F = Matrix.Translation((L0, 0, 0)) @ Matrix(((0, 0, -1, 0), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); plate([[(-y, z) for y, z in prof]], .3, 'metal', F, 0, 0)
    for (ya, za), (yb, zb) in zip(prof, prof[1:] + prof[:1]):
        n = 11; V = [(L0 + (L) * i / n, y, z) for i in range(n + 1) for y, z in ((ya, za), (yb, zb))]; me = bpy.data.meshes.new('l'); me.from_pydata(V, [], [(i * 2 + 1, i * 2 + 3, i * 2 + 2, i * 2) for i in range(n)]); me.update(); bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); c = Vector((0, -3, 8)); [f.normal_flip() for f in bm.faces if f.normal.dot(f.calc_center_median() - Vector((f.calc_center_median().x, -3, 8))) < 0]; bm.to_mesh(me); bm.free(); top = abs(za - zb) < .1 and za > 5; paint(*(G if not top else (.8, .8, .8))); add(me, 'gravel' if top else 'metal')
    paint(.33, .34, .36)      # panel joints
    for y in range(-13, 9, 2): hz = 13.4 if y < -4.6 else 12 if y < 2.6 else 10.4; box((L0 - .16, y, (3.9 + hz) / 2), (.03, .05, hz - 4), 'metal', bev=0, snow=0)
    for z in (6.2, 8.4): box((L0 - .16, -2.6, z), (.03, 21, .05), 'metal', bev=0, snow=0)
    for i in range(23): box((L0 + 2 + i * 3, 8.22, 7.2), (.05, .04, 6.3), 'metal', bev=0, snow=0)
    wins(L1 - 3, 8.2, 6.2, 21, 1, 3., (0, 1), 2.8, 1.35, kind=1); wins(L0 - .15, 6.6, 6.5, 6, 1, 2.35, (-1, 0), 2.2, 1.2, kind=1); wins(L1 - 3, 2.6, 10.75, 21, 1, 3., (0, 1), 2.8, .9, kind=1); wins(L1 - 5, 4.55, .8, 12, 1, 4.6, (0, 1), 4.2, 2.6, kind=1); wins(51.1, -2.6, .8, 2, 1, 4.6, (-1, 0), 4., 2.6, kind=1)
    paint(.3, .3, .32); pave(45.2, -14.5, L1, 12.4, -.0, 'sidewalk')
    for x in (49, 57, 65): light((x, 9.6, 3.6), WHITE, 3, r=.2); paint(1., .96, .9); box((x, 7.6, 3.86), (1.2, .3, .04), 'lamp', bev=0)
    paint(); [tree(x, 10.6, .02, 5.2, 50 + i, True, 3) for i, x in enumerate((50, 62, 74))]
    # the forecourt ends in a wall over the avenue, which falls away to the lake beside it, with a railing on the edge
    paint(.92, .93, .94); box((43.9, -3.05, -2.62), (2.8, 22.9, 5.2), 'concrete', bev=0, snow=0); paint(); pave(42.5, -14.5, 45.2, 8.4, 0, 'sidewalk'); box((42.62, -3.05, .06), (.26, 22.9, .16), 'concrete', bev=.02); paint(.22, .23, .24)
    [pipe([(42.62, 8.2 - i * 1.6, .1), (42.62, 8.2 - i * 1.6, 1.12)], .024, 'metal', 6) for i in range(15)]; [pipe([(42.62, 8.2, z), (42.62, -14.2, z)], r, 'metal', 6) for z, r in ((1.12, .028), (.78, .012), (.46, .012))]; paint()
    bank(46, 12.2, 60, 12.1, 0, 1., .4); box((78, -10, -3.45), (71, 16, 6.8), 'concrete', bev=0)
def corner():
    """Uphill at the crossing: brick shops with offices over them, left and right of the avenue as it climbs."""
    for x0, x1, y0, d, fl, m, t in ((45.4, 63, 30.2, 17, 3, 'brick', (1., .92, .88)), (63.2, 84, 30.2, 17, 5, 'brownstone', (1.1, 1.02, .92)), (84.3, 98, 30.2, 17, 4, 'brick', (.84, .74, .70)), (45.4, 66, 56, 20, 4, 'brick', (.9, .84, .8)), (5, 23.8, 62, 18, 4, 'brownstone', (1.05, 1., .94))):
        z = up((y0 + 6) if y0 > 40 else 0); h = fl * 3.7 + 1.2; c = (x0 + x1) / 2; paint(*t); box((c, y0 + d / 2, z + h / 2 - 1.5), (x1 - x0, d, h + 3), m, bev=0); paint(.95, .93, .88); box((c, y0 + d / 2, z + h), (x1 - x0 + .5, d + .5, .5), 'concrete', bev=.05); box((c, y0 - .05, z + 3.95), (x1 - x0 + .1, .2, .3), 'concrete', bev=.02)
        n = int((x1 - x0) / 2.9); st = (x1 - x0) / n; wins(x0 + st / 2, y0, z + 4.9, n, fl - 1, st, (0, -1), 1.35, 1.9, 3.7); n2 = max(1, int((x1 - x0) / 5.4)); s2 = (x1 - x0) / n2; wins(x0 + s2 / 2, y0, z + .7, n2, 1, s2, (0, -1), min(4.6, s2 - .9), 2.4, kind=2)
        for k, X in ((-1, x0), (1, x1)): wins(X, y0 + (3 if k > 0 else 3 + 3 * 3.6), z + 4.9, 4, fl - 1, 3.6, (k, 0), 1.3, 1.9, 3.7)
        paint(.5, .52, .54); box((c + 2, y0 + d * .6, z + h + .9), (2.4, 1.8, 1.4), 'metal', bev=.03)
    paint()

# ---------- far ----------
def B(x0, x1, y0, y1, h, m, c, z=0., cap_=True):
    """A block of the city, its sides on whole windows (3 m) so that no window is cut."""
    x0, x1, y0, y1 = [round(v / 3) * 3 for v in (x0, x1, y0, y1)]; h = round(h / 3.3) * 3.3; paint(*c); base_ = math.floor((z - 6) / 3.3) * 3.3; box(((x0 + x1) / 2, (y0 + y1) / 2, (base_ + z + h) / 2), (x1 - x0, y1 - y0, z + h - base_), m, bev=0)
    if cap_: paint(.6, .6, .6); box(((x0 + x1) / 2, (y0 + y1) / 2, z + h + .4), (x1 - x0 + .6, y1 - y0 + .6, .9), 'concrete', bev=0); box(((x0 + x1) / 2 + 2, (y0 + y1) / 2, z + h + 2), (5, 4, 3), 'concrete', bev=0)
    return z + h
def ground_h(x, y):
    """The hill behind the city: how high the land is at x, y."""
    t = max(0, y - 62); r = min(1, t / 520); return (r ** 1.3) * 165 * (.80 + .22 * noise.noise((x * .0022, y * .002, 3)) + .10 * noise.noise((x * .007, y * .006, 9))) - max(0, -y) * .0
def mesh(V, F, m, snow=1., smooth=False): me = bpy.data.meshes.new('f'); me.from_pydata(V, [], F); me.update(); return add(me, m, Matrix(), snow, smooth)
def land():
    paint()
    nx, ny = 64, 26; X = [-1700 + 3400 * i / nx for i in range(nx + 1)]; Y = [60 + 900 * (j / ny) ** 1.35 for j in range(ny + 1)]; V = [(x, y, ground_h(x, y) - .6) for y in Y for x in X]; mesh(V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], 'gravel', 1., True)
    q = lambda x0, y0, x1, y1, z, m: mesh([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], m)
    q(-1700, 6, -92, 62, -.7, 'gravel'); q(112, -34, 1700, 62, -.7, 'snow'); q(98, 29.5, 112, 62, -.7, 'snow'); q(-92, 47, -28.1, 62, .4, 'snow'); q(-1700, 12.4, -92, 25, -.3, 'asphalt'); q(112, 12.4, 900, 25, -.2, 'asphalt')
    q(-1700, -60, -28.6, 8.3, -4.8, 'gravel'); q(-28.6, -60, 1700, -33, -8.9, 'snow'); q(-1700, -290, 1700, -60, -9, 'snow')
    # the shore bends; quays of the slips
    V = [(-1700, -290, -9), (-520, -290, -9), (-360, -318, -9), (-190, -300, -9), (-150, -345, -9), (-96, -345, -9), (-90, -298, -9), (24, -292, -9), (30, -330, -9), (150, -330, -9), (158, -470, -9), (112, -500, -9), (112, -545, -9), (420, -560, -9), (900, -300, -9), (1700, -290, -9)]
    mesh(V + [(v[0], v[1], SEA - 1) for v in V], [tuple(range(len(V)))] + [(i, i + 1, i + 1 + len(V), i + len(V)) for i in range(14)], 'snow')
    # Minnesota Point: seven miles of sand, houses and pines across the mouth of the harbor
    n = 40; a = [(-1700 + (28 + 1700) * i / n, -500 - 70 * math.sin((i / n) * 1.9) * (1 - i / n) - 6 * noise.noise((i * .5, 0, 0))) for i in range(n + 1)]; mesh([(x, y + 26, -9.4) for x, y in a] + [(x, y - 32, -9.4) for x, y in a] + [(x, y + 28, SEA - 1) for x, y in a], [(i + n + 1, i + n + 2, i + 1, i) for i in range(n)] + [(i, i + 1, i + 2 * n + 3, i + 2 * n + 2) for i in range(n)], 'snow')
    for i in range(70):
        t = R.random() ** .7; x = -900 + 915 * t; y = -512 + R.uniform(-14, 16) - 40 * (1 - t); s = R.uniform(5, 9); paint(*R.choice(((.8, .8, .8), (.6, .45, .4), (.5, .6, .7), (.9, .86, .74)))); house(x, y, -9.4, s, s * .8, R.uniform(3, 5.5), R.choice((0, pi / 2))); R.random() < .8 and star(x + 3, y + 8, -6 + R.random() * 3, R.choice(((1., .72, .42), (1., .86, .66))), R.uniform(.35, 1.))
    for i in range(110): x = -1000 + 1010 * R.random(); pine(x, -516 + R.uniform(-22, 20) - 30 * (1 - (x + 1000) / 1010), -9.6, R.uniform(7, 14), 1)
def house(x, y, z, a, b, h, rz=0):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z'); r = h * .55; me = bpy.data.meshes.new('h'); V = [(-a / 2, -b / 2, -2), (a / 2, -b / 2, -2), (a / 2, b / 2, -2), (-a / 2, b / 2, -2), (-a / 2, -b / 2, h), (a / 2, -b / 2, h), (a / 2, b / 2, h), (-a / 2, b / 2, h), (-a / 2, 0, h + r), (a / 2, 0, h + r)]
    me.from_pydata(V, [], [(0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 9, 5), (3, 0, 4, 8, 7), (4, 5, 9, 8), (6, 7, 8, 9)]); me.update(); add(me, 'drywall', M)
def pine(x, y, z, h, tiers=3):
    """A spruce: skirts of drooping boughs, each hanging over the next. client/horizon.js cuts every skirt into boughs and needles and lays the snow on them: u counts the boughs round the tree, v runs from the trunk to the tips, both times eight."""
    V, F, UV = [], [], []; near = tiers > 6; n, m = (9, tiers + 2) if near else (6, 6) if tiers > 3 else (5, 4) if tiers > 1 else (4, 3); k = R.uniform(.72, 1.12); lean = R.uniform(-.018, .018) * h; full = R.uniform(.19, .26); ax_ = lambda q: (x + lean * q / h, y)
    for t in range(m):
        f = t / m; r = h * full * (1 - f) ** .82 * R.uniform(.86, 1.12) + h * .012; z0 = h * (.05 + .87 * f) + R.uniform(-.012, .012) * h; z1 = min(h * 1.01, z0 + r * .62 + h * (.62 / m + .035)); b = max(5, round(r * 6.283 / (.62 if near else .85))); a0 = R.random() * 6.283; rings = ((.03, z1, 0.), (.56, z0 + (z1 - z0) * .30, .56), (1., z0, 1.)) if near else ((.03, z1, 0.), (1., z0, 1.)); o = len(V); j = [(R.uniform(.80, 1.14), R.uniform(-.045, .045) * h / m * 3) for _ in range(n)]; j.append(j[0])
        for q, zz, v in rings:
            for i in range(n + 1): a = a0 + i * 2 * pi / n; g, dz = j[i]; e = r * q * (1 + (g - 1) * v); cx, cy = ax_(zz); V.append((cx + math.cos(a) * e, cy + math.sin(a) * e, z + zz + dz * v)); UV.append((i / n * b * 8, v * 8))
        F += [(o + l * (n + 1) + i, o + l * (n + 1) + n + 1 + i, o + l * (n + 1) + n + 2 + i, o + l * (n + 1) + i + 1) for l in range(len(rings) - 1) for i in range(n)]
    me = bpy.data.meshes.new('pine'); me.from_pydata(V, [], F); me.update(); u = me.uv_layers.new(name='uv')
    for l in me.loops: u.data[l.index].uv = UV[l.vertex_index]
    paint(k, k * R.uniform(.96, 1.06), k * .98); add(me, 'leather', Matrix(), R.uniform(.7, 1.), True)
    if near: paint(.42, .34, .3); cyl((x, y, z - .3), h * .015, h * .008, h * .4, 'wood', 5)
def hillside():
    streets = [(90 + 34 * k) for k in range(13)]
    for i in range(330):
        y = R.choice(streets) + R.choice((-9, 9)) + R.uniform(-2, 2); x = R.gauss(0, 480); z = ground_h(x, y)
        if abs(x - 35) < 14 and y < 130 or y < 78: continue
        s = R.uniform(7, 11); paint(*R.choice(((.78, .78, .78), (.62, .50, .46), (.55, .62, .70), (.86, .82, .70), (.45, .5, .46)))); house(x, y, z, s, s * .75, R.uniform(4.5, 7), R.choice((0, pi / 2)) + R.uniform(-.1, .1))
    for y in streets:      # street lamps draw the avenues and the cross streets up the hill
        for x in range(-1150, 1150, 46): z = ground_h(x, y); R.random() < .74 and star(x + R.uniform(-3, 3), y, z + 7, R.choice(((1., .70, .38), (1., .70, .38), (1., .90, .74))), R.uniform(.6, 1.3) * (1.25 if abs(x) < 400 else .9))
    for x in range(-700, 760, 92):
        for y in range(96, 500, 17): R.random() < .55 and star(x + R.uniform(-1, 1), y, ground_h(x, y) + 7, (1., .74, .44), R.uniform(.35, .8))
    for i in range(420): x, y = R.gauss(0, 560), 80 + 460 * R.random() ** .8; star(x, y, ground_h(x, y) + R.uniform(3, 6), R.choice(((1., .76, .46), (1., .86, .62), (.8, .9, 1.))), R.uniform(.12, .4))
    for i in range(220): x, y = R.gauss(0, 620), 105 + 470 * R.random() ** .7; pine(x, y, ground_h(x, y) - .5, R.uniform(6, 13), 2 if y < 200 else 1)
    # the masts on the ridge, each with its red lamps
    for x, h in ((-330, 190), (-262, 240), (-214, 210), (-120, 260), (-60, 180), (60, 225)):
        y = 520 + (x % 7) * 9; z = ground_h(x, y); paint(.5, .5, .52); height = h*.62
        def point(k,j):
            r = 4.3 - 3.85*j/10
            return (x+r*math.cos(k*2*pi/3),y+r*math.sin(k*2*pi/3),z+height*j/10)
        for k in range(3):
            pipe([point(k,0),point(k,10)],.32,'metal',4)
            for j in range(10):
                pipe([point(k+j%2,j),point(k+1-j%2,j+1)],.17,'metal',3)
        [star(x, y, z + h * .62 * f, (1., .09, .04), -1.6) for f in (1, .66, .33)]
    x, y = -560, 330; z = ground_h(x, y); paint(.62, .56, .5); cyl((x, y, z), 5.5, 4.8, 21, 'brownstone', 8, False); star(x, y, z + 23.5, (.15, 1., .45), 3.4)      # Enger Tower and its green light
def downtown():
    BR, CR, GR, DK = (.80, .56, .46), (1.04, .98, .84), (.78, .80, .82), (.42, .48, .52)
    # uphill side of Superior Street, going east
    cx, cy = 122, 43; paint(.92, .74, .60); cyl((cx, cy, -1), 12.5, 12.5, 49, 'brick', 28, True); paint(.75, .74, .72); cyl((cx, cy, 48), 13.4, 13.4, 5, 'tile', 28, True); paint(.6, .6, .6); cyl((cx, cy, 53), 13.6, 13.2, 1, 'concrete', 28, False)      # the round hotel
    [star(cx + math.cos(a) * 13.6, cy + math.sin(a) * 13.6, 53.6, (1., .86, .62), .7) for a in [i * pi / 7 for i in range(14)]]
    B(141, 168, 30, 57, 43, 'tile', DK); B(171, 195, 30, 54, 20, 'brick', BR); t = B(198, 222, 30, 57, 66, 'block', CR); paint(*CR); box((210, 43, t + 4), (15, 18, 6), 'block', bev=0); paint(1., .95, .8); box((210, 30, t + .6), (24.6, .8, 1.6), 'concrete', bev=0)      # the Alworth Building, the tallest of the old ones
    B(225, 258, 30, 54, 26, 'brick', (.7, .5, .42)); B(261, 285, 30, 54, 36, 'block', CR); B(288, 330, 30, 54, 16, 'brick', BR); B(333, 366, 30, 54, 29, 'block', GR); B(370, 420, 30, 54, 13, 'brick', BR)
    # downhill side
    B(116, 162, -18, 6, 23, 'block', CR); B(165, 186, -18, 6, 40, 'brick', (.86, .84, .82)); B(189, 222, -18, 6, 33, 'brick', (1.02, .40, .30)); B(226, 252, -18, 6, 17, 'brick', BR); B(255, 285, -18, 6, 46, 'tile', (.55, .52, .46)); B(288, 330, -18, 6, 20, 'brick', BR); B(334, 380, -18, 6, 26, 'block', GR)
    # second row up the hill, and the court house at its head
    for i in range(22): x = 60 + i * 19 + R.uniform(-3, 3); y = 74 + R.uniform(0, 26); B(x, x + R.choice((12, 15, 18)), y, y + 15, R.uniform(8, 24), R.choice(('brick', 'brick', 'block')), R.choice((BR, CR, GR, (.66, .52, .46))), ground_h(x, y))
    for i in range(16): x = -100 - i * 24 + R.uniform(-4, 4); y = 48 + R.uniform(0, 30); B(x, x + R.choice((12, 18, 21)), y, y + 15, R.uniform(6, 15), 'brick', R.choice((BR, GR, (.66, .52, .46))), ground_h(x, y) - .4)
    for i in range(9): x = -150 - i * 46 + R.uniform(-9, 9); y = R.uniform(-22, -8); B(x, x + R.choice((15, 24, 33)), y, y + R.choice((12, 15, 21)), R.uniform(4, 13), R.choice(('brick', 'block')), R.choice((BR, GR, CR)), -4.8)
    for i in range(46):      # warehouses and shops along the west end
        x = -140 - 1100 * (i / 46) + R.uniform(-9, 9); y = R.choice((-44, 30, 50, -12)) + R.uniform(-3, 3); B(x, x + R.choice((12, 18, 24, 30)), y, y + R.choice((12, 15)), R.uniform(4, 11), R.choice(('brick', 'block', 'brick')), R.choice((BR, GR, CR, (.6, .5, .46))), -4.8 if y < 6 else -.6)
    z = 11; paint(1.12, 1.08, .98); box((36, 138, z + 9.8), (54, 20, 19.8), 'block', bev=0); box((35, 126.6, z + 4), (56, 3, 8), 'concrete', bev=0); box((35, 126.5, z + 17.4), (56, 4.6, 2.2), 'concrete', bev=0)
    for i in range(12): cyl((13.5 + i * 3.9, 126.2, z + 7.6), .75, .66, 8.8, 'concrete', 10)
    [star(35 + s, 121, z + 3, (1., .86, .62), 1.3) for s in (-24, -12, 0, 12, 24)]
    # the glazed walks over Superior Street
    for x in (139, 196, 259, 331): paint(.7, .74, .78); box((x, 18, 7.6), (4.2, 24.5, 3.3), 'tile', bev=0); paint(.4, .4, .42); [box((x, 18, h), (4.6, 24.6, .5), 'metal', bev=0) for h in (5.8, 9.4)]
    for x in range(112, 560, 27): [star(x, y, 7.6, (1., .87, .68), 1.5) for y in (13.5, 24.5)]
    for x in range(-440, -88, 30): [star(x, y, 7.6, (1., .87, .68), 1.4) for y in (13.5, 24.5)]
    x, y = 268, -46; paint(1.05, 1.02, .96); cyl((x, y, -8), 3.1, 1.9, 74, 'concrete', 14); [star(x, y - 2, h, (1., .09, .04), -1.6) for h in (66.6, 34)]      # the steam plant's chimney
    paint(.7, .5, .42); box((250, -46, 2), (26, 22, 22), 'brick', bev=0)
def depot():
    """The Union Depot of 1892, after the castles of the Loire: buff brick over a granite foot, a steep slate roof with dormers and tall chimneys, round towers with pointed hats. Before it the blank tan tower and the low halls of the arts center, and the hut at the gate of the lot."""
    zone('city'); X, Y, z = 84, -29, -9; BUFF, STONE, SLATE, TAN = (1.44, 1.46, 1.36), (1.02, .92, .80), (.42, .45, .50), (1.28, 1.30, 1.16); L, W, H = 42, 14, 16
    def hat(x, y, z0, r, h, n=14):      # a slate cone that flares at the eaves
        V = [(x + math.cos(i * 2 * pi / n) * q, y + math.sin(i * 2 * pi / n) * q, z0 + e) for q, e in ((r, 0), (r * .80, h * .12), (.12, h)) for i in range(n)]; paint(*SLATE); mesh(V, [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i) for k in (0, 1) for i in range(n)], 'metal', .55); paint(.4, .42, .44); cyl((x, y, z0 + h - .2), .09, .02, 1.9, 'metal', 5, snow=0)
    paint(*BUFF); box((X, Y, z + H / 2 + 1), (L, W, H - 2), 'brick', bev=0); paint(*STONE); box((X, Y, z + 1.2), (L + .5, W + .5, 2.4), 'brownstone', bev=.05)
    for h, d, t in ((7.4, .24, .34), (12.6, .2, .26), (H, .7, .55)): box((X, Y, z + h), (L + d, W + d, t), 'concrete', bev=0)
    e = [(X - L / 2 - .5, Y - W / 2 - .5), (X + L / 2 + .5, Y - W / 2 - .5), (X + L / 2 + .5, Y + W / 2 + .5), (X - L / 2 - .5, Y + W / 2 + .5)]; paint(*SLATE); mesh([(*p, z + H + .25) for p in e] + [(X - L / 2 + 5, Y, z + H + 12), (X + L / 2 - 5, Y, z + H + 12)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], 'metal', .62); paint(.36, .38, .40); box((X, Y, z + H + 12.05), (L - 9.6, .3, .35), 'metal', bev=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = X + sx * (13 if sy < 0 else 20.4), Y + sy * 6.6; paint(*BUFF); cyl((x, y, z + 2), 3.3, 3.3, H + 2.6, 'brick', 14, False, 0); paint(*STONE); cyl((x, y, z), 3.55, 3.45, 2.4, 'brownstone', 14, False, 0); [cyl((x, y, z + h), 3.45, 3.45, .4, 'concrete', 14, False, .5) for h in (7.3, 12.5)]; cyl((x, y, z + H + 4.4), 3.4, 3.85, .7, 'concrete', 14, False, 0); hat(x, y, z + H + 5.1, 4.1, 11.5)
            for h, k in ((3.6, 2.6), (9., 2.2), (14.2, 3.)):
                for a in ((pi, pi * .5, pi * 1.5) if sx < 0 else (0, pi * .5, pi * 1.5)):
                    if h < 14 and math.sin(a) * sy < -.5: continue
                    wins(x + math.cos(a) * 3.2, y + math.sin(a) * 3.2, z + h, 1, 1, 1, (round(math.cos(a)), round(math.sin(a))), .95, k, kind=1, frame=(.3, .28, .25), snow=.5)
    for sy in (-1, 1):
        for dx in (-7.5, 0, 7.5):      # dormers, each a small gabled house of stone
            y0 = Y + sy * 7.0; paint(*BUFF); box((X + dx, y0 - sy * 1.6, z + H + 2.1), (3., 3.4, 3.8), 'brick', bev=0, snow=0); g = [(X + dx - 1.75, z + H + 3.9), (X + dx + 1.75, z + H + 3.9), (X + dx, z + H + 7.1)]; V = [(a, y, b) for y in (y0 + sy * .25, y0 - sy * 4.6) for a, b in g]; paint(*STONE); mesh(V, [(0, 1, 2)], 'concrete', 0); paint(*SLATE); mesh(V, [(0, 2, 5, 3), (2, 1, 4, 5)], 'metal', .6); wins(X + dx, y0 + sy * .1, z + H + .9, 1, 1, 1, (0, sy), 1.5, 2.5, kind=1, frame=(.3, .28, .25))
        for h, w_, k in ((3.3, 1.7, 3.3), (8.5, 1.5, 3.2)): wins(X - sy * -14.4 if sy < 0 else X + 14.4, Y + sy * 7, z + h, 7, 1, 4.8, (0, sy), w_, k, kind=1, frame=(.3, .28, .25))
    # the west end, which the lot looks at: a broad gable between the towers, round-headed windows under stone arches
    x = X - L / 2; paint(*BUFF); plate([[(-4.1, 0), (4.1, 0), (4.1, H), (2.7, H + 3.4), (2.7, H + 4.2), (0, H + 8.6), (-2.7, H + 4.2), (-2.7, H + 3.4), (-4.1, H)]], 1.1, 'brick', facing((x - .1, Y, z), -pi / 2), 0, 0); paint(*STONE)
    M = facing((x - .72, Y, z), -pi / 2); plate([[(-2.95, H + 3.9), (-2.45, H + 3.9), (0, H + 8.1), (2.45, H + 3.9), (2.95, H + 3.9), (2.95, H + 4.5), (0, H + 9.4), (-2.95, H + 4.5)]], .5, 'concrete', M, 0, .7)
    for yy, z0, w_, k in ((-2.35, 3.2, 1.7, 3.0), (2.35, 3.2, 1.7, 3.0), (-2.35, 8.5, 1.5, 3.0), (0, 8.5, 1.5, 3.0), (2.35, 8.5, 1.5, 3.0), (-1.2, 14., 1.3, 2.4), (1.2, 14., 1.3, 2.4), (0, H + 2.6, 1.1, 2.)):
        wins(x - .66, Y + yy, z + z0, 1, 1, 1, (-1, 0), w_, k, kind=1, frame=(.3, .28, .25)); o, q = ringed(-yy, z0 + k, w_ / 2, w_ / 2 + .38, 9, 0, pi); paint(*STONE); strip(facing((x - .66, Y, z), -pi / 2), q, o, 'concrete', .09); paint(.05, .055, .06); plate([o_ for o_ in [[*q]]], .03, 'glassdark', facing((x - .66, Y, z), -pi / 2) @ Matrix.Translation((0, 0, .02)), 0, 0)
    for dx, dy in ((-15.5, 1.5), (9, -1.5), (15.5, 1.5)): paint(*BUFF); box((X + dx, Y + dy, z + H + 9), (1.5, 1.1, 9), 'brick', bev=0, snow=0); paint(*STONE); box((X + dx, Y + dy, z + H + 13.6), (1.9, 1.5, .5), 'concrete', bev=0)
    for p, w in (((X - 25, Y - 7, z + 6), 9), ((X - 25, Y + 6, z + 6), 9), ((X - 13, Y + 14, z + 6), 9), ((X + 8, Y + 14, z + 6), 9)): light(p, (1., .82, .58), w)
    # the arts center: a blank tan tower with a sloping head and a row of low halls
    T = lambda x0, x1, y0, y1, z1, z2: (paint(*[c * R.uniform(.97, 1.03) for c in TAN]), mesh([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (x0, y0, z1), (x1, y0, z2), (x1, y1, z2), (x0, y1, z1)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'brick', .9))
    T(49, 56, -26, -19.6, 9.2, 6.4); T(46.4, 58, -34, -26, .2, .2); T(56, 61, -25, -18.4, 1.6, 1.6); T(47.2, 49, -25.4, -20.2, 1.4, 1.4); paint(1.05, .92, .74)
    for h in (.35, -3.4): box((52.5, -22.8, h), (7.1, 6.5, .22), 'concrete', bev=0, snow=0)
    box((52.2, -30, .35), (11.9, 8.3, .35), 'concrete', bev=0); wins(46.4, -27.6, -4., 3, 1, 2.3, (-1, 0), 1.5, 2.4, kind=1); light((44.6, -30, -.4), WHITE, 5, r=.2); paint(1, .95, .86); box((46.2, -30, .02), (.5, 1.4, .06), 'lamp', bev=0, snow=0)
    # the attendant's hut at the corner of the deck under its blue awning, and the boom of the old wrecking crane behind
    paint(.86, .82, .70); box((46.6, -37.6, -2.7), (4.2, 3., 2.7), 'siding', bev=0); paint(.34, .28, .25); box((46.6, -37.6, -1.25), (5., 3.8, .28), 'metal', bev=0); paint(.10, .30, .86); mesh([(44.3, -39.2, -1.5), (44.3, -36., -1.5), (43.2, -36., -2.2), (43.2, -39.2, -2.2)], [(0, 1, 2, 3)], 'cloth', .4); wins(44.5, -38.3, -3.3, 2, 1, 1.4, (-1, 0), 1., 1.2, kind=2, frame=(.8, .8, .8))
    paint(.13, .12, .12); a, b_ = Vector((50, -41, -6.4)), Vector((59, -38, 2.6)); d = (b_ - a).normalized(); q = d.orthogonal().normalized(); v = d.cross(q)
    for i in range(4): o = q * (.42 if i % 2 else -.42) + v * (.42 if i > 1 else -.42); beam_(a + o, b_ + o * .35, .11)
    for i in range(12): t0, t1 = i / 12, (i + 1) / 12; [beam_(a.lerp(b_, t0) + (q * sg * .42 + v * w * .42) * (1 - .65 * t0), a.lerp(b_, t1) + (q * -sg * .42 + v * w * .42) * (1 - .65 * t1), .06) for w in (-1, 1) for sg in ((1,) if i % 2 else (-1,))]
    zone('far'); [star(X + s, Y + 9, z + 5, (1., .8, .52), 1.1) for s in (-18, -6, 6, 18)]
    paint(.55, .56, .58); box((X + 44, -47, z + 5.4), (120, 17, .5), 'metal', bev=0); [box((X + 44, -47 + s * 4.2, z + 6.1), (120, 1., 1.), 'metal', bev=0) for s in (-1, 0, 1)]
def beam_(a, b, w, m='iron'): d = b - a; box((0, 0, 0), (w, w, d.length), m, bev=0, snow=0).data.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
def rails():
    for y in (-36.5, -40, -43.5, -52, -55.5):
        paint(.35, .33, .32); box((-60, y, -8.86), (600, 2.5, .1), 'asphalt', bev=0, snow=0); paint(.62, .60, .58); [box((-60, y + s * .72, -8.76), (600, .1, .16), 'steel', bev=0, snow=0) for s in (-1, 1)]
    def coach(x, y, c, L=24, lit=True):
        paint(*c); box((x, y, -6.2), (L, 2.9, 3.0), 'metal', bev=.18); paint(c[0] * .7, c[1] * .7, c[2] * .7); box((x, y, -4.6), (L - .5, 2.5, .5), 'metal', bev=.2); paint(.08, .08, .09); box((x, y, -8.1), (L - 2, 2.2, .7), 'metal', bev=0, snow=0)
        for i in range(int(L / 1.9) - 2):
            on = lit and R.random() < .55; paint(*((.92, .66, .38) if on else (.10, .12, .15))); [box((x - L / 2 + 2.4 + i * 1.9, y + s * 1.46, -5.7), (1.15, .03, .85), 'lamp' if on else 'metal', bev=0, snow=0) for s in (-1, 1)]
    for x, y, c in ((-34, -36.5, (.16, .34, .28)), (-8.5, -36.5, (.16, .34, .28)), (17, -36.5, (.5, .28, .14)), (-52, -40, (.42, .10, .13)), (-27, -40, (.42, .10, .13)), (34, -43.5, (.16, .34, .28))): coach(x, y, c, lit=x < 30)
    paint(.10, .10, .11); x, y = 46, -40; cyl(None, 1.35, 1.35, 12, 'metal', 16, M=Matrix.Translation((x - 6, y, -6.2)) @ Matrix.Rotation(pi / 2, 4, 'Y')); box((x - 8, y, -5.8), (3.6, 3., 3.8), 'metal', bev=.1); [cyl((x + a, y, -5), .38, .5, 1.5, 'metal', 10) for a in (5, 1.4)]; [cyl(None, .85, .85, .2, 'metal', 14, M=Matrix.Translation((x - 4 + i * 2, y + s * 1.2, -7.9)) @ Matrix.Rotation(pi / 2, 4, 'X')) for i in range(5) for s in (-1, 1)]      # the old steam engine in the yard
def freeway():
    """Interstate 35 on its piers along the shore side of downtown."""
    c = lambda x: -76 - 16 * math.sin((x + 120) * .0042); N = 48; X = [-560 + 1180 * i / N for i in range(N + 1)]
    for off in (0, 17.5):
        for lo, hi, zt, th, m, t in ((-6.6, 6.6, -1.6, 1.5, 'asphalt', (.80, .80, .82)), (-7., -6.6, -.6, 2.6, 'concrete', (.95, .95, .93)), (6.6, 7., -.6, 2.6, 'concrete', (.95, .95, .93))):
            V = [p for x in X for y in (c(x) - off,) for p in ((x, y + lo, zt), (x, y + hi, zt), (x, y + hi, zt - th), (x, y + lo, zt - th))]; paint(*t); mesh(V, [(i * 4 + a, i * 4 + b, i * 4 + b + 4, i * 4 + a + 4) for i in range(N) for a, b in ((1, 0), (2, 1), (3, 2), (0, 3))], m, .35)
        for x in range(-545, 610, 26):
            y = c(x) - off; P = [(-5.9, -3.05), (5.9, -3.05), (6.3, -3.6), (4.6, -4.75), (-4.6, -4.75), (-6.3, -3.6)]; V = [(x + a, y + p, q) for a in (-.8, .8) for p, q in P]      # a pier cap drawn in below, its ends black from what the joints have let through
            paint(.80, .79, .76); mesh(V, [tuple(range(6))[::-1], tuple(range(6, 12))] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in (1, 3, 5)], 'concrete', 0); paint(.46, .44, .42); mesh(V, [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in (2, 4)], 'concrete', 0)
            for s in (-1, 1): paint(.80, .79, .76); cyl((x, y + s * 3.6, -8.2), .75, .75, 3.6, 'concrete', 9); paint(.52, .50, .48); cyl((x, y + s * 3.6, -10), .80, .80, 1.8, 'concrete', 9)      # salt and slush to the height of the ploughs
        D = [(x, c(x) - off) for x in range(-520, 600, 9)]; paint(1.2, 1.2, 1.15); mesh([(x + a, y + b, -1.56) for x, y in D for a, b in ((-1.5, -.09), (1.5, -.09), (1.5, .09), (-1.5, .09))], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(D))], 'drywall', 0)
        # nobody drives any more: a jam that never cleared, some lights still on
        for i in range(34):
            x = -330 + i * 17 + R.uniform(-5, 5); lane = R.choice((-3.4, 3.4)); y = c(x) - off + lane; dy = (c(x + 1) - c(x - 1)) / 2; rz = math.atan(dy) + (0 if off else pi) + R.uniform(-.06, .06)
            if i % 11 == 5: paint(.9, .9, .9); box((x, y, .55), (8.4, 2.4, 2.7), 'metal', rz, bev=.05); paint(.12, .12, .13); box((x, y, -1.2), (8, 1.9, .8), 'metal', rz, bev=0, snow=0); continue
            tiny(R.choice(('sedan', 'suv', 'sedan', 'hatch', 'pickup', 'van')), x, y, -1.6, rz, R.choice(((.72, .72, .72), (.2, .22, .25), (.5, .12, .1), (.2, .3, .45), (.85, .85, .84), (.42, .44, .46))), snow=.55)
            if R.random() < .5: s = 1 if off else -1; star(x - 2.4 * s, y, -.9, (1., .07, .03), 1.); star(x + 2.6 * s, y, -.9, (1., .93, .8), 1.7)
    for x in range(-540, 600, 44): y = c(x) - 8.7; paint(.5, .52, .54); cyl((x, y, -2), .16, .1, 12, 'metal', 6); box((x, y, 10), (.14, 5, .14), 'metal', bev=0); [star(x, y + s * 2.5, 9.9, (1., .87, .68), 1.7) for s in (-1, 1)]
    for x, w in ((-64, 0), (118, 0)):      # the green signs over the lanes
        y = c(x); paint(.5, .52, .54); [cyl((x, y + s * 7.4, -2), .16, .16, 8.6, 'metal', 6) for s in (-1, 1)]; box((x, y, 6.2), (.3, 15, .3), 'metal', bev=0); paint(.06, .42, .28); [box((x - .25, y + s * 3.4, 5.4), (.1, 5., 2.9), 'metal', bev=0, snow=0) for s in (-1, 1)]
def shore():
    # parkland with spruce between the freeway and the water
    G_ = [(R.uniform(-330, 26), R.uniform(-178, -122), R.uniform(5, 13)) for _ in range(21)]      # planted in clumps, as spruces are
    for i in range(150):
        a, b, s = G_[i % 21]; x, y = min(30, a + R.gauss(0, s * 1.5)), min(-114, max(-190, b + R.gauss(0, s * .8))); pine(x, y, -9.2, R.uniform(8, 15), 4 if x > -130 else 2)
    for i in range(26): pine(R.uniform(-60, 40), R.uniform(-60.5, -58.8) if i % 2 else -110 + R.uniform(-3, 3), -9.2, R.uniform(6, 10), 5)
    for i in range(46): star(R.uniform(-320, 210), R.uniform(-110, -285), -1.5, (1., .84, .62), R.uniform(.7, 1.3))
    paint(.8, .8, .82); mesh([(-48, -264, -8.93), (26, -264, -8.93), (26, -196, -8.93), (-48, -196, -8.93)], [(0, 1, 2, 3)], 'asphalt', .5); paint()
    for y in (-205, -222, -239, -256):      # cars left at the arena
        for x in range(-40, 26, 3):
            if R.random() < .55: tiny(R.choice(('sedan', 'suv', 'hatch', 'van')), x, y, -9., pi / 2 + R.choice((0, pi)), R.choice(((.75, .75, .76), (.2, .22, .25), (.5, .14, .12), (.24, .32, .45))))
    # the arena: a long low curve of metal over glass, and beside it the tall blank box of the auditorium's stage
    X, Y = 116, -222; paint(.74, .74, .73); box((X, Y, 0), (108, 66, 18), 'concrete', bev=0); n = 20; V = []
    for sx in (-56, 56): V += [(X + sx, Y - 36 + 72 * i / n, 9 + 9.5 * math.sin(pi * i / n) ** .8) for i in range(n + 1)]
    paint(.66, .68, .71); mesh(V + [(X - 56, Y - 36, 9), (X + 56, Y - 36, 9)], [(i, i + n + 1, i + n + 2, i + 1) for i in range(n)] + [tuple(range(n, -1, -1)), tuple(range(n + 1, 2 * n + 2))], 'metal', 1, False)
    paint(1.0, .84, .60); box((X - 6, Y + 33.6, -1.6), (72, 1.6, 9.2), 'tile', bev=0); paint(.6, .62, .64); [box((X - 42 + i * 6, Y + 34.6, -1.4), (.5, .5, 10), 'metal', bev=0, snow=0) for i in range(13)]; paint(.95, .95, .95); box((X - 6, Y + 35, 3.6), (76, 5, .7), 'metal', bev=0)
    paint(.95, 1., 1.12); text('DULUTH  ARENA', facing((X - 24, Y + 33.6, 5.9), pi), 3.1, 'lamp', .2)
    paint(1.02, .96, .88); box((46, -228, 7), (26, 24, 35), 'concrete', bev=0); paint(.8, .75, .7); [box((33 + i * 2.6, -215.9, 7), (.25, .3, 34.6), 'concrete', bev=0, snow=0) for i in range(11)]; paint(.8, .79, .76); box((34, -238, -2), (42, 34, 14), 'concrete', bev=0); [star(X - 40 + i * 9, Y + 40, -4.5, (1., .9, .72), 1.2) for i in range(10)]
    # the aquarium, blue sheds with a saw's edge, a red one and a green one
    for i in range(5): x = -54 + i * 13; paint(.12, .26, .62); V = [(x, -276, -9), (x + 12.6, -276, -9), (x + 12.6, -258, -9), (x, -258, -9), (x, -276, 5), (x + 12.6, -276, 11), (x + 12.6, -258, 11), (x, -258, 5)]; mesh(V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'metal')
    paint(.62, .13, .12); box((-30, -252, -2), (16, 13, 15), 'metal', bev=0); paint(.14, .40, .34); box((-50, -250, -4), (14, 12, 10), 'metal', bev=0); paint(1., .84, .6); box((-12, -257.6, -5), (28, .6, 6), 'tile', bev=0); [star(-48 + i * 12, -246, -4, (1., .88, .68), 1.) for i in range(6)]
def boat():
    """An ore boat laid up for the winter: seven hundred feet of rust-red hull, a white house at each end, deck lamps burning."""
    X, Y, L = -178, -366, 205; hull = [(-L / 2, 7), (-L / 2 + 8, 10.5), (L / 2 - 26, 10.5), (L / 2 - 8, 6.4), (L / 2, 0)]; pts = hull + [(x, -y) for x, y in hull[::-1]][1:]; n = len(pts); V = [(X + x, Y + y, SEA - .5) for x, y in pts] + [(X + x * 1.005, Y + y * 1.02, -1.) for x, y in pts]
    paint(.50, .17, .12); mesh(V, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [tuple(range(n, 2 * n))], 'metal'); paint(.95, .95, .93); mesh([(X + x * 1.007, Y + y * 1.03, z) for z in (-1.6, -.4) for x, y in pts], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], 'metal', 0)
    paint(.95, .95, .94); box((X - L / 2 + 15, Y, 2.6), (22, 17, 7.6), 'block', bev=0); box((X - L / 2 + 13, Y, 7.8), (15, 14, 3), 'block', bev=0); box((X + L / 2 - 24, Y, 1.6), (14, 16, 5), 'block', bev=0); box((X + L / 2 - 24, Y, 5.6), (10, 14, 3.4), 'tile', bev=0); paint(.12, .12, .13); cyl((X - L / 2 + 11, Y, 9), 2.4, 2.1, 9, 'metal', 14); paint(.7, .12, .1); cyl((X - L / 2 + 11, Y, 13), 2.35, 2.25, 2.4, 'metal', 14)
    paint(.42, .15, .12); [box((X - 66 + i * 7.6, Y, -.6), (4.6, 13, .9), 'metal', bev=0) for i in range(18)]; paint(.9, .9, .9); cyl((X + L / 2 - 26, Y, 7), .25, .12, 13, 'metal', 6); cyl((X - L / 2 + 20, Y, 9), .25, .12, 13, 'metal', 6)
    [star(X - 76 + i * 17, Y + 8, 3.4, (1., .88, .66), 1.2) for i in range(9)]; star(X + L / 2 - 26, Y, 20.5, (1., .95, .85), 1.6); star(X - L / 2 + 20, Y, 22.4, (1., .95, .85), 1.6)
def bridge():
    """The Aerial Lift Bridge, 1905: two braced towers and a trussed span between them 227 feet up, the lift span down at the street, all of it washed in light from below."""
    X, Y, z0, W, H = 62, -522, -9, 57, 60; steel = 'flood'; lit = lambda k: paint(.80 * k, .84 * k, .90 * k)
    def beam(a, b, w):
        a, b = Vector(a), Vector(b); d = b - a; box((0, 0, 0), (w, w, d.length), steel, bev=0, snow=0).data.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    for s in (-1, 1):
        w0, w1 = 11.5, 6.; n = 7; P = lambda i, k, q: (X + s * (W + k * (w0 + (w1 - w0) * i / n) / 2), Y + q * (6.6 - 1.6 * i / n), z0 + 4 + (H - 4) * i / n)
        lit(1.); [beam(P(0, k, q), P(n, k, q), 1.25) for k in (-1, 1) for q in (-1, 1)]; lit(.86)
        for i in range(n):
            for q in (-1, 1): beam(P(i, -1, q), P(i + 1, 1, q), .55); beam(P(i, 1, q), P(i + 1, -1, q), .55); beam(P(i + 1, -1, q), P(i + 1, 1, q), .6)
            for k in (-1, 1): beam(P(i, k, -1), P(i + 1, k, 1), .5); beam(P(i + 1, k, -1), P(i + 1, k, 1), .5)
        paint(.8, .8, .78); box((X + s * W, Y, z0 + 1.6), (17, 17, 5), 'concrete', bev=0); paint(.45, .47, .5); box((X + s * W, Y, z0 + 30), (4.6, 5, 9), 'concrete', bev=0, snow=0)      # the counterweight hangs in the tower
        star(X + s * W, Y + 3, z0 + H + 9, (1., .09, .04), -2.4); [star(X + s * (W + 9), Y + q * 9, z0 + 6, (1., .92, .8), 1.4) for q in (-1, 1)]
    n = 14; top = lambda i: z0 + H + 1.5 + 12.5 * math.sin(pi * i / n) ** .72; bx_ = lambda i: X - W - 3 + (2 * W + 6) * i / n
    for q in (-5, 5):
        for i in range(n):
            lit(1.05); beam((bx_(i), Y + q, top(i)), (bx_(i + 1), Y + q, top(i + 1)), 1.3); beam((bx_(i), Y + q, z0 + H), (bx_(i + 1), Y + q, z0 + H), 1.3); lit(.88); a, b = ((bx_(i), Y + q, z0 + H), (bx_(i + 1), Y + q, top(i + 1))) if i < n / 2 else ((bx_(i), Y + q, top(i)), (bx_(i + 1), Y + q, z0 + H)); beam(a, b, .6); i and beam((bx_(i), Y + q, z0 + H), (bx_(i), Y + q, top(i)), .65)
    lit(.8); [beam((bx_(i), Y - 5, top(i)), (bx_(i), Y + 5, top(i)), .5) for i in range(1, n)]
    # the lift span, down for traffic that no longer comes
    m = 12; bz = z0 + 7.5; X_ = lambda i: X - W + 7 + (2 * W - 14) * i / m; lit(.78)
    for q in (-5.5, 5.5):
        for i in range(m):
            h = lambda j: bz + 3 + 7 * math.sin(pi * j / m) ** .6; beam((X_(i), Y + q, bz), (X_(i + 1), Y + q, bz), 1.1); beam((X_(i), Y + q, h(i)), (X_(i + 1), Y + q, h(i + 1)), .8); beam((X_(i), Y + q, bz), (X_(i + 1), Y + q, h(i + 1)), .45) if i % 2 else beam((X_(i), Y + q, h(i)), (X_(i + 1), Y + q, bz), .45)
    paint(.7, .7, .68); box((X, Y, bz - .3), (2 * W - 10, 11, .8), 'concrete', bev=0); paint(.72, .74, .76); box((X, Y - 6.5, bz + 13), (9, 5, 6), 'tile', bev=0); [star(X_(i), Y + 6, bz + 2.6, (1., .86, .62), 1.) for i in range(0, m + 1, 2)]
    for i in range(0, n + 1, 1): star(bx_(i), Y + 5.6, z0 + H - .8, (1., .93, .80), .8)
    # the piers of the ship canal run out into the lake, a light at the end of each
    for s in (-1, 1):
        paint(.92, .92, .9); box((X + s * 47, -640, -9.8), (8, 250, 3.4), 'concrete', bev=0); [star(X + s * 47, -545 - i * 27, -4, (1., .84, .6), .9) for i in range(8)]
        paint(1.05, 1.03, .98); cyl((X + s * 47, -752, -8), 2.6, 1.9, 13, 'concrete', 10); star(X + s * 47, -750, 7, (1., .2, .12) if s < 0 else (.2, 1., .5), 3.)
    for i in range(20): x = 150 + i * 23; y = -522 + i * 9 + R.uniform(-14, 8); B(x, x + R.choice((15, 18, 21)), y, y + 18, R.uniform(8, 21), 'brick', R.choice(((.8, .56, .46), (.72, .6, .5), (.9, .86, .78))), -9); star(x + 4, y + 22, -3, (1., .84, .6), 1.2)      # the hotels of Canal Park
def west():
    """The tower's own parking lot behind its retaining wall, and the ramps beyond."""
    zone('city'); pave(-62, -8.2, -27, 8, LOW - .02, 'asphalt'); paint(1.06, 1.07, 1.05); box((-46, 8.3, -1.6), (32, .5, 5.4), 'concrete', bev=.02); paint(.25, .26, .28); [box((-60 + i * 1.6, 8.34, 1.65), (.05, .05, 1.1), 'metal', bev=0, snow=0) for i in range(21)]; box((-46, 8.34, 2.2), (33, .06, .06), 'metal', bev=0); paint()
    for i, (x, y, k, c) in enumerate(((-58, 5, 'sedan', (.68, .69, .7)), (-54.6, 5, 'suv', (.42, .1, .12)), (-47, 5, 'hatch', (.18, .22, .32)), (-41, 5, 'suv', (.8, .8, .8)), (-37.6, 5, 'sedan', (.84, .84, .83)), (-52, -4.6, 'pickup', (.2, .3, .28)), (-46, -4.6, 'van', (.70, .71, .72)), (-36, -4.6, 'sedan', (.5, .12, .1)))): car(k, x, y, LOW, pi / 2 + R.uniform(-.06, .06), c, coll=False)
    for x, y in ((-50, .5), (-34, .5)): pole_(x, y, LOW, 7); light((x, y, LOW + 6.9), STREETLED, 10); halo((x, y, LOW + 6.95), STREETLED, 1.7)
    bank(-62, -7.6, -30, -7.8, LOW, 2., .8); zone('far'); [pine(-66 + R.uniform(-4, 4), y, -4.6, R.uniform(9, 14), 9) for y in range(-10, 8, 3)]; [pine(x, -14 + R.uniform(-4, 4), -4.8, R.uniform(7, 12), 9) for x in range(-62, -32, 5)]
def build():
    near(); west(); zone('far'); land(); hillside(); downtown(); depot(); rails(); freeway(); shore(); boat(); bridge()
    for i in range(60): x = R.uniform(-1500, -250); star(x, -760 - R.random() * 60, SEA + 5, (1., .78, .5), R.uniform(.3, .8))      # Superior, Wisconsin, on the other shore
    paint()
