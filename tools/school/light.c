// The baker for the school: light in a 3D grid, contact shade per corner, and what can be seen from where. Called by tools/school.mjs, which builds it with cc.
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V; typedef struct { float lo[3], hi[3]; int a, n; } Node; typedef struct { float t; int i, back; } Hit;
static int nt, nl, nv, nw, nx, ny, nz, rays, nc, seen, door0; static float x0, y00, z0, st, sy, sun[3], sunc[3], skyc[3], *P, *A, *E, *L, *VX, *W; static int *K; static Node *B; static int nb, *ix; static float *cen;
static int ax; static int cmp(const void *a, const void *b) { float d = cen[*(int *)a * 3 + ax] - cen[*(int *)b * 3 + ax]; return d < 0 ? -1 : d > 0; }
static int build(int a, int b) {
  int id = nb++; Node *n = B + id; for (int k = 0; k < 3; k++) { n->lo[k] = 1e9; n->hi[k] = -1e9; } for (int i = a; i < b; i++) for (int v = 0; v < 9; v++) { float q = P[ix[i] * 9 + v]; int k = v % 3; if (q < n->lo[k]) n->lo[k] = q; if (q > n->hi[k]) n->hi[k] = q; }
  if (b - a <= 4) { n->a = a; n->n = b - a; return id; } float c0[3] = {1e9, 1e9, 1e9}, c1[3] = {-1e9, -1e9, -1e9}; for (int i = a; i < b; i++) for (int k = 0; k < 3; k++) { float q = cen[ix[i] * 3 + k]; if (q < c0[k]) c0[k] = q; if (q > c1[k]) c1[k] = q; }
  ax = 0; for (int k = 1; k < 3; k++) if (c1[k] - c0[k] > c1[ax] - c0[ax]) ax = k; qsort(ix + a, b - a, 4, cmp); int m = (a + b) / 2; build(a, m); int r = build(m, b); B[id].a = r; B[id].n = 0; return id;
}
// kind: 0 everything stops it, 1 glass lets it by (moon and lamp light), 2 glass stops it but doors are noted in *mask and passed
static int cast(V o, V d, float max, int any, int kind, int *mask, Hit *h) {
  float O[3] = {o.x, o.y, o.z}, D[3] = {d.x, d.y, d.z}, I[3]; for (int k = 0; k < 3; k++) I[k] = 1 / (fabsf(D[k]) < 1e-9 ? 1e-9f : D[k]); int s[64], sp = 0; float best = max; int bi = -1, back = 0, m = 0; float dt[12]; int dn = 0, dk[12]; s[sp++] = 0;
  while (sp) { int id = s[--sp]; Node *n = B + id; float lo = 0, hi = best; for (int k = 0; k < 3; k++) { float a = (n->lo[k] - O[k]) * I[k], b = (n->hi[k] - O[k]) * I[k]; if (a > b) { float q = a; a = b; b = q; } if (a > lo) lo = a; if (b < hi) hi = b; } if (lo > hi) continue;
    if (!n->n) { s[sp++] = n->a; s[sp++] = id + 1; continue; }
    for (int e = n->a; e < n->a + n->n; e++) { int t = ix[e]; if (kind == 1 && E[t * 3] >= 0 && E[t * 3] + E[t * 3 + 2] > 0) continue; float *p = P + t * 9, a[3], b[3], hh[3], q[3], S[3]; for (int k = 0; k < 3; k++) { a[k] = p[3 + k] - p[k]; b[k] = p[6 + k] - p[k]; S[k] = O[k] - p[k]; }
      hh[0] = D[1] * b[2] - D[2] * b[1]; hh[1] = D[2] * b[0] - D[0] * b[2]; hh[2] = D[0] * b[1] - D[1] * b[0]; float det = a[0] * hh[0] + a[1] * hh[1] + a[2] * hh[2]; if (fabsf(det) < 1e-10) continue; float f = 1 / det, u = f * (S[0] * hh[0] + S[1] * hh[1] + S[2] * hh[2]); if (u < 0 || u > 1) continue;
      q[0] = S[1] * a[2] - S[2] * a[1]; q[1] = S[2] * a[0] - S[0] * a[2]; q[2] = S[0] * a[1] - S[1] * a[0]; float v = f * (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]); if (v < 0 || u + v > 1) continue; float T = f * (b[0] * q[0] + b[1] * q[1] + b[2] * q[2]); if (T < 1e-4f || T >= best) continue;
      if (kind == 2 && K[t] >= door0) { if (dn < 12) { dt[dn] = T; dk[dn++] = K[t] - door0; } continue; } best = T; bi = t; back = det < 0; if (any) { h->t = T; h->i = t; return 1; } } }
  if (kind == 2) { for (int i = 0; i < dn; i++) if (dt[i] < best) m |= 1 << dk[i]; *mask = m; } h->t = best; h->i = bi; h->back = back; return bi >= 0;
}
static uint32_t hs(uint32_t a) { a ^= a >> 16; a *= 0x7feb352d; a ^= a >> 15; a *= 0x846ca68b; a ^= a >> 16; return a; }
static float rn(uint32_t *s) { *s = *s * 747796405u + 2891336453u; return (hs(*s) >> 8) / 16777216.f; }
static V fib(int i, int n, float r) { float y = 1 - 2 * (i + .5f) / n, a = i * 2.39996f + r, s = sqrtf(1 - y * y); return (V){cosf(a) * s, y, sinf(a) * s}; }
static V nrm(int t) { float *p = P + t * 9, a[3], b[3]; for (int k = 0; k < 3; k++) { a[k] = p[3 + k] - p[k]; b[k] = p[6 + k] - p[k]; } V c = {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]}; float l = sqrtf(c.x * c.x + c.y * c.y + c.z * c.z); if (l < 1e-12) l = 1; return (V){c.x / l, c.y / l, c.z / l}; }
static float power(float *l, V p, V *u, float *dist) { V d = {l[0] - p.x, l[1] - p.y, l[2] - p.z}; float r = sqrtf(d.x * d.x + d.y * d.y + d.z * d.z), R = l[6]; if (r > R || r < .05f) return 0; *u = (V){d.x / r, d.y / r, d.z / r}; *dist = r; float k = 1 / (r * r * .4f + r * .9f + .35f) * (1 - r / R); if (l[10] > -1) { float c = -(u->x * l[7] + u->y * l[8] + u->z * l[9]); c = (c - l[10]) / (1 - l[10]); k *= c > 0 ? c * (2 - c) : 0; } return k; }
static int at(float x, float y, float z) { int i = lrintf((x - x0) / st), j = lrintf((z - z0) / st), k = lrintf((y - y00) / sy); i = i < 0 ? 0 : i >= nx ? nx - 1 : i; j = j < 0 ? 0 : j >= nz ? nz - 1 : j; k = k < 0 ? 0 : k >= ny ? ny - 1 : k; return i + nx * (j + nz * k); }
static void note(int32_t *s, int m) { for (int k = 0; k < 4; k++) if (s[k] >= 0 && (s[k] & m) == s[k]) return; for (int k = 0; k < 4; k++) if (s[k] >= 0 && (s[k] & m) == m) s[k] = -1; for (int k = 0; k < 4; k++) if (s[k] < 0) { s[k] = m; return; } }
int main(int c, char **v) {
  FILE *f = fopen(v[1], "rb"), *o = fopen(v[2], "wb"); int h[12]; float q[14]; if (!f || !o || !fread(h, 4, 12, f) || !fread(q, 4, 14, f)) return 1; nt = h[0]; nl = h[1]; nv = h[2]; nw = h[3]; nx = h[4]; ny = h[5]; nz = h[6]; rays = h[7]; nc = h[8]; seen = h[9]; door0 = h[10]; x0 = q[0]; y00 = q[1]; z0 = q[2]; st = q[3]; sy = q[4]; memcpy(sun, q + 5, 12); memcpy(sunc, q + 8, 12); memcpy(skyc, q + 11, 12);
#define RD(p, n) p = malloc((size_t)(n) * 4 + 4); if (fread(p, 4, n, f) != (size_t)(n)) return 2;
  RD(P, nt * 9) RD(A, nt * 3) RD(E, nt * 3) RD(K, nt) RD(L, nl * 11) RD(VX, nv * 6) RD(W, nw * 3)
  cen = malloc(nt * 12); ix = malloc(nt * 4); B = malloc(sizeof(Node) * nt * 2); for (int i = 0; i < nt; i++) { ix[i] = i; for (int k = 0; k < 3; k++) cen[i * 3 + k] = (P[i * 9 + k] + P[i * 9 + 3 + k] + P[i * 9 + 6 + k]) / 3; } build(0, nt); V S = {sun[0], sun[1], sun[2]};
  // contact shade
  float *ao = malloc(nv * 4 + 4);
#pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < nv; i++) { float *p = VX + i * 6; V N = {p[3], p[4], p[5]}, a = {p[0] + N.x * .02f, p[1] + N.y * .02f, p[2] + N.z * .02f}; float s = 0, w = 0; for (int r = 0; r < 64; r++) { V d = fib(r, 64, i * 1.7f); float cc = d.x * N.x + d.y * N.y + d.z * N.z; if (cc < .06f) continue; Hit t; w += cc; s += cc * (cast(a, d, 1.5f, 0, 0, 0, &t) ? powf(t.t / 1.5f, .7f) : 1); } ao[i] = s / w; }
  fwrite(ao, 4, nv, o); fprintf(stderr, "shade ");
  // what each place sees: per place and chunk up to four sets of doors that must be open (-1: none)
  uint8_t *vis = calloc(nt, 1); int32_t *pv = malloc((size_t)nw * nc * 16); memset(pv, 255, (size_t)nw * nc * 16);
#pragma omp parallel for schedule(dynamic, 8)
  for (int w = 0; w < nw; w++) { V p = {W[w * 3], W[w * 3 + 1], W[w * 3 + 2]}; for (int r = 0; r < seen; r++) { V d = fib(r, seen, w * .77f); Hit t; int m; if (!cast(p, d, 150, 0, 2, &m, &t)) continue; vis[t.i] = 1; if (!t.back) note(pv + ((size_t)w * nc + K[t.i]) * 4, m); for (int a = 0; a < 12; a++) if (m >> a & 1) note(pv + ((size_t)w * nc + door0 + a) * 4, 0); } }
#pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < nt; i++) if (!vis[i]) { V N = nrm(i); float *p = P + i * 9, *ce = cen + i * 3; uint32_t rs = hs(i + 1); int tries = 0; for (int e = 0; e < nw * 2 && tries < 140 && !vis[i]; e++) { int w = e < nw ? (int)(((uint64_t)e * 7919 + i) % nw) : (int)(rn(&rs) * nw); float dx = W[w * 3] - ce[0], dy = W[w * 3 + 1] - ce[1], dz = W[w * 3 + 2] - ce[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > (e < nw ? 200 : 3600) || dx * N.x + dy * N.y + dz * N.z < .01f) continue; tries++; int k = tries % 4; float u = k == 3 ? .333f : .1f, a[3]; for (int m = 0; m < 3; m++) { a[m] = k == 3 ? ce[m] : 0; if (k < 3) for (int z = 0; z < 3; z++) a[m] += p[z * 3 + m] * (z == k ? 1 - 2 * u : u); } a[0] += N.x * .004f; a[1] += N.y * .004f; a[2] += N.z * .004f; V d = {W[w * 3] - a[0], W[w * 3 + 1] - a[1], W[w * 3 + 2] - a[2]}; float l = sqrtf(d.x * d.x + d.y * d.y + d.z * d.z); d.x /= l; d.y /= l; d.z /= l; Hit t; int m; if (!cast((V){a[0], a[1], a[2]}, d, l, 0, 2, &m, &t)) vis[i] = 1; } }
  fwrite(vis, 1, nt, o); fwrite(pv, 16, (size_t)nw * nc, o); fprintf(stderr, "sight ");
  // light, two bounces and what the first one leaves in the grid
  size_t n = (size_t)nx * ny * nz; float *col = calloc(n, 12), *dir = calloc(n, 12), *prev = 0; uint8_t *bad = calloc(n, 1);
  for (int pass = 0; pass < 3; pass++) { int R = pass == 2 ? rays : rays / 4;
#pragma omp parallel for schedule(dynamic, 64)
    for (size_t g = 0; g < n; g++) { int i = g % nx, j = g / nx % nz, k = g / nx / nz; V p = {x0 + i * st, y00 + k * sy, z0 + j * st}; float s[3] = {0}, D[3] = {0}, tot = 0; int back = 0, open = 0; uint32_t rs = hs(g * 3 + pass + 7); float spin = rn(&rs) * 6.283f; int done = R;
      if (pass && bad[g] == 2) continue; bad[g] = 0; for (int r = 0; r < 24; r++) { Hit t; if (cast(p, fib(r, 24, spin), 60, 0, 0, 0, &t)) { if (t.back && t.t < 4) back++; } else open++; } if (back > 7) { bad[g] = 2; continue; }
      for (int r = 0; r < R; r++) { V d = fib(r, R, spin); Hit t; float l[3] = {0}; if (cast(p, d, 80, 0, 0, 0, &t)) { float *em = E + t.i * 3, *al = A + t.i * 3; if (em[0] + em[2] > 0) memcpy(l, em, 12); else { V N = nrm(t.i); if (t.back) N = (V){-N.x, -N.y, -N.z}; V a = {p.x + d.x * t.t + N.x * .03f, p.y + d.y * t.t + N.y * .03f, p.z + d.z * t.t + N.z * .03f}; int b = at(a.x + N.x * .35f, a.y + N.y * .35f, a.z + N.z * .35f); for (int m = 0; m < 3; m++) l[m] = prev ? prev[b * 3 + m] : 0; float cc = N.x * S.x + N.y * S.y + N.z * S.z; Hit u; if (cc > 0 && !cast(a, S, 90, 1, 1, 0, &u)) for (int m = 0; m < 3; m++) l[m] += sunc[m] * cc * .8f;
            float sum = 0, pick = 0; int got = -1; V gu = {0}; float gd = 0, gk = 0; for (int e = 0; e < nl; e++) { float *q = L + e * 11; if (fabsf(q[0] - a.x) > q[6] || fabsf(q[2] - a.z) > q[6]) continue; V u2; float dd, kk = power(q, a, &u2, &dd); if (kk <= 0) continue; float c2 = N.x * u2.x + N.y * u2.y + N.z * u2.z; if (c2 <= 0) continue; float w = kk * c2 * (q[3] + q[4] + q[5]); sum += w; if (rn(&rs) * sum < w) { got = e; gu = u2; gd = dd; gk = kk * c2; pick = w; } } if (got >= 0 && !cast(a, gu, gd > .45f ? gd - .4f : .05f, 1, 1, 0, &u)) for (int m = 0; m < 3; m++) l[m] += L[got * 11 + 3 + m] * gk * sum / pick; for (int m = 0; m < 3; m++) l[m] *= al[m]; } }
        else { float y = d.y < 0 ? 0 : d.y, gl = powf(1 - y, 3); for (int m = 0; m < 3; m++) l[m] = d.y < -.05f ? skyc[m] * .3f : skyc[m] * (.75f + .6f * gl); }
        for (int m = 0; m < 3; m++) if (l[m] > 9) l[m] = 9; float lum = (l[0] + l[1] + l[2]) / 3; tot += lum; for (int m = 0; m < 3; m++) s[m] += l[m]; D[0] += d.x * lum; D[1] += d.y * lum; D[2] += d.z * lum; }
      tot /= done; for (int m = 0; m < 3; m++) { s[m] /= done; D[m] /= done; }
      for (int e = 0; e < nl; e++) { V u; float dd, kk = power(L + e * 11, p, &u, &dd); Hit t; if (kk <= 0 || cast(p, u, dd > .45f ? dd - .4f : .05f, 1, 1, 0, &t)) continue; float *q = L + e * 11, lu = (q[3] + q[4] + q[5]) / 3; for (int m = 0; m < 3; m++) s[m] += q[3 + m] * kk * .3f; tot += kk * lu * .3f; D[0] += u.x * kk * lu * .3f; D[1] += u.y * kk * lu * .3f; D[2] += u.z * kk * lu * .3f; }
      for (int m = 0; m < 3; m++) { col[g * 3 + m] = s[m]; dir[g * 3 + m] = D[m] / (tot > 1e-6f ? tot : 1); } }
    // inside a wall there is no light: take the neighbours', level ones first so floors do not mix
    uint8_t *b = malloc(n); memcpy(b, bad, n); for (int it = 0; it < 6; it++) { uint8_t *b2 = malloc(n); memcpy(b2, b, n); for (size_t g = 0; g < n; g++) if (b[g]) { int i = g % nx, j = g / nx % nz, k = g / nx / nz; float w = 0, a[6] = {0}; for (int e = 0; e < 6; e++) { int X = i + (e == 0) - (e == 1), Z = j + (e == 2) - (e == 3), Y = k + (e == 4) - (e == 5); if (X < 0 || Z < 0 || Y < 0 || X >= nx || Z >= nz || Y >= ny) continue; size_t q = X + nx * (Z + (size_t)nz * Y); if (b[q]) continue; float ww = e < 4 ? 1 : .15f; w += ww; for (int m = 0; m < 3; m++) { a[m] += ww * col[q * 3 + m]; a[m + 3] += ww * dir[q * 3 + m]; } } if (w > 0) { for (int m = 0; m < 3; m++) { col[g * 3 + m] = a[m] / w; dir[g * 3 + m] = a[m + 3] / w; } b2[g] = 0; } } free(b); b = b2; } free(b);
    if (!prev) prev = malloc(n * 12); memcpy(prev, col, n * 12); fprintf(stderr, "light%d ", pass); }
  fwrite(col, 12, n, o); fwrite(dir, 12, n, o); fclose(o); return 0;
}
