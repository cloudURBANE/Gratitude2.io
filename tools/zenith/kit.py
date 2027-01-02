"""The building kit for Zenith City. Everything of the stone kit (tools/school/kit.py: box, cyl, plate, Wall, slab, stairs, light, col, paint, zone ...),
with the city's materials, and what a modern building needs on top: straight doorways, glazed walls, signs, pipes.
Blender axes in metres: x east, y NORTH, z up. In the game that is x, -y, z: game z = -y here. Everything added goes to the chunk named by zone()."""
import os, sys, importlib.util
_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../school/kit.py'); _s = importlib.util.spec_from_file_location('stonekit', _p); base = importlib.util.module_from_spec(_s); sys.modules['stonekit'] = base; _s.loader.exec_module(base)
from stonekit import *
# material: metres one scan covers. What each one looks like is tools/zenith/tex.py, how it takes light is MAT in tools/zenith.mjs
SCALES = dict(concrete=3.2, block=2.4, siding=2.4, asphalt=5., snow=4., brick=2.2, metal=2., brownstone=3., carpet=.9, tile=2., ceiling=2.4, sidewalk=3.6, gravel=2.6, drywall=3., terrazzo=1.1, floor=4., lino=2.4,
  plaster=3.2, wood=1.6, rust=2., cloth=.6, leather=.6, bone=.8, steel=.6, earth=2.6, iron=1.5, ice=2., lamp=1., glassdark=1.2, gloss=1., water=12., pane=1., sign=1., glow=1., win=1., flood=1.)
base.MATERIALS = MATERIALS = tuple(SCALES); base.SCALE.clear(); base.SCALE.update(SCALES)
LOW, DEEP, HIGH, TOP = -4., -8.4, 36.2, 39.2                                   # the same heights as shared/zenith.js

def hill(y):
    """Height of Sixth Avenue at y (north is up the hill)."""
    z = -y; return 0. if z < -7 else -4. if z > 15 else -4. * (z + 7) / 22
def light(p, rgb=(1., .8, .55), power=1., d=None, cone=0., r=0.):
    """A lamp the baker lights the place with. 1 is a bare 60 W bulb at arm's length, a fluorescent tube about 2, a street light 10. d and cone: a direction and the cosine of the half angle, for a spot."""
    LAMPS.append(dict(k='fire', p=[round(v, 3) for v in p], c=list(rgb), w=power, **(dict(d=list(d), cone=cone) if d else {}), **(dict(r=r) if r else {})))
def halo(p, rgb=(1., .72, .4), size=1.): LAMPS.append(dict(k='halo', p=[round(v, 3) for v in p], c=list(rgb), w=size))      # the soft glow round a lamp in the cold air, drawn by the game
WARM, WHITE, COOL, SODIUM, STREETLED = (1., .74, .46), (1., .93, .82), (.8, .93, 1.), (1., .58, .22), (1., .87, .70)      # the city changed its street lights to white ones
STREETCUT = .52      # and their heads throw the light down, in a pool: the cosine of how far out it reaches
def quad(M, w, h, m, uv=(0, 0, 1, 1), snow=0):
    """A flat picture, w by h, facing +z of M, lower left of the picture first. uv: x0, y0, x1, y1 in the cell of its material, y down like in the picture file."""
    me = bpy.data.meshes.new('q'); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='uv'); a, b, c, d = uv
    for i, q in enumerate(((a, d), (c, d), (c, b), (a, b))): u.data[i].uv = q
    me.update(); return add(me, m, M, snow)
# The sign sheet is one 512 by 512 picture. Each file of the map has its own part of it and draws it in <file>_signs.py: draw(d, k, font), in pixels of the part times k
PARTS_OF = dict(lobby=(0, 0, 256, 192), street=(256, 0, 256, 192), floor14=(0, 192, 192, 160), basement=(192, 192, 160, 160), bowery=(352, 192, 160, 160), tower=(0, 352, 256, 160), city=(256, 352, 256, 160))
def sign(who, M, w, h, px, shine=0, snow=0):
    """A picture from the sign sheet: px = x, y, width, height in pixels of who's own part. shine: how brightly it is lit from behind, 0 for paint and print, 1.4 to 2 for a light box."""
    X, Y, _, _ = PARTS_OF[who]; x, y, a, b = px; was = NOW[1]; q = .4; paint(*((shine,) * 3 if shine else was)); o = quad(M, w, h, 'sign', ((X + x + q) / 512, 1 - (Y + y + q) / 512, (X + x + a - q) / 512, 1 - (Y + y + b - q) / 512), snow); paint(*was); return o
def upholster(M, z, m, crown=.0, n=16):
    """An upholstered cushion: corners rounded all ways, a seam round its middle, the top arched by what it is filled with."""
    h = Vector(z) / 2; pw = lambda v, e: math.copysign(abs(v) ** e, v); V = []
    prof = ((-pi / 2 + .02, 1), (-1.05, 1), (-.45, 1), (-.06, 1), (0, .985), (.06, 1), (.45, 1), (1.05, 1), (1.4, 1), (pi / 2 - .02, 1))
    for t, k in prof:
        e = pw(math.cos(t), .42) * k; q = pw(math.sin(t), .75)
        for i in range(n): a = 2 * pi * (i + .5) / n; x, y = pw(math.cos(a), .36) * e, pw(math.sin(a), .36) * e; V.append(M @ Vector((x * h.x, y * h.y, q * h.z + (crown * (1 - x * x) * (1 - y * y) if q > 0 else 0))))
    J = len(prof); C = []; UV = []      # the cloth lies on top and is drawn down over the sides in one piece; the two broad faces rise a little toward their middle
    for j, (t, k) in enumerate(prof):
        for i in range(n):
            v = V[j * n + i]; p = M.inverted() @ v; l = math.hypot(p.x, p.y) or 1; far = 1 + (h.z - p.z) / l; UV.append((p.x * far, p.y * far))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(J - 1) for i in range(n)]
    for top in (False, True):
        o0 = (J - 1) * n if top else 0; z = (h.z if top else -h.z); a = len(V)
        if n <= 16: F.append(tuple(range(o0, o0 + n))[::1 if top else -1]); continue      # the small pads of the chairs: a plain face will do
        R_ = (.86, .62, .34) if n > 20 else (.86,); s1 = 1 if top else -1; was = o0      # broad ones take the light of the room at more places
        for g in R_:
            a = len(V)
            for i in range(n): p = M.inverted() @ V[o0 + i]; V.append(M @ Vector((p.x * g, p.y * g, p.z + s1 * .009 * (1 - g ** 5)))); UV.append((p.x * g, p.y * g))
            F += [(was + i, was + (i + 1) % n, a + (i + 1) % n, a + i)[::s1] for i in range(n)]; was = a
        p = sum((M.inverted() @ V[o0 + i] for i in range(n)), Vector()) / n; V.append(M @ Vector((0, 0, p.z + s1 * .009 + (crown * .3 if top else 0)))); UV.append((0, 0)); F += [(was + i, was + (i + 1) % n, len(V) - 1)[::s1] for i in range(n)]
    me = bpy.data.meshes.new('pad'); me.from_pydata(V, [], F); me.update(); s_ = SCALES[m] / (1.8 if m == 'cloth' else 1); uv = me.uv_layers.new(name='UVMap').data
    for l in me.loops: uv[l.index].uv = tuple(c / s_ for c in UV[l.vertex_index])
    add(me, m, Matrix(), 0, True)
def facing(p, ang=0, tilt=0):
    """A frame at p whose +z looks along the compass: ang 0 south, pi/2 east, pi north, -pi/2 west. tilt leans it back."""
    return Matrix.Translation(p) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(pi / 2 - tilt, 4, 'X')
def inner(a, b, z, h, t=.24):
    """A wall centred on the line a to b (x, y), standing on z. Returns the Wall: cut doors and windows, then build(). Its face (+z of its frame) looks to the right of a to b."""
    a, b = Vector((*a, z)), Vector((*b, z)); d = b - a; rz = math.atan2(d.y, d.x); n = Vector((d.y, -d.x, 0)).normalized(); return Wall(a + n * t / 2, rz, d.length, h, t)
def door(W, x, w, h=2.3, y=0, frame='metal', depth=.05):
    """A straight doorway people walk through, w clear, with a steel frame on both sides."""
    W.cuts.append((x - w / 2, x + w / 2, y, y + h)); W.holes.append(rect(x - w / 2, y - (.3 if y < .05 else 0), x + w / 2, y + h))
    if frame:
        for k in (-1, 1): W.bx(x + k * (w / 2 + .02), y + h / 2, -W.t / 2, .1, h, W.t + depth * 2, frame, snow=0, bev=.008)
        W.bx(x, y + h + .03, -W.t / 2, w + .14, .1, W.t + depth * 2, frame, snow=0, bev=.008)
def _build(W, m='ashlar', outer=None, coll=True, snow=1.):
    """As the stone kit builds a wall, but a doorway down to the floor is a notch in the outline. As a hole reaching below the wall it left stray faces under the floor,
    lying in the wall of the storey below, and the two flickered."""
    notch, holes = [], []
    for h in W.holes:
        xs, ys = sorted({q[0] for q in h}), sorted({q[1] for q in h})
        (notch if len(h) == 4 and len(xs) == 2 and len(ys) == 2 and ys[0] < .01 and ys[1] < W.H - .01 else holes).append(h)
    if outer is None:
        o = [(0, 0)]
        for x0, x1, y1 in sorted((max(.002, min(q[0] for q in h)), min(W.L - .002, max(q[0] for q in h)), max(q[1] for q in h)) for h in notch): o += [(x0, 0), (x0, y1), (x1, y1), (x1, 0)]
        outer = o + [(W.L, 0), (W.L, W.H), (0, W.H)]
    else: holes = W.holes
    plate([outer] + holes, W.t, m, W.T(-W.t / 2), 0, snow)
    if coll: W.solid()
Wall.build = _build
def glaze(W, x, y, w, h, cols=1, rows=1, frame='metal', open=True, bar=.06, pane=True, solid=True):
    """A window with thin metal bars: a hole, the frame, and glass you see through (chunk panes). open: bullets and sight pass, bodies do not."""
    W.holes.append(rect(x - w / 2, y, x + w / 2, y + h)); d = -W.t / 2
    if open and solid: W.cuts.append((x - w / 2, x + w / 2, y, y + h)); col(W.at(x, y + h / 2, d), (w, W.t * .6, h), W.rz, k='bars')
    for k in (-1, 1): W.bx(x + k * (w / 2 - bar / 2), y + h / 2, d, bar, h, W.t * .7, frame, snow=0, bev=0); W.bx(x, y + h / 2 + k * (h / 2 - bar / 2), d, w, bar, W.t * .7, frame, snow=0, bev=0)
    for i in range(1, cols): W.bx(x - w / 2 + w * i / cols, y + h / 2, d, bar * .8, h, .09, frame, snow=0, bev=0)
    for i in range(1, rows): W.bx(x, y + h * i / rows, d, w, bar * .8, .09, frame, snow=0, bev=0)
    if pane: was = NOW[0]; zone('panes'); quad(W.F @ Matrix.Translation((x, y + h / 2, d)), w, h, 'pane'); zone(was)
def boards(W, x, y=0, w=1.9, top=3.0, frame='metal'):
    """A shop window the dead climb through: sill .95 above the floor. The planks and the game's own blocker are added by the game."""
    W.cuts.append((x - w / 2, x + w / 2, y + .95, y + 2.45)); W.holes.append(rect(x - w / 2, y + .95, x + w / 2, y + 2.45)); d = -W.t / 2
    for k in (-1, 1): W.bx(x + k * (w / 2), y + 1.7, d, .08, 1.5, W.t * .9, frame, snow=0, bev=0)
    W.bx(x, y + .93, d, w + .1, .07, W.t + .12, frame, snow=0, bev=.01); W.bx(x, y + 2.47, d, w + .1, .07, W.t * .9, frame, snow=0, bev=0)
def pipe(pts, r=.05, m='metal', n=8):
    """A pipe through the points, with a round joint at each bend."""
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]):
        d = b - a; q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); cyl((0, 0, 0), r, r, d.length, m, n, True, 0, Matrix.Translation(a) @ q)
    for p in pts[1:-1]:
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(4, n // 2), radius=r * 1.25); add(frombm(bm), m, Matrix.Translation(p), 0, True)
def tube(p, L=1.2, rz=0, rgb=COOL, power=2., on=True, body=True):
    """A fluorescent fitting under a ceiling at p, L long."""
    p = Vector(p)
    if body: box(p + Vector((0, 0, -.04)), (L, .16, .08), 'metal', rz, bev=.01, snow=0)
    was = NOW[1]; paint(*(rgb if on else (.25, .25, .25))); box(p + Vector((0, 0, -.095)), (L * .96, .1, .03), 'glow' if on else 'glassdark', rz, bev=0, snow=0); paint(*was)
    if on: light(p + Vector((0, 0, -.22)), rgb, power, r=.25)
def shard(M, sx, sy, th, q, rough=1.):
    """A broken piece of slab: an uneven outline, an edge that crumbled away above, a ragged break below it. Its top is worn, the break is darker."""
    # a wedge split off along cracks that ran out from the hole: narrow inside, broad outside, long straight breaks, and somewhere a corner gone
    a, b, c, d = (q.uniform(*v) for v in ((.16, .34), (.16, .34), (.40, .58), (.40, .58))); t = lambda w: q.uniform(-w, w); O = [(-.5 + t(.09), -a), (t(.2), -(a + c) / 2 + t(.05)), (.5 + t(.10), -c), (.5 + t(.13), t(.2)), (.5 + t(.10), d), (t(.2), (b + d) / 2 + t(.05)), (-.5 + t(.09), b)]
    if q.random() < .6: k = q.choice((2, 4)); O[k] = (O[k][0] - q.uniform(.12, .26), O[k][1] * q.uniform(.8, .95))
    if q.random() < .5: O.pop(q.choice((1, 5)))
    O = [(u * sx, v * sy) for u, v in O]; n = len(O)
    g = min(sx, sy); ring = lambda f, h, w: [(x * f + q.uniform(-w, w) * g, y * f + q.uniform(-w, w) * g, h + q.uniform(-.09, .09) * th * rough) for x, y in O]
    top, lip, low = ring(.965, th / 2, .010), ring(1., th * .34, .006), ring(.96, -th / 2, .045); was = NOW[1]
    me = bpy.data.meshes.new('s'); me.from_pydata(top + lip + [(0, 0, th / 2)], [], [(i, (i + 1) % n, 2 * n) for i in range(n)] + [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)]); me.update(); add(me, 'concrete', M, 0)
    paint(*[v * .74 for v in was]); me = bpy.data.meshes.new('s'); me.from_pydata(lip + low + [(0, 0, -th / 2)], [], [(n + i, n + (i + 1) % n, (i + 1) % n, i) for i in range(n)] + [(n + (i + 1) % n, n + i, 2 * n) for i in range(n)]); me.update(); add(me, 'concrete', M, 0); paint(*was)
def burrow(x, y, z, kind='slab'):
    """Where the dead come up. slab: concrete broken upward round a hole of dark earth. grate: a flush manhole in its iron rim. Flat enough to walk over."""
    if kind == 'grate':
        paint(.25, .25, .26); cyl((x, y, z - .016), .52, .52, .012, 'earth', 20, False, 0); paint(.6, .6, .6)
        for i in range(20): a = i * pi / 10; box((x + math.cos(a) * .58, y + math.sin(a) * .58, z - .021), (.13, .2, .05), 'rust', a, bev=0, snow=0)
        cyl((0, 0, 0), .5, .5, .05, 'rust', 20, False, 0, Matrix.Translation((x, y, z - .046))); paint(); return
    bm = bmesh.new(); c = bm.verts.new((x, y, z + .05)); n = 14; o = []
    for ring, h in ((.5, .1), (.95, .012)): o.append([bm.verts.new((x + math.cos(i * 2 * pi / n) * ring * R.uniform(.85, 1.1), y + math.sin(i * 2 * pi / n) * ring * R.uniform(.85, 1.1), z + h * R.uniform(.6, 1.2))) for i in range(n)])
    for i in range(n): bm.faces.new((c, o[0][i], o[0][(i + 1) % n])); bm.faces.new((o[0][i], o[1][i], o[1][(i + 1) % n], o[0][(i + 1) % n]))
    add(frombm(bm), 'earth', Matrix(), 0, True)
    q = random.Random(int(x * 100) * 7 + int(y * 100)); at_ = lambda X, Y, Z, rz, ry=0, rx=0: Matrix.Translation((X, Y, Z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
    was = NOW[1]; paint(*[v * k for v, k in zip(was, (.80, .77, .73))])      # raw concrete with the earth still on it
    for i in range(11): a = i * 2 * pi / 11 + R.uniform(-.2, .2); d = R.uniform(.85, 1.1); s = R.uniform(.25, .5); w = s * R.uniform(.7, 1.3); rz = a + R.uniform(-.4, .4); shard(at_(x + math.cos(a) * d, y + math.sin(a) * d, z + .06, rz, -R.uniform(.08, .32), q.uniform(-.1, .1)), s, w, .09, q)
    for i in range(10): a = R.random() * 6.28; d = 1.1 * math.sqrt(R.random()); s = R.uniform(.05, .14); shard(at_(x + math.cos(a) * d, y + math.sin(a) * d, z + .07, a, q.uniform(-.5, .5), q.uniform(-.5, .5)), s, s * q.uniform(.7, 1.), s * .7, q, 1.6)
    for i in range(16): a = q.random() * 6.28; d = q.uniform(.9, 1.3); s = q.uniform(.010, .034) ; k = q.uniform(.55, .8); paint(*[v * k for v in was]); box((x + math.cos(a) * d, y + math.sin(a) * d, z + s * .3), (s, s * .8, s * .6), 'concrete', a, rx=q.uniform(-.5, .5), snow=0, bev=0)      # crumbs thrown outward
    paint(.62, .5, .42)
    for i in range(4):      # the bars that were in it, bent upward
        a = i * 1.6 + q.uniform(-.4, .4); p = Vector((x + math.cos(a) * q.uniform(.72, .86), y + math.sin(a) * .8, z + .07)); v = Vector((-math.cos(a) * .9, -math.sin(a) * .9, q.uniform(.05, .2)))
        for k in range(3): v = (v + Vector((q.uniform(-.2, .2), q.uniform(-.2, .2), q.uniform(.0, .22)))).normalized(); L = q.uniform(.06, .10); cyl((0, 0, 0), .006, .006, L, 'rust', 5, True, 0, Matrix.Translation(p) @ v.to_track_quat('Z', 'Y').to_matrix().to_4x4()); p = p + v * L
    paint(*was)
