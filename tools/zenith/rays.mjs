// Rays against a heap of triangles (nine numbers each, game metres), for tools/zenith.mjs and leaks.mjs: a tree of boxes and the nearest hit.
// use: which triangles take part. count(i, back, t) is asked about every face met nearer than the best so far; return false and the ray goes on through it.
export function rays(pos, use) {
  const N = use.length, ix = Int32Array.from(use), M = pos.length / 9, lo = new Float32Array(M * 3), hi = new Float32Array(M * 3), cen = new Float32Array(M * 3);
  for (const i of use) for (let k = 0; k < 3; k++) { const a = pos[i * 9 + k], b = pos[i * 9 + 3 + k], c = pos[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); cen[i * 3 + k] = (a + b + c) / 3; }
  const NB = new Float32Array(N * 12 + 6), NA = new Int32Array(N * 2 + 1), NC = new Int32Array(N * 2 + 1); let nn = 0;
  const build = (a, b) => {
    const id = nn++, L = [1e9, 1e9, 1e9], H = [-1e9, -1e9, -1e9], u = [1e9, 1e9, 1e9], v = [-1e9, -1e9, -1e9];
    for (let i = a; i < b; i++) { const t = ix[i] * 3; for (let k = 0; k < 3; k++) { L[k] = Math.min(L[k], lo[t + k]); H[k] = Math.max(H[k], hi[t + k]); u[k] = Math.min(u[k], cen[t + k]); v[k] = Math.max(v[k], cen[t + k]); } }
    for (let k = 0; k < 3; k++) { NB[id * 6 + k] = L[k] - 1e-4; NB[id * 6 + 3 + k] = H[k] + 1e-4; }
    if (b - a <= 6) { NA[id] = a; NC[id] = b - a; return id; }
    const d = v.map((q, k) => q - u[k]), k = d[0] > d[1] ? (d[0] > d[2] ? 0 : 2) : d[1] > d[2] ? 1 : 2, mid = (u[k] + v[k]) / 2; let m = a;
    for (let i = a; i < b; i++) if (cen[ix[i] * 3 + k] < mid) { const t = ix[i]; ix[i] = ix[m]; ix[m++] = t; }
    if (m === a || m === b) m = (a + b) >> 1; build(a, m); NA[id] = build(m, b); NC[id] = 0; return id;
  };
  build(0, N);
  const stack = new Int32Array(128), hit = { t: 0, i: -1 };
  hit.cast = (ox, oy, oz, dx, dy, dz, max, count, near = 0.09) => {
    const ex = 1 / (dx || 1e-9), ey = 1 / (dy || 1e-9), ez = 1 / (dz || 1e-9); let best = max, bi = -1, sp = 0; stack[sp++] = 0;
    while (sp) {
      const id = stack[--sp], o = id * 6; let a = (NB[o] - ox) * ex, b = (NB[o + 3] - ox) * ex, t0 = Math.min(a, b), t1 = Math.max(a, b); a = (NB[o + 1] - oy) * ey; b = (NB[o + 4] - oy) * ey; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (NB[o + 2] - oz) * ez; b = (NB[o + 5] - oz) * ez; t0 = Math.max(t0, Math.min(a, b), 0); t1 = Math.min(t1, Math.max(a, b), best); if (t0 > t1) continue;
      if (!NC[id]) { stack[sp++] = NA[id]; stack[sp++] = id + 1; continue; }
      for (let e = NA[id]; e < NA[id] + NC[id]; e++) {
        const i = ix[e], p = i * 9, ax = pos[p], ay = pos[p + 1], az = pos[p + 2], ux = pos[p + 3] - ax, uy = pos[p + 4] - ay, uz = pos[p + 5] - az, vx = pos[p + 6] - ax, vy = pos[p + 7] - ay, vz = pos[p + 8] - az;
        const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det > -1e-11 && det < 1e-11) continue; const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = f * (dx * qx + dy * qy + dz * qz); if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = f * (vx * qx + vy * qy + vz * qz); if (t < near || t >= best) continue;
        if (count && !count(i, det < 0, t)) continue; best = t; bi = i;
      }
    }
    hit.t = best; hit.i = bi; return hit;
  };
  hit.cen = cen; hit.lo = lo; hit.hi = hi; return hit;
}
// Even directions over a sphere, turned by r
export const fib = (i, n, r) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s, y, Math.sin(a) * s]; };
