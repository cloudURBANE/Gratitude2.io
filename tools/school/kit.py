"""The building kit for the school map: boxes, gothic arches, walls that cut their own doorways and colliders, roofs, stairs, snow.
Blender axes in metres: x east, y north, z up. In the game that is x, -y, z (so north is -z). Everything added goes to the chunk named by zone()."""
import bpy, bmesh, math, random, json, sys
import numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.geometry import tessellate_polygon
R = random.Random(1912); pi = math.pi
SCALE = dict(ashlar=4., trim=3.4, slate=3., cobble=3.6, wood=1.6, copper=3., iron=1.5, rock=5., snow=4., ice=2., glass=1.2, glassdark=1.2, lamp=1.)
MATS = {}; PARTS = []; COL = []; LAMPS = []; WALLS = {}; NOW = ['court', (1., 1., 1.)]
MATERIALS = ('ashlar', 'trim', 'slate', 'cobble', 'wood', 'copper', 'iron', 'rock', 'snow', 'ice', 'glass', 'glassdark', 'lamp', 'plaster', 'floor', 'rust', 'cloth', 'leather', 'bone', 'steel', 'earth', 'moon')
SCALE.update(plaster=3.2, floor=3.4, rust=2., cloth=.6, leather=.6, bone=.8, steel=.6, earth=2.6, moon=1.)
def zone(n): NOW[0] = n                      # which drawable chunk the next parts belong to
def paint(*rgb): NOW[1] = rgb or (1., 1., 1.)  # tint for the next parts, 1 1 1 is the material as scanned (0 to 2)
def mat(n):
    assert n in MATERIALS, n
    if n not in MATS: MATS[n] = bpy.data.materials.new(n)
    return MATS[n]
def col(c, s, rz=0, rx=0, ry=0, k='stone'): COL.append(dict(c=[round(v, 3) for v in c], s=[round(v, 3) for v in s], r=[round(rx, 4), round(ry, 4), round(rz, 4)], k=k))
def add(me, m, M=Matrix(), snow=1., smooth=False):
    o = bpy.data.objects.new('p', me); me.transform(M); me.materials.clear(); me.materials.append(mat(m))
    a = me.color_attributes.new('snow', 'FLOAT_COLOR', 'POINT'); f = np.empty(len(me.vertices) * 4, np.float32); f[:] = snow; a.data.foreach_set('color', f)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    bpy.context.scene.collection.objects.link(o); o['zone'] = NOW[0]; o['tint'] = NOW[1]; PARTS.append(o); return o
def frombm(bm):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return me
def box(c, s, m, rz=0, bev=.025, coll=False, snow=1., rx=0, ry=0, jag=0, k='stone'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if jag:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True); sd = Vector((R.random() * 99, 0, 0))
        for v in bm.verts: v.co += noise.noise_vector(v.co * 2.2 + sd) * jag
    elif bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(s) * .3), segments=1, affect='EDGES')
    M = Matrix.Translation(c) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    if coll: col(c, s, rz, rx, ry, k)
    o = add(frombm(bm), m, M, snow)
    if m == 'wood': e = [0, 0, 0]; e[max(range(3), key=lambda q: s[q])] = 1; o['grain'] = list(M.to_3x3() @ Vector(e))      # timber is sawn along its length
    return o
def cyl(p, r1, r2, h, m, n=16, smooth=True, snow=1., M=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
    return add(frombm(bm), m, (M or Matrix.Translation(p)) @ Matrix.Translation((0, 0, h / 2)), snow, smooth)
def cap(c, sx, sy, h, rz=0, rx=0, ry=0):
    """Settled snow: a rounded, lumpy slab, thicker in the middle and slumping over the edge."""
    nx, ny = max(3, min(18, int(sx / .5))), (4 if sy > .8 else 3); bm = bmesh.new(); g = []; sd = R.random() * 90
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / ny * 2 - 1; ex, ey = (1 - abs(u)) * sx / 2, (1 - abs(v)) * sy / 2; e = min(1, min(ex, ey) / (h * 1.1)); e = math.sqrt(max(0, 1 - (1 - e)**2))
            n = noise.noise((u * sx * .9 + sd, v * sy * .9, sd)); w = 1.05 + .05 * n
            g.append(bm.verts.new((u * sx / 2 * w, v * sy / 2 * w, e * h * (.8 + .5 * n) - .015 - (.05 * (1 - e)))))
    for j in range(ny):
        for i in range(nx): bm.faces.new((g[j*(nx+1)+i], g[j*(nx+1)+i+1], g[(j+1)*(nx+1)+i+1], g[(j+1)*(nx+1)+i]))
    return add(frombm(bm), 'snow', Matrix.Translation(c) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X'), 1, True)
def arch(w, h, x=0, y=0, n=4, off=0):
    """Equilateral gothic arch outline, counter-clockwise from bottom left."""
    w2 = w / 2 + off; rise = w * .866; sp = h - rise; r = w + off; p = [(x - w2, y - off), (x + w2, y - off)]
    a1 = math.acos((w / 2) / r)
    p += [(x - w / 2 + r * math.cos(a1 * i / n), y + sp + r * math.sin(a1 * i / n)) for i in range(n + 1)]
    p += [(x + w / 2 - r * math.cos(a1 * i / n), y + sp + r * math.sin(a1 * i / n)) for i in range(n - 1, -1, -1)]; return p
def circ(x, y, r, n=14): return [(x + r * math.cos(2 * pi * i / n), y + r * math.sin(2 * pi * i / n)) for i in range(n)]
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def plate(loops, depth, m, M, bev=0, snow=1.):
    """Filled 2D outline with holes, extruded: walls, tracery, frames. The front edge is bevelled when bev is given."""
    area = lambda l: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(l, l[1:] + l[:1])) / 2; L = []
    for i, l in enumerate(loops):
        l = [q for k, q in enumerate(l) if abs(q[0] - l[k - 1][0]) + abs(q[1] - l[k - 1][1]) > 1e-5]; L.append(l if (area(l) > 0) == (i == 0) else l[::-1])
    flat = [q for l in L for q in l]; tri = [t for t in tessellate_polygon([[(q[0], q[1], 0) for q in l] for l in L]) if abs(area([flat[k] for k in t])) > 1e-9]; tri = [t if area([flat[k] for k in t]) > 0 else t[::-1] for t in tri]
    n = len(flat); top = flat
    if bev:                                                                # pull each corner in along the mean of its two edge normals
        top = []
        for l in L:
            for k, q in enumerate(l):
                a, b = Vector(l[k - 1]) - Vector(q), Vector(l[(k + 1) % len(l)]) - Vector(q); a.normalize(); b.normalize(); u = Vector((a.y, -a.x)) * 1. + Vector((-b.y, b.x)); u = u.normalized() if u.length > .05 else Vector((-b.y, b.x)); top.append((q[0] + u.x * bev, q[1] + u.y * bev))
    V = [(*q, depth / 2) for q in top] + [(*q, depth / 2 - bev) for q in flat] * bool(bev) + [(*q, -depth / 2) for q in flat]; o = n if bev else 0; bk = len(V) - n; F = list(map(tuple, tri)) + [tuple(bk + k for k in t[::-1]) for t in tri]; at = 0
    for l in L:
        for k in range(len(l)):
            a, b = at + k, at + (k + 1) % len(l)
            if bev: F.append((a, o + a, o + b, b))
            F.append((o + a, bk + a, bk + b, o + b))
        at += len(l)
    me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.update()
    if (max(q[0] for q in L[0]) - min(q[0] for q in L[0])) * (max(q[1] for q in L[0]) - min(q[1] for q in L[0])) > 5: me = grid(me, 1.3)
    return add(me, m, M, snow)
def grid(me, st):
    """Cuts a flat mesh along a grid, so shading baked per corner has somewhere to live."""
    bm = bmesh.new(); bm.from_mesh(me); co = np.array([v.co for v in bm.verts])
    for k in (0, 1):
        lo, hi = co[:, k].min(), co[:, k].max(); n = max(1, round((hi - lo) / st)); no = [0, 0, 0]; no[k] = 1
        for i in range(1, n):
            c = [0, 0, 0]; c[k] = lo + (hi - lo) * i / n; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=c, plane_no=no, dist=1e-4)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return me
class Wall:
    """Local frame: x along the wall, y up, z out of the face."""
    def __init__(s, o, rz, L, H, t=.8): s.o, s.rz, s.L, s.H, s.t = Vector(o), rz, L, H, t; s.F = Matrix.Translation(o) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X'); s.holes = []; s.cuts = []
    def at(s, x, y, z): return s.F @ Vector((x, y, z))
    def T(s, z=0): return s.F @ Matrix.Translation((0, 0, z))
    def bx(s, x, y, z, sx, sy, sz, m, **k): return box(s.at(x, y, z), (sx, sz, sy), m, rz=s.rz, **k)
    def window(s, x, y, w, h, lit=False, tr=True):
        a = arch(w, h, x, y); s.holes.append(a); z = .06
        plate([arch(w, h, x, y, off=.2), arch(w, h, x, y, off=-.035)], .26, 'trim', s.T(z), .04); plate([arch(w, h, x, y, off=.38)[2:] + arch(w, h, x, y, off=.22)[2:][::-1]], .3, 'trim', s.T(.12), .04)
        if tr:
            sp = h - w * .866; hw = w / 2; b = .055
            if w > 2.4:
                for k in (-1, 0, 1): s.bx(x + k * w / 4, y + (sp + .3) / 2, -.18, .1, sp + .3, .13, 'trim')
                for k in (-1.5, -.5, .5, 1.5): plate([arch(w / 4, w * .32, x + k * w / 4, y + sp - w * .1), arch(w / 4 - .12, w * .32 - .09, x + k * w / 4, y + sp - w * .1)], .12, 'trim', s.T(-.18), .02)
                for cx, cy, r in ((0, .47, .24), (-.24, .22, .13), (.24, .22, .13)):
                    plate([circ(x + cx * w, y + sp + cy * w, r * w), circ(x + cx * w, y + sp + cy * w, r * w - .09)], .12, 'trim', s.T(-.18), .02)
                    for q in range(4 if r < .2 else 6):
                        A = 2 * pi * q / (4 if r < .2 else 6); rr = r * w * .36; plate([circ(x + cx * w + math.cos(A) * r * w * .56, y + sp + cy * w + math.sin(A) * r * w * .56, rr, 12), circ(x + cx * w + math.cos(A) * r * w * .56, y + sp + cy * w + math.sin(A) * r * w * .56, rr - .045, 12)], .08, 'trim', s.T(-.18), .01)
            else:
                s.bx(x, y + (sp + .15) / 2, -.18, .1, sp + .15, .13, 'trim')
                for k in (-.5, .5): plate([arch(hw, hw * 1.3, x + k * hw, y + sp - hw * .4), arch(hw - .12, hw * 1.3 - .09, x + k * hw, y + sp - hw * .4)], .12, 'trim', s.T(-.18), .02)
                plate([circ(x, y + sp + w * .42, w * .19), circ(x, y + sp + w * .42, w * .19 - .07)], .12, 'trim', s.T(-.18), .02)
            for q in range(1, int(sp / 1.1) + 1): s.bx(x, y + q * 1.1, -.2, w, .05, .05, 'iron', bev=0)
        plate([a], .02, 'glass' if lit else 'glassdark', s.T(-.24)); plate([a], .02, 'moon', s.T(-.29))
        hx = .1 if w < 2.4 else .13                                                                            # the same window from inside: moonlit leaded glass behind stone bars
        for k in ((0,) if w < 2.4 else (-1, 0, 1)): s.bx(x + k * w / 4, y + h * .42, -.36, hx, h * .84, .12, 'trim', snow=0, bev=0)
        for q in range(1, int(h / .75)): s.bx(x, y + q * .75, -.33, w * (1 if q * .75 < h - w * .8 else .62), .05, .05, 'iron', bev=0, snow=0)
        LAMPS.append(dict(k='moon', p=list(s.at(x, y + h * .45, -s.t - .1)), n=list(s.F.to_3x3() @ Vector((0, 0, -1))), w=w, h=h)); s.bx(x, y - .13, .14, w + .7, .2, .44, 'trim', bev=.05); cap(s.at(x, y - .03, .16), w + .5, .4, .13, s.rz)
        if lit: LAMPS.append(dict(k='win', p=list(s.at(x, y + h * .45, .25)), n=list(s.F.to_3x3() @ Vector((0, 0, 1))), w=w, h=h))
    def build(s, m='ashlar', outer=None, coll=True, snow=1.):
        plate([outer or rect(0, 0, s.L, s.H)] + s.holes, s.t, m, s.T(-s.t / 2), 0, snow)
        if coll: s.solid()
    def solid(s, H=None):
        """Colliders for the whole wall, leaving out the doorways and boarded windows cut into it."""
        H = H or s.H; xs = sorted({0, s.L, *[q for c in s.cuts for q in c[:2]]}); b = lambda x0, x1, y0, y1: y1 - y0 > .02 and x1 - x0 > .02 and col(s.at((x0 + x1) / 2, (y0 + y1) / 2, -s.t / 2), (x1 - x0, s.t, y1 - y0), s.rz); run = 0
        for x0, x1 in zip(xs, xs[1:]):
            cs = sorted((c[2], c[3]) for c in s.cuts if c[0] < (x0 + x1) / 2 < c[1])
            if not cs: continue
            b(run, x0, 0, H); run = x1; y = 0
            for a, e in cs: b(x0, x1, y, min(a, H)); y = max(y, e)
            b(x0, x1, y, H)
        b(run, s.L, 0, H)
    def door(s, x, w=2.6, h=2.7, y=0, frame='trim', gothic=True):
        """A doorway people walk through: cut in the picture and in the collider. x is its middle, y its floor. h is the clear height at the sides."""
        H = h + w * .866 * .55; a = arch(w, H, x, y) if gothic else rect(x - w / 2, y, x + w / 2, y + h); s.cuts.append((x - w / 2, x + w / 2, y, y + h)); s.holes.append([(q[0], max(q[1], y - (.5 if y < .05 else 0))) for q in a])
        if frame and gothic:
            for z in ((.06, -s.t - .06) if s.t < 1.3 else (.06,)): plate([arch(w, H, x, y, off=.26)[2:] + [(x - w / 2 - .26, y), (x - w / 2 + .03, y)] + arch(w, H, x, y, off=-.03)[2:][::-1] + [(x + w / 2 - .03, y), (x + w / 2 + .26, y)]], .24, frame, s.T(z), .04, 0)
        elif frame:
            for z in (.05, -s.t - .05):
                for k in (-1, 1): s.bx(x + k * (w / 2 + .1), y + h / 2, z, .24, h, .16, frame, snow=0)
                s.bx(x, y + h + .1, z, w + .64, .24, .2, frame, snow=0)
    def boarded(s, x, y=0, w=1.9, h=3.3):
        """A window the dead climb through. Sill .95 above the floor y. The planks and the game's own blocker are added by the game."""
        s.cuts.append((x - w / 2, x + w / 2, y + .95, y + 2.45)); a = arch(w, h - .95, x, y + .95); s.holes.append(a)
        for z in (.06, -s.t - .04): plate([arch(w, h - .95, x, y + .95, off=.22), arch(w, h - .95, x, y + .95, off=-.03)], .24, 'trim', s.T(z), .04, 0)
        s.bx(x, y + .86, .1, w + .6, .2, .4, 'trim', bev=.05); sp = y + 2.45                                  # a stone transom above the gap, dark glass over it
        s.bx(x, sp + .06, -s.t / 2, w, .14, .3, 'trim', snow=0); plate([[(x - w / 2, sp), (x + w / 2, sp)] + [q for q in a[2:] if q[1] > sp]], .02, 'glassdark', s.T(-s.t / 2), 0, 0); s.bx(x, (sp + y + h) / 2, -s.t / 2, .1, y + h - sp, .12, 'trim', snow=0)
    def line(s, m, x0, y0, x1, y1, z=None):
        """A thin facing (plaster, wood) on the inner face of the wall between two corners, cut round its windows and doors."""
        hs = []
        for h in s.holes:
            xs, ys = [q[0] for q in h], [q[1] for q in h]
            if min(xs) > x0 + .05 and max(xs) < x1 - .05 and max(ys) > y0 and min(ys) < y1: hs.append([(q[0], min(max(q[1], y0 + .01), y1 - .01)) for q in h])
        plate([rect(x0, y0, x1, y1)] + hs, .04, m, s.T(-s.t - .02 if z is None else z), 0, 0)
    def buttress(s, x, h, d=.9, w=.8):
        for (y0, y1, dd) in ((0, h * .5, d), (h * .5, h * .85, d * .66)):
            s.bx(x, (y0 + y1) / 2, dd / 2, w, y1 - y0, dd, 'ashlar', bev=.03)
            q = s.F @ Matrix.Translation((x, y1, 0)); bm = bmesh.new(); dn = dd; up = dd * .95
            v = [bm.verts.new(p) for p in ((-w/2-.05, 0, -.02), (w/2+.05, 0, -.02), (w/2+.05, 0, dn+.06), (-w/2-.05, 0, dn+.06), (-w/2-.05, up, -.02), (w/2+.05, up, -.02))]
            for f in ((3, 2, 5, 4), (0, 3, 4), (2, 1, 5), (0, 1, 2, 3)): bm.faces.new([v[i] for i in f])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); add(frombm(bm), 'trim', q)
        c = s.at(x, h * .25, d / 2); col(c, (w, d, h * .5), s.rz); s.bx(x, .35, d / 2, w + .2, .7, d + .2, 'trim', bev=.05)
    def band(s, y, h=.22, d=.16, x0=0, x1=None, sn=True):
        x1 = s.L if x1 is None else x1; s.bx((x0 + x1) / 2, y, d / 2, x1 - x0, h, d + .1, 'trim', bev=.05)
        if sn: cap(s.at((x0 + x1) / 2, y + h / 2, d / 2 + .02), x1 - x0, d + .1, .07, s.rz)
    def parapet(s, y, x0=0, x1=None, z=0):
        x1 = s.L if x1 is None else x1; n = max(1, round((x1 - x0) / 1.7)); st = (x1 - x0) / n
        s.bx((x0 + x1) / 2, y + .3, z, x1 - x0, .6, .42, 'ashlar'); col(s.at((x0 + x1) / 2, y + .5, z), (x1 - x0, .42, 1.), s.rz)
        for i in range(n):
            x = x0 + (i + .5) * st; s.bx(x, y + .9, z, st * .56, .62, .42, 'ashlar'); s.bx(x, y + 1.25, z, st * .56 + .14, .14, .56, 'trim', bev=.04); cap(s.at(x, y + 1.32, z), st * .56 + .1, .54, .16, s.rz); cap(s.at(x0 + i * st, y + .6, z), st * .42, .42, .12, s.rz)
    def icicles(s, y, z, x0=0, x1=None, dens=5, mx=.9):
        x1 = s.L if x1 is None else x1; bm = bmesh.new(); x = x0; sd = R.random() * 50
        while x < x1:
            big = max(0, noise.noise((x * .55 + sd, 0, 0)) + .25); l = (.06 + R.random()**2.4 * mx * 1.5) * big; r = .012 + l * .032
            if l > .07:
                for q in range(1):
                    f0, f1 = 0, 1
                    a = [bm.verts.new((x + math.cos(t * pi / 2) * r * (1 - f), y - l * f, z + math.sin(t * pi / 2) * r * (1 - f))) for f in (f0, f1) for t in range(4)]
                    for t in range(4): bm.faces.new((a[t], a[(t+1) % 4], a[4 + (t+1) % 4], a[4 + t]))
            x += R.uniform(.3, 1.7) / dens
        if bm.verts: bmesh.ops.recalc_face_normals(bm, faces=bm.faces); add(frombm(bm), 'ice', s.F.copy(), 0, True)
        else: bm.free()
def roof(p0, p1, wdir, run, rise, m='slate', over=.45, holes=None, th=.22):
    """One roof slope from eave line p0-p1 climbing along wdir."""
    p0, p1, w = Vector(p0), Vector(p1), Vector(wdir).normalized(); u = (p1 - p0).normalized(); L = (p1 - p0).length; S = math.hypot(run, rise); sl = (w * run + Vector((0, 0, rise))) / S; n = u.cross(sl); n = n if n.z > 0 else -n
    F = Matrix((u.to_4d(), sl.to_4d(), n.to_4d(), (0, 0, 0, 1))).transposed(); F.col[3] = p0.to_4d(); F[3][:] = (0, 0, 0, 1); lo = rect(-.1, -over, L + .1, S)
    plate([lo] + (holes or []), th, m, F); c = F @ Vector((L / 2, S / 2, 0)); e = F.to_euler('XYZ')
    if not holes: COL.append(dict(c=[round(v, 3) for v in c], s=[L, S, th], M=[[round(F[i][j], 5) for j in range(3)] for i in range(3)], k='slate'))
    else:
        hx = [q[0] for q in holes[0]]; a, b = min(hx), max(hx)
        for x0, x1 in ((0, a), (b, L)): COL.append(dict(c=[round(v, 3) for v in F @ Vector(((x0 + x1) / 2, S / 2, 0))], s=[x1 - x0, S, th], M=[[round(F[i][j], 5) for j in range(3)] for i in range(3)], k='slate'))
    # wind-packed snow lying on the slope, torn along its lower edge
    nx, ny = int(L / 1.1), int(S / .8); bm = bmesh.new(); g = {}; sd = R.random() * 80
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = i / nx * L, j / ny * S * 1.0; k = noise.fractal((x * .28 + sd, y * .35, sd), 1., 2., 4); t = max(0, min(1, (y / S - .30) * 2.0 + k * 1.1)); g[i, j] = (bm.verts.new((x, y, th / 2 - .06 + .2 * t**.6)), t)
    for j in range(ny):
        for i in range(nx):
            q = [g[i, j], g[i+1, j], g[i+1, j+1], g[i, j+1]]; cx, cy = (i + .5) / nx * L, (j + .5) / ny * S
            if max(a[1] for a in q) > .02 and not (holes and any(min(p[0] for p in h) - .2 < cx < max(p[0] for p in h) + .2 for h in holes)): bm.faces.new([a[0] for a in q])
    add(frombm(bm), 'snow', F, 1, True)
def balustrade(a, b, z, coll=True):
    a, b = Vector((*a, z)), Vector((*b, z)); d = b - a; L = d.length; rz = math.atan2(d.y, d.x); c = (a + b) / 2; n = int(L / .4)
    box(c + Vector((0, 0, .1)), (L, .34, .2), 'trim', rz); box(c + Vector((0, 0, 1.0)), (L, .36, .16), 'trim', rz, bev=.05); cap(c + Vector((0, 0, 1.08)), L, .36, .15, rz)
    bm = bmesh.new(); prof = ((.2, .085), (.28, .05), (.5, .1), (.8, .045), (.92, .08))
    for i in range(n):
        p = a + d * ((i + .5) / n); rings = [[bm.verts.new((p.x + r * math.cos(k * pi / 3), p.y + r * math.sin(k * pi / 3), z + h)) for k in range(6)] for h, r in prof]
        for r0, r1 in zip(rings, rings[1:]):
            for k in range(6): bm.faces.new((r0[k], r0[(k+1) % 6], r1[(k+1) % 6], r1[k]))
    add(frombm(bm), 'trim', Matrix(), 1, True)
    if coll: col(c + Vector((0, 0, .54)), (L, .36, 1.08), rz)
def pier(x, y, z, h, s=.62, ball=True):
    box((x, y, z + h / 2), (s, s, h), 'ashlar', coll=True); box((x, y, z + h + .08), (s + .22, s + .22, .18), 'trim', bev=.06); box((x, y, z + .18), (s + .16, s + .16, .36), 'trim', bev=.05)
    if ball:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=s * .42); add(frombm(bm), 'trim', Matrix.Translation((x, y, z + h + .16 + s * .4)), 1, True); cap((x, y, z + h + .16 + s * .68), s * .6, s * .6, .16)
    else: cap((x, y, z + h + .16), s + .2, s + .2, .22)
def lantern(p, rz=0):
    p = Vector(p); box(p, (.3, .3, .5), 'lamp', rz, bev=0, snow=0); cyl(p + Vector((0, 0, .26)), .3, .02, .3, 'iron', 4, False)
    for a in range(4): box(p + Vector((math.cos(a * pi / 2 + pi / 4) * .22, math.sin(a * pi / 2 + pi / 4) * .22, 0)), (.035, .035, .56), 'iron', bev=0)
    box(p + Vector((0, 0, -.28)), (.36, .36, .06), 'iron'); LAMPS.append(dict(k='lamp', p=list(p)))
def rubble(cx, cy, rx, ry, n, z0=0, big=.9, pile=1.6):
    for i in range(n):
        a = R.random() * 2 * pi; q = math.sqrt(R.random()); x, y = cx + rx * q * math.cos(a), cy + ry * q * math.sin(a); s = (.12 + R.random()**2 * big); zz = z0 + max(0, (1 - q) * pile * R.random())
        c = (x, y, zz + s * .22); S = (s * R.uniform(.8, 1.7), s * R.uniform(.6, 1.1), s * R.uniform(.5, .9)); box(c, S, R.choice(('ashlar', 'ashlar', 'trim', 'rock')), R.random() * 6, rx=R.uniform(-.6, .6), ry=R.uniform(-.6, .6), jag=s * .16)
        if s > .7: cap((x, y, zz + s * .5), s, s * .8, .14, R.random() * 6)

# ---------- the parts people walk on ----------
def slab(x0, y0, x1, y1, top, m='floor', th=.4, holes=(), under=None, snow=0, coll=True):
    """A floor, its top at height `top`, with rectangular holes (x0, y0, x1, y1). under: material of the ceiling below, if it differs."""
    xs = sorted({x0, x1, *[min(max(q, x0), x1) for h in holes for q in (h[0], h[2])]}); ys = sorted({y0, y1, *[min(max(q, y0), y1) for h in holes for q in (h[1], h[3])]})
    for a, b in zip(xs, xs[1:]):
        run = None
        for c, d in [*zip(ys, ys[1:]), (y1, None)]:
            hole = d is None or any(h[0] < (a + b) / 2 < h[2] and h[1] < (c + d) / 2 < h[3] for h in holes)
            if not hole: run = (run[0] if run else c, d)
            elif run:
                C, S = ((a + b) / 2, (run[0] + run[1]) / 2), (b - a, run[1] - run[0]); run = None
                if coll: col((*C, top - th / 2), (*S, th), k='floor')
                P = lambda z, t, mm: plate([rect(-S[0] / 2, -S[1] / 2, S[0] / 2, S[1] / 2)], t, mm, Matrix.Translation((*C, z)), 0, snow)
                if under: P(top - .05, .1, m); P(top - .1 - (th - .1) / 2, th - .1, under)
                else: P(top - th / 2, th, m)
def stairs(a, b, w, z0, z1, m='trim', solid=True, side=None):
    """A straight flight from a (x, y) at height z0 to b at z1, along x or y. Each step is .24 to .28 high and can be walked by everyone."""
    n = max(1, round(abs(z1 - z0) / .265)); dx, dy = (b[0] - a[0]) / n, (b[1] - a[1]) / n; ax = abs(dx) > abs(dy); d = abs(dx) + abs(dy); lo = min(z0, z1)
    for i in range(n):
        top = z0 + (z1 - z0) * (i + (1 if z1 > z0 else 0)) / n; c = (a[0] + dx * (i + .5), a[1] + dy * (i + .5)); h = max(.3, top - lo + .02) if solid else .3
        if top <= lo + .001: continue
        box((*c, top - h / 2), (d if ax else w, w if ax else d, h), side or m, bev=0, snow=0); box((*c, top - .03), (d + .05 if ax else w, w if ax else d + .05, .07), m, bev=.015, snow=0); col((*c, top - h / 2), (d + .02 if ax else w, w if ax else d + .02, h), k='floor')
def inner(a, b, z, h, t=.5):
    """A wall between two rooms from a to b (x, y), standing on z. Returns the Wall: cut doors into it, then build(). Its face looks to the right of a to b."""
    a, b = Vector((*a, z)), Vector((*b, z)); d = b - a; rz = math.atan2(d.y, d.x); n = Vector((d.y, -d.x, 0)).normalized(); return Wall(a + n * t / 2, rz, d.length, h, t)
def blaze(p, w, h, cold=0): LAMPS.append(dict(k='blaze', p=[round(v, 3) for v in p], w=w, h=h, c=cold))      # moving fire, drawn by the game (client/school.js); the light it gives is light()
def light(p, rgb=(1., .62, .28), power=1.): LAMPS.append(dict(k='fire', p=[round(v, 3) for v in p], c=list(rgb), w=power))  # a flame or lamp the baker lights the room with (1 is one lantern)
def leaves(W, x, w, h, y, m='wood'):
    """Heavy double doors that fill a doorway made by Wall.door, drawn in the door's own chunk."""
    H = h + w * .866 * .55; a = arch(w, H, x, y); z = -W.t / 2; plate([a], .14, m, W.T(z), 0, 0)['grain'] = [0, 0, 1]
    for e in (.09, -.09):
        for k in (-1, 1):
            for q in range(3): W.bx(x + k * w * .25, y + h * (.2 + .32 * q), z + e, w * .44, .11, .04, 'iron', snow=0, bev=.01)
            for q in range(1, 4): W.bx(x + k * w * .125 * q, y + h / 2, z + e * .84, .03, h * .96, .03, 'iron', snow=0, bev=0)
            W.bx(x + k * .13, y + 1.1, z + e * 1.2, .07, .3, .07, 'steel', snow=0, bev=.02)
        W.bx(x, y + h * .5, z + e, .07, h, .05, 'iron', snow=0, bev=0)
def burrow(x, y, z, r=.95):
    """Where the dead dig up through a floor: flagstones thrown aside around broken earth. Flat enough to walk over."""
    bm = bmesh.new(); c = bm.verts.new((x, y, z + .05)); n = 14; o = []
    for ring, h in ((.55, .11), (1., .012)):
        o.append([bm.verts.new((x + math.cos(i * 2 * pi / n) * r * ring * R.uniform(.85, 1.1), y + math.sin(i * 2 * pi / n) * r * ring * R.uniform(.85, 1.1), z + h * R.uniform(.6, 1.2))) for i in range(n)])
    for i in range(n): bm.faces.new((c, o[0][i], o[0][(i + 1) % n])); bm.faces.new((o[0][i], o[1][i], o[1][(i + 1) % n], o[0][(i + 1) % n]))
    add(frombm(bm), 'earth', Matrix(), 0, True)
    for i in range(9):
        a = i * 2 * pi / 9 + R.uniform(-.25, .25); d = r * R.uniform(.9, 1.2); s = R.uniform(.28, .55); box((x + math.cos(a) * d, y + math.sin(a) * d, z + .07), (s, s * R.uniform(.7, 1.2), .1), 'floor', a + R.uniform(-.4, .4), ry=-R.uniform(.05, .32), snow=0, bev=0)
    for i in range(8): a = R.random() * 6.28; d = r * math.sqrt(R.random()); s = R.uniform(.07, .16); box((x + math.cos(a) * d, y + math.sin(a) * d, z + .1), (s, s, s * .7), 'floor', a, snow=0, bev=0)
