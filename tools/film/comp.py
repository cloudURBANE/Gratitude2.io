# Everything after Cycles: fluid simulation (dust, smoke, fire), ray-marched volumes, height fog, light shafts, sparks, lens and grade.
import os, sys, json, math; sys.path[:0] = [p for p in os.environ.get('FILM_LIB', '').split(':') if p]
import numpy as np, numba as nb, OpenEXR
from scipy import fft, ndimage as ndi
from PIL import Image
WORK = os.environ.get('FILM_WORK', '/tmp/film'); PI = math.pi; F4 = np.float32; V = lambda *a: np.array(a, F4)
def read(p): ch = {k: v for q in OpenEXR.File(p).parts for k, v in q.channels.items()}; g = lambda q: next(np.asarray(v.pixels) for k, v in ch.items() if q in k); rgb = g('Combined'); m = g('Mist'); return rgb[..., :3].astype(F4).copy(), (m if m.ndim == 2 else m[..., 0]).astype(F4).copy()

# ---------- fluid ----------
@nb.njit(cache=True, fastmath=True, inline='always')
def tri(A, x, y, z):
    nx, ny, nz = A.shape; x = min(max(x, 0.0), nx - 1.001); y = min(max(y, 0.0), ny - 1.001); z = min(max(z, 0.0), nz - 1.001); i, j, k = int(x), int(y), int(z); u, v, w = x - i, y - j, z - k
    return ((A[i, j, k] * (1 - u) + A[i + 1, j, k] * u) * (1 - v) + (A[i, j + 1, k] * (1 - u) + A[i + 1, j + 1, k] * u) * v) * (1 - w) + ((A[i, j, k + 1] * (1 - u) + A[i + 1, j, k + 1] * u) * (1 - v) + (A[i, j + 1, k + 1] * (1 - u) + A[i + 1, j + 1, k + 1] * u) * v) * w
@nb.njit(cache=True, fastmath=True, parallel=True)
def advect(A, U, dt, mac):
    nx, ny, nz = A.shape; B = np.empty_like(A); C = np.empty_like(A)
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz): B[i, j, k] = tri(A, i - U[0, i, j, k] * dt, j - U[1, i, j, k] * dt, k - U[2, i, j, k] * dt)
    if not mac: return B
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = i - U[0, i, j, k] * dt, j - U[1, i, j, k] * dt, k - U[2, i, j, k] * dt; v = B[i, j, k] + .5 * (A[i, j, k] - tri(B, i + U[0, i, j, k] * dt, j + U[1, i, j, k] * dt, k + U[2, i, j, k] * dt)); a, b, c = min(max(int(x), 0), nx - 2), min(max(int(y), 0), ny - 2), min(max(int(z), 0), nz - 2); lo = 1e9; hi = -1e9
                for p in range(2):
                    for q in range(2):
                        for r in range(2): e = A[a + p, b + q, c + r]; lo = min(lo, e); hi = max(hi, e)
                C[i, j, k] = min(hi, max(lo, v))
    return C
@nb.njit(cache=True, fastmath=True, parallel=True)
def confine(U, eps):
    _, nx, ny, nz = U.shape; W = np.zeros((4, nx, ny, nz), np.float32)
    for i in nb.prange(1, nx - 1):
        for j in range(1, ny - 1):
            for k in range(1, nz - 1):
                a = U[2, i, j + 1, k] - U[2, i, j - 1, k] - U[1, i, j, k + 1] + U[1, i, j, k - 1]; b = U[0, i, j, k + 1] - U[0, i, j, k - 1] - U[2, i + 1, j, k] + U[2, i - 1, j, k]; c = U[1, i + 1, j, k] - U[1, i - 1, j, k] - U[0, i, j + 1, k] + U[0, i, j - 1, k]; W[0, i, j, k] = a; W[1, i, j, k] = b; W[2, i, j, k] = c; W[3, i, j, k] = math.sqrt(a * a + b * b + c * c)
    for i in nb.prange(2, nx - 2):
        for j in range(2, ny - 2):
            for k in range(2, nz - 2):
                x = W[3, i + 1, j, k] - W[3, i - 1, j, k]; y = W[3, i, j + 1, k] - W[3, i, j - 1, k]; z = W[3, i, j, k + 1] - W[3, i, j, k - 1]; l = eps / (math.sqrt(x * x + y * y + z * z) + 1e-5); U[0, i, j, k] += l * (y * W[2, i, j, k] - z * W[1, i, j, k]); U[1, i, j, k] += l * (z * W[0, i, j, k] - x * W[2, i, j, k]); U[2, i, j, k] += l * (x * W[1, i, j, k] - y * W[0, i, j, k])
class Fluid:
    """lo: world corner, cell: metres. Velocities are kept in cells per second."""
    def __init__(s, lo, size, cell):
        s.lo, s.c = V(*lo), cell; n = [fft.next_fast_len(int(x / cell)) for x in size]; s.n = n; s.U = np.zeros((3, *n), F4); s.d = np.zeros(n, F4); s.t = np.zeros(n, F4); k = [np.fft.fftfreq(m).astype(F4) for m in n]; k[2] = np.fft.rfftfreq(n[2]).astype(F4); s.K = np.stack(np.meshgrid(*k, indexing='ij')).astype(F4); s.k2 = (s.K ** 2).sum(0); s.k2[0, 0, 0] = 1
        s.g = [((np.arange(m) + .5) * cell + l).astype(F4) for m, l in zip(n, lo)]; e = [np.clip(np.minimum(np.arange(m), m - 1 - np.arange(m)) / (m * .07), 0, 1) for m in n]; e[2][:n[2] // 2] = 1; s.edge = (e[0][:, None, None] * e[1][None, :, None] * e[2][None, None, :]).astype(F4); s.floor = None; s.rng = np.random.default_rng(1)
    def dist(s, p, r):                                          # soft ball weight on the grid
        x, y, z = [(g - q) / a for g, q, a in zip(s.g, p, r if hasattr(r, '__len__') else (r,) * 3)]; q = x[:, None, None] ** 2 + y[None, :, None] ** 2 + z[None, None, :] ** 2; return np.clip(1 - q, 0, 1).astype(F4)
    def puff(s, p, r, dens=0, temp=0, vel=None, mix=1.0, rough=.6):
        w = s.dist(p, r)
        if rough: i = np.argwhere(w.max((1, 2)) > 0).ravel(); w = w * np.clip(1 + rough * ndi.zoom(s.rng.normal(size=[max(2, m // 6) for m in s.n]).astype(F4), [m / max(2, m // 6) for m in s.n], order=1)[:s.n[0], :s.n[1], :s.n[2]] * 1.2, 0, 3)
        s.d += w * dens; s.t = np.maximum(s.t, np.minimum(w, 1.4) * temp) if temp else s.t
        if vel is not None:
            m = np.clip(w * mix, 0, 1)
            for i in range(3): s.U[i] = s.U[i] * (1 - m) + (vel[i] if not callable(vel[i]) else vel[i](s)) / s.c * m
    def step(s, dt, buoy=3.0, weight=0.0, vort=.35, cool=.9, fade=.15, drag=.1, wind=(0, 0, 0)):
        U = s.U; U[2] += dt * (buoy * s.t - weight * s.d).astype(F4) / s.c; confine(U, vort * dt * 24)
        for i in range(2): U[i] += (wind[i] / s.c - U[i]) * min(1, drag * dt)
        U *= s.edge
        if s.floor is not None: U[2] = np.where(s.floor, np.maximum(U[2], 0), U[2])
        H = [fft.rfftn(U[i], workers=2) for i in range(3)]; q = (s.K[0] * H[0] + s.K[1] * H[1] + s.K[2] * H[2]) / s.k2
        for i in range(3): U[i] = fft.irfftn(H[i] - s.K[i] * q, s.n, workers=2)
        s.U = np.stack([advect(U[i], U, dt, 0) for i in range(3)]).astype(F4); s.d = advect(s.d, U, dt, 1) * s.edge * F4(math.exp(-fade * dt)); s.t = np.maximum(0, advect(s.t, U, dt, 1) - F4(cool * dt) * (.25 + s.t ** 2)) * s.edge
@nb.njit(cache=True, fastmath=True, parallel=True)
def shade_dir(D, dx, dy, dz, sig, n):                          # how much of a far light reaches each cell
    nx, ny, nz = D.shape; T = np.empty_like(D)
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                s = 0.0; st = 1.0; x, y, z = float(i), float(j), float(k)
                for q in range(n):
                    x += dx * st; y += dy * st; z += dz * st
                    if x < 0 or y < 0 or z < 0 or x >= nx - 1 or y >= ny - 1 or z >= nz - 1: break
                    s += D[int(x), int(y), int(z)] * st; st *= 1.35
                T[i, j, k] = math.exp(-s * sig)
    return T
@nb.njit(cache=True, fastmath=True, parallel=True)
def shade_pt(D, px, py, pz, sig, r2):
    nx, ny, nz = D.shape; T = np.empty_like(D)
    for i in nb.prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = px - i, py - j, pz - k; q = x * x + y * y + z * z; s = 0.0
                if D[i, j, k] < 1e-3: T[i, j, k] = 1 / (q + r2); continue
                for w in range(1, 9): t = (w / 9.0) ** 1.5; s += D[min(max(int(i + x * t), 0), nx - 1), min(max(int(j + y * t), 0), ny - 1), min(max(int(k + z * t), 0), nz - 1)] * (t - ((w - 1) / 9.0) ** 1.5)
                T[i, j, k] = math.exp(-s * sig * math.sqrt(q)) / (q + r2)
    return T
@nb.njit(cache=True, fastmath=True, parallel=True)
def march(img, dist, O, Rx, Ry, Rz, fx, D, E, lo, cell, sig, N, nf, na, off, steps, near, ef):    # composites the volume over img, front to back
    h, w = dist.shape; nx, ny, nz = D.shape; alpha = np.zeros((h, w), np.float32); hi = (lo[0] + (nx - 1) * cell, lo[1] + (ny - 1) * cell, lo[2] + (nz - 1) * cell); m = N.shape[0]
    for a in nb.prange(h):
        for b in range(w):
            u, v = (b + .5 - w / 2) / fx, -(a + .5 - h / 2) / fx; dx = Rx[0] * u + Ry[0] * v - Rz[0]; dy = Rx[1] * u + Ry[1] * v - Rz[1]; dz = Rx[2] * u + Ry[2] * v - Rz[2]; l = math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l; t0, t1 = near, dist[a, b]
            for o, d, q, r in ((O[0], dx, lo[0], hi[0]), (O[1], dy, lo[1], hi[1]), (O[2], dz, lo[2], hi[2])):
                if abs(d) < 1e-6: d = 1e-6
                p1, p2 = (q - o) / d, (r - o) / d
                if p1 > p2: p1, p2 = p2, p1
                t0 = max(t0, p1); t1 = min(t1, p2)
            if t1 <= t0: continue
            st = max(cell * .5, (t1 - t0) / steps); j = ((a * 0.7548776662 + b * 0.5698402910) % 1.0); t = t0 + st * j; T = 1.0; r = g = c = 0.0
            while t < t1 and T > .01:
                x, y, z = (O[0] + dx * t - lo[0]) / cell, (O[1] + dy * t - lo[1]) / cell, (O[2] + dz * t - lo[2]) / cell; d = tri(D, x, y, z)
                if d > 2e-3:
                    n = tri(N, (x * nf + off[0]) % (m - 1), (y * nf + off[1]) % (m - 1), (z * nf + off[2]) % (m - 1)); d2 = max(0.0, d * (1 + na * n) - .02 * na); k = math.exp(-d2 * sig * st); f = T * (1 - k) * ((max(.06, 1 + ef * n) ** 2) if ef else 1.0)
                    r += f * tri(E[0], x, y, z); g += f * tri(E[1], x, y, z); c += f * tri(E[2], x, y, z); T *= k
                t += st
            img[a, b, 0] = img[a, b, 0] * T + r; img[a, b, 1] = img[a, b, 1] * T + g; img[a, b, 2] = img[a, b, 2] * T + c; alpha[a, b] = 1 - T
    return alpha
_N = None
def noise_tex(m=65):
    global _N
    if _N is None: r = np.random.default_rng(5); _N = sum(ndi.zoom(np.pad(r.normal(size=(k,) * 3), (0, 1), 'wrap'), (m / (k + 1),) * 3, order=1)[:m, :m, :m] * a for k, a in ((8, .55), (16, .4), (32, .3))).astype(F4); _N /= _N.std() * 1.6
    return _N
FIRE = [(0, (0, 0, 0)), (.12, (.25, .01, 0)), (.3, (1.6, .16, .01)), (.5, (4.5, 1.0, .06)), (.75, (9, 3.6, .45)), (1.0, (15, 9.5, 2.6)), (1.4, (24, 20, 11))]
def heat_rgb(t, power=1.0): x = [a for a, _ in FIRE]; return np.stack([np.interp(t, x, [c[i] for _, c in FIRE]) for i in range(3)]).astype(F4) * power
class Cam:
    def __init__(s, m, w, h): s.w, s.h = w, h; M = np.array(m['cam'], F4); s.O = M[:3, 3]; s.X, s.Y, s.Z = M[:3, 0], M[:3, 1], M[:3, 2]; s.fx = m['lens'] / 36 * w; s.focus, s.fstop, s.lens = m['focus'], m['fstop'], m['lens']
    def project(s, P): q = np.atleast_2d(P) - s.O; z = -(q @ s.Z); z = np.where(np.abs(z) < 1e-3, 1e-3, z); return (q @ s.X) / z * s.fx + s.w / 2, -(q @ s.Y) / z * s.fx + s.h / 2, z
    def rays(s): u, v = np.meshgrid((np.arange(s.w) + .5 - s.w / 2) / s.fx, -(np.arange(s.h) + .5 - s.h / 2) / s.fx); d = u[..., None] * s.X + v[..., None] * s.Y - s.Z; return (d / np.linalg.norm(d, axis=2)[..., None]).astype(F4)
def volume(img, dist, cam, fl, albedo=(.62, .44, .28), sig=1.0, suns=(), points=(), ambient=(.02, .03, .05), fire=0.0, nf=.33, na=.8, f=0, steps=190, soot=0.0):
    D = fl.d + soot * fl.t; E = np.zeros((3, *fl.n), F4); al = V(*albedo)
    for i in range(3): E[i] += ambient[i] * al[i]
    lowres = 2; Dl = D[::lowres, ::lowres, ::lowres]; up = lambda T: np.repeat(np.repeat(np.repeat(T, lowres, 0), lowres, 1), lowres, 2)[:fl.n[0], :fl.n[1], :fl.n[2]]; S = sig * fl.c * lowres
    for d, c in suns:
        d = V(*d) / np.linalg.norm(d); T = ndi.uniform_filter(up(shade_dir(Dl, *[float(x) for x in d], S, 14)), 3)
        for i in range(3): E[i] += T * c[i] * al[i]
    for p, c, r in points:
        q = (V(*p) - fl.lo) / (fl.c * lowres); T = ndi.uniform_filter(up(shade_pt(Dl, *[float(x) for x in q], S * .5, (r / fl.c / lowres) ** 2)), 3) / (fl.c * lowres) ** 2
        for i in range(3): E[i] += T * c[i] * al[i]
    if fire: H = heat_rgb(fl.t, fire); k = np.clip(fl.t * 3, 0, 1); E = E * (1 - k) + H
    return march(img, dist, cam.O, cam.X, cam.Y, cam.Z, float(cam.fx), D, E, fl.lo, float(fl.c), float(sig), noise_tex(), nf, na, V(f * .11, f * .05, -f * .16) + 50, steps, .05, 1.25 if fire else 0.0)

# ---------- air ----------
def fog(img, dist, cam, dens=.01, fall=.15, z0=0, col=(.03, .05, .10), sun=None, suncol=(.3, .4, .6), g=.7, far=400, soft=1.0):
    R = cam.rays(); d = np.minimum(dist, far); dz = R[..., 2]; b = fall; k = b * dz; k = np.where(np.abs(k) < 1e-4, 1e-4, k); tau = dens * math.exp(-b * (cam.O[2] - z0)) * (1 - np.exp(-np.clip(k * d, -30, 60))) / k; a = ndi.gaussian_filter(1 - np.exp(-np.clip(tau, 0, 20)), soft); C = np.broadcast_to(V(*col), img.shape).copy()
    if sun is not None: c = R @ (V(*sun) / np.linalg.norm(sun)); ph = (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5 * .25; C += ph[..., None] * V(*suncol)
    img *= (1 - a)[..., None]; img += a[..., None] * C; return a
def shafts(img, dist, cam, sun, power=.5, far=250, length=.75, col=(.75, .85, 1.0), n=56, cap=6):   # light pouring past silhouettes
    x, y, z = cam.project(cam.O + V(*sun) / np.linalg.norm(sun) * 1000)
    if z[0] < 0: return
    s = np.minimum(img, cap) * (dist >= far)[..., None]; k = 4; lum = s.max(2)[:cam.h // k * k, :cam.w // k * k].reshape(cam.h // k, k, cam.w // k, k).mean((1, 3)); lum = np.maximum(0, lum - .15); X, Y = np.meshgrid(np.arange(cam.w // k), np.arange(cam.h // k)); cx, cy = x[0] / k, y[0] / k; o = np.zeros_like(lum)
    for i in range(n): t = i / n * length; o += ndi.map_coordinates(lum, [Y + (cy - Y) * t, X + (cx - X) * t], order=1, mode='constant') * (1 - i / n) ** 1.3
    o = ndi.gaussian_filter(o / n, 1.5); img += np.clip(ndi.zoom(o, k, order=1), 0, None)[:cam.h, :cam.w, None] * V(*col) * power * 1.5 if o.shape[0] * k == cam.h else 0

# ---------- sparks ----------
@nb.njit(cache=True, fastmath=True)
def _streaks(img, dist, x0, y0, x1, y1, z, r, col):
    h, w = dist.shape
    for i in range(len(x0)):
        R = max(r[i], .45); a = 1 / max(1.0, 3.2 * R * R + 2 * R * math.hypot(x1[i] - x0[i], y1[i] - y0[i])); xa, xb = min(x0[i], x1[i]) - R - 1, max(x0[i], x1[i]) + R + 1; ya, yb = min(y0[i], y1[i]) - R - 1, max(y0[i], y1[i]) + R + 1
        if xb < 0 or yb < 0 or xa >= w or ya >= h or z[i] < .05: continue
        dx, dy = x1[i] - x0[i], y1[i] - y0[i]; L = dx * dx + dy * dy + 1e-9
        for y in range(max(0, int(ya)), min(h, int(yb) + 1)):
            for x in range(max(0, int(xa)), min(w, int(xb) + 1)):
                if dist[y, x] < z[i]: continue
                t = min(1.0, max(0.0, ((x - x0[i]) * dx + (y - y0[i]) * dy) / L)); d = math.hypot(x - x0[i] - dx * t, y - y0[i] - dy * t); k = min(1.0, max(0.0, R + .5 - d)) * a
                if k > 0: img[y, x, 0] += col[i, 0] * k; img[y, x, 1] += col[i, 1] * k; img[y, x, 2] += col[i, 2] * k
def streaks(img, dist, cam, P, vel, size, col, shutter=.8 / 24):   # P, vel in metres; size in metres; col is total light, spread over the streak and the blur disc
    P, vel = np.atleast_2d(P).astype(float), np.atleast_2d(vel).astype(float); x0, y0, z = cam.project(P - vel * shutter / 2); x1, y1, z1 = cam.project(P + vel * shutter / 2); ok = (z > .05) & (z1 > .05); r = np.broadcast_to(size, len(P)) * cam.fx / np.maximum(z, .05) / 2
    if cam.fstop: ap = cam.lens / 1000 / cam.fstop; r = r + ap * np.abs(z - cam.focus) / np.maximum(z, .05) / max(.05, cam.focus - cam.lens / 1000) * (cam.lens / 1000) / .036 * cam.w / 2
    c = np.broadcast_to(col, (len(P), 3)) * (cam.fx / np.maximum(z, .05))[:, None] ** 2 * np.broadcast_to(size, len(P))[:, None] ** 2; _streaks(img, dist, x0[ok], y0[ok], x1[ok], y1[ok], z[ok].astype(float), np.minimum(r[ok], 60), c[ok].astype(float))
class Embers:
    """Closed-form drifting sparks: spawn(rng, n) -> birth frame, position, velocity, life (frames); position(age) adds buoyancy and curl."""
    def __init__(s, n, spawn, seed=0, rise=.8, swirl=.6, size=(.008, .03), col=(60, 16, 2.5), drag=1.2): r = np.random.default_rng(seed); s.b, s.p, s.v, s.l = spawn(r, n); s.ph = r.uniform(0, 9, (n, 3)); s.sz = .55 * r.uniform(*size, n) * r.uniform(.4, 1, n); s.rise, s.sw, s.col, s.drag = rise, swirl, np.array(col, float), drag
    def at(s, f): a = np.maximum(0, f - s.b) / 24; k = ((1 - np.exp(-s.drag * a)) / s.drag)[:, None]; p = s.p + s.v * k; p = p + s.sw * np.stack([np.sin(a * 2.1 + s.ph[:, 0]) - np.sin(s.ph[:, 0]), np.cos(a * 1.7 + s.ph[:, 1]) - np.cos(s.ph[:, 1]), .5 * (np.sin(a * 2.6 + s.ph[:, 2]) - np.sin(s.ph[:, 2]))], 1) * np.minimum(1, a)[:, None]; p[:, 2] += s.rise * a; return p
    def draw(s, img, dist, cam, f, power=1.0): u = (f - s.b) / s.l; ok = (u > 0) & (u < 1); p = s.at(f); v = (s.at(f + .5) - s.at(f - .5)) * 24; fl = (np.minimum(1, u * 12) * (1 - u) ** .7 * (.65 + .35 * np.sin(f * 1.9 + s.ph[:, 0] * 5)))[ok]; streaks(img, dist, cam, p[ok], v[ok], s.sz[ok], s.col[None] * fl[:, None] * power)

def glint(img, cam, p, k, L=.12):                               # a four-pointed star where steel catches the light
    x, y, z = [float(q[0]) for q in cam.project(p)]; X, Y = np.meshgrid(np.arange(cam.w) - x, np.arange(cam.h) - y); w = cam.w / 960; L *= cam.w; e = lambda a, b, l: np.exp(-(a / w) ** 2 / 2.2 - np.abs(b) / l); A, B = (X + Y) * .7071, (X - Y) * .7071
    img += ((e(Y, X, L) + e(X, Y, L * .7) + .5 * e(A, B, L * .25) + .5 * e(B, A, L * .25)) * k * 9 + np.exp(-(X * X + Y * Y) / (9 * w) ** 2) * k * 5)[..., None] * V(.72, .86, 1.0)

# ---------- lens and grade ----------
def down(a, k): h, w = a.shape[0] // k * k, a.shape[1] // k * k; return a[:h, :w].reshape(h // k, k, w // k, k, 3).mean((1, 3))
def up(a, h, w): return np.stack([ndi.zoom(a[..., i], (h / a.shape[0], w / a.shape[1]), order=1) for i in range(3)], -1)[:h, :w]
def lens(img, bloom=.10, streak=.05, thr=1.2, tint=(.35, .6, 1.0)):
    h, w = img.shape[:2]; c = np.minimum(img, 60); out = img.copy(); hot = np.maximum(0, c - thr); g = np.zeros_like(img)
    for k, sg, a in ((2, 1.6, .40), (4, 3, .28), (8, 4, .20), (16, 5, .12)): q = down(hot, k); g += up(np.stack([ndi.gaussian_filter(q[..., i], sg, mode='constant') for i in range(3)], -1), h, w) * a
    out += g * bloom * 10 * .35
    if streak: q = down(np.maximum(0, c - thr * 3), 4).mean(2); q = ndi.gaussian_filter(q, (.7, 38), mode='constant') + .5 * ndi.gaussian_filter(q, (.6, 11), mode='constant'); out += up(np.repeat(q[..., None], 3, 2), h, w) * V(*tint) * streak * 10
    return out
def tone(x): a = np.maximum(0, x - .0005); return np.clip((a * (2.51 * a + .03)) / (a * (2.43 * a + .59) + .14), 0, 1)
def grade(img, expo=1.0, sat=1.08, cool=.5, warm=.5, vig=.42, contrast=1.06, ca=.0011, seed=0, grain=.010, fade=1.0, size=(1280, 720), zoom=1.0, shift=(0, 0), white=0.0):
    h, w = img.shape[:2]; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); r2 = X * X + Y * Y * .75; x = img * expo * (1 - vig * np.clip(r2 / 1.75, 0, 1) ** 1.25)[..., None]
    x = x * .86 + tone(x).mean(2, keepdims=True) * 0 + x.mean(2, keepdims=True) * .14 * np.clip(x.max(2, keepdims=True) / 6, 0, 1) + x * .14 * (1 - np.clip(x.max(2, keepdims=True) / 6, 0, 1)); y = tone(x.astype(F4)) ** (1 / 2.2); L = (y @ V(.3, .59, .11))[..., None]
    y = L + (y - L) * sat; y = y + (1 - L) ** 3 * V(-.010, .006, .022) * cool + L ** 1.5 * (1 - L) * V(.05, .012, -.05) * warm; y = np.clip((y - .5) * contrast + .5 - .006, 0, 1); W, H = size; out = []
    for i, k in enumerate((1 + ca, 1, 1 - ca)):                # one resampling does the scale-up, the lens fringe and the camera shake
        z = 1 / (zoom * k); cx, cy = w / 2 + shift[0] * w, h / 2 + shift[1] * h; b = (cx - w / 2 * z, cy - h / 2 * z, cx + w / 2 * z, cy + h / 2 * z); p = 12; im = Image.fromarray(np.pad(y[..., i].astype(F4), p, 'edge')); out.append(np.asarray(im.resize((W, H), Image.LANCZOS, box=tuple(min(max(q + p, 0), m) for q, m in zip(b, (w + 2 * p, h + 2 * p, w + 2 * p, h + 2 * p))))))
    o = np.stack(out, -1); o = o + (o - np.stack([ndi.gaussian_filter(o[..., i], 1.1) for i in range(3)], -1)) * .35; n = np.random.default_rng(seed).normal(size=(H, W, 1)).astype(F4); n = ndi.gaussian_filter(n[..., 0], .6)[..., None] * 1.7; o = o + n * grain * (1 - .6 * o.mean(2, keepdims=True)); o = (o * (1 - white) + white) * fade; return (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)
