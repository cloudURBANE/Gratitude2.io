"""The bones of Zenith City: the tower's walls and floors on every level, the streets round it, and what stops bodies. Each room is furnished by its own file (make.py lists them).
Remember: y is NORTH here, so the game's z = -y. Superior Street is north (y 8.5 and up), the lot and the lake are south."""
from kit import *
# (chunk, x0, y0, z0, x1, y1, z1): triangles whose middle lies in the box belong to that room, whoever built them
ROOMS = [
    ('z5', -22.3, -9.4, -8.9, 22.3, 8.6, -4.42), ('z6', -23, -32, -9, 23, -9.0, -4.42),
    ('z3', 2, -8.42, -4.42, 22, 8.42, -.38), ('z4', -22, -8.42, -4.42, 2, 8.42, -.38),
    ('z1', -22, -8.42, -.38, -7, 8.42, 4.1), ('z0', -7, -8.42, -.38, 9, 8.42, 4.1), ('z2', 9, -8.42, -.38, 22, 8.42, 4.1),
    ('z9', -22, -8.42, 36.0, 22, 8.42, 39.0), ('z9', -21.9, 8.4, 36.0, -.1, 11.62, 39.0), ('z9', .1, -11.62, 36.0, 21.9, -8.4, 39.0)]
WALLS_ = WALLS
def ground_floor():
    zone('tower'); H = 3.5
    N = WALLS['n0'] = Wall((22, 8.5, 0), pi, 44, 4.2, .3)                       # Superior Street front. x runs west along it: x here = 22 - world x
    n = lambda x: 22 - x
    door(N, n(1), 2.6, 2.7)
    for x in (-4.6, 6.4, -11, -18, 12.4, 17.6): boards(N, n(x)); glaze(N, n(x), 2.51, 1.9, .55, 1, 1, solid=False, open=False)
    N.build('siding')
    S = WALLS['s0'] = Wall((-22, -8.5, 0), 0, 44, 4.2, .3); s = lambda x: x + 22
    for x in (-5.2, 6.1): glaze(S, s(x), .9, 2.4, 2.1, 2, 1)
    for x in (-10, -14, -18): glaze(S, s(x), .9, 2.6, 2.1, 2, 1)
    for x in (12, 16): glaze(S, s(x), .9, 2.6, 2.1, 2, 1)
    S.build('siding')
    for k, x in ((-1, -22), (1, 22)): Wall((x, 8.5 * k * -1, 0), k * pi / 2, 17, 4.2, .3).build('siding')
    # floor over the garage and boiler room, with the two stairwells and the lift shafts
    slab(-21.7, -8.2, 21.7, 8.2, 0, 'terrazzo', .4, holes=((-21.6, -7.0, -19.6, -1.9), (19.6, -7.0, 21.6, -1.9)), under='concrete')
    slab(-21.7, -8.2, 21.7, 8.2, 3.9, 'concrete', .3, under='ceiling', coll=False); col((0, 0, H + .1), (43.4, 16.4, .2), k='roof')
    zone('z0')
    W = WALLS['w_community'] = inner((-7, -8.2), (-7, 8.2), 0, H); door(W, 8.2 + 3, 2.6); W.build('drywall')
    W = WALLS['w_salon'] = inner((9, -8.2), (9, 8.2), 0, H); door(W, 8.2 + 3, 2.6); W.build('drywall')
    core(0, H)
    # stairs down, west to the boiler room and east to the garage
    for s_, zc, xx in ((-1, 'z1', -19.4), (1, 'z2', 19.4)):
        zone(zc); a, b = sorted((xx, 21.7 * s_)); W = inner((a, -1), (b, -1), 0, H); door(W, abs(20.6 - 19.4) if s_ > 0 else 21.7 - 20.6, 2.0); W.build('drywall')
        W = inner((xx, -8.2), (xx, -1), 0, H); W.build('drywall'); stairs((20.6 * s_, -1.9), (20.6 * s_, -7.0), 2.0, 0, LOW, 'concrete')
def core(z, H):
    """The two lifts. West car (game x -1.5) works, east shaft stands open: its car fell."""
    zone('z0' if z < 9 else 'z9')
    F = WALLS['core%d' % (z > 9)] = inner((-3, -1.2), (3.4, -1.2), z, H); door(F, 1.5, 1.8, 2.25)
    if z < 9: door(F, 4.65, 1.6, 2.25)
    else: F.cuts.append((3.85, 5.45, 0, .02)); F.holes.append(rect(3.85, 0, 5.45, 2.25)); col((1.65, -1.2, z + 1.1), (1.6, .2, 2.2), k='bars')
    F.build('drywall'); B = inner((3.4, -5.5), (-3, -5.5), z, H); B.build('drywall')
    for x in (-3, .2, 3.4): inner((x, -5.5), (x, -1.2), z, H).build('drywall')
    if z < 9: inner((-3, -4.25), (.2, -4.25), z, H).build('metal')
    else: inner((-3, -4.25), (.2, -4.25), z, H).build('metal')
def handrail(start,end):
    a,b = Vector(start),Vector(end)
    paint(.39,.36,.34)
    for i in range(5):
        foot=a.lerp(b,i/4)
        pipe([foot-Vector((0,0,.17)),foot+Vector((0,0,.94))],.025,'metal',6)
    for h in (.49,.94): pipe([p+Vector((0,0,h)) for p in (a,b)],.032,'steel',8)
    paint()
def low():
    """Four metres down: the garage and the boiler room, level with the lot."""
    zone('tower'); H = 3.6
    S = WALLS['s1'] = Wall((-22, -8.5, LOW), 0, 44, 4, .3); door(S, 34, 3.8, 3.0); S.build('block')
    N = WALLS['n1'] = Wall((22, 8.5, LOW), pi, 44, 4, .3); N.build('concrete')
    for k, x in ((-1, -22), (1, 22)): Wall((x, 8.5 * k * -1, LOW), k * pi / 2, 17, 4, .3).build('block')
    zone('z4'); slab(-21.7, -8.2, 21.7, 8.2, LOW, 'floor', .4, holes=((-2.0, 4.25, 3.4, 6.55),), under='concrete')
    W = WALLS['w_boiler'] = inner((2, -8.2), (2, 8.2), LOW, H); door(W, 5.2, 2.6, 2.4); W.build('block')
    # the head of the tunnel stairs
    W = inner((-3, 4.13), (-3, 6.67), LOW, H); door(W, 1.27, 2.2, 2.3); W.build('block')
    for y in (4.13, 6.67): inner((-3, y), (2, y), LOW, H).build('block'); inner((2, y), (3.4, y), LOW, H).build('block')
    inner((3.45, 4.13), (3.45, 6.67), LOW, H).build('block'); stairs((-2, 5.4), (3.1, 5.4), 2.2, LOW, DEEP, 'concrete')
    for side in (-1,1):
        handrail((-2,5.4+side*1.03,LOW),(3.1,5.4+side*1.03,DEEP))
        handrail((20.6+side*.94,-1.9,0),(20.6+side*.94,-7,LOW))
    for p in ((20.6,-7.42,LOW+2.4),(3,5.4,DEEP+2.35)): light(p,WHITE,.52,r=.3)
    # the stairwell between the tunnel's ceiling and this floor: without these one looked out past them into nothing
    zone('z5'); c = DEEP + 3.2; h = LOW - .4 - c
    for a, b in (((-2.1, 6.67), (3.45, 6.67)), ((-2.1, 4.13), (3.45, 4.13)), ((-2.1, 4.13), (-2.1, 6.67)), ((3.45, 4.13), (3.45, 6.67))): inner(a, b, c, h).build('concrete')
    slab(-2.1, 6.6, 3.5, 7.05, c + .3, 'concrete', .3, coll=False)
def tunnels():
    """The steam tunnels: three blocks round which the pipes run, and an alcove in the south wall for the valve station."""
    zone('z5'); H = 3.2; z = DEEP; slab(-21, -9.6, 20, 8, z, 'floor', .5)
    # solid earth between the tunnels: (x0, y0, x1, y1)
    for x0, y0, x1, y1 in ((-17, -4, -7, 4), (-4, -4, 3.1, 4.0), (6, -4, 16, 4), (-21.6, -9.6, -20, 8), (19, -9.6, 21, 8), (-21, 7, 20, 8.2), (-21, -9.6, -15.3, -7), (-12.7, -9.6, 2, -7), (2, -9.6, 7.1, -8.7), (7.1, -9.6, 20, -7), (-4, 4., -2.1, 7.1)):
        box(((x0 + x1) / 2, (y0 + y1) / 2, z + H / 2), (x1 - x0, y1 - y0, H), 'concrete', bev=0, coll=True, snow=0)
    box((.5, 4.06, z + H / 2), (5.2, .12, H), 'concrete', bev=0, snow=0)
    slab(-21, -9.6, -2, 8, z + H + .3, 'concrete', .3); slab(3.4, -9.6, 20, 8, z + H + .3, 'concrete', .3); slab(-2, -9.6, 3.4, 4.2, z + H + .3, 'concrete', .3)
    W = WALLS['w_bowery'] = inner((-15.3, -9.2), (-12.7, -9.2), z, H); door(W, 1.3, 2.5, 2.4); W.build('brownstone')
    # A continuous lintel bridges the two ceiling heights on the tunnel side.
    box((-14, -9.43, z + 3.18), (2.82, .42, 1.64), 'brownstone', bev=0, snow=0)
def bowery():
    """Under the lot: the cavern where the old Bowery was filled in and built over. The lot has fallen through at one place."""
    zone('z6'); z = DEEP; slab(-21.1, -31.1, 22, -9.6, z, 'earth', .5)
    for a, b in (((-21.15, -31), (-21.15, -9.6)), ((22, -9.6), (22, -31)), ((22, -31), (-21, -31)), ((-21, -9.6), (-15.3, -9.6)), ((-12.7, -9.6), (22, -9.6))): inner(a, b, z, 4.0, .3).build('brownstone')
    # Extend the retaining wall into the earth bed, behind the sloping fill.
    box((-15, -31.13, z + 2), (13, .28, 4.45), 'brownstone', bev=0, snow=0)
    box((-21.31, -21, z + 2), (.32, 21, 4.45), 'brick', bev=0, snow=0)
    # the cellar stairs, from the bowery up to a hut on the lot
    stairs((18.9, -21.6), (13.8, -21.6), 2.0, LOW, z, 'brownstone', solid=True)
    zone('lot')
    for y in (-20.4, -22.8): inner((13.4, y), (20, y), LOW, 2.6, .2).build('brick')
    inner((13.4, -20.4), (13.4, -22.8), LOW, 2.6, .2).build('brick'); W = WALLS['w_cellar'] = inner((20, -22.8), (20, -20.4), LOW, 2.6, .2); door(W, 1.2, 2.2, 2.2); W.build('brick'); slab(13.3, -22.9, 20.1, -20.3, LOW + 2.75, 'gravel', .15, coll=False); col((16.7, -21.6, LOW + 2.68), (6.8, 2.6, .16), k='roof')
    # the hut is finished like a building: a concrete coping with a drip edge, tin under it, a pipe for the melt water, a vent, a plinth stained by salt
    t = LOW + 2.76; paint(.80, .78, .74); [box((16.7, y, t), (7.0, .34, .13), 'concrete', bev=.012) for y in (-20.36, -22.84)]; [box((x, -21.6, t), (.34, 2.14, .13), 'concrete', bev=.012) for x in (13.37, 20.03)]
    paint(); box((16.7, -21.6, t + .0), (6.5, 2.2, .16), 'snow', bev=.03, snow=0)
    paint(.34, .36, .38); [box((16.7, y, t - .1), (6.86, .03, .09), 'metal', bev=0, snow=0) for y in (-20.285, -22.915)]; box((13.285, -21.6, t - .1), (.03, 2.63, .09), 'metal', bev=0, snow=0)
    paint(.42, .44, .45); cyl((13.62, -20.24, LOW + .16), .042, .042, 2.5, 'metal', 8); [box((13.62, -20.27, LOW + h), (.13, .05, .035), 'metal', bev=0, snow=0) for h in (.6, 1.5, 2.35)]; cyl((15.2, -21.9, t), .11, .11, .42, 'metal', 10); cyl((15.2, -21.9, t + .42), .19, .05, .12, 'metal', 10)
    paint(.60, .58, .55); [box((16.7, y, LOW + .11), (6.72, .05, .24), 'concrete', bev=.012, snow=0) for y in (-20.29, -22.91)]; box((13.29, -21.6, LOW + .11), (.05, 2.62, .24), 'concrete', bev=.012, snow=0); paint()
HOLE = ((-2.2, -23, 4.2, -17), (13.8, -22.6, 19., -20.6))
def streets():
    zone('street'); slab(-30.5, 12.4, 26.8, 25, -.0, 'asphalt', .5); slab(-30.5, 8.5, 26.8, 12.4, 0.02, 'sidewalk', .5); slab(-30.5, 25, 42.5, 29.5, 0.02, 'sidewalk', .5)
    zone('ave'); slab(26.8, 7, 42.5, 25, 0, 'asphalt', .5); slab(22, 7, 26.8, 8.5, 0.02, 'sidewalk', .5); slab(26.8, 7, 27, 8.5, 0.02, 'sidewalk', .5)
    # the avenue runs down the hill: a smooth surface to look at, low steps to walk on
    me = bpy.data.meshes.new('hill'); ys = [7 - 22 * i / 22 for i in range(23)]; xs = [22, 24.5, 26.8, 30, 34, 38, 42.5]
    for a, b, m in ((0, 2, 'sidewalk'), (2, 6, 'asphalt')):
        me = bpy.data.meshes.new('hill'); X = xs[a:b + 1]; V = [(x, y, hill(y)) for y in ys for x in X]; k = len(X); me.from_pydata(V, [], [(j * k + i, (j + 1) * k + i, (j + 1) * k + i + 1, j * k + i + 1) for j in range(22) for i in range(k - 1)]); me.update(); add(me, m)
    n = 44
    for i in range(n): y1 = 7 - 22 * i / n; y0 = 7 - 22 * (i + 1) / n; col((32.25, (y0 + y1) / 2, hill((y0 + y1) / 2) - .25), (20.5, y1 - y0 + .02, .5), k='floor')
    slab(22, -32.5, 42.5, -15, LOW, 'asphalt', .5)
    zone('lot'); slab(-28.5, -32.5, 22, -8.5, LOW, 'asphalt', .5, holes=HOLE, under='earth')
    # the fence across the avenue
    W = WALLS['w_avenue'] = inner((22, -1), (42.5, -1), hill(-1) - .3, 3.0, .3); W.cuts.append((9.4, 12.6, 0, 3.3)); W.holes.append(rect(9.4, -.1, 12.6, 2.95)); zone('ave'); W.build('concrete')
    # low wall between the avenue and the lot
    zone('lot'); box((21.9, -11.6, LOW + 1.), (.35, 6.2, 2.1), 'concrete', coll=True)
WING = 11.7                                                                     # the two wings are offset like the real ones: the west one stands 3.2 m further out over Superior Street, the east one 3.2 m further out over the lot
# The windows of one storey, the same all the way up. Seen from outside each wing starts on the left with a wide one and alternates, six to a wing: middle, width
BAYS_N = [(s * (2.65 + 3.35 * i), 2. if (i % 2 == 0) == (s < 0) else .95) for s in (-1, 1) for i in range(6)]
BAYS_S = [(-x, w) for x, w in BAYS_N]
SHAM = (-2.65, 2.65)                                                            # on the lake side of the top floor these two have a lift shaft behind them: glass outside, wall inside
def top():
    """The fourteenth floor: apartments on both sides of one corridor."""
    zone('tower'); H = 2.62; z = HIGH
    N = WALLS['n14'] = Wall((22, 8.5, z - .3), pi, 22, 3.3, .3); NW = WALLS['n14w'] = Wall((0, WING, z - .3), pi, 22, 3.3, .3); S = WALLS['s14'] = Wall((-22, -8.5, z - .3), 0, 22, 3.3, .3); SE = WALLS['s14e'] = Wall((0, -WING, z - .3), 0, 22, 3.3, .3)
    for x, w in BAYS_N: glaze(N if x > 0 else NW, (22 if x > 0 else 0) - x, .3 + .75, w, 1.6, 2 if w > 1 else 1, 1)
    NW.build('siding'); Wall((0, 8.5, z - .3), pi / 2, WING - 8.5, 3.3, .3).build('concrete')      # the west wing stands further out over the street
    for x, w in BAYS_S:
        if x not in SHAM: glaze(S if x < 0 else SE, x + (22 if x < 0 else 0), .3 + .75, w, 1.6, 2 if w > 1 else 1, 1)
    for W in (N, S, SE): W.build('siding')
    Wall((0, -8.5, z - .3), -pi / 2, WING - 8.5, 3.3, .3).build('concrete')
    W = Wall((-22, WING, z - .3), -pi / 2, 8.5 + WING, 3.3, .3); glaze(W, WING, 1.05, 1.5, 1.6); W.build('concrete'); Wall((22, -WING, z - .3), pi / 2, 8.5 + WING, 3.3, .3).build('concrete')
    zone('z9'); slab(-21.7, -8.2, 21.7, 8.2, z, 'carpet', .3, under='concrete'); slab(-21.7, 8.2, -.3, WING - .3, z, 'carpet', .3, under='concrete'); slab(.3, -WING + .3, 21.7, -8.2, z, 'carpet', .3, under='concrete')
    # what the wider wing adds behind the lift shafts and the roof stairs is walled off from them
    for a, b in (((0, -8.2), (3.4, -8.2)), ((3.4, -WING + .3), (3.4, -8.2)), ((19.4, -8.2), (21.7, -8.2))): inner(a, b, z, H, .16).build('drywall')
    for y in (1.1, -1.1):
        for a, b in (((-21.7, y), (21.7, y)),) if y > 0 else (((-21.7, y), (-3, y)), ((3.4, y), (19.4, y))):
            W = inner(a, b, z, H, .16)
            for x in ((-19.5, -7.5, 2.5, 13.5) if y > 0 else (-12.5, -5.5, 8.2, 13.5)):
                if a[0] < x < b[0]: door(W, x - a[0], 1.4, 2.15)
            W.build('drywall')
    core(z, H)
    for x in (-11, 0, 11):
        W = inner((x, 1.1), (x, WING - .3 if x < 0 else 8.5 if x == 0 else 8.2), z, H, .16)
        if x: door(W, 4.6, 1.9, 2.3, frame=None)
        W.build('drywall')
    for x in (-11, 11):
        q = WING - .3 if x > 0 else 8.2; W = inner((x, -q), (x, -1.1), z, H, .16); door(W, 2.2 + q - 8.2, 1.9, 2.3, frame=None); W.build('drywall')
    W = inner((3.4, -8.2), (3.4, -5.5), z, H, .16); door(W, 1.35, 1.5, 2.2); W.build('drywall'); inner((-3, -8.2), (-3, -5.5), z, H, .16).build('drywall') if False else None
    # stairs to the roof
    W = inner((19.4, -1.2), (21.7, -1.2), z, H); door(W, 1.2, 2.0, 2.2); W.build('drywall'); inner((19.4, -8.2), (19.4, -1.2), z, 2.98).build('drywall'); stairs((20.6, -2.2), (20.6, -5.8), 2.0, z, TOP, 'concrete')
    slab(-21.7, -8.2, 21.7, 8.2, TOP, 'gravel', .3, holes=((19.6, -5.75, 21.6, -1.6),), under='ceiling', snow=.8); slab(-21.7, 8.2, -.3, WING - .3, TOP, 'gravel', .3, under='ceiling', snow=.8); slab(.3, -WING + .3, 21.7, -8.2, TOP, 'gravel', .3, under='ceiling', snow=.8)
def roof_():
    zone('z10'); z = TOP
    for a, b in (((22, 8.5), (-.3, 8.5)), ((0, 8.2), (0, WING)), ((0, WING), (-22, WING)), ((-22, WING), (-22, -8.5)), ((-22, -8.5), (.3, -8.5)), ((0, -8.2), (0, -WING)), ((0, -WING), (22, -WING)), ((22, -WING), (22, 3.3)), ((22, 5.7), (22, 8.5))):
        a, b = Vector((*a, z - .3)), Vector((*b, z - .3)); d = b - a; W = Wall((a.x, a.y, z), math.atan2(d.y, d.x), d.length, 1.1, .3); W.build('siding'); c = (a + b) / 2; rz = math.atan2(d.y, d.x); n = Vector((-d.y, d.x, 0)).normalized(); col((*(c + n * .15).xy, z + 3), (d.length, .3, 6), rz, k='body'); W.bx(d.length / 2, 1.12, -.15, d.length, .06, .4, 'metal', snow=1)
    # the lift house and the stair head
    for a, b in (((-6, -1.5), (-6, -8)), ((-6, -8), (6, -8)), ((6, -8), (6, -1.5)), ((6, -1.5), (-6, -1.5))): inner(a, b, z, 5.7, .2).build('concrete')      # two storeys of machine room stand over the roof
    slab(-6.1, -8.1, 6.1, -1.4, z + 5.8, 'gravel', .2, snow=.8, coll=False); col((0, -4.75, z + 5.7), (12.2, 6.7, .2), k='roof'); paint(.3, .3, .32)
    for y, d in ((-1.42, .1), (-8.08, .1)): box((0, y, z + 5.74), (12.4, d, .34), 'metal', bev=0)
    for x in (-6.08, 6.08): box((x, -4.75, z + 5.74), (.1, 6.8, .34), 'metal', bev=0)
    paint()
    W = inner((19.4, -8.2), (19.4, -1.2), z, 2.7); W.F, W.o; door(W, 1.75, 1.6, 2.2); W.build('siding'); inner((21.7, -1.2), (19.4, -1.2), z, 2.7).build('siding'); slab(19.2, -8.4, 22, -1, z + 2.85, 'gravel', .2)
    for center, size in (((21.88, -4.76, z+1.3), (.32, 7.22, 2.84)), ((20.59, -8.35, z+1.3), (2.8, .32, 2.84))):
        box(center, size, 'siding', bev=0, snow=0)
    for y in (-6.7,-4.9,-3.1):
        box((21.69,y,z+1.35),(.08,.08,2.7),'metal',bev=0,snow=0)
    # the swing stage hangs at the east wall; its way in is the gap in the parapet
def edge():
    """What only stops bodies: the ends of the streets, and the sky over them."""
    b = lambda x0, y0, x1, y1, z0=-9., z1=30.: col(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), k='body')
    b(-22, 8.6, 0, WING, 4.2, 35.8); b(0, -WING, 22, -8.6, 4.2, 35.8); b(-31, 8, -30.4, 30, -1); b(-31, 29.3, 43, 29.9, -1); b(42.4, -33, 43, 30, -5); b(-29, -32.9, 43, -32.3, -4.4); b(-28.9, -33, -28.3, -8, -4.4); b(-30.4, 8.0, -22, 8.5, -1); b(-28.9, -8.6, -22, -8.1, -4.4)
def build(lit=()):
    ground_floor(); low(); tunnels(); bowery(); streets(); top(); roof_(); edge(); lamps(lit); import doors; doors.build()
def lamps(lit=()):
    """Enough light to work by. A file that furnishes a room names it in LIT and brings its own lamps instead."""
    T = lambda xs, ys, z, c, w: [tube((x, y, z), 1.2, 0, c, w) for x in xs for y in ys]; B = lambda ps, z, c, w: [light((x, y, z), c, w) for x, y in ps]
    for c, go in dict(
        z0=lambda: (T((-4.5, 1, 6.5), (6, 1), 3.32, WHITE, 2.2), T((-5, 1, 6.5), (-7,), 3.32, WHITE, 2)), z1=lambda: T((-18, -14, -10), (5, 0, -5), 3.32, WHITE, 2), z2=lambda: T((12, 16.5), (5, 0, -5), 3.32, WHITE, 2),
        z3=lambda: T((7, 12, 17), (4.5, -4.5), LOW + 3.5, COOL, 2), z4=lambda: T((-17, -10, -4), (2.5, -4.5), LOW + 3.5, SODIUM, 1.6),
        z5=lambda: B(((-18.5, 5.5), (-18.5, -5.5), (-5.5, 0), (-10, 5.5), (-12, -5.5), (0, -5.5), (4.5, 0), (4.5, 5.4), (12, 5.5), (17.5, 0), (11, -5.5)), DEEP + 2.6, WARM, 1.2),
        z6=lambda: B(((-14, -14), (-14, -26), (-8, -20), (8, -14), (8, -27), (17, -28), (17, -14)), DEEP + 2.8, WARM, 1.6),
        z9=lambda: B(((-16, 5), (-5.5, 5), (5.5, 5), (16, 5), (-16, -5), (-7, -5), (7, -5), (15, -5), (-14, 0), (-2, 0), (10, 0)), HIGH + 2.3, WARM, 1.4), z10=lambda: [B(((-14, -4), (14, 4), (0, 4)), TOP + 3, (.42, .56, 1.), 2.4), paint(1., .1, .04), box((6.2, -1.3, TOP + 3.6), (.16, .12, .22), 'lamp', bev=0, snow=0), paint(), light((6.5, -1.0, TOP + 3.6), (1., .08, .04), 5), halo((6.3, -1.2, TOP + 3.6), (1., .1, .05), 1.0)],      # blue dusk, and the red beacon on the lift house
        street=lambda: [(light((x, y, 7.6), STREETLED, 26, (0, .36, -.93) if y < 20 else (0, -.18, -.98), STREETCUT), halo((x, y, 7.55), STREETLED, 1.7)) for x in (-24, -8, 8, 24, 38) for y in (13.5, 24.5)],      # shielded on the house side, as the city fits them: the light goes to the road, not into the bedrooms
        lot=lambda: [(light((x, y, LOW + 7), STREETLED, 11), halo((x, y, LOW + 6.95), STREETLED, 1.7)) for x, y in ((-20, -12), (-4, -12), (12, -13), (-18, -28), (4, -29), (20, -28), (34, -20), (36, -6))]).items():
        if c not in lit: zone(c); go()
