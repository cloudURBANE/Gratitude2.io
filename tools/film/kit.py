# Modelling and rendering kit for the intro film: distance-field sculpting, lofted cloth, Cycles materials, keyed motion.
# Units are metres, z is up and characters face -y. Run with a Python that has bpy, numba, scipy and scikit-image.
import os, sys, math, hashlib, pickle
WORK = os.environ.get('FILM_WORK', '/tmp/film'); sys.path[:0] = [p for p in os.environ.get('FILM_LIB', '').split(':') if p]
import numpy as np, numba as nb
from skimage import measure
import bpy
from mathutils import Vector, Matrix, Quaternion, Euler
PI = math.pi; V = lambda *a: np.array(a, float)
os.makedirs(f'{WORK}/cache', exist_ok=True)

# ---------- noise ----------
@nb.njit(cache=True)
def _h(x, y, z):
    h = (x * 374761393 + y * 668265263 + z * 1440662683) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffffff) / 4294967295.0
@nb.njit(cache=True)
def n3(x, y, z):
    i, j, k = math.floor(x), math.floor(y), math.floor(z); u, v, w = x - i, y - j, z - k; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10); r = 0.0
    i, j, k = int(i), int(j), int(k)
    for a in range(2):
        for b in range(2):
            for c in range(2): r += _h(i + a, j + b, k + c) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return r * 2 - 1
@nb.njit(cache=True, parallel=True)
def fbm(P, freq, octaves=4, seed=0.0, gain=0.5):
    out = np.zeros(len(P))
    for i in nb.prange(len(P)):
        a, f, s = 0.5, freq, 0.0
        for o in range(octaves): s += a * n3(P[i, 0] * f + seed + o * 17.3, P[i, 1] * f + seed * 1.7, P[i, 2] * f - seed); a *= gain; f *= 2.03
        out[i] = s
    return out
@nb.njit(cache=True, parallel=True)
def cells(P, freq, seed=0):                                  # Worley: nearest, second nearest, cell id
    out = np.zeros((len(P), 3))
    for i in nb.prange(len(P)):
        x, y, z = P[i, 0] * freq, P[i, 1] * freq, P[i, 2] * freq; X, Y, Z = int(math.floor(x)), int(math.floor(y)), int(math.floor(z)); d1 = 9.0; d2 = 9.0; q = 0.0
        for a in range(-1, 2):
            for b in range(-1, 2):
                for c in range(-1, 2):
                    I, J, K = X + a, Y + b, Z + c; px = I + _h(I, J, K + seed); py = J + _h(I + 57, J, K + seed); pz = K + _h(I, J + 113, K + seed); d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2
                    if d < d1: d2 = d1; d1 = d; q = _h(I + 7, J + 3, K + seed)
                    elif d < d2: d2 = d
        out[i, 0] = math.sqrt(d1); out[i, 1] = math.sqrt(d2); out[i, 2] = q
    return out

# ---------- distance-field sculpting ----------
# parts: cone(a, b, ra, rb) or ball(c, r, rot) or box(c, half, round, rot); k = blend radius, cut = carve, tag = material weight channel
def cone(a, b, ra, rb=None, k=0.05, cut=0, tag=0): return dict(t=0, a=a, b=b, r=(ra, ra if rb is None else rb, 0), rot=(0, 0, 0), k=k, cut=cut, tag=tag)
def ball(c, r, rot=(0, 0, 0), k=0.05, cut=0, tag=0): return dict(t=1, a=c, b=(0, 0, 0), r=r if hasattr(r, '__len__') else (r, r, r), rot=rot, k=k, cut=cut, tag=tag)
def box(c, half, rnd=0.01, rot=(0, 0, 0), k=0.01, cut=0, tag=0): return dict(t=2, a=c, b=(rnd, 0, 0), r=half, rot=rot, k=k, cut=cut, tag=tag)
def mir(parts):
    out = []
    for p in parts:
        q = dict(p); q['a'] = (-p['a'][0], p['a'][1], p['a'][2])
        if p['t'] == 0: q['b'] = (-p['b'][0], p['b'][1], p['b'][2])
        q['rot'] = (p['rot'][0], -p['rot'][1], -p['rot'][2]); out += [p, q]
    return out
def chain(pts, k=0.05, cut=0, tag=0): return [cone(p[:3], q[:3], p[3], q[3], k, cut, tag) for p, q in zip(pts, pts[1:])]
@nb.njit(cache=True, fastmath=True)
def _d(p, x, y, z):
    t = p[0]
    if t == 0:
        dx, dy, dz = p[4] - p[1], p[5] - p[2], p[6] - p[3]; px, py, pz = x - p[1], y - p[2], z - p[3]; h = min(1.0, max(0.0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-12)))
        return math.sqrt((px - dx * h) ** 2 + (py - dy * h) ** 2 + (pz - dz * h) ** 2) - (p[7] + (p[8] - p[7]) * h)
    X, Y, Z = x - p[1], y - p[2], z - p[3]; u = p[10] * X + p[11] * Y + p[12] * Z; v = p[13] * X + p[14] * Y + p[15] * Z; w = p[16] * X + p[17] * Y + p[18] * Z
    if t == 1:
        a, b, c = u / p[7], v / p[8], w / p[9]; l = math.sqrt(a * a + b * b + c * c)
        if l < 1e-6: return -min(p[7], p[8], p[9])
        return l * (l - 1) / math.sqrt((a / p[7]) ** 2 + (b / p[8]) ** 2 + (c / p[9]) ** 2)
    r = p[4]; a, b, c = abs(u) - p[7] + r, abs(v) - p[8] + r, abs(w) - p[9] + r; return math.sqrt(max(a, 0) ** 2 + max(b, 0) ** 2 + max(c, 0) ** 2) + min(max(a, b, c), 0.0) - r
@nb.njit(cache=True, fastmath=True)
def _f(S, C, x, y, z):
    d = 1e9
    for i in range(len(S)):
        e = _d(S[i], x, y, z); k = S[i, 19]
        if e > d + k: continue
        h = min(1.0, max(0.0, 0.5 + 0.5 * (d - e) / k)); d = d * (1 - h) + e * h - k * h * (1 - h)
    for i in range(len(C)):
        e = -_d(C[i], x, y, z); k = C[i, 19]; h = min(1.0, max(0.0, 0.5 - 0.5 * (d - e) / k)); d = d * (1 - h) + e * h + k * h * (1 - h)
    return d
@nb.njit(cache=True, parallel=True, fastmath=True)
def _grid(S, C, lo, cell, nx, ny, nz):
    D = np.empty((nx, ny, nz), np.float32); B = 6
    for I in nb.prange((nx + B - 1) // B):
        for J in range(0, ny, B):
            for K in range(0, nz, B):
                i0 = I * B; c = _f(S, C, lo[0] + (i0 + B / 2) * cell, lo[1] + (J + B / 2) * cell, lo[2] + (K + B / 2) * cell); far = abs(c) > cell * B * 1.6
                for i in range(i0, min(nx, i0 + B)):
                    for j in range(J, min(ny, J + B)):
                        for k in range(K, min(nz, K + B)): D[i, j, k] = c if far else _f(S, C, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell)
    return D
@nb.njit(cache=True, parallel=True, fastmath=True)
def _finish(S, C, P, cell, soft, ntag):
    n = len(P); N = np.empty((n, 3)); T = np.zeros((n, ntag)); A = np.empty(n); h = cell * 0.4
    for i in nb.prange(n):
        for it in range(2):
            x, y, z = P[i]; gx = _f(S, C, x + h, y, z) - _f(S, C, x - h, y, z); gy = _f(S, C, x, y + h, z) - _f(S, C, x, y - h, z); gz = _f(S, C, x, y, z + h) - _f(S, C, x, y, z - h); l = math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12; gx /= l; gy /= l; gz /= l
            if it == 0: d = max(-cell, min(cell, _f(S, C, x, y, z))); P[i, 0] -= gx * d; P[i, 1] -= gy * d; P[i, 2] -= gz * d
        N[i, 0], N[i, 1], N[i, 2] = gx, gy, gz; x, y, z = P[i]; m = 1e9
        for j in range(len(S)): m = min(m, _d(S[j], x, y, z))
        for j in range(len(S)): T[i, int(S[j, 20])] = max(T[i, int(S[j, 20])], math.exp(-(_d(S[j], x, y, z) - m) / soft))
        s = 0.0
        for j in range(ntag): s += T[i, j]
        for j in range(ntag): T[i, j] /= s
        a = 0.0
        for q in range(1, 6): r = q * soft * 1.2; a += max(0.0, r - _f(S, C, x + gx * r, y + gy * r, z + gz * r)) / r / q
        A[i] = max(0.0, 1 - a * 0.55)
    return N, T, A
def sculpt(parts, cell, soft=0.02, detail=None, cache=True):
    """-> dict(v, f, n, tag[n, tags], ao). detail(P, N, tag) returns an offset along the normal."""
    key = hashlib.md5(repr((parts, cell, soft)).encode()).hexdigest()[:16]; path = f'{WORK}/cache/{key}.pkl'
    if cache and os.path.exists(path): m = pickle.load(open(path, 'rb'))
    else:
        rows = []; solid = [p for p in parts if not p['cut']]
        for p in parts: R = np.array(Euler(p['rot'], 'XYZ').to_matrix().transposed()).ravel(); rows.append([p['t'], *p['a'], *p['b'], *p['r'], *R, max(p['k'], 1e-4), p['tag'], p['cut']])
        A = np.array(rows, float); S, C = A[A[:, 21] == 0], A[A[:, 21] == 1]
        ext = lambda p: max(p['r'][:2]) if p['t'] == 0 else math.sqrt(sum(x * x for x in p['r'])) if p['t'] == 2 else max(p['r'])
        lo = np.min([np.minimum(p['a'], p['b'] if p['t'] == 0 else p['a']) - ext(p) for p in solid], 0) - cell * 4; hi = np.max([np.maximum(p['a'], p['b'] if p['t'] == 0 else p['a']) + ext(p) for p in solid], 0) + cell * 4
        n = np.ceil((hi - lo) / cell).astype(int) + 1; D = _grid(S, C, lo, cell, *[int(x) for x in n])
        v, f, _, _ = measure.marching_cubes(D, 0.0); v = v.astype(float) * cell + lo; N, T, ao = _finish(S, C, v, cell, soft, int(A[:, 20].max()) + 1); m = dict(v=v, f=f[:, ::-1].copy(), n=N, tag=T, ao=ao); print('sculpt', n, len(v)); pickle.dump(m, open(path, 'wb'))
        a = m['v'][m['f'][0]]
    if detail is not None: m = dict(m); m['v'] = m['v'] + m['n'] * np.asarray(detail(m['v'], m['n'], m['tag']))[:, None]
    return m

# ---------- lofts: rows of points -> a grid mesh ----------
def grid(P, closed=True, capA=False, capB=False):             # P[rows, cols, 3]
    r, c = P.shape[:2]; i = np.arange(r - 1)[:, None] * c; j = np.arange(c if closed else c - 1)[None]; k = (j + 1) % c; f = np.stack([i + j, i + k, i + c + k, i + c + j], -1).reshape(-1, 4); return dict(v=P.reshape(-1, 3), f=f)
def smooth_path(pts, n):                                       # Catmull-Rom through control rows of any width
    p = np.array(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, len(p) - 1 - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
def frames(C, up=(0, 0, 1)):                                   # parallel-transport frames along a curve
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; s = np.cross(T[0], up); s = np.cross(T[0], (1, 0, 0)) if np.linalg.norm(s) < 1e-3 else s; S = np.empty_like(T)
    for i in range(len(T)): s = s - T[i] * s.dot(T[i]); s /= np.linalg.norm(s) + 1e-12; S[i] = s
    return T, S, np.cross(S, T)
def tube(pts, rows=60, cols=24, up=(0, 0, 1), shape=None, close=True):  # pts: x, y, z, radius; shape(t, angle) scales it
    q = smooth_path(pts, rows); T, S, U = frames(q[:, :3], up); a = np.arange(cols) / cols * 2 * PI; t = np.linspace(0, 1, rows); R = np.repeat(q[:, 3:4], cols, 1)
    if shape is not None: R = R * shape(t[:, None], a[None])
    P = q[:, None, :3] + R[..., None] * (S[:, None] * np.cos(a)[None, :, None] + U[:, None] * np.sin(a)[None, :, None])
    if close: P = np.concatenate([np.repeat(q[:1, None, :3], cols, 1), P, np.repeat(q[-1:, None, :3], cols, 1)])
    return grid(P)
def join(*ms):
    v, f, at = [], [], 0
    for m in ms:
        F = m['f']; F = F if F.shape[1] == 4 else np.hstack([F, np.full((len(F), 1), -1)]); v.append(m['v']); f.append(np.where(F >= 0, F + at, -1)); at += len(m['v'])
    return dict(v=np.vstack(v), f=np.vstack(f))
def move(m, at=(0, 0, 0), rot=(0, 0, 0), s=1): R = np.array(Euler(rot, 'XYZ').to_matrix()); return {**m, 'v': (m['v'] * s) @ R.T + np.array(at)}

# ---------- Blender objects ----------
def mesh(name, m, mat=None, smooth=True, parent=None, attrs=None, col=None):
    me = bpy.data.meshes.new(name); v, f = m['v'], m['f']; me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel())
    cnt = np.full(len(f), f.shape[1]) if f.shape[1] == 3 else np.where(f[:, 3] < 0, 3, 4); idx = f.ravel(); idx = idx[idx >= 0]
    me.loops.add(len(idx)); me.loops.foreach_set('vertex_index', idx.astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(cnt)[:-1]]).astype(np.int32))
    me.update(calc_edges=True); me.validate(); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth))
    A = dict(attrs or {});
    if 'ao' in m: A.setdefault('ao', m['ao'])
    if 'tag' in m:
        for i in range(m['tag'].shape[1]): A.setdefault(f'tag{i}', m['tag'][:, i])
    for k, a in A.items():
        a = np.asarray(a, np.float32); vec = a.ndim == 2; at = me.attributes.new(k, 'FLOAT_VECTOR' if vec else 'FLOAT', 'POINT'); at.data.foreach_set('vector' if vec else 'value', a.ravel())
    if mat is not None: me.materials.append(mat)
    o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o); o.parent = parent; return o
def prim(kind, name, mat, at=(0, 0, 0), rot=(0, 0, 0), size=(1, 1, 1), bevel=0, seg=3, parent=None, **kw):   # box / cyl / cone / ball with a real bevel
    import bmesh; b = bmesh.new()
    if kind == 'box': bmesh.ops.create_cube(b, size=1)
    elif kind == 'cyl': bmesh.ops.create_cone(b, cap_ends=True, segments=kw.get('n', 48), radius1=kw.get('r', 0.5), radius2=kw.get('r2', kw.get('r', 0.5)), depth=1)
    elif kind == 'ball': bmesh.ops.create_icosphere(b, subdivisions=kw.get('sub', 4), radius=0.5)
    bmesh.ops.scale(b, vec=size, verts=b.verts)
    if bevel: bmesh.ops.bevel(b, geom=[e for e in b.edges if e.calc_face_angle(0) > 0.6], offset=bevel, segments=seg, profile=0.5, affect='EDGES')
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), True)); me.set_sharp_from_angle(angle=0.6); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.parent = parent; return o
def empty(name, at=(0, 0, 0), rot=(0, 0, 0), parent=None, s=1): o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.parent = parent; o.scale = (s, s, s); return o
def setv(o, v): me = o.data; me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); me.update()
def hold(o, attr, fn, f0, f1, idx=-1):                         # key every frame from a function of the frame
    for f in range(f0, f1 + 1):
        v = fn(f)
        if idx < 0: setattr(o, attr, v)
        else: getattr(o, attr)[idx] = v
        o.keyframe_insert(attr, index=idx, frame=f)
    for fc in curves(o): 
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
def curves(o):
    a = o.animation_data and o.animation_data.action
    if not a: return []
    return [fc for l in a.layers for s in l.strips for b in s.channelbags for fc in b.fcurves]
lerp = lambda a, b, t: a + (b - a) * t
clamp = lambda t, a=0.0, b=1.0: max(a, min(b, t))
def ease(f, a, b, p=3): t = clamp((f - a) / (b - a)); return t ** p / (t ** p + (1 - t) ** p)
def out(f, a, b, p=3): return 1 - (1 - clamp((f - a) / (b - a))) ** p
def inn(f, a, b, p=3): return clamp((f - a) / (b - a)) ** p
def spring(f, a, w=0.6, d=0.12): t = max(0.0, f - a); return 1 - math.exp(-d * t) * math.cos(w * t)
def wob(f, s=1.0, seed=0.0): return n3(f * 0.07 * s + seed, seed * 3.1, 0.5)

# ---------- materials ----------
class Mat:
    """Tiny node builder: m.node(type, inputs..., props) returns the node; values may be sockets."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def node(s, typ, inp=None, **props):
        n = s.t.nodes.new('ShaderNode' + typ)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (inp or {}).items(): s.put(n.inputs[k], v)
        return n
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        elif hasattr(v, 'outputs'): s.t.links.new(v.outputs[0], sock)
        else: sock.default_value = (*v, 1) if hasattr(v, '__len__') and len(v) == 3 and sock.type == 'RGBA' else v
    def attr(s, name, vec=False): n = s.node('Attribute', attribute_name=name); return n.outputs['Vector' if vec else 'Fac']
    def co(s, kind='Object'): return s.node('TexCoord').outputs[kind]
    def noise(s, scale, detail=6, rough=0.55, vec=None, dist=0): return s.node('TexNoise', {'Vector': vec if vec is not None else s.co(), 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': dist}).outputs[0]
    def vor(s, scale, feature='F1', vec=None, out='Distance'): return s.node('TexVoronoi', {'Vector': vec if vec is not None else s.co(), 'Scale': scale}, feature=feature).outputs[out]
    def ramp(s, fac, stops, interp='LINEAR'):
        n = s.node('ValToRGB', {'Fac': fac}); r = n.color_ramp; r.interpolation = interp
        while len(r.elements) < len(stops): r.elements.new(0.5)
        for e, (p, c) in zip(r.elements, stops): e.position = p; e.color = (*c, 1) if hasattr(c, '__len__') else (c, c, c, 1)
        return n.outputs[0]
    def math(s, op, a, b=0, c=0): n = s.node('Math', {0: a, 1: b, 2: c}, operation=op); return n.outputs[0]
    def mix(s, fac, a, b, blend='MIX'):
        n = s.node('Mix', data_type='RGBA', blend_type=blend); s.put(n.inputs[0], fac); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def bump(s, h, strength=0.5, dist=0.01, normal=None):
        n = s.node('Bump', {'Height': h, 'Strength': strength, 'Distance': dist})
        if normal is not None: s.put(n.inputs['Normal'], normal)
        return n.outputs[0]
    def pbr(s, col, rough=0.5, metal=0, normal=None, **kw):
        n = s.node('BsdfPrincipled', {'Base Color': col, 'Roughness': rough, 'Metallic': metal})
        if normal is not None: s.put(n.inputs['Normal'], normal)
        for k, v in kw.items(): s.put(n.inputs[k.replace('_', ' ')], v)
        return n.outputs[0]
    def done(s, surf): s.t.links.new(surf, s.out.inputs['Surface']); return s.m
def glow(name, col, power): m = Mat(name); n = m.node('Emission', {'Color': col, 'Strength': power}); s = m.done(n.outputs[0]); s.cycles.emission_sampling = 'NONE'; return s

# ---------- scene ----------
def scene(w=1024, h=576, spp=32, fps=24, blur=0.5):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles') if 'cycles' not in bpy.context.preferences.addons else None
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.sample_clamp_direct = 30; c.use_light_tree = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage, s.render.fps = w, h, 100, fps; s.render.use_persistent_data = True; s.render.use_motion_blur = blur > 0; s.render.motion_blur_shutter = max(blur, 0.01)
    s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if False else 'OPEN_EXR'; s.render.image_settings.color_depth = '16'; s.render.threads_mode, s.render.threads = 'FIXED', int(os.environ.get('THREADS', 1))
    w_ = bpy.data.worlds.new('w'); s.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (0.010, 0.016, 0.035, 1); return s
def camera(lens=35, fstop=0, focus=5):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); s = bpy.context.scene; s.collection.objects.link(o); s.camera = o; c.lens = lens; c.clip_end = 5000; c.clip_start = 0.01; c.dof.use_dof = fstop > 0; c.dof.aperture_fstop = fstop or 8; c.dof.focus_distance = focus; o.rotation_mode = 'QUATERNION'; return o
def aim(eye, at, roll=0): q = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y'); return q @ Quaternion((0, 0, 1), roll)
def shoot(cam, eye, at, f0, f1, roll=lambda f: 0, lens=None, focus=None):
    prev = None
    for f in range(f0, f1 + 1):
        e, a = eye(f), at(f); cam.location = e; q = aim(e, a, roll(f)); q = -q if prev and prev.dot(q) < 0 else q; prev = q; cam.rotation_quaternion = q; cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_quaternion', frame=f)
        if lens: cam.data.lens = lens(f); cam.data.keyframe_insert('lens', frame=f)
        if focus: cam.data.dof.focus_distance = focus(f); cam.data.dof.keyframe_insert('focus_distance', frame=f)
def light(kind, at, col, power, size=1, aim_at=None, parent=None, **kw):
    l = bpy.data.lights.new(kind, kind); l.color = col; l.energy = power
    if kind == 'AREA': l.size = size
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    for k, v in kw.items(): setattr(l, k, v)
    o = bpy.data.objects.new(kind, l); bpy.context.scene.collection.objects.link(o); o.location = at; o.parent = parent
    if aim_at is not None: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(aim_at) - Vector(at)).to_track_quat('-Z', 'Y')
    return o
def still(path, f=None):
    s = bpy.context.scene
    if f is not None: s.frame_set(f)
    s.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------- deforming meshes ----------  live(obj, fn): fn(frame) -> vertices, evaluated on every frame, with velocities so motion blur follows
LIVE = []
def live(o, fn): LIVE.append((o, fn)); o.data.attributes.new('velocity', 'FLOAT_VECTOR', 'POINT'); return o
def tick(sc, *_):
    f = sc.frame_current + sc.frame_subframe
    for o, fn in LIVE:
        a, b, c = fn(f), fn(f - .25), fn(f + .25); me = o.data; me.vertices.foreach_set('co', np.asarray(a, np.float32).ravel()); me.attributes['velocity'].data.foreach_set('vector', ((c - b) * 2 * sc.render.fps).astype(np.float32).ravel()); me.update()
def go_live(): bpy.app.handlers.frame_change_pre.append(tick); tick(bpy.context.scene)
def extrude(pts, width, bevel=.002, holes=(), axis='x'):       # side profile [y, z] pushed across x
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = width / 2 - bevel; c.bevel_depth = bevel; c.bevel_resolution = 2; c.offset = -bevel
    for P in [pts, *holes]:
        s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True
        for q, p in zip(s.points, P): q.co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new('p', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.transform(Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), True)); me.set_sharp_from_angle(angle=.6); return me
def put(me, name, mat, at=(0, 0, 0), rot=(0, 0, 0), parent=None, s=1):
    if mat is not None: me.materials.clear(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.parent = parent; o.scale = (s, s, s); return o
