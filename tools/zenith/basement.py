"""Under the tower. The residents' garage (z3), the old steam plant the tower was built over (z4), and the steam tunnels below both (z5).
That night the caretaker got one car half started and the shuttle half loaded. y is NORTH here, the game's z = -y. h is always the height over the floor of the room."""
from kit import *
from doors import handprint, trail, wallm, gouges
LIT = ('z3', 'z4', 'z5'); V = Vector; T_ = Matrix.Translation; RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ = lambda a: Matrix.Rotation(a, 4, 'Z')
F = [LOW]                                                                        # the floor we build on
STEEL, DARK, BRASS, CREAM, GREEN, YELLOW = (.75, .77, .8), (.42, .42, .43), (1.25, .92, .42), (1.12, 1.04, .86), (.46, .60, .52), (1.25, .92, .22)
def b(x, y, h, sx, sy, sz, m='metal', t=(1, 1, 1), rz=0, bev=0, **k):
    """A box standing h over the floor (its middle)."""
    paint(*t); o = box((x, y, F[0] + h), (sx, sy, sz), m, rz, bev=bev if sorted((sx, sy, sz))[1] > .5 else 0, snow=0, **k); paint(); return o
def run(pts, r, m='metal', n=8):
    """A pipe through the points: walls and round elbows only, no caps, for pipes that end in something."""
    pts = [V(p) for p in pts]; k = NOW[1]
    for i, (a, c) in enumerate(zip(pts, pts[1:])): lathe(aim(a, c - a), [(r, 0), (r, (c - a).length)], m, k, n)
    for p, a, c in zip(pts[1:-1], pts, pts[2:]):
        if r > .025 and (p - a).normalized().dot((c - p).normalized()) < .97: lathe(T_(p), [(0, -r * 1.15), (r * 1.02, -r * .6), (r * 1.02, r * .6), (0, r * 1.15)], m, k, n)
    paint(*k)
def solid(x0, y0, x1, y1, h0, h1, k='stone'): col(((x0 + x1) / 2, (y0 + y1) / 2, F[0] + (h0 + h1) / 2), (x1 - x0, y1 - y0, h1 - h0), k=k)
def mb(M, c, s, m='metal', t=(1, 1, 1), bev=0, rx=0, ry=0, rz=0):
    """A box in the frame M."""
    paint(*t); o = box((0, 0, 0), s, m, bev=bev if sorted(s)[1] > .5 else 0, snow=0); o.data.transform(M @ T_(c) @ RZ(rz) @ RY(ry) @ RX(rx)); paint(); return o
def mesh(Vs, Fs, m, t=(1, 1, 1), M=Matrix(), smooth=True, uv=None):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in Vs], [], Fs)
    if uv: l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', [q for p in me.loops for q in uv[p.vertex_index]])
    me.update(); paint(*t); o = add(me, m, M, 0, smooth); paint(); return o
def lathe(M, prof, m, t=(1, 1, 1), n=12, smooth=True, a0=0, a1=2 * pi):
    """Turned about +z of M: prof is (radius, height) from below upward."""
    w = max(q[0] for q in prof); n = n if .2 < w < .4 and n > 24 else min(n, 7 + int(w * (19 if w < .4 else 48))); full = a1 - a0 > 6.28;      # small things need fewer sides
    k = n if full else n + 1; Vs = [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n), z) for r, z in prof for i in range(k)]
    return mesh(Vs, [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i)[(1 if prof[j][0] == 0 else 0):(3 if prof[j + 1][0] == 0 else 4)] for j in range(len(prof) - 1) for i in range(n)], m, t, M, smooth)
def ring(M, rad, r, m='metal', t=(1, 1, 1), n=16, k=6):
    Vs = [((rad + r * math.cos(b_ * 2 * pi / k)) * math.cos(a * 2 * pi / n), (rad + r * math.cos(b_ * 2 * pi / k)) * math.sin(a * 2 * pi / n), r * math.sin(b_ * 2 * pi / k)) for a in range(n) for b_ in range(k)]
    return mesh(Vs, [(a * k + c, ((a + 1) % n) * k + c, ((a + 1) % n) * k + (c + 1) % k, a * k + (c + 1) % k) for a in range(n) for c in range(k)], m, t, M)
def aim(p, d): return T_(p) @ V(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()
def wheel(p, d, r=.2, t=(.75, .16, .12)):
    """A valve's hand wheel at p on a stem along d."""
    M = aim(p, d); ring(M, r, r * .09, 'metal', t, 24, 6); lathe(M @ T_((0, 0, -.16)), [(.018, 0), (.018, .19), (0, .19)], 'steel', (1, 1, 1), 6)
    for i in range(3): mb(M @ RZ(i * pi / 3), (0, 0, 0), (r * 1.95, r * .13, r * .08), 'metal', t)
def flange(p, d, r, th=.07, t=(.5, .5, .52)):
    M = aim(p, d); lathe(M @ T_((0, 0, -th / 2)), [(r * .5, 0), (r, 0), (r, th), (r * .5, th)], 'metal', t, 12, False)
def valve(p, d, up, r, w=.2, t=(.38, .40, .42)):
    """A gate valve in a pipe of radius r that runs along d; the bonnet and the wheel point along up."""
    p = V(p); d = V(d).normalized(); up = V(up).normalized()
    for s in (-1, 1): flange(p + d * s * r * 1.5, d, r * 1.55)
    lathe(aim(p - d * r * 1.5, d), [(r * 1.05, 0), (r * 1.3, r * .7), (r * 1.4, r * 1.5), (r * 1.3, r * 2.3), (r * 1.05, r * 3)], 'metal', t, 12); lathe(aim(p, up), [(r * 1.0, r * .8), (r * .8, r * 1.9), (r * 1.1, r * 1.9), (r * 1.1, r * 2.15), (r * .4, r * 2.4), (r * .3, r * 3.2), (0, r * 3.2)], 'metal', t, 10); wheel(p + up * (r * 3.2 + .1), up, w)
def lagged(pts, r, t=CREAM, m='cloth', band=1.2, n=12, bands=True):
    """A pipe in its insulation, with elbows and steel bands."""
    pts = [V(p) for p in pts]; paint(*t); run(pts, r, m, n); paint()
    if bands:
        for a, c in zip(pts, pts[1:]):
            L = (c - a).length; k = int(L / band)
            for i in range(1, k + 1): lathe(aim(a + (c - a) * (i / (k + 1)), c - a), [(r + .009, -.025), (r + .009, .025)], 'metal', (.9, .9, .92), n, False)
def gauge(p, ang, r, px, t=BRASS):
    """A round dial on a wall or a stand, looking along the compass. The print lies on one square inside the rim: cut into wedges, its letters came out bent."""
    M = facing(p, ang); lathe(M @ T_((0, 0, -.05)), [(r * 1.08, 0), (r * 1.12, .05), (r * 1.0, .06)], 'steel', t, 28 if r < .4 else 48); x, y, w, h = px; sc = 1 / 512; q = 32; X, Y = PARTS_OF['basement'][:2]; cx, cy = X + x + w / 2, Y + y + h / 2; k = w * .455
    mesh([(r * math.cos(i * 2 * pi / q), r * math.sin(i * 2 * pi / q), 0) for i in range(q)], [(4, 12, 20, 28)] + [tuple((4 + c * 8 + i) % q for i in range(9)) for c in range(4)], 'sign', (1, 1, 1), M, False, [((cx + k * math.cos(i * 2 * pi / q)) * sc, 1 - (cy - k * math.sin(i * 2 * pi / q)) * sc) for i in range(q)])
def blot(x, y, h, rx, ry, m='floor', t=(.6, .6, .6), n=26, rough=.35, rz=0):
    """Something spilt: a flat shape with an uneven edge."""
    sd = R.random() * 90; Vs = [(0, 0, 0)] + [(rx * math.cos(a) * q, ry * math.sin(a) * q, 0) for i in range(n) for a in (i * 2 * pi / n,) for q in (1 + rough * 1.6 * noise.noise((math.cos(a) * 1.3 + sd, math.sin(a) * 1.3, sd)),)]
    return mesh(Vs, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], m, t, T_((x, y, F[0] + max(h, .012))) @ RZ(rz), False)
def mound(x, y, rx, ry, h, t=(.66, .68, .72), n=18):
    """Slush pushed aside: a low heap with an uneven edge that melts into the floor."""
    sd = R.random() * 90; Vs = [(0, 0, h)]
    for s, k in ((.35, .9), (.7, .55), (1.0, -.05)):
        for i in range(n): a = i * 2 * pi / n; c, e = math.cos(a), math.sin(a); q = s * (1 + .75 * noise.noise((c * 1.6 + sd, e * 1.6, sd)) + .3 * noise.noise((c * 5 + sd, e * 5, s))); Vs.append((rx * c * q, ry * e * q, h * k * (1 + .6 * noise.noise((c * 3 + sd, e * 3, s * 4)))))
    return mesh(Vs, [(0, i + 1, (i + 1) % n + 1) for i in range(n)] + [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for j in range(2) for i in range(n)], 'snow', t, T_((x, y, F[0])))
def bulkhead(p, ang, on=True, rgb=(1., .70, .38), power=1.3, glowsize=.55):
    """A caged round lamp on a wall."""
    M = facing(p, ang); lathe(M, [(.15, 0), (.15, .05), (.11, .06)], 'metal', (.4, .42, .42), 10, False); lathe(M, [(.115, .05), (.10, .115), (0, .16)], 'glow' if on else 'glassdark', rgb if on else (.4, .4, .4), 10)
    for i in range(2): mb(M @ RZ(i * pi / 2 + .4), (0, 0, .17), (.27, .012, .012), 'metal', (.4, .4, .4)); None
    if on: q = M @ V((0, 0, .32)); light(q, rgb, power, r=.12); glowsize and halo(M @ V((0, 0, .2)), rgb, glowsize)
def tray(a, c, h, w=.26, n=4):
    """A cable tray of two rails, rungs and cables."""
    a, c = V((*a, F[0] + h)), V((*c, F[0] + h)); d = c - a; L = d.length; rz = math.atan2(d.y, d.x); M = T_(a) @ RZ(rz)
    for s in (-1, 1): mb(M, (L / 2, s * w / 2, .03), (L, .015, .07), 'metal', (.8, .82, .84))
    mb(M, (L / 2, 0, .0), (L, w, .008), 'metal', (.5, .5, .5))
    for i in range(n): paint(*((.12, .12, .13), (.3, .13, .1), (.12, .12, .13), (.45, .45, .42))[i % 4]); q = -w / 2 + w * (i + .7) / (n + .4); box(M @ V((L / 2, q, .03)), (L, .034, .034), 'metal', rz + R.uniform(-.02, .02) / L, bev=0, snow=0); paint()

# ---------- cars ----------
def skin(loops, xs, zs, f, m, t, M):
    """A side of a car: an outline in (x, z), cut finely, then bent by f(x, z) which says how far out it stands."""
    flat = [q for l in loops for q in l]; me = bpy.data.meshes.new('s'); me.from_pydata([(x, z, 0) for x, z in flat], [], [tuple(q) for q in tessellate_polygon([[(x, z, 0) for x, z in l] for l in loops])]); bm = bmesh.new(); bm.from_mesh(me)
    for k, cuts in ((0, xs), (1, zs)):
        no = [0, 0, 0]; no[k] = 1
        for c in cuts: co = [0, 0, 0]; co[k] = c; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-4)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.faces.ensure_lookup_table(); P = [(v.co.x, v.co.y) for v in bm.verts]; Fs = [[v.index for v in q.verts] for q in bm.faces]; bm.free()
    Fs = [q for q in Fs if abs((P[q[1]][0] - P[q[0]][0]) * (P[q[2]][1] - P[q[0]][1]) - (P[q[2]][0] - P[q[0]][0]) * (P[q[1]][1] - P[q[0]][1])) > 1e-7]
    for s in (-1, 1):
        g = [q if ((P[q[1]][0] - P[q[0]][0]) * (P[q[2]][1] - P[q[0]][1]) - (P[q[2]][0] - P[q[0]][0]) * (P[q[1]][1] - P[q[0]][1]) > 0) == (s < 0) else q[::-1] for q in Fs]; mesh([(x, s * f(x, z), z) for x, z in P], g, m, t, M)
def over(line, f, m, t, M, crown=.03, k=6, bend=0.):
    """The upper skin of a car: a line in (x, z) drawn across its width."""
    Vs = [(x - bend * (abs(u) ** 2.5), u * f(x, z), z + crown * (1 - u * u)) for x, z in line for u in [2 * i / k - 1 for i in range(k + 1)]]; n = k + 1
    return mesh(Vs, [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(len(line) - 1) for i in range(k)], m, t, M)
def arc(cx, cz, r, n=7, a0=pi, a1=0): return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def tyre(M, r=.31, w=.2, hub=(.8, .8, .82)):
    """A wheel, its axle along +z of M, the outer face at z 0."""
    lathe(M, [(r * .94, -w), (r, -w * .82), (r, -w * .18), (r * .94, 0), (r * .64, .004)], 'leather', (.55, .56, .58), 14); lathe(M, [(r * .64, .002), (r * .60, -.03), (r * .3, -.02), (r * .22, .012), (0, .016)], 'steel', hub, 10)
    for i in range(5): mb(M @ RZ(i * pi * .4), (r * .43, 0, -.012), (r * .26, r * .13, .02), 'metal', (.2, .2, .2))
def sedan(M, t, open_=True, plate_=(80, 76, 24, 7)):
    """A plain four-door car of the nineties, 4.55 m long, nose along +x, standing on z 0."""
    hood = [(2.18, .70), (1.7, .79), (.98, .90)]; boot = [(-1.36, .95), (-1.9, .95), (-2.2, .90)]
    def f(x, z): e = max(0, abs(x) - 1.45) / .8; return .855 * (1 - .13 * e * e) * (1 - .10 * max(0, (z - .62) / .35) ** 2 - .07 * max(0, (.5 - z) / .3) ** 2)
    out = [(-2.2, .36), (-1.72, .22)] + arc(-1.33, .30, .37) + [(-.94, .2), (.96, .2)] + arc(1.35, .30, .37) + [(1.74, .22), (2.18, .34), (2.18, .70), (1.7, .79), (.98, .90), (-1.36, .95), (-1.9, .95), (-2.2, .90)]
    skin([out], [-1.9, -1.4, -.7, 0, .7, 1.4, 1.9], [.34, .52, .66, .80], f, 'metal', t, M); over([(-2.2, .90), (-1.9, .95), (-1.36, .95)], f, 'metal', t, M); over([(-2.2, .36), (-2.25, .55), (-2.24, .80), (-2.2, .90)], f, 'metal', t, M, .0, 6, .10); over([(2.18, .70), (2.23, .62), (2.22, .45), (2.18, .34)], f, 'metal', t, M, .0, 6, .12)
    mb(M, (0, 0, .44), (4.1, 1.24, .42), 'metal', (.13, .13, .14))                                 # what is under it
    # glass house
    G = [[(1.0, .74, .90), (1.0, -.74, .90), (-1.42, -.74, .94), (-1.42, .74, .94)], [(.30, .585, 1.33), (.30, -.585, 1.33), (-.93, -.60, 1.34), (-.93, .60, 1.34)], [(.18, .50, 1.385), (.18, -.50, 1.385), (-.82, -.52, 1.395), (-.82, .52, 1.395)]]; Vs = [q for r in G for q in r]; mesh(Vs, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i)[::-1] for j in range(2) for i in range(4)] + [(8, 11, 10, 9)], 'metal', t, M, False)
    def pane(a, c, d, e, i0=.06, i1=.94, j0=.07, j1=.93):
        a, c, d, e = map(V, (a, c, d, e)); n = (c - a).cross(e - a).normalized() * .007; P = lambda u, v: (a.lerp(c, u)).lerp(e.lerp(d, u), v) + n; q = [P(i0, j0), P(i1, j0), P(i1, j1), P(i0, j1)]; mesh(q, [(0, 1, 2, 3)], 'glassdark', (.84,.97,1.12), M, False)
    A, B_ = G[0], G[1]; pane(A[1], A[0], B_[0], B_[1]); pane(A[3], A[2], B_[2], B_[3])
    for i0, i1 in ((.05, .47), (.53, .86)): pane(A[2], A[1], B_[1], B_[2], 1.0 - i1, 1.0 - i0); pane(A[0], A[3], B_[3], B_[0], i0, i1)
    if open_:                                                                          # the hood stands up, the engine is bare
        mb(M, (1.55, 0, .58), (1.2, 1.36, .04), 'metal', (.1, .1, .1)); mb(M, (1.45, .04, .70), (.62, .5, .22), 'metal', (.34, .34, .35), .02); mb(M, (1.45, .04, .83), (.56, .2, .06), 'metal', (.2, .2, .21), .015); mb(M, (1.85, -.48, .70), (.26, .18, .2), 'metal', (.12, .12, .13)); mb(M, (2.06, 0, .60), (.06, 1.1, .3), 'metal', (.16, .16, .17)); lathe(M @ T_((1.2, .5, .6)), [(.12, 0), (.12, .18), (0, .19)], 'metal', (.6, .62, .6), 10); paint(.12, .12, .12); run([M @ V((1.9, .25, .74)), M @ V((1.6, .32, .82)), M @ V((1.4, .26, .8))], .025, 'metal', 6); run([M @ V((1.2, -.5, .66)), M @ V((1.2, -.1, .84)), M @ V((1.35, .02, .84))], .03, 'metal', 6); paint()
        for side in (-1,1):
            mb(M,(1.01,side*.56,.92),(.14,.06,.075),'rust')
        for i in range(6):
            mb(M,(1.23+i*.085,.04,.869),(.034,.19,.019),'steel',(.59,.55,.5))
        H = M @ T_((.98, 0, .91)) @ RY(-.92); fl = [(0, 0), (.6, .02), (1.2, 0)]; Q = lambda x, z: .74 - .06 * (x / 1.2) ** 2; over(fl, Q, 'metal', t, H, .03); mesh([(x, s * Q(x, 0), -.02) for x, _ in fl for s in (1, -1)], [(0, 2, 3, 1), (2, 4, 5, 3)], 'metal', (.2, .2, .2), H, False); mb(M, (1.55, .62, 1.12), (.012, .012, .82), 'metal', (.6, .6, .6), ry=.1)
        for s in (-1, 1): mb(M, (1.6, s * .73, .80), (1.15, .1, .04), 'metal', t, .01, ry=.13)
    else: over([(.98, .90), (1.7, .79), (2.18, .70)], f, 'metal', t, M)
    for x, c in ((-1.33, 0), (1.35, 0)):
        for s in (-1, 1): tyre(M @ T_((x, s * .81, .31)) @ RX(-s * pi / 2) @ RZ(R.random()))
    for s, x in ((1, 2.2), (-1, -2.22)): mb(M, (x + s * .0, 0, .47), (.16, 1.52, .17), 'metal', (.17, .17, .18), .05); [mb(M, (x - s * .2, k * .76, .47), (.42, .06, .17), 'metal', (.17, .17, .18), .02, rz=-s * k * .16) for k in (-1, 1)]
    for s in (-1, 1): mb(M, (2.205, s * .55, .64), (.06, .30, .11), 'steel', (1.25, 1.25, 1.2), .01, rz=-s * .12); mb(M, (2.14, s * .755, .64), (.12, .05, .10), 'metal', (1.2, .6, .15), .01, rz=-s * .5); mb(M, (-2.225, s * .56, .76), (.05, .36, .13), 'metal', (1.0, .12, .1), .01, rz=s * .1); mb(M, (.72, s * .84, .98), (.09, .18, .11), 'metal', t, .02)
    mb(M, (2.225, 0, .64), (.04, .66, .1), 'metal', (.12, .12, .12)); [mb(M, (2.248, 0, .61 + i * .03), (.01, .62, .008), 'steel', (1, 1, 1)) for i in range(3)]
    for s in (-1, 1):                                                                  # door gaps, handles, a rubbing strip
        for x in (.88, -.1, -1.02): z = .57; mb(M, (x, s * (f(x, .62) + .002), .6), (.012, .01, .60), 'metal', (.08, .08, .08), rx=0)
        for x in (.12, -.86): mb(M, (x, s * (f(x, .78) + .012), .79), (.17, .025, .035), 'metal', (.2, .2, .2), .006)
        mb(M, (-.05, s * (f(0, .52) + .006), .50), (1.9, .02, .05), 'metal', (.17, .17, .18))
    quadM = M @ T_((-2.306, 0, .49)) @ RZ(-pi / 2) @ RX(pi / 2); sign('basement', quadM, .32, .12, plate_); mb(M, (0, 0, .20), (1.6, 1.5, .06), 'metal', (.14, .14, .14))
def van(M):
    """The home's shuttle for people in wheelchairs: high roof, side door slid back, ramp down."""
    t = (1.02,1.01,.98); W2 = .98
    def f(x, z): return W2 * (1 - .10 * max(0, (z - 1.2) / 1.1) ** 2 - .05 * max(0, (.5 - z) / .3)) * (1 - .10 * max(0, (x - 1.7) / .95) ** 2)
    prof = [(-2.66, .34), (-2.2, .28)] + arc(-1.62, .36, .42) + [(-1.1, .26), (1.15, .26)] + arc(1.72, .36, .42) + [(2.2, .30), (2.62, .36), (2.64, .82), (2.42, 1.02), (1.92, 1.14), (1.22, 2.14), (1.0, 2.24), (-2.5, 2.28), (-2.64, 2.18)]; hole = [(-.55, .42), (.62, .42), (.62, 1.98), (-.55, 1.98)]
    # one side has the hole of the door, the other is whole
    def side(s, loops):
        flat = [q for l in loops for q in l]; me = bpy.data.meshes.new('s'); me.from_pydata([(x, z, 0) for x, z in flat], [], [tuple(q) for q in tessellate_polygon([[(x, z, 0) for x, z in l] for l in loops])]); bm = bmesh.new(); bm.from_mesh(me)
        for k, cuts in ((0, (-2, -1.2, -.55, .62, 1.2, 1.9, 2.3)), (1, (.42, .8, 1.2, 1.6, 1.98))):
            no = [0, 0, 0]; no[k] = 1
            for c in cuts: co = [0, 0, 0]; co[k] = c; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, dist=1e-4)
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update(); P = [(v.co.x, v.co.y) for v in bm.verts]; Fs = [[v.index for v in q.verts] for q in bm.faces]; bm.free(); ar = lambda q: (P[q[1]][0] - P[q[0]][0]) * (P[q[2]][1] - P[q[0]][1]) - (P[q[2]][0] - P[q[0]][0]) * (P[q[1]][1] - P[q[0]][1]); Fs = [q for q in Fs if abs(ar(q)) > 1e-7]
        mesh([(x, s * f(x, z), z) for x, z in P], [q if (ar(q) > 0) == (s < 0) else q[::-1] for q in Fs], 'metal', t, M)
    side(1, [prof]); side(-1, [prof, hole])
    line = [(-2.66, .34), (-2.7, .8), (-2.68, 1.6), (-2.64, 2.18), (-2.5, 2.28), (-1, 2.29), (1.0, 2.24), (1.22, 2.14), (1.92, 1.14), (2.42, 1.02), (2.64, .82), (2.66, .6), (2.62, .36)]; over(line, f, 'metal', t, M, .03, 6, .04)
    # inside: floor, far wall, roof, back, seats, grab rails
    mb(M, (-.6, 0, .39), (3.7, 1.86, .06), 'metal', (.3, .3, .31)); mb(M, (-.6, .90, 1.2), (3.7, .02, 1.6), 'metal', (.55, .56, .58)); mb(M, (-2.3, 0, 1.2), (.03, 1.7, 1.6), 'metal', (.5, .5, .52)); mb(M, (.98, 0, .95), (.05, 1.8, 1.1), 'metal', (.35, .35, .36)); mb(M, (-.6, 0, 2.16), (3.6, 1.6, .03), 'metal', (.6, .6, .6))
    for x in (-1.7, -.95): mb(M, (x, .4, .68), (.46, .85, .14), 'cloth', (.34, .40, .52), .03); mb(M, (x - .24, .4, 1.05), (.1, .85, .72), 'cloth', (.34, .40, .52), .03, ry=-.12)
    paint(1.2, .9, .2); run([M @ V((.68, -.88, .45)), M @ V((.68, -.88, 1.9))], .018, 'metal', 6); paint()
    g = lambda s, x0, x1, z0, z1, cut=0: [mesh([(x, s * (f(x, z) + .012), z) for x, z in ((x0 , a), (x1 - cut * (a - z0), a), (x1 - cut * (c - z0), c), (x0, c))], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'glassdark', (.84,.97,1.12), M, False) for a, c in ((z0, 1.6), (1.6, z1))]
    for s in (-1, 1): g(s, -2.4, -1.75 if s < 0 else -1.4, 1.28, 1.92); g(s, .78, 1.72, 1.24, 1.92, .68)
    g(1, -1.2, -.2, 1.28, 1.92); g(1, -.05, .66, 1.28, 1.92)
    over([(1.29, 2.07), (1.90, 1.20)], lambda x, z: f(x, z) - .11, 'glassdark', (.84,.97,1.12), M, .03, 6, .04); [mb(M, (1.90 - .0, s * .3, 1.24), (.05, .55, .015), 'metal', (.1, .1, .1), rz=.1) for s in (-1, 1)]
    D = -1.16; mb(M, (D, -1.03, 1.2), (1.2, .05, 1.56), 'metal', t, .015); mb(M, (D, -1.058, 1.6), (.95, .008, .6), 'glassdark', (.84,.97,1.12)); mb(M, (-1.1, -1.03, .40), (2.2, .03, .03), 'metal', (.3, .3, .3)); mb(M, (D + .5, -1.065, 1.05), (.05, .03, .2), 'metal', (.2, .2, .2))
    for x in (-1.62, 1.72):
        for s in (-1, 1): tyre(M @ T_((x, s * .95, .35)) @ RX(-s * pi / 2) @ RZ(R.random()), .35, .22, (.6, .6, .62))
    mb(M, (0, 0, .36), (2.4, 1.6, .14), 'metal', (.13, .13, .13)); mb(M, (-1.62, 0, .5), (1.0, 1.2, .3), 'metal', (.1, .1, .1)); mb(M, (1.72, 0, .5), (1.0, 1.2, .3), 'metal', (.1, .1, .1))
    mb(M, (2.66, 0, .46), (.16, 1.8, .2), 'metal', (.2, .2, .21), .04); mb(M, (-2.72, 0, .44), (.14, 1.84, .16), 'metal', (.2, .2, .21), .03); mb(M, (2.66, 0, .72), (.03, 1.0, .14), 'metal', (.14, .14, .14))
    for i in range(5):
        mb(M,(2.68,0,.664+i*.029),(.015,.96,.009),'steel',(.78,.74,.69))
    for s in (-1,1):
        for i in range(3):
            mb(M,(2.655,s*(.57+i*.095),.74),(.018,.074,.131),'gloss',(.98,.91,.72))
        mb(M,(0,s*.992,.82),(4.92,.026,.063),'rust',(.42,.37,.33))
    for s in (-1, 1): mb(M, (2.62, s * .68, .74), (.06, .30, .17), 'steel', (1.25, 1.25, 1.2), .015); mb(M, (-2.70, s * .84, 1.05), (.08, .13, .36), 'metal', (1.0, .12, .1), .01); mb(M, (1.62, s * 1.10, 1.30), (.08, .2, .3), 'metal', (.18, .18, .18), .02); mb(M, (-2.725, s * .42, 1.6), (.02, .68, .62), 'glassdark', (.84,.97,1.12))
    mb(M, (-2.725, 0, 1.2), (.012, .015, 1.8), 'metal', (.1, .1, .1)); sign('basement', M @ T_((-1.0, f(-1, 1.0) + .008, 1.02)) @ RZ(pi) @ RX(pi / 2), 1.75, .31, (104, 32, 56, 10)); sign('basement', M @ T_((-2.755, -.45, .84)) @ RZ(-pi / 2) @ RX(pi / 2), .34, .12, (80, 83, 24, 7))
    mb(M, (.03, -1.56, .22), (.86, 1.25, .035), 'metal', (.62, .63, .64), .005, rx=.33); [mb(M, (.03 + s * .43, -1.56, .25), (.03, 1.25, .06), 'metal', YELLOW, rx=.33) for s in (-1, 1)]
def shroud(M):
    """A car asleep under a dust sheet."""
    n = 64; sd = 7.3; Vs = []; rows = [(1.0, .05, 1.02), (1.0, .28, 1.0), (1.0, .52, .99), (1.0, .72, .975), (1.0, .86, .93), (.89, None, 1), (.79, None, 1), (.68, None, 1), (.54, None, 1), (.36, None, 1), (.18, None, 1)]
    st = lambda a, c, x: (lambda q: q * q * (3 - 2 * q))(max(0, min(1, (x - a) / (c - a))))
    def top(x, y): roof = .50 * st(1.12, .38, x) * st(-1.62, -1.0, x) * (1 - st(.52, .80, abs(y))); return .89 + .06 * st(2.2, 1.2, x) + roof - .10 * st(1.7, 2.3, abs(x)) - .05 * st(.6, .9, abs(y))
    for s, z, k in rows:
        for i in range(n):
            a = i * 2 * pi / n; c, e = math.cos(a), math.sin(a); q = (abs(c) ** 5 + abs(e) ** 5) ** (-1 / 5); x, y = 2.30 * q * c * s * k, .90 * q * e * s * k
            if z is not None: w = (1 - (z / .9)) * .055 * math.sin(i * 2.7 + 1.5 * noise.noise((c * 3, e * 3, sd))) + .03 * noise.noise((x * 1.4, y * 1.4, z * 2)); x += c * w; y += e * w; h = z * (1 if z > .1 else R.uniform(.4, 1.8)) if z < .8 else min(z, top(x * .96, y * .96))
            else: h = top(x, y) + .014 * noise.noise((x * 3.5, y * 3.5, sd))
            Vs.append((x, y, h))
    Vs.append((0, 0, top(0, 0))); k = len(rows); mesh(Vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k - 1) for i in range(n)] + [((k - 1) * n + i, (k - 1) * n + (i + 1) % n, k * n) for i in range(n)], 'cloth', (1.15, 1.10, 1.0), M, True, [(i * 6.2 / n / .3, [0, .23, .47, .67, .82, 1.0, 1.2, 1.35, 1.5, 1.75, 2.0][j] / .3) for j in range(k) for i in range(n)] + [(5, 3.6)])
    for x in (-1.33, 1.35):
        for s in (-1, 1): tyre(M @ T_((x, s * .84, .31)) @ RX(-s * pi / 2))
def wheelchair(M):
    for s in (-1, 1):
        Q = M @ T_((0, s * .29, .30)) @ RX(pi / 2); ring(Q, .29, .014, 'leather', (.6, .6, .6), 32, 5); ring(Q @ T_((0, 0, -s * .03)), .25, .008, 'steel', (1, 1, 1), 32, 4); lathe(Q, [(.03, -.03), (.03, .03), (0, .03)], 'steel', (1, 1, 1), 8); [mb(Q @ RZ(i * pi / 4), (0, 0, 0), (.56, .005, .005), 'steel', (1, 1, 1)) for i in range(3)]
        paint(.8, .8, .82); run([M @ V(p) for p in ((-.30, s * .24, .92), (-.22, s * .24, .86), (-.20, s * .24, .48), (.22, s * .24, .48), (.30, s * .22, .16), (.42, s * .2, .10))], .012, 'steel', 6); run([M @ V(p) for p in ((-.20, s * .24, .70), (.14, s * .24, .70), (.16, s * .24, .48))], .012, 'steel', 6); paint(); mb(M, (-.02, s * .24, .72), (.28, .05, .03), 'leather', (.8, .8, .8), .01); mb(M, (.42, s * .12, .09), (.13, .14, .015), 'metal', (.3, .3, .3)); ring(M @ T_((.26, s * .22, .08)) @ RX(pi / 2), .07, .015, 'leather', (.6, .6, .6), 10, 5)
    mb(M, (.02, 0, .47), (.42, .44, .04), 'leather', (1.5, 1.6, 2.0), .012); mb(M, (-.21, 0, .70), (.03, .44, .40), 'leather', (1.5, 1.6, 2.0), .01)

# ---------- the garage ----------
def stripe(x, y, h, sx, sy, sz, n, ax='z', hot=YELLOW):
    """Yellow paint with black bands wound round a guard."""
    b(x, y, h, sx, sy, sz, 'metal', hot, bev=.012)
    for i in range(n): b(x, y, h - sz / 2 + sz * (i + .5) / n, sx + .006, sy + .006, sz / n * .45, 'metal', (.13, .13, .13))
def garage():
    zone('z3'); F[0] = LOW; z = LOW; S, N, E = WALLS['s1'], WALLS['n1'], None
    # structure: columns, beams, ribs of the precast deck
    COLS = ((9.4, 2.7), (14.85, 2.7), (9.4, -2.9), (14.85, -2.9))
    for i, (x, y) in enumerate(COLS):
        b(x, y, 1.8, .46, .46, 3.6, 'concrete', (.94, .94, .92), bev=.03); col((x, y, z + 1.8), (.5, .5, 3.6)); stripe(x, y, .62, .50, .50, 1.1, 5); b(x, y, 1.75, .475, .475, .5, 'metal', (.30, .40, .50))
        for k in range(4): a = k * pi / 2; sign('basement', facing((x + math.sin(a) * .246, y - math.cos(a) * .246, z + 1.75), a), .36, .36, (i * 16, 74, 16, 16))
    for y in (2.7, -2.9): b((2.1 + (21.7 if y > 0 else 19.4)) / 2, y, 3.41, (21.7 if y > 0 else 19.4) - 2.1, .42, .38, 'concrete', (.84, .84, .83), bev=.025)
    for i in range(10):
        x = 3.0 + i * 1.86; b(x, 0 if x < 19.4 else 3.1, 3.5, .15, 16.4 if x < 19.4 else 10.2, .22, 'concrete', (.78, .78, .77))
    # painted lower walls: grey-green to shoulder height with a yellow line, as every such garage has
    for y, x0, x1 in ((8.19, 2.12, 21.7), (-8.19, 2.12, 10.0), (-8.19, 14.0, 21.7)): paint(.66, .76, .70); box(((x0 + x1) / 2, y, z + .62), (x1 - x0, .03, 1.24), 'concrete' if y > 0 else 'block', bev=0, snow=0); b((x0 + x1) / 2, y, 1.27, x1 - x0, .034, .07, 'metal', YELLOW)
    for x, s, y0, y1 in ((21.69, -1, -8.2, 8.2), (2.13, 1, -8.2, -4.4), (2.13, 1, -1.6, 4.1)): paint(.66, .76, .70); box((x, (y0 + y1) / 2, z + .62), (.03, y1 - y0, 1.24), 'block', bev=0, snow=0); b(x, (y0 + y1) / 2, 1.27, .034, y1 - y0, .07, 'metal', YELLOW)
    # bays, painted long ago
    for x in (4.0, 6.7, 9.4, 12.1, 14.8, 17.9):
        y = 8.1
        while y > 3.2: L = R.uniform(.5, 1.5); L = min(L, y - 3.1); b(x, y - L / 2, .012, .1, L, .006, 'metal', (1.05, .95, .55)); y -= L + R.choice((.02, .02, .10, .24))
    for i, x in enumerate((5.35, 8.05, 10.75, 13.45, 19.5)): sign('basement', facing((x, 8.17, z + 1.7), 0), .34, .34, (i * 16, 74, 16, 16)); b(x, 7.75, .07, 1.7, .16, .12, 'concrete', (1.0, .98, .9), bev=.03)
    for i in range(9): b(10.6 + i * .38, -4.4, .003, .2, 1.7, .006, 'metal', (1.05, .95, .55), rz=.6)                 # keep clear, before the door
    # the cars
    sedan(T_((10.75, 5.5, z)) @ RZ(-pi / 2 - .03), (.30, .44, .46)); solid(9.88, 3.2, 11.62, 7.8, 0, 1.5); shroud(T_((5.35, 5.45, z)) @ RZ(pi / 2 + .02)); solid(4.4, 3.15, 6.3, 7.75, 0, 1.45)
    van(T_((16.15, -3.15, z)) @ RZ(-pi / 2 - .10)); col((16.15, -3.15, z + 1.15), (5.4, 2.1, 2.3), -pi / 2 - .10); wheelchair(T_((14.0, -4.55, z)) @ RZ(-.9)); col((14.0, -4.55, z + .45), (.6, .6, .9), k='bars')
    # trolley with a battery charger by the open hood
    b(12.0, 3.2, .42, .5, .38, .03, 'metal', (.65, .16, .12), bev=.01); b(12.0, 3.2, .78, .5, .38, .03, 'metal', (.65, .16, .12), bev=.01); [b(12.0 + sx * .23, 3.2 + sy * .17, .42, .03, .03, .78, 'metal', (.3, .3, .3)) for sx in (-1, 1) for sy in (-1, 1)]; b(12.0, 3.2, .93, .34, .24, .26, 'metal', (.75, .62, .15), bev=.02); quad(facing((12.0, 3.078, z + .95), 0), .2, .14, 'glassdark'); solid(11.72, 3.0, 12.28, 3.4, 0, 1.05)
    for j,color in enumerate(((.42,.11,.07),(.12,.12,.13))):
        paint(*color)
        run([(11.85+.06*j-.65*t,3.25+.4*t+.08*j, z+1.05-.26*t-.18*math.sin(t*pi)) for t in (i/16 for i in range(17))],.011,'leather',6)
        paint()
    # the caretaker's bench on the west wall, between the boiler room door and the stair block
    x = 2.12; y0, y1 = -.95, 2.75; ym = (y0 + y1) / 2; b(x + .36, ym, .86, .74, y1 - y0, .08, 'wood', (.9, .85, .8), bev=.012); b(x + .36, ym, .28, .66, y1 - y0 - .3, .03, 'wood', (.7, .68, .66)); solid(x, y0, x + .75, y1, 0, .95)
    for y in (y0 + .1, ym - .5, y1 - .1): b(x + .66, y, .42, .08, .08, .84, 'wood', (.7, .66, .62)); b(x + .08, y, .42, .08, .08, .84, 'wood', (.7, .66, .62))
    for i in range(4): b(x + .38, y1 - .55, .74 - i * .175, .66, .8, .165, 'metal', (.62, .14, .11), bev=.01); b(x + .725, y1 - .55, .78 - i * .175, .02, .5, .02, 'steel')
    b(x + .02, ym, 1.62, .03, y1 - y0, 1.2, 'wood', (1.25, 1.15, 1.0)); b(x + .035, ym, 2.24, .05, y1 - y0 + .06, .05, 'wood', (.6, .56, .5))
    wall = lambda y, h, ang, parts: [mb(T_((x + .05, y, z + h)) @ RX(ang), (0, q[0], q[1]), (q[4] if len(q) > 4 else .015, q[2], q[3]), q[5] if len(q) > 5 else 'steel', q[6] if len(q) > 6 else (1, 1, 1)) for q in parts]
    for i in range(6): L = .16 + .035 * i; wall(-.7 + i * .115, 1.95 - L / 2, .02, ((0, 0, .02 + i * .002, L), (0, L / 2, .045 + i * .003, .05), (0, -L / 2, .04 + i * .003, .04)))                       # spanners by size
    for i in range(3): wall(.25 + i * .22, 1.80, .0, ((0, 0, .028, .32, .028, 'wood', (.9, .8, .7)), (.02, .18, .13, .04, .035, 'steel', (.6, .6, .62))))
    wall(1.1, 1.9, .5, ((0, 0, .5, .11, .006), (.31, 0, .14, .13, .025, 'wood', (.8, .5, .4)))); wall(1.15, 1.55, .35, ((0, 0, .5, .09, .006), (.31, 0, .13, .12, .025, 'wood', (.8, .5, .4))))
    for i in range(5): wall(1.75 + i * .1, 1.92, 0, ((0, 0, .008, .14), (0, .11, .028, .09, .026, 'metal', ((.8, .2, .12), (.2, .2, .2))[i % 2])))
    for i in range(3): ring(T_((x + .07, 1.95 + i * .26, z + 1.42)) @ RY(pi / 2), .10, .022, 'metal', ((.8, .45, .1), (.12, .12, .12), (.5, .5, .48))[i], 14, 6)
    sign('basement', facing((x + .042, 2.45, z + 1.92), pi / 2), .36, .47, (0, 90, 40, 52)); M = T_((x + .6, -.55, z + .9)); mb(M, (0, 0, .06), (.2, .18, .12), 'metal', (.30, .36, .42), .02); mb(M, (.05, 0, .16), (.24, .13, .1), 'metal', (.30, .36, .42), .02); mb(M, (.20, 0, .18), (.05, .17, .1), 'steel', (.8, .8, .8), .01); mb(M, (.28, 0, .15), (.02, .02, .02)); paint(); cyl(M @ V((.31, -.12, .13)), .01, .01, .24, 'steel', 6, M=M @ T_((.27, .12, .13)) @ RX(pi / 2))
    b(x + .3, .3, .99, .24, .46, .18, 'metal', (.55, .12, .1), bev=.02); b(x + .3, .3, 1.10, .03, .2, .03, 'metal', (.2, .2, .2)); [lathe(T_((x + .18 + .05 * (i % 2), 1.0 + i * .13, z + .9)), [(.045, 0), (.045, .13), (0, .13)], 'metal', c, 10) for i, c in enumerate(((.7, .65, .5), (.3, .4, .5), (.65, .3, .15)))]
    b(x + .42, .82, .905, .34, .26, .012, 'cloth', (.9, .85, .8), rz=.3); b(x + .44, .84, .915, .14, .12, .012, 'cloth', (.5, .1, .08), rz=.7); b(x + .3, 2.05, .925, .26, .36, .05, 'metal', (1.1, 1.1, 1.08), bev=.015); b(x + .3, 2.05, .953, .05, .16, .004, 'metal', (.8, .1, .08)); b(x + .3, 2.05, .953, .16, .05, .0045, 'metal', (.8, .1, .08))
    # the vice lamp: one warm pool of light over the bench
    b(x + .42, ym, 2.62, .30, 1.0, .06, 'metal', (.30, .40, .34), bev=.02); b(x + .42, ym, 2.585, .12, .92, .02, 'glow', (1., .84, .58)); light((x + .5, ym, z + 2.42), (1., .74, .44), 1.9, r=.2); [b(x + .42, ym + s * .4, 2.9, .01, .01, .52, 'metal', (.4, .4, .4)) for s in (-1, 1)]
    paint(.42, .44, .46); lathe(T_((3.0, -1.45, z)), [(.22, 0), (.24, .3), (.25, .62), (.2, .62)], 'metal', (.32, .34, .36), 12); paint(); M = T_((3.35, 1.1, z)); lathe(M, [(.16, .60), (.17, .64), (0, .65)], 'leather', (1, .9, .8), 12); lathe(M, [(.03, 0), (.03, .6)], 'steel', (1, 1, 1), 6); ring(M @ T_((0, 0, .2)), .17, .012, 'steel', (1, 1, 1), 12, 4); [mb(M @ RZ(i * pi / 2), (.13, 0, .1), (.02, .02, .24), 'steel', (1, 1, 1), ry=-.5) for i in range(4)]
    # south-west corner: snow blower, shovels, ice melt
    M = T_((8.75, -7.35, z)) @ RZ(-.25); O = (.85, .30, .08); K = (.16, .16, .17)
    mb(M, (.45, 0, .27), (.10, .74, .5), 'metal', O, .01); mb(M, (.62, 0, .5), (.38, .74, .04), 'metal', O, .01, ry=.12); [mb(M, (.62, s * .37, .27), (.42, .02, .5), 'metal', O) for s in (-1, 1)]; mb(M, (.62, 0, .03), (.4, .74, .02), 'metal', K)
    for i in range(7): mb(M @ T_((.62, -.31 + i * .1, .25)) @ RX(0) @ RY(i * .9), (0, 0, 0), (.36, .03, .09), 'metal', (.5, .2, .1), rz=.35)
    lathe(M @ T_((.42, 0, .5)), [(.10, 0), (.09, .32), (.11, .34)], 'metal', O, 10); mb(M, (.50, 0, .93), (.16, .2, .26), 'metal', O, .01, ry=.6); mb(M, (0, 0, .48), (.5, .42, .32), 'metal', K, .04); lathe(M @ T_((-.02, 0, .64)), [(.16, 0), (.15, .08), (0, .1)], 'metal', (.3, .3, .3), 12); mb(M, (-.02, .26, .6), (.2, .1, .14), 'metal', (.45, .45, .46), .02)
    for s in (-1, 1): tyre(M @ T_((-.08, s * .36, .22)) @ RX(-s * pi / 2), .22, .14, O); paint(*K); run([M @ V((-.2, s * .2, .45)), M @ V((-.75, s * .25, .95)), M @ V((-1.0, s * .25, .98))], .016, 'metal', 6); paint()
    mb(M, (-.72, 0, .95), (.12, .5, .08), 'metal', K, .015); solid(7.75, -7.95, 9.5, -6.95, 0, 1.0)
    for i, (dx, dy, h, r) in enumerate(((0, 0, 0, .05), (.04, .02, .15, -.06), (-.03, 0, .30, .1), (.75, -.05, 0, .12), (.72, 0, .15, -.05))):
        q = T_((3.1 + dx, -7.8 + dy, z + h + .075)) @ RZ(r); mb(q, (0, 0, 0), (.62, .42, .14), 'metal', (1.05, 1.08, 1.1), .045); (i in (2, 4)) and sign('basement', q @ T_((0, 0, .0715)) @ RZ(pi / 2), .3, .44, (136, 76, 24, 32))
    solid(2.7, -8.1, 4.2, -7.55, 0, .5)
    for i, y in enumerate((-5.6, -5.15, -4.75)): paint(.9, .8, .7); run([(2.42, y, z + .5), (2.24, y, z + 1.65)], .017, 'wood', 6); paint(); M = T_((2.46, y, z + .30)) @ RY(.16); mb(M, (0, 0, 0), (.03, .36 if i != 1 else .26, .40), 'metal', ((.55, .57, .6), (.2, .26, .34), (.6, .25, .1))[i], .01); mb(T_((2.2, y, z + 1.68)), (0, 0, 0), (.03, .12, .03), 'metal', K)
    b(2.2, -5.2, 1.5, .06, 1.4, .06, 'wood', (.6, .56, .5)); solid(2.1, -5.9, 2.6, -4.6, 0, 1.6, 'bars')
    # north-east: a wire cage with what the residents store
    def mesh_(a, c, h=2.3):
        a, c = V((*a, 0)), V((*c, 0)); d = c - a; L = d.length; M = T_((a.x, a.y, z)) @ RZ(math.atan2(d.y, d.x)); t = (.6, .62, .62); k = max(1, round(L / 1.25))
        for i in range(k + 1): mb(M, (L * i / k, 0, h / 2), (.045, .045, h), 'metal', t)
        for q in (.06, h * .5, h): mb(M, (L / 2, 0, q), (L, .035, .035), 'metal', t)
        for i in range(int(L / .15)): mb(M, (.05 + i * .15, 0, h / 2), (.006, .006, h), 'metal', t)
        for i in range(int(h / .23)): mb(M, (L / 2, 0, .1 + i * .23), (L, .006, .006), 'metal', t)
    mesh_((18.15, 6.35), (21.68, 6.35)); mesh_((18.15, 8.18), (18.15, 6.35)); solid(18.1, 6.3, 21.7, 8.2, 0, 2.35)
    for px, py, h, sx, sy, sz, m, t in ((18.7, 7.7, .25, .6, .5, .5, 'wood', (1.3, 1.15, .9)), (18.72, 7.68, .69, .5, .45, .36, 'wood', (1.25, 1.1, .9)), (19.5, 7.75, .32, .75, .3, .62, 'leather', (1.5, 1.1, .8)), (20.3, 7.6, .4, .7, .7, .8, 'wood', (.8, .7, .6)), (20.3, 7.6, 1.0, .5, .4, .38, 'wood', (1.3, 1.15, .9)), (21.2, 7.4, .9, .7, .5, 1.8, 'wood', (.6, .5, .42)), (19.4, 6.9, .14, .5, .36, .26, 'leather', (.8, 1.0, 1.3))): b(px, py, h, sx, sy, sz, m, t, bev=.015, rz=R.uniform(-.12, .12))
    paint(.85, .85, .87); [run([(18.6 + s * .24, 6.75, z), (18.6 + s * .24, 6.82, z + .85), (18.6 + s * .24, 7.2, z + .82), (18.6 + s * .24, 7.25, z)], .013, 'steel', 6) for s in (-1, 1)]; run([(18.36, 6.82, z + .6), (18.84, 6.82, z + .6)], .013, 'steel', 6); paint()
    # luggage left by the shuttle, and one walker on its side
    for px, py, sx, sy, sz, t, r in ((13.9, -2.35, .46, .22, .62, (1.6, .8, .7), .3), (14.35, -2.1, .38, .2, .5, (.7, .9, 1.2), -.3)): b(px, py, sz / 2 + .02, sx, sy, sz, 'leather', t, bev=.03, rz=r); b(px, py, sz + .09, .16, .02, .02, 'metal', (.2, .2, .2), rz=r); [b(px + s * .08 * math.cos(r), py + s * .08 * math.sin(r), sz + .05, .015, .015, .08, 'metal', (.2, .2, .2)) for s in (-1, 1)]
    col((14.1, -2.2, z + .3), (.9, .5, .6), k='bars'); b(13.25, -6.6, .06, .5, .34, .12, 'leather', (.9, .7, .6), bev=.02, rz=.8); b(12.7, -6.2, .012, .7, .42, .02, 'cloth', (.55, .3, .28), rz=.4); b(12.95, -6.05, .02, .4, .3, .03, 'cloth', (.8, .8, .75), rz=1.1)
    M = T_((13.0, .2, z + .02)) @ RZ(.7) @ RX(pi / 2 - .1); paint(.85, .85, .87); [run([M @ V((s * .26, 0, 0)), M @ V((s * .26, .84, .06)), M @ V((s * .26, .84, .4)), M @ V((s * .28, 0, .46))], .013, 'steel', 6) for s in (-1, 1)]; [run([M @ V((-.26, h, .05)), M @ V((.26, h, .05))], .012, 'steel', 6) for h in (.6, .4)]; paint()
    # the door: housing of the roll, tracks, motor, its sign, and the winter that came in under it
    b(12, -8.02, 3.28, 4.2, .36, .5, 'metal', (.5, .52, .54), bev=.03); b(14.35, -8.0, 3.2, .4, .34, .36, 'metal', (.75, .60, .18), bev=.02); [b(12 + s * 1.98, -8.12, 1.5, .1, .16, 3.0, 'metal', (.42, .44, .46)) for s in (-1, 1)]; sign('basement', facing((12, -7.835, z + 3.28), pi), 1.6, .34, (104, 20, 56, 12)); [stripe(12 + s * 2.32, -7.85, .55, .2, .2, 1.1, 4) or solid(12 + s * 2.32 - .1, -7.95, 12 + s * 2.32 + .1, -7.75, 0, 1.1) for s in (-1, 1)]
    b(14.6, -8.12, 1.4, .2, .12, .34, 'metal', (.7, .56, .16), bev=.01); [b(14.6, -8.05, 1.3 + i * .1, .06, .03, .06, 'metal', c) for i, c in enumerate(((.7, .1, .08), (.2, .2, .2), (.15, .5, .2)))]; paint(.3, .3, .3); run([(14.6, -8.12, z + 1.57), (14.6, -8.12, z + 3.05)], .015, 'metal', 6); paint()
    for px, py, sx, sy, h in ((11.0, -7.85, 1.5, .5, .10), (13.0, -7.75, 1.3, .7, .12), (12.0, -7.6, .8, .5, .06), (10.35, -7.2, .5, .7, .07), (13.55, -6.95, .5, .8, .07), (11.95, -6.3, .35, .9, .05)): blot(px,py,.005,sx*.67,sy*.67,'concrete',(.72,.72,.7),rough=.42); blot(px,py,.009,sx*.5,sy*.41,'water',(.41,.43,.45),rough=.37)
    for q in ((8.05, 5.0, .55, .7), (8.2, 6.9, .3, .25), (10.8, 3.0, .32, .4), (13.5, 5.6, .5, .45), (16.8, -.3, .4, .5)): blot(q[0], q[1], .004, q[2], q[3], 'floor', (.62, .60, .58), rough=.45)
    # floor drain
    b(11.95, -.1, .004, .5, .5, .01, 'metal', (.1, .1, .1)); [b(11.95, -.31 + i * .07, .012, .46, .022, .012, 'rust') for i in range(7)]; [b(11.95 + sx * .25, -.1 + sy * .25, .012, .03 if sx else .53, .03 if sy else .53, .014, 'rust') for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    # overhead: sprinkler main with branches and heads, conduit, a drain pipe, a hanging lamp
    red = (.39,.20,.15); H = 3.12; paint(*red); run([(2.15, .35, z + H), (21.68, .35, z + H)], .055, 'rust', 8); run([(21.55, .35, z + H), (21.55, .35, z)], .055, 'metal', 8)
    for x in (5.4, 10.75, 16.4): pipe([(x, -6.4 if x < 16 else -6.4, z + H + .07), (x, 6.8, z + H + .07)], .028, 'metal', 6)
    paint()
    for x in (5.4, 10.75, 16.4):
        for y in (-5.6, -1.4, 1.7, 5.3): b(x, y, H - .01, .02, .02, .13, 'metal', red); lathe(T_((x, y, z + H - .1)), [(.035, 0), (.035, .008), (0, .01)], 'steel', BRASS, 8, False)
    wheel((21.36, .35, z + 1.2), (-1, 0, 0), .13, (.75, .14, .1)); lathe(aim((21.55, .35, z + 1.2), (-1, 0, 0)), [(.09, -.09), (.1, .08), (.04, .1)], 'metal', red, 10); gauge((21.44, .35, z + 1.75), -pi / 2, .07, (48, 26, 24, 24), (.8, .8, .82))
    paint(.62, .64, .64); run([(2.6, 7.9, z + 3.25), (2.6, 7.2, z + 3.25), (21.6, 7.2, z + 3.05)], .08, 'metal', 8); paint(); [b(x, 7.2, 3.3, .02, .02, .4, 'metal', DARK) for x in (6, 12, 18)]
    paint(.7, .72, .74); [run([(x, 8.13, z + 3.4), (x, 8.13, z + 1.55)], .014, 'metal', 5) for x in (9.4, 14.8)]; paint(); [b(x, 8.12, 1.45, .13, .07, .2, 'metal', (.55, .57, .6), bev=.008) for x in (9.4, 14.8)]
    # fire point by the stairs and the dead telephone
    b(19.38, -3.0, 1.35, .12, .5, .7, 'metal', red, bev=.012); b(19.315, -3.0, 1.35, .01, .4, .58, 'glassdark', (1.2, 1.2, 1.2))
    # light: cool tubes over the lane, one hangs by a chain, one is dead; exit signs; red over the boiler door
    for p, rz, w in (((12.1, 0), 0, 2.4), ((6.7, -5.6), 0, 0), ((19.8, 4.4), pi / 2, 1.5), ((6.7, .0), 0, .8), ((17.4, 1.2), 0, 0), ((8.0, 5.4), pi / 2, 0), ((13.45, 5.4), pi / 2, 0), ((12.0, -5.7), 0, 0)):
        tube((*p, z + 3.33), 1.25, rz, SODIUM, w, bool(w))                                                   # two sodium-tinted tubes are all that is left
    # a work lamp put down on the floor beside the open hood, still burning: low, so everything throws a long shadow down the lane
    b(11.75, 2.55, .09, .26, .12, .18, 'metal', (.75, .58, .1), bev=.02); b(11.615, 2.55, .11, .012, .1, .13, 'glow', (1.0, .86, .6)); light((11.45, 2.55, z + .2), (1., .8, .52), 2.6, (-1, -.28, .04), .4, .08); halo((11.55, 2.55, z + .13), (1., .8, .52), .5)
    bulkhead((11.2, -8.17, z + 2.3), pi, True, (1., .14, .06), 1.2, .55)
    handprint(wallm(2.135, LOW + 1.3, -2.6, pi / 2, .3), 1.1, .5); trail([(9.0, -3.0), (6.0, -3.2), (3.6, -3.0), (2.4, -3.0)], .32, y=LOW + .014)
    M = facing((15.0, -7.98, z + 2.55), pi); b(15.0, -8.1, 2.55, .56, .14, .26, 'metal', (.5, .5, .5)); sign('basement', T_((15.0, -8.025, z + 2.55)) @ RZ(pi) @ RX(pi / 2), .52, .22, (104, 76, 32, 14), 1.5); light((15.0, -7.7, z + 2.5), (.3, 1., .45), .5)
    bulkhead((2.15, -3.0, z + 2.85), pi / 2, True, (1., .16, .08), 1.1, .5); bulkhead((21.68, -7.6, z + 2.4), -pi / 2, True, (1., .72, .42), 1.0, 0)
    sign('basement', facing((2.135, -4.75, z + 1.75), pi / 2), .62, .37, (60, 0, 44, 26)); light((12, -7.4, z + 1.2), (.35, .5, .8), .6)

# ---------- the old steam plant ----------
def boiler(yc, no, fire):
    """A riveted return-tube boiler in its brick bed: front to the west (x -14), smoke box and flue at the back. The barrel's middle is 1.6 over the floor."""
    z = LOW; x0, x1, r, H = -14.0, -8.6, 1.02, 1.62; L = x1 - x0; IRON = (.62, .56, .54); K = (.30, .30, .31); solid(x0 - .1, yc - 1.1, x1 + .3, yc + 1.1, 0, 2.7)
    for s in (-1, 1): b((x0 + x1) / 2, yc + s * .92, .62, L, .3, 1.24, 'brick', (.95, .9, .86)); b((x0 + x1) / 2, yc + s * .94, 1.27, L, .3, .1, 'concrete', (.8, .78, .74), bev=.02)
    b(x1 + .1, yc, .62, .3, 2.14, 1.24, 'brick', (.95, .9, .86)); A = T_((x0 + .05, yc, z + H)) @ RY(pi / 2)
    lathe(A, [(r, 0), (r, L * .33), (r + .014, L * .33), (r + .014, L * .66), (r, L * .66), (r, L), (r * .8, L + .16), (0, L + .24)], 'rust', IRON, 48)
    seams = [.10, L * .33 - .05, L * .33 + .07, L * .66 - .07, L * .66 + .05, L - .10]; Vs, Fs = [], []
    def rivet(p, n, s=.021):
        p, n = V(p), V(n).normalized(); u = n.orthogonal().normalized(); w = n.cross(u); k = len(Vs); Vs.extend([p + u * s, p + w * s, p - u * s, p - w * s, p + n * s * .9]); Fs.extend([(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)])
    for i, sx in enumerate(seams):
        q = r + (.014 if i in (2, 3) else 0)
        for j in range(15): a = -.05 + (pi + .1) * j / 14; rivet((x0 + .05 + sx, yc + math.cos(a) * q, z + H + math.sin(a) * q), (0, math.cos(a), math.sin(a)))
    for j in range(16): x = x0 + .3 + j * (L - .6) / 15; [rivet((x, yc + math.cos(a) * r, z + H + math.sin(a) * r), (0, math.cos(a), math.sin(a))) for a in ((.62 if x < x0 + L / 2 else 2.4),)]
    # the cast front
    top = [(math.cos(a) * 1.12, H + math.sin(a) * 1.12) for a in [pi * i / 32 for i in range(33)]]; paint(*K); plate([[(-1.12, 0), (1.12, 0)] + top], .12, 'metal', facing((x0 - .02, yc, z), -pi / 2), .015, 0); paint()
    for j in range(22): a = pi * j / 21; rivet((x0 - .082, yc + math.cos(a) * 1.05, z + H + math.sin(a) * 1.05), (-1, 0, 0), .024)
    for j in range(7): [rivet((x0 - .082, yc + s * 1.05, z + .15 + j * .21), (-1, 0, 0), .024) for s in (-1, 1)]
    M = facing((x0 - .08, yc, z), -pi / 2)                                              # x to the south, y up, z to the west (out of the front)
    lathe(M @ T_((0, H + .40, 0)), [(.56, 0), (.56, .05), (.52, .07), (.2, .10), (0, .11)], 'metal', (.36, .36, .37), 40); ring(M @ T_((0, H + .40, .05)), .54, .022, 'metal', (.42, .42, .43), 40, 6)
    for k in range(10): a = k * pi / 5 + .3; mb(M @ T_((math.cos(a) * .56, H + .40 + math.sin(a) * .56, .06)) @ RZ(a), (0, 0, 0), (.09, .04, .05), 'steel', (.7, .7, .7))
    for s in (-1, 1): mb(M, (.0, H + .40 + s * .22, .095), (1.12, .07, .03), 'metal', K, .006)
    wheel(M @ V((0, H + .40, .22)), (-1, 0, 0), .13, (.62, .60, .56))
    for s in (-1, 1):                                                                 # fire doors over ash doors, one stands ajar on a fire that still burns
        hot = fire and s < 0; cx = s * .46; mb(M, (cx, .92, .015), (.70, .56, .05), 'metal', (.36, .36, .37), .008)
        if hot: mb(M, (cx, .92, .043), (.54, .40, .006), 'glow', (.62, .20, .05)); D = M @ T_((cx - .27, .92, .06)) @ RY(-1.0); c2 = .27; [mb(M, (cx - .2 + i * .1, .80, .05), (.02, .16, .01), 'metal', (.1, .06, .04)) for i in range(5)]
        else: D = M @ T_((cx - .27, .92, .06)); c2 = .27
        mb(D, (c2, 0, 0), (.56, .42, .05), 'metal', (.31, .31, .32), .012); [mb(D, (c2, q * .13, .035), (.58, .05, .025), 'metal', K, .005) for q in (-1, 1)]; mb(D, (c2 + .2, 0, .06), (.035, .2, .03), 'steel', (.8, .8, .8), .008); [mb(D, (c2 + (i - 2) * .07, 0, .03), (.02, .1, .01), 'metal', (.12, .12, .12)) for i in range(5)]
        mb(M, (cx, .36, .015), (.66, .40, .05), 'metal', (.34, .34, .35), .008); mb(M, (cx, .36, .05), (.52, .28, .03), 'metal', K, .008); mb(M, (cx + .18, .36, .08), (.03, .14, .03), 'steel', (.8, .8, .8))
    if fire: p = M @ V((-.46, .90, .16)); light(p, (1., .38, .10), 1.5, r=.12); halo(M @ V((-.46, .92, .12)), (1., .42, .12), .7); light(M @ V((-.5, .5, .9)), (1., .40, .12), .6); blaze(M @ V((-.46, .74, .03)), .34, .30)
    sign('basement', M @ T_((0, 1.283, .012)), .60, .214, (80, 90 if no == 1 else 110, 56, 20))
    # water column with its glass, and the great gauge
    for h in (1.55, 2.0): paint(*BRASS); run([M @ V((.84, h, 0)), M @ V((.98, h, .16))], .022, 'steel', 6); paint()
    lathe(aim(M @ V((.98, 1.46, .16)), (0, 0, 1)), [(.0, 0), (.055, 0), (.055, .64), (0, .66)], 'metal', (.34, .34, .35), 10); mb(M, (.98, 1.77, .25), (.03, .42, .03), 'glassdark', (2.2, 2.4, 2.6)); [mb(M, (.98, h, .24), (.055, .05, .07), 'steel', BRASS, .006) for h in (1.55, 1.99)]
    paint(*BRASS); run([M @ V((-.84, 2.1, 0)), M @ V((-.84, 2.1, .14)), M @ V((-.84, 2.32, .14))], .02, 'steel', 6); paint(); gauge(M @ V((-.84, 2.52, .17)), -pi / 2, .21, (0, 26, 48, 48))
    # buckstays, and the dome with its safety valve and the riser to the header
    for x in (x0 + .8, x0 + 2.2, x0 + 3.6, x1 - .4): [b(x, yc + s * 1.09, .7, .09, .07, 1.4, 'metal', K, bev=.008) for s in (-1, 1)]
    lathe(T_((x0 + 2.0, yc, z + H + r - .08)), [(.36, 0), (.36, .26), (.30, .36), (0, .42)], 'rust', IRON, 16); flange((x0 + 2.0, yc, z + H + r + .10), (0, 0, 1), .42, .05); lathe(T_((x0 + 1.1, yc, z + H + r - .03)), [(.07, 0), (.07, .18), (.10, .2), (.10, .36), (.05, .46), (0, .46)], 'steel', BRASS, 10)
    paint(); lagged([(x0 + 2.0, yc, z + 2.95), (x0 + 2.0, yc, z + 3.18), (-7.35, yc, z + 3.18)], .15); valve((-9.7, yc, z + 3.18), (1, 0, 0), (0, 1 if yc < 0 else -1, -.15), .13, .19)
    # breeching: the flue to the chimney
    b(x1 + .55, yc, 1.75, .55, 1.5, 1.0, 'rust', (.55, .5, .5), bev=.02); lathe(T_((x1 + .55, yc, z + 2.2)), [(.34, 0), (.34, .75)], 'rust', (.6, .55, .54), 16)
    mesh(Vs, Fs, 'metal', (.42, .38, .36), Matrix(), True)
def plant():
    zone('z4'); F[0] = LOW; z = LOW; boiler(1.75, 1, False); boiler(-2.15, 2, True)
    # soot-dark ceiling beams, painted walls
    for x in (-18.4, -15.0, -11.4, -7.35, -3.2): b(x, 0 if x < -4 else -2.0, 3.42, .34, 16.4 if x < -4 else 12.2, .36, 'concrete', (.68, .64, .6), bev=.02)
    paint(.46, .52, .44); [box(c, s, 'block', bev=0, snow=0) for c, s in (((-9.9, -8.19, z + .7), (23.6, .03, 1.4)), ((-21.69, 3.2, z + .7), (.03, 10.0, 1.4)), ((1.87, -6.25, z + .7), (.03, 3.8, 1.4)), ((1.87, 1.2, z + .7), (.03, 5.8, 1.4)))]; box((-12.4, 8.19, z + .7), (18.6, .03, 1.4), 'concrete', bev=0, snow=0); paint()
    [b(*c, 1.42, *s, .05, 'metal', (.24, .26, .24)) for c, s in (((-9.9, -8.19), (23.6, .034)), ((-21.69, 3.2), (.034, 10.0)), ((1.87, -6.25), (.034, 3.8)), ((1.87, 1.2), (.034, 5.8)), ((-12.4, 8.19), (18.6, .034)))]
    # overhead: the header behind the boilers, its run to the tunnel stairs, returns, and a flue to the south wall
    lagged([(-7.35, -4.6, z + 3.02), (-7.35, 3.35, z + 3.02), (-3.75, 3.35, z + 3.02), (-3.75, 3.35, z + 2.55)], .21, CREAM, band=1.0); lagged([(-3.75, 3.35, z + 2.55), (-3.75, 3.35, z + 1.2)], .21, CREAM); lathe(aim((-7.35, -4.6, z + 3.02), (0, -1, 0)), [(.21, 0), (.16, .1), (0, .13)], 'cloth', CREAM, 12)
    lagged([(-20.9, 5.9, z + 2.75), (-15.4, 5.9, z + 2.75), (-15.4, 5.1, z + 2.75), (-5.4, 5.1, z + 2.75), (-5.4, 3.95, z + 2.75), (-4.6, 3.95, z + 2.75)], .13, (.9, .92, .94), 'metal', 1.6, 10); lagged([(-20.9, 6.35, z + 2.95), (-15.05, 6.35, z + 2.95), (-15.05, 5.45, z + 2.95), (-5.0, 5.45, z + 2.95)], .08, (.5, .7, .58), 'metal', 2.4, 8, False)
    paint(.5, .5, .52); [run([(x, y, z + 3.05), (x, y, z + 3.6)], .01, 'metal', 4) for x, y in ((-18, 5.9), (-13, 5.1), (-9, 5.1), (-7.35, .2), (-7.35, -3.9), (-5.5, 3.35))]; paint()
    paint(.6, .55, .54); run([(-8.05, 1.75, z + 2.9), (-8.05, -8.1, z + 2.9)], .30, 'rust', 14); paint(); [flange((-8.05, y, z + 2.9), (0, 1, 0), .345, .05, (.4, .36, .35)) for y in (-.3, -4.2, -7.9)]
    valve((-5.7, 3.35, z + 3.02), (1, 0, 0), (0, -.5, -1), .19, .26); valve((-12.2, 5.1, z + 2.75), (1, 0, 0), (0, .3, -1), .12, .17); sign('basement', facing((-9.3, 4.965, z + 2.75), 0), .9, .16, (104, 42, 56, 10)); sign('basement', facing((-17.5, 5.765, z + 2.75), 0), .9, .16, (104, 42, 56, 10))
    # heat exchanger on its frame behind the boilers
    X0, X1, Y, H = -5.35, -1.75, 1.0, 1.25; A = T_((X0, Y, z + H)) @ RY(pi / 2); lathe(A, [(0, -.16), (.3, -.12), (.44, 0), (.44, .3), (.44, X1 - X0 - .3), (.44, X1 - X0), (.3, X1 - X0 + .12), (0, X1 - X0 + .16)], 'metal', (.42, .50, .48), 20)
    for x in (X0 + .28, X0 + .40, X1 - .3): flange((x, Y, z + H), (1, 0, 0), .55, .07, (.36, .42, .41)); [mb(T_((x, Y, z + H)) @ RX(i * pi / 6), (0, .5, 0), (.12, .035, .035), 'steel', (.7, .7, .7)) for i in range(12)]
    for x in (X0 + .9, X1 - .8): [b(x, Y + s * .36, .5, .1, .1, 1.0, 'metal', DARK) for s in (-1, 1)]; b(x, Y, .86, .12, .84, .1, 'metal', DARK); b(x, Y, .06, .4, 1.1, .12, 'concrete', (.9, .9, .88), bev=.02)
    solid(X0 - .2, Y - .55, X1 + .2, Y + .55, 0, 1.85); lagged([(X0 + .9, Y, z + 1.6), (X0 + .9, Y, z + 2.3), (X0 + .9, 3.35, z + 2.3), (X0 + .9, 3.35, z + 2.95)], .11); valve((X0 + .9, Y, z + 1.98), (0, 0, 1), (0, -1, 0), .10, .16); gauge((X0 + 1.7, Y - .42, z + 1.62), 0, .1, (48, 50, 24, 24)); paint(*BRASS); run([(X0 + 1.7, Y - .37, z + 1.62), (X0 + 1.7, Y - .3, z + 1.55)], .02, 'steel', 6); paint(); lagged([(X1 - .8, Y, z + 1.6), (X1 - .8, Y, z + 2.75), (1.8, Y, z + 2.75)], .10, (.9, .92, .94), 'metal', 1.3, 10)
    # two pumps on plinths at the south wall
    for x in (-4.6, -2.7):
        b(x, -7.35, .1, 1.35, .75, .2, 'concrete', (.95, .95, .92), bev=.02); C = aim((x - .6, -7.35, z + .52), (1, 0, 0)); lathe(C, [(0, 0), (.12, .01), (.17, .05), (.18, .52), (.13, .58), (0, .58)], 'metal', (.26, .42, .52), 14); [mb(C @ RZ(i * pi / 3), (.18, 0, .28), (.02, .015, .4), 'metal', (.24, .38, .48)) for i in range(6)]; b(x - .3, -7.35, .28, .5, .3, .16, 'metal', (.26, .42, .52)); lathe(aim((x + .06, -7.35, z + .52), (1, 0, 0)), [(.05, -.1), (.05, .1)], 'steel', (.9, .9, .9), 8); lathe(aim((x + .16, -7.35, z + .52), (1, 0, 0)), [(.1, 0), (.24, .03), (.26, .14), (.24, .25), (.11, .28), (.11, .42)], 'metal', (.40, .16, .13), 16); flange((x + .56, -7.35, z + .52), (1, 0, 0), .16, .05)
        paint(.42, .6, .5); run([(x + .3, -7.35, z + .75), (x + .3, -7.35, z + 2.2), (x + .3, -7.95, z + 2.2)], .06, 'metal', 8); run([(x + .58, -7.35, z + .52), (x + .72, -7.35, z + .52), (x + .72, -7.9, z + .52), (x + .72, -7.9, z + 2.55)], .06, 'metal', 8); paint(); valve((x + .3, -7.35, z + 1.35), (0, 0, 1), (0, 1, .1), .055, .11); gauge((x + .3, -7.24, z + 1.85), pi, .07, (48, 26, 24, 24), (.8, .8, .82))
        solid(x - .7, -7.8, x + .85, -6.95, 0, 1.7)
    paint(.42, .6, .5); run([(-5.6, -7.9, z + 2.55), (1.8, -7.9, z + 2.55)], .075, 'metal', 8); paint(.62, .64, .66); run([(-5.6, -7.95, z + 2.2), (1.8, -7.95, z + 2.2)], .06, 'metal', 8); paint()
    # water softeners and the brine tub
    for i, x in enumerate((-17.4, -16.35)): lathe(T_((x, -7.55, z)), [(.34, 0), (.34, .1), (.40, .14), (.42, .3), (.42, 1.45), (.34, 1.62), (.12, 1.7), (.12, 1.76), (0, 1.76)], 'metal', (.42, .56, .66), 18); b(x, -7.5, 1.9, .26, .24, .28, 'metal', (.2, .2, .22), bev=.02); b(x, -7.37, 1.92, .16, .01, .1, 'glassdark'); paint(.62, .64, .66); run([(x + .12, -7.55, z + 1.9), (x + .26, -7.55, z + 1.9), (x + .26, -8.05, z + 1.9), (x + .26, -8.05, z + 2.4)], .028, 'metal', 6); paint(); [lathe(T_((x, -7.55, z + h)), [(.42, -.02), (.43, -.02), (.43, .02), (.42, .02)], 'metal', (.3, .4, .48), 18, False) for h in (.35, 1.4)]
    lathe(T_((-15.4, -7.6, z)), [(.36, 0), (.38, .9), (.40, .9), (.40, .96), (0, 1.0)], 'metal', (.62, .60, .55), 16); paint(.62, .64, .66); run([(-18.2, -8.05, z + 2.4), (-5.6, -8.05, z + 2.4)], .04, 'metal', 6); paint(); solid(-17.85, -8.0, -15.0, -7.12, 0, 1.75); [b(-14.45, -7.75, .08 + i * .15, .6, .42, .14, 'metal', (1.05, 1.08, 1.1), bev=.045, rz=(.06, -.08)[i % 2]) for i in range(2)]; sign('basement', T_((-14.45, -7.75, z + .302)) @ RZ(pi / 2 - .08), .3, .44, (136, 76, 24, 32))
    # condensate tank in the north west corner
    lathe(T_((-20.6, 6.95, z + .3)), [(.0, 0), (.88, 0), (.88, 1.0), (.895, 1.0), (.895, 1.08), (.88, 1.08), (.88, 1.9), (.6, 2.05), (0, 2.12)], 'rust', (.62, .60, .58), 24); [b(-20.6 + math.cos(a) * .66, 6.95 + math.sin(a) * .66, .15, .14, .14, .3, 'metal', DARK) for a in (.8, 2.4, 3.9, 5.5)]; solid(-21.5, 6.05, -19.72, 7.9, 0, 2.4); lagged([(-20.9, 6.35, z + 2.3), (-20.9, 6.35, z + 2.95)], .08, (.5, .7, .58), 'metal', 9, 8, False); lagged([(-20.9, 5.9, z + 2.75), (-21.6, 5.9, z + 2.75)], .13, (.9, .92, .94), 'metal', 9, 10, False)
    gauge((-19.71, 6.95, z + 1.75), pi / 2, .11, (48, 50, 24, 24)); mb(T_((-19.70, 6.6, z + 1.2)), (0, 0, 0), (.03, .03, .9), 'glassdark', (2.2, 2.4, 2.6)); [mb(T_((-19.70, 6.6, z + h)), (0, 0, 0), (.06, .06, .06), 'steel', BRASS) for h in (.75, 1.65)]; valve((-19.6, 7.4, z + .55), (1, 0, 0), (0, 0, 1), .05, .09)
    # the switchboard: slate-grey steel, meters, breakers, the main switch in the middle for the game's own lever
    zf = 8.17; G = (.34, .40, .42)
    for x0, x1 in ((-15.55, -13.62), (-12.38, -10.45)):
        w = x1 - x0; xm = (x0 + x1) / 2; b(xm, 8.0, 1.22, w, .36, 2.3, 'metal', G, bev=.02); b(xm, 7.98, .05, w + .06, .44, .1, 'concrete', (.8, .8, .78)); solid(x0, 7.75, x1, 8.2, 0, 2.4); d = 7.815
        for i in range(2):
            xc = x0 + w * (i + .5) / 2; b(xc, d, 1.2, w / 2 - .05, .014, 2.14, 'metal', (.38, .45, .47), bev=.004); b(xc + w * .2, d - .02, 1.2, .03, .03, .14, 'steel', (.9, .9, .9))
            for j in range(2): sign('basement', facing((xc - .2 + j * .4, d - .0095, z + 2.06), 0), .22, .22, (72, 32, 20, 20)); [b(xc - .2 + j * .4 + sx * .12, d - .01, 2.06, .02, .02, .26, 'metal', (.14, .14, .14)) for sx in (-1, 1)]
            for j in range(3): xl = xc - .24 + j * .24; lathe(facing((xl, d - .005, z + 1.78), 0), [(.035, 0), (.035, .02), (.026, .035), (0, .042)], 'glassdark', ((1.8, .3, .2), (1.6, 1.0, .2), (.3, 1.4, .5))[j], 10)
        for r_ in range(4):
            for c in range(8):
                xx = x0 + .16 + c * (w - .32) / 7; c == 0 and [b(x0 + w * (q + .5) / 2, d - .012, .72 + r_ * .24, w / 2 - .14, .024, .17, 'metal', (.15, .15, .16)) for q in (0, 1)]; dn = R.random() < .55; b(xx, d - .05, .72 + r_ * .24 + (-.03 if dn else .03), .035, .05, .05, 'metal', (.6, .6, .6) if not dn else (.75, .2, .12))
    b(-13, 8.13, 1.24, 1.24, .10, 2.3, 'metal', (.24, .27, .28), bev=.01); b(-13, 8.074, 1.32, .66, .02, .86, 'metal', (.55, .14, .11), bev=.004); b(-13, 8.066, 1.32, .52, .012, .72, 'metal', (.16, .16, .17)); sign('basement', facing((-13, 8.072, z + 2.05), 0), .60, .33, (40, 120, 40, 22))
    for h in (.5, 2.36): sign('basement', facing((-13, 8.072, z + h), 0), 1.22, .183, (0, 142, 80, 12))
    b(-13, 6.9, .004, 5.3, .1, .006, 'metal', YELLOW); [b(-15.6 + i * 5.2, 7.35, .004, .1, .9, .006, 'metal', YELLOW) for i in range(2)]; b(-13, 7.3, .012, 2.2, .75, .02, 'leather', (.8, .8, .82)); sign('basement', facing((-15.95, 8.165, z + 1.75), 0), .66, .39, (60, 0, 44, 26)); sign('basement', facing((-10.05, 8.165, z + 1.75), 0), .5, .34, (72, 52, 32, 22))
    paint(.55, .57, .6); [run([(x, 8.05, z + 2.37), (x, 8.05, z + 3.6)], .035, 'metal', 6) for x in (-15.2, -15.05, -14.9, -14.2, -11.9, -11.7, -11.0, -10.85)]; paint(); tray((-10.4, 7.95), (-3.2, 7.95), 2.9)
    # control cabinets, one torn open, and the shelf of spares
    for i, x in enumerate((-8.9, -7.95, -7.0)):
        b(x, 7.95, 1.05, .9, .44, 2.0, 'metal', (.66, .67, .62), bev=.015); b(x, 7.95, .03, .92, .46, .06, 'metal', DARK)
        if i < 2: b(x, 7.722, 1.08, .82, .012, 1.84, 'metal', (.70, .71, .66), bev=.004); b(x + .33, 7.70, 1.05, .03, .03, .16, 'steel'); [b(x - .2 + j * .2, 7.708, 1.65, .07, .012, .07, 'glassdark', ((1.8, .3, .2), (.3, 1.4, .5), (1.6, 1., .2))[j]) for j in range(3)]; gauge((x, 7.712, z + 1.38), 0, .09, (48, 50, 24, 24), (.4, .4, .4))
        else:
            b(x, 7.722, 1.08, .78, .008, 1.8, 'metal', (.13, .13, .14)); [b(x - .22 + c * .15, 7.70, .6 + r_ * .34, .11, .05, .2, 'metal', ((.5, .5, .46), (.22, .28, .34), (.3, .3, .3))[(c + r_) % 3]) for r_ in range(4) for c in range(4)]; b(x + .45 + .14, 7.35, 1.08, .025, .82, 1.84, 'metal', (.70, .71, .66), rz=.35); sign('basement', T_((x + .575 - .012, 7.35, z + 1.4)) @ RZ(-pi / 2 + .35) @ RX(pi / 2), .3, .43, (136, 108, 24, 34))
            for j in range(4): paint(*((.6, .12, .1), (.12, .12, .12), (.2, .35, .5), (.6, .5, .15))[j]); run([(x - .1 + j * .06, 7.69, z + 1.2), (x - .14 + j * .09, 7.5, z + .9), (x - .2 + j * .13, 7.42, z + .3 + j * .05)], .008, 'metal', 4); paint()
    solid(-9.36, 7.7, -6.5, 8.2, 0, 2.1); b(-4.6, 7.9, 1.0, 1.7, .5, .03, 'metal', DARK); [b(-4.6, 7.9, h, 1.7, .5, .03, 'metal', DARK) for h in (.15, .58, 1.45, 1.9)]; [b(-4.6 + sx * .83, 7.9 + sy * .23, .98, .04, .04, 1.95, 'metal', DARK) for sx in (-1, 1) for sy in (-1, 1)]; solid(-5.5, 7.6, -3.7, 8.2, 0, 1.95)
    for i in range(13): h = (.165, .595, 1.015, 1.465)[i % 4]; sz = R.uniform(.12, .3); b(-5.25 + (i // 4) * .42 + R.uniform(0, .1), 7.88, h + sz / 2, R.uniform(.2, .36), .3, sz, *R.choice((('wood', (1.2, 1.1, .9)), ('metal', (.3, .34, .4)), ('metal', (.6, .3, .15)), ('metal', (.6, .6, .56)))), bev=.01, rz=R.uniform(-.1, .1))
    # behind the stair block: the tank no one reaches
    solid(-2.9, 6.8, 1.9, 8.2, 0, 2.2); lathe(aim((-2.4, 7.5, z + .95), (1, 0, 0)), [(0, -.1), (.5, 0), (.62, .15), (.62, 3.6), (.5, 3.75), (0, 3.85)], 'rust', (.7, .68, .66), 18); [b(x, 7.5, .3, .16, 1.0, .6, 'concrete', (.85, .85, .83)) for x in (-1.6, .5)]
    # the caretaker's night post on the south wall
    X = -11.6; b(X, -7.75, .74, 1.5, .7, .04, 'metal', (.30, .36, .34), bev=.01); b(X + .5, -7.75, .37, .44, .62, .72, 'metal', (.44, .47, .44), bev=.01); [b(X + .5, -7.435, .6 - i * .2, .38, .01, .17, 'metal', (.48, .52, .49)) for i in range(3)]; b(X - .7, -7.75, .37, .04, .62, .72, 'metal', (.44, .47, .44)); solid(X - .75, -8.1, X + .75, -7.4, 0, 1.0)
    sign('basement', T_((X - .15, -7.65, z + .772)) @ RZ(pi + .12), .52, .39, (40, 90, 40, 30)); b(X - .15, -7.65, .764, .55, .41, .014, 'leather', rz=.12); lathe(T_((X + .55, -7.85, z + .76)), [(.09, 0), (.09, .015), (.012, .03), (.012, .34)], 'metal', (.18, .28, .22), 10); lathe(T_((X + .52, -7.75, z + 1.08)) @ RX(.5), [(.13, 0), (.10, .08), (.03, .12)], 'metal', (.18, .28, .22), 12); lathe(T_((X + .52, -7.75, z + 1.09)) @ RX(.5), [(.07, .0), (0, .0)][::-1], 'glow', (1., .8, .5), 10); light((X + .48, -7.62, z + 1.0), (1., .72, .4), .9, r=.05)
    b(X + .15, -7.95, .86, .26, .1, .2, 'metal', (.14, .14, .15), bev=.015); lathe(T_((X - .55, -7.6, z + .76)), [(.04, 0), (.045, .1), (.035, .1), (.03, .02), (0, .02)], 'metal', (.9, .88, .8), 10); sign('basement', facing((X - .4, -8.165, z + 1.62), pi), .36, .47, (0, 90, 40, 52))
    M = T_((X - .1, -6.75, z)) @ RZ(.5); [mb(M, (sx * .19, sy * .19, .45 if sy > 0 else .22), (.028, .028, .9 if sy > 0 else .45), 'metal', DARK) for sx in (-1, 1) for sy in (-1, 1)]; mb(M, (0, 0, .46), (.42, .42, .035), 'wood', (.7, .6, .5), .01); mb(M, (0, .19, .82), (.42, .025, .18), 'wood', (.7, .6, .5), .01); mb(M, (.02, .2, .70), (.5, .07, .46), 'cloth', (.42, .46, .56), .02)      # the chair, his jacket still on it
    for j in range(3):                                                                # radiators taken out in the renovation, stood along the wall
        y = -.4 + j * 1.3; [b(1.62 - j * .03, y + i * .085, .40, .17, .07, .72, 'metal', ((.62, .62, .58), (.55, .57, .54), (.64, .60, .54))[j]) for i in range(11)]; [b(1.62 - j * .03, y + .425, h, .08, .96, .06, 'metal', (.4, .4, .38)) for h in (.12, .68)]
    solid(1.4, -.5, 1.88, 3.3, 0, .85)
    for i, (x, y, c) in enumerate(((1.5, -7.45, (.26, .36, .44)), (.85, -7.6, (.26, .36, .44)), (1.45, -6.8, (.55, .30, .16)))): lathe(T_((x, y, z)), [(.29, 0), (.30, .29), (.29, .30), (.30, .58), (.29, .59), (.29, .87), (.27, .87), (.27, .85), (0, .85)], 'metal', c, 12)      # drums of water treatment
    solid(.55, -7.9, 1.85, -6.5, 0, .9)
    # floor: a trench before the fires with a grating, puddles, ash and scale
    GX = -14.75; b(GX, -.2, .004, .52, 7.6, .008, 'metal', (.07, .07, .07)); [b(GX + s * .27, -.2, .012, .05, 7.66, .022, 'rust') for s in (-1, 1)]; [b(GX, -3.94 + i * .2, .012, .5, .03, .018, 'rust', (.9, .9, .9)) for i in range(38)]; [b(GX + q, -.2, .014, .02, 7.6, .016, 'rust', (.9, .9, .9)) for q in (-.1, .1)]
    for q in ((-15.9, -2.3, .7, .6), (-15.7, 1.6, .5, .5), (-3.6, 2.6, .5, .3), (-20.0, 4.9, .4, .5)): blot(q[0], q[1], .004, q[2], q[3], 'floor', (.60, .55, .50), rough=.45)
    for i in range(16): a = R.random() * 6.28; b(-15.9 + math.cos(a) * R.uniform(0, .5), -2.6 + math.sin(a) * R.uniform(0, .4), .02, R.uniform(.03, .08), R.uniform(.03, .07), .04, 'rust', (.4, .38, .38), rz=a)
    M = T_((-16.6, -3.35, z)); b(-16.6, -3.35, .02, .3, .34, .02, 'metal', (.4, .4, .42), rz=.4); paint(.8, .7, .6); run([(-16.48, -3.25, z + .04), (-15.5, -2.8, z + .05)], .017, 'wood', 6); paint()
    lathe(T_((-19.0, -3.0, z)), [(.17, 0), (.20, .32), (.21, .33), (.18, .3), (.15, .1), (0, .1)], 'metal', (.42, .44, .46), 12)
    # signs and the door to the tunnels
    sign('basement', facing((-3.142, 5.4, z + 2.72), -pi / 2), 1.3, .56, (0, 0, 60, 26)); stripe_ = [b(-3.16, 5.4 + s * 1.2, 1.15, .05, .1, 2.3, 'metal', YELLOW) for s in (-1, 1)]; sign('basement', facing((-1.0, 4.0, z + 1.75), 0), .9, .32, (104, 0, 56, 20))
    b(1.85, -4.75, 1.4, .08, .3, .4, 'metal', (.55, .57, .6), bev=.01)
    # light: amber lamps over the passages, one cold tube at the switchboard, red over the tunnel door, and the fire
    AMB = (1., .64, .30)
    def pendant(x, y, h, on=True, w=1.7, c=AMB):
        paint(.2, .2, .2); run([(x, y, z + 3.6), (x, y, z + h + .22)], .012, 'metal', 5); paint(); lathe(T_((x, y, z + h)), [(.24, 0), (.21, .07), (.07, .16), (.05, .24)], 'metal', (.22, .32, .28), 14); lathe(T_((x, y, z + h)), [(.045, .06), (.06, -.0), (.035, -.06), (0, -.07)][::-1], 'glow' if on else 'glassdark', c if on else (.4, .4, .4), 8)
        if on: light((x, y, z + h - .14), c, w, r=.1); halo((x, y, z + h - .02), c, .8)
    pendant(-16.6, .0, 2.65, True, 1.7); pendant(-11.2, -.2, 2.75, False); pendant(-5.9, -3.9, 2.6, True, 1.2); pendant(-12.6, -5.4, 2.7, False); pendant(-.6, -5.6, 2.6, True, .8); pendant(-18.4, 3.4, 2.5, False)
    tube((-13, 6.6, z + 3.45), 1.25, 0, COOL, 0, False); tube((-7.5, 6.6, z + 3.45), 1.25, 0, COOL, 0, False); bulkhead((-3.14, 6.35, z + 2.7), -pi / 2, True, (1., .15, .07), 1.0, .5) ; bulkhead((-21.68, 4.4, z + 2.4), pi / 2, True, (1., .15, .07), 1.3, .5); bulkhead((-19.3, -8.18, z + 2.3), pi, True, AMB, 1.0, .4); bulkhead((1.86, -1.2, z + 2.6), -pi / 2, True, AMB, .9, .4)

# ---------- the steam tunnels ----------
SP, CR = 2.38, 3.14                                                                 # where the vault springs from the wall, and its crown
def prof(w, k=8, d=0.): return [((w / 2 - d) * math.cos(pi - pi * i / k), SP + (CR - SP - d * .6) * math.sin(pi - pi * i / k)) for i in range(k + 1)]
def vault(a, c, w, brick=False, ribs=3.3):
    """A barrel vault over a corridor from a to c (its middle line), with ribs and an end wall over the crossings."""
    a, c = V((*a, F[0])), V((*c, F[0])); d = c - a; L = d.length; M = T_(a) @ RZ(math.atan2(d.y, d.x)); P = prof(w); n = max(1, round(L / 2.)); m = 'brick' if brick else 'concrete'; t = (.92, .86, .82) if brick else (.86, .85, .82); s = SCALES[m]; q = len(P)
    arcs = [0]; [arcs.append(arcs[-1] + math.dist(u, v)) for u, v in zip(P, P[1:])]; Vs = [(L * i / n, y, z) for i in range(n + 1) for y, z in P]; uv = [(L * i / n / s, e / s) for i in range(n + 1) for e in arcs]
    mesh(Vs, [(j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i) for j in range(n) for i in range(q - 1)], m, t, M, True, uv)
    at_ = ribs if isinstance(ribs, tuple) else tuple(L * i / max(1, round(L / ribs)) for i in range(max(1, round(L / ribs)) + 1)); In = prof(w, 8, .13)
    for x in at_:
        x = min(max(x, .16), L - .16); O = [(-w / 2, 3.2), (-w / 2, 0), (-w / 2 + .13, 0)] + In + [(w / 2 - .13, 0), (w / 2, 0), (w / 2, 3.2)]; paint(*((.80, .72, .68) if brick else (.72, .71, .69))); Q = M @ T_((x, 0, 0)) @ RZ(pi / 2) @ RX(pi / 2); plate([O[::-1]], .32, m, Q, 0, 0); paint()
def tunnels():
    zone('z5'); F[0] = DEEP; z = DEEP
    # the corridors: the oldest stretch, by the Bowery door, is lined with brick
    W = 3.0; vault((-19.9 + 2.9, 5.5), (-7, 5.5), W); vault((6, 5.5), (16, 5.5), W); vault((-17, -5.5), (-7, -5.5), W, True, (0, 1.5, 4.55, 7.2, 10)); vault((-4, -5.5), (2, -5.5), W); vault((7.1, -5.5), (16, -5.5), W); vault((-18.5, -4), (-18.5, 4), W, True); vault((-5.5, -4), (-5.5, 4), W); vault((4.55, -4), (4.55, 4), 2.9); vault((17.5, -4), (17.5, 4), W)
    T = (.95, .88, .84)
    for x0, y0, x1, y1 in ((-19.99, -7, -19.97, 4), (-17.03, -4, -17.01, 4), (-20, -6.99, -15.3, -6.97), (-12.7, -6.99, -7, -6.97), (-17, -4.03, -7, -4.01), (-15.29, -9.4, -15.27, -7), (-12.73, -9.4, -12.71, -7)): b((x0 + x1) / 2, (y0 + y1) / 2, 1.6, x1 - x0, y1 - y0, 3.2, 'brick', T)
    b(-14, -7.1, 2.82, 2.6, .3, .8, 'brick', (.8, .72, .68)); [b(x, -7.02, 1.2, .3, .16, 2.42, 'brownstone', (1.1, 1, .9)) for x in (-15.4, -12.6)]; b(-14, -7.0, 2.48, 3.1, .2, .22, 'brownstone', (1.1, 1, .9), bev=.02)
    # the mains. They follow the outer wall, and climb over the burrows, the way to the Bowery and the stairs: expansion loops, as steam needs them
    LO = ((.44, .58), (.38, 1.24), (.24, 1.72)); HI = ((.44, 2.24), (.98, 2.42), (.18, 2.42)); X0, X1, Y0, Y1 = -20, 19, -7, 7
    def at(w, s, k, hi):
        o, h = (HI if hi else LO)[k]; return {'N': (s, Y1 - o), 'S': (s, Y0 + o), 'W': (X0 + o, s), 'E': (X1 - o, s)}[w] + (z + h,)
    def corner(c, k, hi): o, h = (HI if hi else LO)[k]; return (X0 + o if 'W' in c else X1 - o, Y1 - o if 'N' in c else Y0 + o, z + h)
    def main(path, k):
        """path: (wall, along, high?) for a change of height there; a corner by its name."""
        pts = []; hi = path[0]
        for p in path[1:]:
            if len(p) == 1: pts.append(corner(p[0], k, hi)); continue
            w, s, to, sg = p; s = s + sg * (k * .5)
            if to == hi: pts.append(at(w, s, k, hi)); continue
            q = at(w, s, k, False); t = at(w, s, k, True); mid = q[:2] + (t[2],); pts += [q, mid, t] if to else [t, mid, q]; hi = to
        return pts
    WEST = [True, ('N', -4.35, True, 0), ('N', -6.3, False, -1), ('N', -14.7, True, 1), ('NW',), ('W', 3.6, False, -1), ('SW',), ('S', -16.4, True, -1), ('S', -11.3, False, 1), ('S', -2.3, True, -1), ('S', 2.2, True, 0)]
    EAST = [True, ('S', 6.9, True, 0), ('S', 7.9, False, 1), ('S', 10.9, True, -1), ('S', 15.1, False, 1), ('SE',), ('E', 0, False, 0), ('NE',), ('N', 17.2, True, 1), ('N', 12.9, False, -1), ('N', 5.6, True, 1), ('N', 4.2, True, 0)]
    for path in (WEST, EAST):
        lagged(main(path, 0), .25, CREAM, 'cloth', 2.2, 10); lagged(main(path, 1), .17, (.92, .94, .96), 'metal', 3.0, 8); paint(.95, .85, .8); run(main(path, 2), .06, 'rust', 5); paint()
    B_ = lambda x0, y0, x1, y1: solid(x0, y0, x1, y1, 0, 1.85)
    B_(-14.5, 6.27, -6.1, 7); B_(-20, -7, -19.27, 3.9); B_(-20, -7, -16.4, -6.27); B_(-11.3, -7, -2.5, -6.27); B_(7.9, -7, 10.7, -6.27); B_(15.1, -7, 19, -6.27); B_(18.27, -7, 19, 7); B_(17.3, 6.27, 19, 7); B_(5.7, 6.27, 12.7, 7)
    # brackets: a post, two arms with rollers
    def rack(w, s, hi=False):
        M = {'N': T_((s, Y1, z)) @ RZ(pi), 'S': T_((s, Y0, z)), 'W': T_((X0, s, z)) @ RZ(-pi / 2), 'E': T_((X1, s, z)) @ RZ(pi / 2)}[w]; t = (.42, .36, .33)
        if hi: mb(M, (0, .62, 1.94), (.07, 1.24, .07), 'rust', t); mb(M, (0, .03, 2.1), (.12, .06, .6), 'rust', t); return
        mb(M, (0, .07, .95), (.09, .09, 1.9), 'rust', t); mb(M, (0, .38, .27), (.08, .68, .08), 'rust', t); mb(M, (0, .34, 1.02), (.08, .60, .06), 'rust', t); mb(M, (0, .70, .14), (.08, .06, .28), 'rust', t)
    for w, s in (('N', -7.6), ('N', -10.2), ('N', -12.8), ('W', 2.4), ('W', -.3), ('W', -3.0), ('W', -5.6), ('S', -18.0), ('S', -10.2), ('S', -7.7), ('S', -5.0), ('S', 8.8), ('S', 16.9), ('E', -5.0), ('E', -2.2), ('E', .6), ('E', 3.4), ('E', 5.4), ('N', 11.2), ('N', 8.8), ('N', 6.9)): rack(w, s)
    for w, s in (('N', -16.2), ('N', -18.8), ('W', 5.3), ('S', -15.6), ('S', -12.3), ('S', -1.2), ('S', 1.4), ('S', 12.0), ('S', 13.9), ('N', 15.9), ('N', 14.0)): rack(w, s, True)
    for w, s, k in (('S', -6.3, 0), ('N', 10.0, 0), ('E', 2.0, 0)): p = at(w, s, k, False); valve(p, (1, 0, 0) if w in 'NS' else (0, 1, 0), dict(N=(0, -.55, 1), S=(0, .55, 1), E=(-.55, 0, 1))[w], .2, .22)
    for w, s in (('N', -11.4), ('S', -9.0), ('W', 1.1), ('E', -3.6), ('N', 7.9)): p = at(w, s, 0, False); a = dict(N=0, S=pi, W=pi / 2, E=-pi / 2)[w]; o = V((0, -.262, 0)); o.rotate(Matrix.Rotation(a, 3, 'Z')); sign('basement', facing(V(p) + o, a), 1.0, .18, (104, 42, 56, 10)); p = at(w, s + .5, 1, False); o = V((0, -.18, 0)); o.rotate(Matrix.Rotation(a, 3, 'Z')); sign('basement', facing(V(p) + o, a), .8, .15, (80, 142, 56, 12))
    station(z)
    M = T_((-12.3, -5.15, z + .035)) @ RZ(2.9); mb(M, (0, 0, 0), (.22, .065, .065), 'metal', (.16, .16, .17), .012); mb(M, (.135, 0, 0), (.06, .095, .095), 'metal', (.2, .2, .21), .012); mb(M, (.168, 0, 0), (.006, .075, .075), 'glow', (1.3, 1.25, 1.1))
    light(M @ V((.25, 0, .08)), (1., .93, .8), 1.7, M.to_3x3() @ V((1, 0, .12)), .72, .05); halo(M @ V((.2, 0, .02)), (1., .93, .8), .35)
    trail([(-10.8, 4.9), (-12.6, 5.6), (-14.0, 6.6), (-14.0, 8.6)], .3, y=DEEP + .014)
    handprint(wallm(-12.55, DEEP + 1.25, 6.97, 0, -.4), 1.1, .4); handprint(wallm(-7.02, DEEP + 1.2, 1.9, -pi / 2, .2), 1.05, .15, left=True)
    # cables on the inner walls
    for a, c in (((-16.9, 3.84), (-7.1, 3.84)), ((6.1, 3.84), (15.9, 3.84)), ((-7.16, -3.9), (-7.16, 3.9)), ((3.26, -3.9), (3.26, 3.9)), ((-3.9, -4.16), (3.0, -4.16)), ((6.1, -4.16), (15.9, -4.16)), ((15.84 + .32, -3.9), (16.16, 3.9))):
        a, c = (((a[0], a[1] + .32), (c[0], c[1] + .32)) if a[1] == 3.84 else (a, c)); a, c = (((a[0] + .32, a[1]), (c[0] + .32, c[1])) if a[0] == -7.16 else (a, c)); tray(a, c, 2.08); d = V(c) - V(a); n = int(d.length / 2.4)
        for i in range(n + 1): q = V(a) + d * (.02 + .96 * i / max(n, 1)); b(q.x, q.y, 2.03, .05 if abs(d.x) > 1 else .30, .30 if abs(d.x) > 1 else .05, .04, 'metal', DARK)
    for x, y, ang in ((-10.0, 4.0, pi), (-7.0, 1.6, pi / 2), (12.4, 4.0, pi), (.4, -4.0, 0), (16.0, -1.0, pi / 2), (9.6, -4.0, 0)): M = facing((x, y, z), ang); mb(M, (0, 1.45, .06), (.42, .56, .13), 'metal', (.46, .50, .50), .012); mb(M, (.15, 1.45, .13), (.03, .1, .02), 'steel'); mb(M, (.05, 1.9, .03), (.035, .36, .035), 'metal', (.55, .57, .6)); mb(M, (-.08, 1.9, .03), (.035, .36, .035), 'metal', (.55, .57, .6))
    # what the ways are called
    for x, y, ang, px in ((-7.0, -3.2, pi / 2, (104, 64, 56, 12)), (6.0, -3.0, -pi / 2, (104, 64, 56, 12)), (3.1, 3.2, pi / 2, (104, 52, 56, 12)), (-7.0, 3.3, pi / 2, (104, 52, 56, 12)), (-17.0, 3.0, -pi / 2, (104, 52, 56, 12)), (16.0, -3.2, pi / 2, (104, 64, 56, 12))): sign('basement', facing((x + math.sin(ang) * .012, y, z + 1.72), ang), .84, .18, px); mb(facing((x, y, z + 1.72), ang), (0, 0, .004), (.88, .22, .01), 'metal', (.2, .22, .2))
    sign('basement', facing((-8.6, -4.045, z + 1.7), 0), .9, .32, (104, 0, 56, 20)); sign('basement', facing((8.0, -4.012, z + 1.7), 0), .9, .32, (104, 0, 56, 20))
    # Timber pallet with spare lagging and a salvaged shutoff.
    M = T_((-9.0,4.62,z)) @ RZ(.06)
    for x in (-.56,0,.56):
        mb(M,(x,0,.087),(.12,.72,.174),'wood',(.68,.55,.41))
    for i in range(5):
        mb(M,(0,(i-2)*.146,.201),(1.38,.13,.054),'wood',(.84,.71,.55))
    wheel(M @ V((.49,0,.36)),(0,0,1),.126,(.49,.25,.14))
    [lathe(M @ T_((-.62, -.18 + i * .2 if i < 3 else -.08 + (i - 3) * .2, .323 if i < 3 else .493)) @ RY(pi / 2), [(.05, 0), (.095, 0), (.095, 1.0), (.05, 1.0), (.045, .1)], 'cloth', CREAM, 10, True) for i in range(5)]; mb(M, (.49, 0, .293), (.14, .14, .13), 'rust', (.58,.46,.37), .015); solid(-9.7, 4.25, -8.2, 5.0, 0, .75)
    # a ladder in the north west corner to a hatch, and a pump hose
    for s in (-1, 1): b(-17.35 + s * .2, 3.93 + .2, 1.6, .04, .04, 3.2, 'rust')
    [b(-17.35, 4.13, .25 + i * .3, .4, .025, .025, 'rust') for i in range(10)]; b(-17.35, 4.4, 3.17, .8, .8, .06, 'rust', (.7, .7, .7)); solid(-17.6, 4.0, -17.1, 4.2, 0, 3, 'bars')
    # lime hanging from the vaults, and what has fallen
    for i in range(16): x = R.choice((-18.6, -5.4, 4.5, 17.4)); y = R.uniform(-3.5, 3.5); L = R.uniform(.08, .26); lathe(T_((x + R.uniform(-.5, .5), y, z + CR + .0)) @ RX(pi), [(.028, 0), (.014, L * .5), (0, L)], 'drywall', (.85, .82, .74), 5)
    for i in range(20): c = R.choice(((-16.3, -6.0), (-6.4, 3.0), (5.2, 2.6), (10.5, -4.4), (12.2, 4.5), (-13.0, 4.4), (17.6, -2.8), (-17.4, -2.0))); s = R.uniform(.03, .1); b(c[0] + R.uniform(-.5, .5), c[1] + R.uniform(-.3, .3), s * .3, s, s * 1.2, s * .7, 'brick' if c[0] < -12 and c[1] < 0 else 'concrete', (.8, .78, .75), rz=R.random() * 3)
    # lamps on the inner walls. Some are dead, two are the red of the emergency circuit
    A = (1., .68, .36)
    for x, y, ang, on, c, w in ((-14.0, 4.0, pi, 1, A, 1.5), (-8.0, 4.0, pi, 0, A, 0), (-17.0, .6, -pi / 2, 0, A, 0), (-12.2, -4.03, 0, 1, A, 1.7), (-7.8, -4.03, 0, 0, A, 0), (-7.0, .0, pi / 2, 0, A, 0), (-4.0, -2.6, -pi / 2, 0, A, 0), (-2.0, -4.0, 0, 1, A, 1.4), (3.1, .6, pi / 2, 1, A, 1.4), (6.0, 3.0, -pi / 2, 0, A, 0), (9.0, -4.0, 0, 1, A, 1.5), (15.0, -4.0, 0, 0, A, 0), (16.0, 1.0, pi / 2, 1, A, 1.5), (13.0, 4.0, pi, 0, A, 0), (9.0, 4.0, pi, 1, A, 1.5), (-15.27, -8.4, pi / 2, 1, (1., .15, .07), 1.1), (16.0, -3.5, pi / 2, 1, (1., .15, .07), .8), (-17.0, -3.6, -pi / 2, 1, (1., .15, .07), .9)): bulkhead((x, y, z + 1.98 if abs(x) != 15.27 else z + 1.9), ang, bool(on), c, w * (.75 if c is A else 1), .5)
    b(4.55, 5.0, 3.12, 1.25, .16, .08, 'metal'); tube((4.4, 5.9, z + 3.2), 1.2, 0, COOL, 1.5)
def station(z):
    """The valve station in its alcove, south of the second crossing: where the mains are joined, dropped and measured. x 2 to 7.1, y -8.7 to -7."""
    Y = -7.95; b(4.55, -7.0, 3.02, 5.1, .34, .36, 'concrete', (.72, .71, .69), bev=.02); [b(x, -7.0, 1.6, .2, .4, 3.2, 'concrete', (.72, .71, .69), bev=.02) for x in (2.1, 7.0)]
    b(4.55, -7.05, .05, 4.7, .12, .1, 'metal', YELLOW, bev=.01); b(4.55, -7.85, .012, 4.8, 1.55, .02, 'metal', (.08, .08, .08)); [b(2.25 + i * .2, -7.85, .035, .035, 1.55, .03, 'rust', (.9, .9, .9)) for i in range(24)]; [b(4.55, -8.55 + i * .47, .038, 4.8, .03, .034, 'rust', (.9, .9, .9)) for i in range(4)]
    y1 = -6.56; lagged([(2.1, y1, z + 2.24), (2.9, y1, z + 2.24), (2.9, Y, z + 2.24), (2.9, Y, z + 1.05)], .25, CREAM, band=.9); lagged([(6.9, y1, z + 2.24), (6.2, y1, z + 2.24), (6.2, Y, z + 2.24), (6.2, Y, z + 1.05)], .25, CREAM, band=.9)
    paint(.40, .42, .44); run([(2.9, Y, z + 1.05), (2.9, Y, z + .95), (6.2, Y, z + .95), (6.2, Y, z + 1.05)], .21, 'metal', 14); paint(); [b(x, Y, .36, .16, .5, .72, 'concrete', (.95, .95, .92), bev=.02) for x in (3.2, 4.55, 5.9)]
    for x in (3.55, 5.55): valve((x, Y, z + .95), (1, 0, 0), (0, .35, 1), .2, .30, (.34, .40, .42))
    lathe(T_((4.55, Y, z + 1.05)), [(.2, 0), (.16, .12), (.12, .25), (.12, .42), (.34, .47), (.36, .52), (.36, .56), (.34, .61), (.12, .68), (.06, .8), (0, .8)], 'metal', (.58, .20, .15), 18); [mb(T_((4.55, Y, z + 1.59)) @ RZ(i * pi / 5), (.33, 0, 0), (.045, .045, .13), 'steel', (.8, .8, .8)) for i in range(10)]; [flange((4.55 + s * .3, Y, z + .95), (1, 0, 0), .32) for s in (-1, 1)]
    lagged([(2.1, -6.02, z + 2.42), (3.75, -6.02, z + 2.42), (3.75, -8.35, z + 2.42), (3.75, -8.35, z + .3)], .17, (.92, .94, .96), 'metal', 1.0, 10); lagged([(6.9, -6.02, z + 2.42), (5.35, -6.02, z + 2.42), (5.35, -8.35, z + 2.42), (5.35, -8.35, z + .3)], .17, (.92, .94, .96), 'metal', 1.0, 10); lagged([(3.75, -8.35, z + .3), (5.35, -8.35, z + .3)], .15, (.5, .52, .54), 'metal', 9, 10, False)
    paint(.95, .85, .8); run([(2.1, -6.82, z + 2.42), (7.0, -6.82, z + 2.42)], .06, 'rust', 8); paint()
    # gauge board on the back wall
    b(4.55, -8.66, 2.3, 1.05, .06, .62, 'metal', (.26, .33, .32), bev=.012); [gauge((4.55 + (i - 1) * .33, -8.60, z + 2.36), pi, .135, px) for i, px in enumerate(((48, 26, 24, 24), (0, 26, 48, 48), (48, 50, 24, 24)))]; sign('basement', facing((4.55, -8.628, z + 2.10), pi), .56, .12, (80, 130, 56, 12))
    paint(*BRASS); [run([(4.55 + (i - 1) * .33, -8.62, z + 2.2), (4.55 + (i - 1) * .33, -8.62, z + 1.7), (4.55 + (i - 1) * .5, -8.4, z + 1.15)], .012, 'steel', 5) for i in range(3)]; paint()
    solid(2.0, -8.7, 7.1, -7.35, 0, 1.75); bulkhead((2.62, -8.68, z + 2.55), pi, True, (1., .15, .07), 1.3, .6); bulkhead((6.62, -8.68, z + 2.55), pi, False); light((4.55, -7.6, z + 2.9), (1., .72, .42), 1.4, r=.1); lathe(T_((4.55, -7.5, z + 3.0)), [(.2, -.12), (.17, -.03), (.05, .06), (.04, .2)], 'metal', (.22, .32, .28), 12); lathe(T_((4.55, -7.5, z + 2.9)), [(0, -.05), (.05, -.02), (.05, .05)], 'glow', (1., .74, .42), 8); halo((4.55, -7.5, z + 2.86), (1., .72, .42), .8)
def build(): garage(); plant(); tunnels()
