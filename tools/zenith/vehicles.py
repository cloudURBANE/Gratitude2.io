"""Cars for the streets of Zenith City. A body is lofted from stations along its length, so hood, windscreen, roof and trunk run into each other the way pressed steel does."""
from kit import *
# kind: length, width, stations of the lower body (x, sill, belt, half width as a share), stations of the cabin (x, roof height, half width of the roof as a share), wheel positions, wheel radius
KINDS = dict(
  sedan=(4.75, 1.84, [(-2.375, .42, .72, .80), (-2.3, .30, .84, .90), (-2.05, .24, .95, .97), (-1.35, .22, 1.0, 1.), (0, .20, .97, 1.), (.75, .20, .95, 1.), (1.0, .22, .93, 1.), (1.75, .23, .84, .97), (2.15, .27, .74, .91), (2.375, .40, .60, .80)],
         [(-1.78, .98, .80), (-.98, 1.40, .66), (-.28, 1.46, .66), (-.2, 1.46, .66), (.1, 1.45, .66), (1.02, .95, .80)], (-1.42, 1.42), .335),
  suv=(4.7, 1.90, [(-2.35, .50, .86, .84), (-2.28, .36, 1.02, .93), (-2.0, .30, 1.08, .98), (-1.2, .28, 1.08, 1.), (0, .27, 1.06, 1.), (.8, .27, 1.05, 1.), (1.05, .28, 1.04, 1.), (1.8, .30, .98, .98), (2.2, .34, .88, .93), (2.35, .46, .72, .84)],
       [(-2.2, 1.12, .84), (-1.95, 1.62, .70), (-.45, 1.72, .70), (-.37, 1.72, .70), (.18, 1.68, .69), (1.02, 1.06, .82)], (-1.4, 1.42), .37),
  pickup=(5.7, 1.98, [(-2.85, .58, .92, .93), (-2.8, .50, 1.10, .97), (-2.5, .40, 1.12, 1.), (-1.2, .36, 1.12, 1.), (-.7, .35, 1.12, 1.), (.7, .35, 1.12, 1.), (1.15, .36, 1.12, 1.), (2.2, .38, 1.08, .98), (2.7, .42, 1.0, .95), (2.85, .52, .84, .88)],
          [(-.82, 1.12, .84), (-.68, 1.78, .72), (.02, 1.84, .72), (.1, 1.84, .72), (.5, 1.80, .71), (1.18, 1.13, .84)], (-1.75, 1.85), .41))
def faces(V, F, m, M, smooth=True, snow=1.):
    me = bpy.data.meshes.new('car'); me.from_pydata([tuple(v) for v in V], [], F); me.update(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=.62)
    return add(me, m, M, snow)
def car(kind, x, y, z, rz=0, color=(.5, .5, .5), rx=0, snow=1., lights=False, coll=True, drift=.1):
    L, W, lower, cabin, axles, wr = KINDS[kind]; hw = W / 2; sg = 20 if coll else 12; M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'Y'); was = NOW[1]
    # finer stations, eased between the given ones
    def ease(S, n):
        out = []
        for i in range(len(S) - 1):
            p0, p1, p2, p3 = S[max(i - 1, 0)], S[i], S[i + 1], S[min(i + 2, len(S) - 1)]
            for k in range(n):
                t = k / n; out.append(tuple(p1[0] + (p2[0] - p1[0]) * t if e == 0 else .5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t * t + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t ** 3) for e in range(len(p1))))
        return out + [S[-1]]
    S = ease(lower, 2 if coll else 1); ring = lambda s, b, w: [(0, s), (w * .86, s), (w * .965, s + (b - s) * .16), (w, s + (b - s) * .50), (w * .985, s + (b - s) * .74), (w * .955, b - .035), (w * .90, b), (w * .5, b + .028), (0, b + .036)]
    V, F, n = [], [], 9
    for sx, s, b, w in S:
        for sd in (1, -1): V += [(sx, sd * v, h) for v, h in ring(s, b, hw * w)]
    for i in range(len(S) - 1):
        for sd in (0, 1):
            o = (i * 2 + sd) * n; q = o + 2 * n
            for k in range(n - 1): F.append((o + k, q + k, q + k + 1, o + k + 1))
    for i in (0, len(S) - 1):
        for sd in (0, 1): o = (i * 2 + sd) * n; F += [(o + k, o + k + 1, o + n - 1) for k in range(n - 2)]
    paint(*color); faces(V, F, 'metal', M, True, snow)
    # the cabin: glass between thin pillars, a roof
    C = cabin; belt = lambda i: (hw * .93, C[i][1])
    def rim(i):      # the foot of the cabin at station i: on the belt line of the body under it
        X = C[i][0]; a = [q for q in S if q[0] <= X][-1]; c = [q for q in S if q[0] >= X][0]; t = 0 if a is c else (X - a[0]) / (c[0] - a[0]); return a[2] + (c[2] - a[2]) * t - .015, (a[3] + (c[3] - a[3]) * t) * hw * .90
    rows = [(C[i][0], *rim(i), C[i][1], C[i][2] * hw) for i in range(6)]
    P = lambda i, sd, t: (rows[i][0], sd * (rows[i][2] + (rows[i][4] - rows[i][2]) * t), rows[i][1] + (rows[i][3] - rows[i][1]) * t)
    mixp = lambda a, b, t: tuple(a[k] + (b[k] - a[k]) * t for k in range(3)); GV, GF, BV, BF = [], [], [], []
    def pane(a, b, c, d, e):      # a quad with a painted border e wide (as shares) round a sheet of glass set a little in
        q = [a, b, c, d]; m = mixp(mixp(a, b, .5), mixp(d, c, .5), .5); ins = [mixp(v, m, e) for v in q]; o = len(BV); BV.extend(q + ins)
        for k in range(4): BF.append((o + k, o + (k + 1) % 4, o + 4 + (k + 1) % 4, o + 4 + k))
        o = len(GV); GV.extend(ins); GF.append((o, o + 1, o + 2, o + 3))
    top = [rows[i] for i in range(1, 5)]
    for sd in (1, -1):
        a = (rows[0][0], sd * rows[0][2], rows[0][1]); r = (rows[1][0], sd * rows[1][4], rows[1][3])
        for i, j in ((1, 2), (3, 4)): pane(P(i, sd, 0), P(j, sd, 0), P(j, sd, .97), P(i, sd, .97), .09)
        o = len(BV); BV.extend([P(2, sd, 0), P(3, sd, 0), P(3, sd, .97), P(2, sd, .97)]); BF.append((o, o + 1, o + 2, o + 3))
        # the quarter lights before and behind
        o = len(BV); BV.extend([a, P(1, sd, 0), P(1, sd, .97)]); BF.append((o, o + 1, o + 2)); e = (rows[5][0], sd * rows[5][2], rows[5][1]); o = len(BV); BV.extend([P(4, sd, 0), e, P(4, sd, .97)]); BF.append((o, o + 1, o + 2))
        # the roof, crowned, over the side glass
        for i in range(1, 4):
            o = len(BV); BV.extend([P(i, sd, .97), P(i + 1, sd, .97), (rows[i + 1][0], sd * rows[i + 1][4] * .9, rows[i + 1][3] + .015), (rows[i][0], sd * rows[i][4] * .9, rows[i][3] + .015), (rows[i + 1][0], 0, rows[i + 1][3] + .045), (rows[i][0], 0, rows[i][3] + .045)]); BF += [(o, o + 1, o + 2, o + 3), (o + 3, o + 2, o + 4, o + 5)]
    for i, j in ((0, 1), (5, 4)):      # rear window and windscreen
        pane((rows[i][0], rows[i][2] * .97, rows[i][1] + .02), (rows[i][0], -rows[i][2] * .97, rows[i][1] + .02), (rows[j][0], -rows[j][4] * .95, rows[j][3] + .01), (rows[j][0], rows[j][4] * .95, rows[j][3] + .01), .07)
        o = len(BV); BV.extend([(rows[j][0], rows[j][4] * .95, rows[j][3] + .01), (rows[j][0], -rows[j][4] * .95, rows[j][3] + .01), (rows[j][0], 0, rows[j][3] + .045)]); BF.append((o, o + 1, o + 2))
    paint(*color); faces(BV, BF, 'metal', M, True, snow); paint(.5, .55, .6); faces(GV, GF, 'glassdark', M, False, snow * .55)
    if kind == 'pickup': paint(.10, .10, .11); q = box((0, 0, 0), (1.85, 1.56, .03), 'metal', bev=0, snow=snow); q.data.transform(M @ Matrix.Translation((-1.83, 0, 1.165)))
    b = lambda c, s, m, bev=.01, sn=0: (lambda o: o.data.transform(M @ Matrix.Translation(c)))(box((0, 0, 0), s, m, bev=bev, snow=sn))
    for ax in axles:
        for sd in (-1, 1):
            i = min(range(len(S)), key=lambda k: abs(S[k][0] - ax)); w = S[i][3] * hw; Q = M @ Matrix.Translation((ax, sd * (w - .10), wr)) @ Matrix.Rotation(-sd * pi / 2, 4, 'X')
            paint(.10, .10, .105); cyl(None, wr + .055, wr + .055, .112, 'leather', sg, False, 0, M=Q @ Matrix.Translation((0, 0, 0)))      # the dark of the wheel arch
            paint(.17, .17, .18); cyl(None, wr, wr * .93, .15, 'leather', sg, True, 0, M=Q); paint(.40, .41, .43); cyl(None, wr * .64, wr * .60, .155, 'steel', sg * 4 // 5, False, 0, M=Q); paint(.10, .10, .11)
            for k in range(5 if coll else 0): a = k * 2 * pi / 5; cyl(None, wr * .15, wr * .15, .158, 'leather', 6, False, 0, M=Q @ Matrix.Translation((math.cos(a) * wr * .40, math.sin(a) * wr * .40, 0)))
    f, r = S[-1], S[0]; on = 3 if lights else 0
    for sd in (-1, 1):
        fx, rx_ = lower[-2], lower[1]; paint(.92, .94, .98); b((fx[0] + .06, sd * fx[3] * hw * .70, fx[2] - .10), (.16, .36, .12), 'gloss', .03); paint(.55, .035, .03); b((rx_[0] - .01, sd * rx_[3] * hw * .76, rx_[2] - .13), (.12, .30, .16), 'gloss', .03)
        paint(*color); b((C[4][0] + (C[5][0] - C[4][0]) * .72, sd * (hw + .07), rim(4)[0] + .10), (.12, .19, .13), 'metal', .035, snow); paint(.12, .12, .13)
        for dx in (-.55, .42): b((dx, sd * hw * .985, S[len(S) // 2][2] - .17), (.17, .02, .03), 'metal', 0)
    paint(.09, .09, .1); b((f[0] - .02, 0, f[1] + (f[2] - f[1]) * .52), (.05, W * .46, .13), 'metal', .01); b((f[0] - .06, 0, f[1] + .02), (.1, W * .62, .10), 'metal', .02); b((r[0] + .04, 0, r[1] + .02), (.1, W * .7, .12), 'metal', .02)
    paint(.62, .64, .66); b((r[0] - .015, 0, r[1] + (r[2] - r[1]) * .58), (.02, .32, .16), 'steel', 0); paint(.1, .1, .11); b((0, 0, wr * .75), (L * .86, W * .72, .2), 'metal', 0); paint(*was)
    if drift:      # last night's snow, still on the roof, the hood and the trunk
        for x0, x1, h, w in ((C[1][0] + .04, C[4][0] - .02, C[2][1] + .035, C[2][2] * W * .97), (C[5][0] + .14, S[-1][0] - .32, (rim(5)[0] + lower[-2][2]) / 2 + .015, W * .74), *(((S[0][0] + .12, C[0][0] - .06, rim(0)[0] + .03, W * .74),) if kind == 'sedan' else ((S[0][0] + .14, C[0][0] - .1, 1.16, W * .76),) if kind == 'pickup' else ())):
            if x1 - x0 > .25: o = cap((0, 0, 0), x1 - x0, w, drift); tilt = 0 if h > 1.3 else (.085 if x0 > 0 else 0); o.data.transform(M @ Matrix.Translation(((x0 + x1) / 2, 0, h)) @ Matrix.Rotation(tilt, 4, 'Y'))
    if coll: col((x, y, z + .55), (L, W, 1.1), rz); cx = (C[1][0] + C[4][0]) / 2; col((x + math.cos(rz) * cx, y + math.sin(rz) * cx, z + C[2][1] / 2), ((C[4][0] - C[1][0]) + .5, W * .8, C[2][1]), rz)
