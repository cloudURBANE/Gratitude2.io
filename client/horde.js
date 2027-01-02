// The faculty and their robots: how they walk, strike, climb, get hit and fall to bits. A pose is a list of joints in the world.
// Everything here writes into arrays that each body keeps, so a full horde makes no garbage.
import * as THREE from 'three';
import { A, U, geo, material } from './gfx.js';
import { ground, clamp, lerp, angDiff } from '../shared/world.js';
import { ST } from '../shared/sim.js';
const { sin, cos, exp, hypot, min, max, abs, PI, random: R } = Math, TAU = PI * 2, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), ease = u => (u = clamp(u, 0, 1)) * u * (3 - 2 * u), v3 = () => [0, 0, 0];
const set = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; return o; }, copy = (o, a) => set(o, a[0], a[1], a[2]), norm = o => { const l = hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; }, off = (o, a, d, k) => set(o, a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k), len = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mix = (o, a, b, t) => set(o, lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
const cross = (o, a, b) => set(o, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
// A frame is where something points: right, up, front. Yaw turns left, pitch leans forward, roll tips right.
const frame = () => ({ r: v3(), u: v3(), f: v3() });
function aimAt(F, yaw, pitch, roll) { const sy = sin(yaw), cy = cos(yaw), sp = sin(pitch), cp = cos(pitch), sr = sin(roll), cr = cos(roll), ux = -sp * sy, uz = -sp * cy; set(F.f, -cp * sy, -sp, -cp * cy); set(F.u, ux * cr + cy * sr, cp * cr, uz * cr - sy * sr); set(F.r, cy * cr - ux * sr, -cp * sr, -sy * cr - uz * sr); return F; }
const at = (o, p, F, x, y, z) => set(o, p[0] + F.r[0] * x + F.u[0] * y - F.f[0] * z, p[1] + F.r[1] * x + F.u[1] * y - F.f[1] * z, p[2] + F.r[2] * x + F.u[2] * y - F.f[2] * z);
// Two-part limb from a to c (pulled in if it is out of reach); the joint bends toward the pole.
function limb(o, a, c, l1, l2, px, py, pz) {
  let dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], D = hypot(dx, dy, dz) || 1e-4; const M = (l1 + l2) * 0.985, m = abs(l1 - l2) + 0.03; if (D > M || D < m) { const k = (D > M ? M : m) / D; dx *= k; dy *= k; dz *= k; D *= k; set(c, a[0] + dx, a[1] + dy, a[2] + dz); }
  dx /= D; dy /= D; dz /= D; const x = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(max(0, l1 * l1 - x * x)), k = px * dx + py * dy + pz * dz; px -= dx * k; py -= dy * k; pz -= dz * k; const q = h / (hypot(px, py, pz) || 1); return set(o, a[0] + dx * x + px * q, a[1] + dy * x + py * q, a[2] + dz * x + pz * q);
}

/* ---------- people ---------- */
// Joints: 0 hip 1 waist 2 neck 3 atlas 4 crown 5 hinge 6 chin, arms 7-10 11-14 (shoulder elbow wrist fingertip), legs 15-18 19-22 (hip knee ankle toe),
// 23 24 prop, 25 26 hat, 27-30 skirt tops, 31-34 skirt hems, 35-38 two things that dangle
const BONES = [[0, 1], [1, 2], [3, 4], [5, 6], [7, 8], [8, 9], [9, 10], [11, 12], [12, 13], [13, 14], [15, 16], [16, 17], [17, 18], [19, 20], [20, 21], [21, 22], [23, 24], [25, 26], [27, 31], [28, 32], [29, 33], [30, 34], [35, 36], [37, 38]], NJ = 39;
const DESERT = {                                        // eye colour, and outfits of [coat, second cloth, muffler or binding]
  teacher: { eye: [0.3, 1, 0.55], skin: [[[0.5, 0.44, 0.35], [0.4, 0.36, 0.31], [0.48, 0.2, 0.15]], [[0.36, 0.4, 0.36], [0.34, 0.32, 0.29], [0.52, 0.42, 0.28]], [[0.4, 0.4, 0.43], [0.42, 0.38, 0.33], [0.44, 0.18, 0.15]], [[0.5, 0.34, 0.25], [0.35, 0.33, 0.31], [0.36, 0.38, 0.36]]] },
  teacher2: { eye: [0.3, 1, 0.55], skin: [[[0.36, 0.33, 0.35], [0.3, 0.28, 0.3], [0.62, 0.52, 0.38]], [[0.44, 0.23, 0.2], [0.34, 0.28, 0.27], [0.6, 0.5, 0.38]], [[0.31, 0.37, 0.36], [0.28, 0.31, 0.31], [0.58, 0.52, 0.4]], [[0.45, 0.38, 0.29], [0.36, 0.31, 0.26], [0.6, 0.5, 0.36]]] },
  sub: { eye: [1, 0.62, 0.12], skin: [[[0.52, 0.18, 0.14], [0.5, 0.45, 0.36], [0.62, 0.55, 0.42]], [[0.26, 0.32, 0.42], [0.5, 0.45, 0.36], [0.6, 0.54, 0.42]]] },
  principal: { eye: [0.55, 0.42, 1], skin: [[[0.33, 0.3, 0.33], [0.27, 0.25, 0.27], [0.66, 0.48, 0.26]]] },
  bot: { eye: [1, 0.1, 0.05], skin: [[[1, 1, 1], [1, 1, 1], [1, 1, 1]]] },
};
// The same dead where it is cold: heavy winter wool, charcoal and oxblood and bottle green, and eyes like lamps under ice
const WINTER = {
  teacher: { eye: [0.35, 0.8, 1], skin: [[[0.4, 0.42, 0.46], [0.3, 0.3, 0.34], [0.52, 0.17, 0.14]], [[0.48, 0.22, 0.19], [0.32, 0.31, 0.34], [0.5, 0.45, 0.36]], [[0.28, 0.4, 0.34], [0.3, 0.29, 0.3], [0.52, 0.17, 0.14]], [[0.5, 0.42, 0.33], [0.28, 0.29, 0.33], [0.32, 0.38, 0.46]]] },
  teacher2: { eye: [0.35, 0.8, 1], skin: [[[0.31, 0.34, 0.42], [0.26, 0.27, 0.33], [0.62, 0.58, 0.5]], [[0.45, 0.2, 0.2], [0.32, 0.25, 0.27], [0.62, 0.56, 0.48]], [[0.4, 0.4, 0.39], [0.32, 0.31, 0.31], [0.6, 0.56, 0.48]], [[0.28, 0.36, 0.31], [0.25, 0.29, 0.27], [0.6, 0.56, 0.48]]] },
  sub: { eye: [1, 0.62, 0.12], skin: [[[0.5, 0.18, 0.15], [0.38, 0.37, 0.36], [0.6, 0.55, 0.46]], [[0.27, 0.33, 0.45], [0.4, 0.38, 0.35], [0.6, 0.55, 0.46]]] },
  principal: { eye: [0.55, 0.42, 1], skin: [[[0.27, 0.26, 0.31], [0.22, 0.22, 0.26], [0.62, 0.49, 0.28]]] }, bot: DESERT.bot,
};
export const LOOK = __SCHOOL__ ? WINTER : DESERT;
const GAIT = {                                               // metres per two steps, and how much more per m/s; share of time a foot is down; foot lift; forward lean; half the stance width
  teacher: { c: 0.8, cs: 0.35, duty: 0.63, lift: 0.07, lean: 0.27, wide: 0.105 }, sub: { c: 1.35, cs: 0.22, duty: 0.42, lift: 0.34, lean: 0.2, wide: 0.09 }, principal: { c: 1.35, cs: 0.36, duty: 0.62, lift: 0.11, lean: 0.17, wide: 0.16 },
};
const SPEC = {};
function spec(name) {                                        // the lengths of a body, read off its bones
  if (SPEC[name]) return SPEC[name]; const g = A.meta.rigs[name], L = i => len(g[i][0], g[i][1]), d = (i, k, j, q) => g[i][k].map((v, n) => v - g[j][q][n]);
  return SPEC[name] = { hip: g[0][0][1], s1: L(0), s2: L(1), nk: d(2, 0, 1, 1), sk: L(2), hi: d(3, 0, 2, 0), jw: d(3, 1, 3, 0), sh: d(4, 0, 1, 1), a1: L(4), a2: L(5), a3: L(6), th: d(10, 0, 0, 0), l1: L(10), l2: L(11), an: g[11][1][1], ft: d(12, 1, 12, 0), pr: L(16), pg: hypot(...d(16, 0, 6, 0)), ta: d(17, 0, 2, 0), tb: d(17, 1, 2, 0), ring: [18, 19, 20, 21].map(i => d(i, 0, 0, 0)), hem: [18, 19, 20, 21].map(i => d(i, 1, i, 0)), da: d(22, 0, 1, 1), dl: L(22), dl2: L(23) };
}
const F0 = frame(), F1 = frame(), F2 = frame(), FB = frame(), T0 = v3(), T1 = v3(), T2 = v3(), PD = v3(), HD = v3(), W3 = v3();
function newBody(e) {
  const bot = e.rig === 'bot'; e.P = Array.from({ length: bot ? 20 : NJ }, v3); e.up = Array.from({ length: bot ? 12 : BONES.length }, () => [0, 0, 1]); e.sph = Array.from({ length: bot ? 2 : 5 }, (_, i) => [0, 0, 0, 0.1, i ? 0 : 1]);
  return e.u = { x: e.x, y: e.y, z: e.z, vx: 0, vz: 0, sp: 0, ph: e.seed / TAU, rise: 9, was: -1, wind: 0, hit: 0, tear: 0, climb: 0, stun: 0, up: 0, set: 0, aim: 0, toss: 0, fl: 0, fv: 0, fy: 0, fyv: 0, hy: 0, hp: 0, last: 0, bad: e.seed > 3.1 ? 1 : 0, tilt: ((e.seed * 3.7) % 1 - 0.5) * 0.75, wild: (e.seed * 7.13) % 1, twitch: 0, tw: 0, fell: 0, haul: 0, foot: Array.from({ length: 4 }, () => ({ x: e.x, y: e.y, z: e.z, sx: e.x, sz: e.z, sw: 0, st: 0, w: 0, k: 0, h: 0 })), pn: new Float64Array(16), hang: [v3(), v3(), v3(), v3()], pop: 0, pp: v3(), pv: v3(), pu: v3(), px: v3(), spin: 0, flash: 0, first: true, dt: 0 };
}
function follow(e, u, dt) {                                  // speed from where the server says it is; a sudden jump means it dug down and came up elsewhere
  const dx = e.x - u.x, dz = e.z - u.z, far = hypot(dx, dz) > 1.6, st = e.st; u.x = e.x; u.z = e.z; u.y = e.y; if (far) { u.first = true; u.vx = u.vz = 0; } else { u.vx = damp(u.vx, clamp(dx / max(dt, 0.004), -9, 9), 9, dt); u.vz = damp(u.vz, clamp(dz / max(dt, 0.004), -9, 9), 9, dt); } u.sp = hypot(u.vx, u.vz);
  if (st === ST.rise && (u.was !== ST.rise || far)) u.rise = 0; if (u.was === ST.aim && st !== ST.aim) u.toss = 1; u.was = st; u.rise += dt;
  u.wind = damp(u.wind, st === ST.wind ? 1 : 0, st === ST.wind ? 11 : 7, dt); u.hit = damp(u.hit, st === ST.strike ? 1 : 0, st === ST.strike ? 26 : 8, dt); u.tear = damp(u.tear, st === ST.tear ? 1 : 0, 7, dt); u.climb = damp(u.climb, st === ST.climb ? 1 : 0, 8, dt); u.stun = damp(u.stun, st === ST.stun ? 1 : 0, st === ST.stun ? 16 : 7, dt); u.up = damp(u.up, st === ST.rise ? 1 : 0, st === ST.rise ? 30 : 6, dt); u.aim = damp(u.aim, st === ST.aim ? 1 : 0, 9, dt); u.toss = max(0, u.toss - dt * 2.6); u.fell = damp(u.fell, st === ST.fell ? 1 : 0, st === ST.fell ? 10 : 5, dt); u.haul = damp(u.haul, st === ST.haul ? 1 : 0, 9, dt);
  // being shot: a shove on a spring, so it rocks and settles. A head shot knocks the hat off
  if (e.hit > u.last + 0.3) { u.fv -= 7 + R() * 3; u.fyv += (R() - 0.5) * 16; if (!__ZENITH__ && e.head && !u.pop && e.rig !== 'bot') popHat(e, u); e.head = 0; } u.last = e.hit; const n = dt > 0.03 ? 2 : 1, d = dt / n; for (let k = 0; k < n; k++) { u.fv += (-u.fl * 170 - u.fv * 15) * d; u.fl += u.fv * d; u.fyv += (-u.fy * 140 - u.fyv * 12) * d; u.fy += u.fyv * d; }
}
function popHat(e, u) { const a = e.P[25], b = e.P[26]; u.pop = 0.001; copy(u.pp, a); norm(set(u.pu, b[0] - a[0], b[1] - a[1], b[2] - a[2])); set(u.pv, (R() - 0.5) * 2.4 + sin(e.yaw) * 1.5, 3.2 + R(), (R() - 0.5) * 2.4 + cos(e.yaw) * 1.5); set(u.px, R() - 0.5, 0.2, R() - 0.5); }
function flyHat(e, u, dt, D) { const p = u.pp, v = u.pv, a = D.ta, b = D.tb; u.pop += dt; v[1] -= 12 * dt; off(p, p, v, dt); if (p[1] < e.y + 0.07) { p[1] = e.y + 0.07; v[1] = abs(v[1]) * 0.35; v[0] *= 0.6; v[2] *= 0.6; } cross(T0, u.px, u.pu); off(u.pu, u.pu, T0, dt * 14 * min(1, hypot(v[0], v[2]) + abs(v[1]) * 0.4)); norm(u.pu); copy(e.P[25], p); e.P[25][1] -= max(0, u.pop - 2.2) * 0.4; off(e.P[26], e.P[25], u.pu, hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); set(e.up[17], u.pu[2], u.pu[0], u.pu[1]); }
// Feet stay where they were put down. For a blow the left one goes in front, and the right one comes through with it. Only the lifted one moves, to where the body will be when it lands. Setting off too late for a swing waits for the next one, and a stop puts a lifted foot down from where it was.
function step(e, u, i, side, c, duty, lift, T, still, near) {
  const f = u.foot[i], fw = still ? u.set * (i ? 1 : -1) * (e.st === ST.strike ? -1 : 1) : 0, gx = e.x + cos(e.yaw) * side - sin(e.yaw) * fw, gz = e.z - sin(e.yaw) * side - cos(e.yaw) * fw; if (u.first) { f.x = gx; f.z = gz; f.sw = 0; f.st = 0; }
  if (u.fell > 0.02) { f.x = lerp(f.x, gx, min(1, u.fell * 1.5)); f.z = lerp(f.z, gz, min(1, u.fell * 1.5)); f.st = f.sw = f.w = 0; }      // legs go with the body when it is thrown flat
  else if (u.haul > 0.3) { const q = 0.36 + (i ? 0.16 : -0.1) * sin(u.rise * 9 + e.id); f.x = gx - sin(e.yaw) * q; f.z = gz - cos(e.yaw) * q; f.st = f.sw = 0; f.w = max(0, sin(u.rise * 17 + i * 3)) * 0.05; }      // heels dug in and dragged
  else if (still) { const o = u.foot[i ^ 1], d = hypot(f.x - gx, f.z - gz); if ((f.sw && !f.st) || (!f.st && d > 0.17 && !o.st)) { f.st = 0.001; f.h = f.sw ? f.w : 0; f.sx = f.x; f.sz = f.z; f.sw = 0; } if (f.st) { f.st += u.dt * (e.st === ST.strike ? 7 : f.h || u.set > 0.1 ? 4.5 : 3); const w = min(1, f.st); f.x = lerp(f.sx, gx, ease(w)); f.z = lerp(f.sz, gz, ease(w)); f.w = f.h ? f.h * (1 - ease(w)) : sin(w * PI) * min(lift, 0.09); if (w >= 1) f.st = f.w = 0; } else f.w = damp(f.w, 0, 14, u.dt); }
  else if (c >= duty && (f.sw || (c - duty) / (1 - duty) < 0.35)) { f.st = 0; if (!f.sw) { f.sw = 1; f.sx = f.x; f.sz = f.z; } const w = (c - duty) / (1 - duty), lead = ((1 - w) * (1 - duty) + duty * 0.5) * T, k = ease(w); f.x = lerp(f.sx, gx + u.vx * lead, k); f.z = lerp(f.sz, gz + u.vz * lead, k); f.w = sin(Math.pow(w, 0.8) * PI) * lift; f.k = w; }
  else { f.st = 0; f.sw = 0; f.w = damp(f.w, 0, 30, u.dt); const d = hypot(f.x - gx, f.z - gz); if (d > 0.95) { f.x = gx + (f.x - gx) * 0.95 / d; f.z = gz + (f.z - gz) * 0.95 / d; } }
  f.y = near ? e.y + clamp(ground(f.x, f.z, e.y + 0.45) - e.y, -0.35, 0.45) : e.y; return f;
}
const to = (X, Y, Z, k) => { W3[0] += (X - W3[0]) * k; W3[1] += (Y - W3[1]) * k; W3[2] += (Z - W3[2]) * k; };
function poseMan(e, dt, t, eye, near) {
  const D = spec(e.rig), u = e.u || newBody(e), P = e.P, Y = e.up, K = GAIT[e.k], coach = e.k === 'sub', boss = e.k === 'principal', big = D.hip / 0.93; u.dt = dt; follow(e, u, dt);
  const { wind: W, hit: H, tear: Q, climb: C, stun: Z, up: G, aim: M } = u, run = coach ? 1 : clamp((u.sp - 2) / 2.2, 0, 1), yaw = e.yaw, still = u.sp < 0.22 || G > 0.5, cyc = K.c + u.sp * K.cs; u.set = (W > 0.15 || H > 0.15 ? 0.2 : (1 - u.sp) * 0.05) * big; if (!still) u.ph += u.sp * dt / cyc;
  const a = u.ph * TAU, s1 = sin(a), c1 = cos(a), mv = clamp(u.sp / 1.2, 0, 1), idle = sin(t * 1.5 + e.seed), limp = coach || boss ? 0 : 1 - run, duty = lerp(K.duty, 0.42, run), lift = K.lift + (coach ? 0 : run * 0.14), deep = u.rise < 1.25 ? (1 - ease(u.rise / 1.25)) * D.hip * 2.15 : 0;
  for (let i = 0; i < 2; i++) { const bad = u.bad === i ? limp : 0; step(e, u, i, (i ? -1 : 1) * K.wide * (1 + 0.15 * (1 - run)), ((u.ph + i * 0.5) % 1 + 1) % 1, duty - bad * 0.1 + limp * 0.03, lift * (1 - bad * 0.7), cyc / max(u.sp, 0.3), still, near); }
  const lame = limp * mv * max(0, u.bad ? -s1 : s1), lside = u.bad ? -1 : 1, bounce = coach ? abs(s1) * 0.085 * mv - 0.03 : -(abs(c1) ** 1.6) * (boss ? 0.05 : 0.038) * mv;
  // trunk
  const lean = K.lean + run * (coach ? 0.05 : 0.24) + lame * 0.12, pull = sin(t * 5 + e.seed), hipY = D.hip * (0.965 - (coach ? 0 : run * 0.04)) + bounce * big - lame * 0.055 - (W * (coach ? 0.16 : 0.07) + H * 0.12 + Z * 0.1 + Q * 0.03 + max(0, -u.fl) * 0.1) * big + idle * 0.006 - C * 0.3 - deep;
  aimAt(FB, yaw, 0, 0); set(T0, e.x, e.y, e.z); at(P[0], T0, FB, s1 * 0.05 * mv * big + (1 - mv) * (1 - G) * sin(t * 0.62 + e.seed * 2) * 0.034 * big, hipY, -H * 0.1 * big + W * 0.14 * big - run * 0.03);
  aimAt(F0, yaw + c1 * 0.13 * mv - W * 0.2 + H * 0.2, lean * 0.45 + H * 0.3 - W * 0.12 + C * 0.75 - Z * 0.15, -s1 * 0.05 * mv - lame * 0.1 * lside); at(P[1], P[0], F0, 0, D.s1, 0); copy(Y[0], F0.f);
  for (let i = 0; i < 4; i++) { const q = D.ring[i]; at(P[27 + i], P[0], F0, q[0], q[1], q[2]); copy(Y[18 + i], F0.f); }
  const twist = -c1 * (0.17 + run * 0.12) * mv - W * 0.5 + H * 0.55 + Q * pull * 0.3 + u.fy * 0.5 + M * 0.5 - u.toss * 0.7 + G * sin(t * 9 + e.seed) * 0.2;
  aimAt(F1, yaw + twist, lean + 0.06 + H * 0.5 - W * 0.62 + Q * (0.12 + 0.16 * pull) + C * 1.15 - Z * 0.55 + u.haul * (0.5 + 0.3 * sin(e.id * 1.7) + 0.13 * sin(t * 13 + e.id)) - u.fell * 0.25 + u.fl * 0.75 - M * 0.3 + u.toss * 0.5 + G * 0.1 + idle * 0.02, s1 * 0.1 * mv * (1 - run * 0.4) + lame * 0.14 * lside + u.tilt * 0.16 + Z * sin(t * 7) * 0.12); at(P[2], P[1], F1, 0, D.s2, 0); copy(Y[1], F1.f);
  // head: looks at the nearest ninja, lolls, now and then jerks
  if ((u.twitch -= dt) < 0) { u.twitch = 1.2 + R() * 3.5; u.tw = (R() - 0.5) * 1.3; } u.tw = damp(u.tw, 0, 5, dt); let wy = 0, wp = 0, dist = 99; if (eye) { const dx = eye.x - P[2][0], dy = eye.y - P[2][1] - 0.2 * big, dz = eye.z - P[2][2]; dist = hypot(dx, dz); wy = clamp(angDiff(yaw, Math.atan2(-dx, -dz)), -0.9, 0.9); wp = clamp(-Math.atan2(dy, dist), -0.5, 0.6); } u.hy = damp(u.hy, wy, 6, dt); u.hp = damp(u.hp, wp, 6, dt);
  aimAt(F2, yaw + u.hy * 0.85 + u.tw * 0.5 + twist * 0.25 + u.fy * 0.9 + G * sin(t * 8) * 0.3, u.hp + 0.08 + H * 0.35 - W * 0.38 - Z * 0.75 + u.fl * 1.3 + C * 0.25 + idle * 0.05 + (coach ? abs(s1) * 0.08 : 0) - G * 0.35, u.tilt * (1 - run * 0.5) + s1 * 0.09 * mv + u.tw * 0.35 + u.fy * 0.5 + Z * sin(t * 9) * 0.3);
  at(P[3], P[2], F1, D.nk[0], D.nk[1], D.nk[2]); at(P[4], P[3], F2, 0, D.sk, 0); const jaw = 0.06 + max(0, sin(t * 1.3 + e.seed * 3)) ** 6 * abs(sin(t * 23)) * 0.16 + W * 0.55 + H * 0.12 + Z * 0.5 + Q * 0.12 + G * 0.4 + u.toss * 0.4 + max(0, -u.fl) * 1.2, cj = cos(jaw), sj = sin(jaw);
  at(P[5], P[3], F2, D.hi[0], D.hi[1], D.hi[2]); at(P[6], P[5], F2, 0, D.jw[1] * cj + D.jw[2] * sj, D.jw[2] * cj - D.jw[1] * sj); copy(Y[2], F2.f); copy(Y[3], F2.u); if (!u.pop) { at(P[25], P[3], F2, D.ta[0], D.ta[1], D.ta[2]); at(P[26], P[3], F2, D.tb[0], D.tb[1], D.tb[2]); copy(Y[17], F2.f); } else flyHat(e, u, dt, D);
  // arms: where should each wrist be, measured from its shoulder in a body with 52 cm arms?
  const AL = (D.a1 + D.a2) / 0.52, close = 1 - clamp((dist - 2) / 7, 0, 1); aimAt(F0, yaw + twist * 0.6, lean * 0.3 + H * 0.2, 0); const rr = F0.r, ff = F0.f;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, o = 7 + i * 4, sw = s * sin(a - (coach ? 0 : 0.45)), S = P[o], E = P[o + 1], w = P[o + 2]; at(S, P[2], F1, D.sh[0] * s, D.sh[1] + G * 0.05, D.sh[2]);
    if (coach) { set(W3, s * 0.03 - sw * s * 0.05, -0.27 + sw * 0.14, -0.17 - sw * 0.29); to(s * 0.1, -0.47, -0.04 - sw * 0.1, 1 - mv); }
    else { set(W3, s * (0.075 + 0.015 * idle), -0.475 - 0.012 * abs(c1) * mv, -0.1 + sw * (0.12 + run * 0.2)); to(-s * 0.02 + s1 * 0.04, -0.17 + sin(a + i * 2.1) * 0.035 + (i ? u.tilt * 0.16 : 0), -0.4 - sw * 0.05, clamp((boss ? 0.12 : i ? 0.1 + u.wild * 0.3 : 0.06 + u.wild * 0.14) + close * close * (i ? 0.65 : 0.25), 0, 1)); if (boss) to(s * 0.16, -0.36, -0.24, 0.5); }
    to(s * 0.1, 0.24 + pull * s * 0.17, -0.38 + pull * s * 0.13, Q); to(s * 0.05, -0.36, -0.36, C); if (u.haul > 0.01) { const q = sin(e.id * 2.4 + i * 2.6 + t * (5 + e.id % 3)); to(s * (0.22 + 0.16 * sin(t * 6 + e.id + i)), 0.1 + 0.34 * q, -0.4 + 0.12 * q, u.haul); }; if (u.fell > 0.01) to(s * 0.4, 0.05 + sin(t * 7 + i * 2) * 0.1, -0.1, u.fell); if (Z > 0.01) to(s * 0.42, 0.02 + sin(t * 13 + i * 2) * 0.12, 0.05, Z);
    if (!i) { to(0.16, 0.42, 0.2, W); to(-0.16, -0.18, -0.5, H); if (boss) to(0.36, -0.2, -0.15, M); } else if (coach) { to(-0.28, 0.05, 0.12, W); to(-0.3, -0.2, 0.2, H); } else { to(-0.05, -0.05, -0.44, W); to(-0.2, -0.3, 0.12, H); if (boss) { to(-0.14, 0.5, 0.02, M); to(0.08, -0.12, -0.5, min(1, u.toss * 1.6) * (1 - M)); } }
    if (G > 0.01) { const r = clamp(u.rise / 1.25, 0, 1), up = 1 - ease((r - 0.3) / 0.25); to(s * 0.1 + sin(t * 11 + i * 3) * 0.05, 0.46, -0.16 + cos(t * 9 + i) * 0.07, G * up); if (up < 1) to(s * 0.2, max(-0.5, (e.y + 0.1 - S[1]) / AL), -0.22, G * (1 - up) * (1 - ease((r - 0.85) / 0.15))); }      // claws at the air, then pushes itself up
    at(w, S, F0, W3[0] * AL, W3[1] * AL, W3[2] * AL); const pz = 0.55 - (i ? 0 : W * 0.2); limb(E, S, w, D.a1, D.a2, rr[0] * s * 0.7 - ff[0] * pz, -0.45 - Q * 0.4 + W * 0.3, rr[2] * s * 0.7 - ff[2] * pz); norm(set(HD, w[0] - E[0], w[1] - E[1], w[2] - E[2]));
    if (!i) {                                                // the fist follows the thing it holds
      const px = -0.1 * mv * sw, pf = (coach || boss ? 0.5 : 0.9) - W * 1.35 + H * 1.1 + M * 0.4; norm(set(PD, rr[0] * px + ff[0] * pf, (coach ? 0.35 : boss ? -0.75 : -0.35) + sw * 0.12 * mv + W * 1.3 - H * 0.25 + Q * 0.8 + M * 0.4, rr[2] * px + ff[2] * pf)); off(HD, HD, PD, -0.85 * (HD[0] * PD[0] + HD[1] * PD[1] + HD[2] * PD[2])); norm(HD); off(P[10], w, HD, D.a3); copy(Y[6], PD);
      norm(cross(T0, PD, HD)); off(P[23], w, HD, D.pg * 0.95); off(P[23], P[23], T0, 0.02 * big); off(P[24], P[23], PD, D.pr); set(Y[16], -HD[0], -HD[1], -HD[2]);
    } else { const flat = clamp((w[1] - S[1]) / AL + 0.75, 0, 1); HD[1] += (W * 0.5 - Q * 0.5 - 0.25 - 0.1 * sin(t * 3 + e.seed)) * flat; off(HD, HD, ff, 0.25 * flat); norm(HD); off(P[14], w, HD, D.a3); set(Y[9], ff[0] * (1 - flat) + rr[0] * flat, 0.05, ff[2] * (1 - flat) + rr[2] * flat); }
    norm(set(T2, E[0] - (S[0] + w[0]) / 2, E[1] - (S[1] + w[1]) / 2, E[2] - (S[2] + w[2]) / 2)); copy(Y[4 + i * 3], T2); copy(Y[5 + i * 3], T2);
  }
  // legs
  aimAt(FB, yaw + c1 * 0.13 * mv, 0, -s1 * 0.05 * mv); const F = FB.f, r = FB.r;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, o = 15 + i * 4, f = u.foot[i], h = P[o], k = P[o + 1], n = P[o + 2], bad = u.bad === i ? limp : 0; at(h, P[0], FB, D.th[0] * s, D.th[1], D.th[2]); const L = hypot(D.ft[0], D.ft[2]), c = ((u.ph + i * 0.5) % 1 + 1) % 1, dy = duty - bad * 0.1 + limp * 0.03, w = c / dy, toe = 0.62 * (1 - bad * 0.6), dip = C * 0.7 + (1 - max(C, Z, u.fell)) * mv * (still ? 0 : f.sw ? lerp(toe, -0.3, ease(f.k)) : w < 0.14 ? -0.3 * (1 - w / 0.14) : toe * ease((w - 0.58) / 0.42)), cd = cos(dip), up = max(0, sin(dip)) * L; set(n, f.x + F[0] * (1 - cd) * L, f.y + D.an + f.w * (f.sw ? 0.85 : 1) + up - deep, f.z + F[2] * (1 - cd) * L);
    if (C > 0.02) { const l = i ? 0.42 : -0.3; n[0] = lerp(n[0], h[0] - F[0] * l, C); n[1] = lerp(n[1], h[1] - (i ? 0.5 : 0.38) * big, C); n[2] = lerp(n[2], h[2] - F[2] * l, C); }
    const out = 0.12 - bad * 0.2 + Z * 0.5; limb(k, h, n, D.l1, D.l2, F[0] + r[0] * s * out, 0.05, F[2] + r[2] * s * out); norm(set(T2, (h[0] + n[0]) / 2 - k[0], (h[1] + n[1]) / 2 - k[1], (h[2] + n[2]) / 2 - k[2])); copy(Y[10 + i * 3], T2); copy(Y[11 + i * 3], T2);
    const turn = s * (0.12 - bad * 0.35); set(P[o + 3], n[0] + (F[0] + r[0] * turn) * L * cd, n[1] + D.ft[1] * cd - sin(dip) * L, n[2] + (F[2] + r[2] * turn) * L * cd); set(Y[12 + i * 3], 0, 1, 0);
  }
  // cloth: each panel swings on a spring, pushed out by the knees, dragged by speed and wind
  for (let i = 0; i < 4; i++) {
    const s = i & 1 ? -1 : 1, front = i < 2, hm = D.hem[i], L = hypot(hm[0], hm[1], hm[2]), p = P[27 + i], j = 15 + (i & 1) * 4, h = P[j], kn = P[j + 1], an = P[j + 2], rc = min(1, L / D.l1), kf = ((kn[0] - h[0]) * F[0] + (kn[2] - h[2]) * F[2]) / D.l1 * rc, af = ((an[0] - h[0]) * F[0] + (an[2] - h[2]) * F[2]) / D.hip * rc, blow = (boss ? 0.09 : 0.03) * (sin(t * 2.3 + i * 1.7 + e.seed) + 0.6 * sin(t * 3.9 + i)), drag = (front ? 0.012 : 0.05) * min(1.6, L);
    const push = front ? max(0, kf * 0.95, af * 0.9) + 0.02 : min(0, af * 0.9, kf * 0.4) - 0.03 - W * 0.05, side = s * (0.05 + blow * 0.8), tx = F[0] * push + r[0] * side - u.vx * drag, tz = F[2] * push + r[2] * side - u.vz * drag, v = u.pn, o = i * 4, n = dt > 0.025 ? 2 : 1, d = dt / n; if (u.first) { v[o] = tx; v[o + 1] = tz; v[o + 2] = v[o + 3] = 0; }
    for (let k = 0; k < n; k++) { v[o + 2] += ((tx - v[o]) * 130 - v[o + 2] * 11) * d; v[o + 3] += ((tz - v[o + 1]) * 130 - v[o + 3] * 11) * d; v[o] += v[o + 2] * d; v[o + 1] += v[o + 3] * d; }
    const hx = clamp(v[o], -0.8, 0.8), hz = clamp(v[o + 1], -0.8, 0.8), hy = Math.sqrt(max(0.2, 1 - hx * hx - hz * hz)), l = L / hypot(hx, hy, hz); set(P[31 + i], p[0] + hx * l, p[1] - hy * l, p[2] + hz * l);
  }
  // whistle, or the mouths of the headmaster's sleeves
  if (boss) { mix(P[35], P[8], P[9], 0.35); mix(P[37], P[12], P[13], 0.35); } else at(P[35], P[2], F1, D.da[0], D.da[1], D.da[2]);
  for (let i = 0; i < 2; i++) {
    if (i && !boss) { copy(P[37], P[35]); copy(P[38], P[36]); break; } const p = P[35 + i * 2], L = i ? D.dl2 : D.dl, h = u.hang[i * 2], g = u.hang[i * 2 + 1]; if (u.first || len(h, p) > 2) { set(h, p[0], p[1] - L, p[2]); copy(g, h); } const kd = exp(-3.2 * dt), x = h[0], y = h[1], z = h[2]; h[0] += (x - g[0]) * kd; h[1] += (y - g[1]) * kd - 14 * dt * dt; h[2] += (z - g[2]) * kd; set(g, x, y, z);
    set(T1, h[0] - p[0], h[1] - p[1], h[2] - p[2]); if (!boss) { const k = T1[0] * F1.f[0] + T1[1] * F1.f[1] + T1[2] * F1.f[2]; if (k < 0) off(T1, T1, F1.f, -k); } norm(T1); off(h, p, T1, L); copy(P[36 + i * 2], h); copy(Y[22 + i], boss ? F : F1.f);
  }
  // knocked flat: the whole figure goes over backwards about its heels and lies there
  if (u.fell > 0.01) { const A = u.fell * 1.5, ca = cos(A), sa = sin(A), fx = -sin(yaw), fz = -cos(yaw), tip = (v, x, y, z, lo) => { const X = v[0] - x, Yy = v[1] - y, Zz = v[2] - z, f = X * fx + Zz * fz, g = f * ca - Yy * sa; v[0] = x + X + fx * (g - f); v[1] = y + max(lo, Yy * ca + f * sa); v[2] = z + Zz + fz * (g - f); }; for (let i = 0; i < P.length; i++) tip(P[i], e.x, e.y, e.z, min(RAD[i], P[i][1] - e.y)); for (const v of Y) tip(v, 0, 0, 0, -9); }
  u.first = false; const q = e.sph; ball(q[0], P[3], P[4], 0.5, 0.155 * big); ball(q[1], P[1], P[2], 0.62, 0.235 * big); ball(q[2], P[0], P[1], 0.3, 0.2 * big); ball(q[3], P[16], P[20], 0.5, 0.19 * big); ball(q[4], P[17], P[21], 0.5, 0.17 * big);
}
const ball = (o, a, b, k, r) => { mix(o, a, b, k); o[3] = r; };

/* ---------- robots ---------- */
// Joints: 0 1 body 2 3 blade 4 5 crank 6 7 eye, then four legs of hip, knee, foot
const BB = [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [9, 10], [11, 12], [12, 13], [14, 15], [15, 16], [17, 18], [18, 19]], MID = 0.312;
function poseBot(e, dt, t, near) {
  const g = A.meta.rigs.bot, u = e.u || newBody(e), P = e.P, Y = e.up, D = SPEC.bot ||= g.map(b => len(b[0], b[1])); u.dt = dt; follow(e, u, dt); const { wind: W, hit: H, tear: Q, climb: C, stun: Z } = u, mv = clamp(u.sp / 1.5, 0, 1), still = u.sp < 0.3, cyc = 0.62 + u.sp * 0.05, a = u.ph * TAU; if (!still) u.ph += u.sp * dt / cyc; u.spin += dt * (3 + u.sp * 5 + W * 30);
  const zig = sin(t * 6.3 + e.seed * 5) * 0.16 * mv * (1 - H), sx = cos(e.yaw) * zig, sz = -sin(e.yaw) * zig, hop = H > 0.05 ? sin(min(1, H) * PI * 0.62) * 0.34 : 0, dig = u.rise < 0.9 ? 1 - ease(u.rise / 0.9) : 0, deep = dig * 0.75, yaw = e.yaw + cos(t * 6.3 + e.seed * 5) * 0.34 * mv * (1 - H) + dig * 9 + u.fy * 0.6 + Z * sin(t * 21) * 0.4;      // comes up like a drill
  aimAt(F0, yaw, W * -0.42 + H * 0.45 + Q * (0.1 + 0.18 * sin(t * 17)) + C * 0.3 + u.fl * 0.8 + sin(a * 2) * 0.05 * mv, sin(a) * 0.08 * mv + Z * sin(t * 13) * 0.35 - zig * 0.9); set(T0, e.x + sx - sin(e.yaw) * H * 0.3, e.y + MID + hop + abs(sin(a)) * 0.025 * mv - W * 0.08 + (W + Q) * sin(t * 47) * 0.012 - deep + sin(t * 3 + e.seed) * 0.006, e.z + sz - cos(e.yaw) * H * 0.3);
  for (let i = 0; i < 4; i++) { const p = g[i][0], q = g[i][1]; at(P[i * 2], T0, F0, p[0], p[1] - MID, p[2]); at(P[i * 2 + 1], T0, F0, q[0], q[1] - MID, q[2]); copy(Y[i], F0.u); }
  set(T1, P[3][0] - P[2][0], P[3][1] - P[2][1], P[3][2] - P[2][2]); norm(T1); off(T1, T1, F0.u, clamp(W * 0.95 + Q * (0.4 + 0.4 * sin(t * 17)) - H, 0, 1) * 0.8); norm(T1); off(P[3], P[2], T1, D[1]);      // the blade opens like a jaw
  const cs = cos(u.spin), sn = sin(u.spin); set(Y[2], F0.u[0] * cs + F0.r[0] * sn, F0.u[1] * cs + F0.r[1] * sn, F0.u[2] * cs + F0.r[2] * sn); const cy = cos(yaw), sy = sin(yaw), air = clamp(hop * 3 + C + Z * 0.6, 0, 1);
  for (let i = 0; i < 4; i++) {
    const s = i & 1 ? -1 : 1, z = i < 2 ? -1 : 1, o = 8 + i * 3, h = g[4 + i * 2][0], f = u.foot[i], c = ((u.ph + (i === 0 || i === 3 ? 0 : 0.5)) % 1 + 1) % 1, gx = e.x + sx + cy * 0.285 * s + sy * 0.265 * z, gz = e.z + sz - sy * 0.285 * s + cy * 0.265 * z; at(P[o], T0, F0, h[0], h[1] - MID, h[2]); if (u.first) { f.x = gx; f.z = gz; f.w = 0; f.sw = 0; }
    if (still || u.rise < 1) { const d = hypot(f.x - gx, f.z - gz), k = d > 0.08 ? 18 : 2; f.x = damp(f.x, gx, k, dt); f.z = damp(f.z, gz, k, dt); f.w = min(0.08, d * 0.7) + (i < 2 ? W * 0.05 : 0) + max(0, sin(t * 5 + i * 2 + e.seed) - 0.93) * 0.8; }
    else if (c >= 0.5) { if (!f.sw) { f.sw = 1; f.sx = f.x; f.sz = f.z; } const w = c * 2 - 1, l = ((1 - w) * 0.5 + 0.25) * cyc / u.sp; f.x = lerp(f.sx, gx + u.vx * l, ease(w)); f.z = lerp(f.sz, gz + u.vz * l, ease(w)); f.w = sin(w * PI) * 0.11; } else { f.sw = 0; f.w = 0; }
    f.y = near ? e.y + clamp(ground(f.x, f.z, e.y + 0.3) - e.y, -0.2, 0.3) : e.y; const n = P[o + 2]; set(n, f.x, f.y + f.w - deep, f.z); if (air > 0.02) { at(T1, P[o], F0, s * 0.2, -0.2 + Z * sin(t * 19 + i) * 0.12, z * (0.14 + hop * 0.5)); mix(n, n, T1, air); }
    limb(P[o + 1], P[o], n, D[4 + i * 2], D[5 + i * 2], F0.r[0] * s * 0.5, 1, F0.r[2] * s * 0.5); copy(Y[4 + i * 2], F0.u); set(Y[5 + i * 2], F0.r[0] * s, 0.4, F0.r[2] * s);
  }
  u.first = false; u.flash = W > 0.1 ? 0.5 + 0.5 * sin(t * 40) : 0; const q = e.sph; ball(q[0], P[0], P[1], 0.75, 0.2); ball(q[1], P[0], P[1], 0.2, 0.24);
}
export const pose = (e, dt, t, eye, near) => (e.rig === 'bot' ? poseBot(e, dt, t, near) : poseMan(e, dt, t, eye, near));
export function write(B, r, e) { const L = e.rig === 'bot' ? BB : BONES, P = e.P, Y = e.up; for (let i = 0; i < L.length; i++) B.bone(r, i, P[L[i][0]], P[L[i][1]], Y[i], 1); }

/* ---------- falling to bits ---------- */
// The clothes stay together and crumple; skull, jaw, hat and whatever was in the hand go their own way. Third number: only keeps apart, never pulls together.
const TIES = [[0, 1], [1, 2], [2, 7], [2, 11], [7, 11], [1, 7], [1, 11], [0, 15], [0, 19], [15, 19], [1, 15], [1, 19], [0, 2, 0.4], [7, 8], [8, 9], [11, 12], [12, 13], [15, 16], [16, 17], [19, 20], [20, 21], [9, 10], [13, 14], [17, 18], [21, 22], [16, 18, 0.8], [20, 22, 0.8], [3, 4], [3, 5], [4, 5], [5, 6], [23, 24], [25, 26], [0, 27], [0, 28], [0, 29], [0, 30], [1, 27], [1, 28], [1, 29], [1, 30], [27, 28], [29, 30], [27, 29], [28, 30], [27, 31], [28, 32], [29, 33], [30, 34], [31, 32], [33, 34], [31, 33, 0.6], [32, 34, 0.6], [2, 35], [1, 35], [35, 36], [2, 37], [1, 37], [37, 38], [7, 9, 0.35], [11, 13, 0.35], [15, 17, 0.35], [19, 21, 0.35]];
const ZENITH_TIES = [...TIES, [2, 3], [2, 4], [3, 25], [4, 26]], BT = [[0, 1], [2, 3], [4, 5], [6, 7], ...[8, 11, 14, 17].flatMap(i => [[i, i + 1], [i + 1, i + 2], [i, i + 2, 0.4]])], RAD = Array.from({ length: NJ }, (_, i) => (i < 2 ? 0.1 : i === 2 ? 0.07 : i < 5 ? 0.1 : i < 7 ? 0.03 : i < 15 ? 0.045 : i < 23 ? 0.055 : i < 25 ? 0.03 : i < 27 ? 0.08 : i < 31 ? 0.05 : 0.02)), LOOSE = i => (i > 2 && i < 7) || (i > 22 && i < (__ZENITH__ ? 25 : 27)), G16 = 13 * 0.016 * 0.016;
export class Collapse {
  constructor(e, vx, vz, big, up = 0) {
    const P = this.P = e.P, bot = this.bot = e.rig === 'bot', L = this.L = bot ? BT : __ZENITH__ ? ZENITH_TIES : TIES, J = v3(); this.O = new Float64Array(P.length * 3); this.D = new Float64Array(L.length); this.t = 0; this.acc = 0; this.floor = e.y; this.down = false; this.up = e.up; this.w = e.up.map(() => [(R() - 0.5) * 14, (R() - 0.5) * 6, (R() - 0.5) * 14]);
    for (let i = 0; i < L.length; i++) this.D[i] = len(P[L[i][0]], P[L[i][1]]);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], h = clamp((p[1] - e.y) / 1.4, 0, 1.5), k = big ? 1.5 : 1; if (up) { const w = bot ? 0.9 : LOOSE(i) ? 1 : 0.5 + 0.45 * min(1, h), s = 2 + min(4, abs(vx) + abs(vz)) * 0.8; set(J, vx * w + (R() - 0.5) * s, up * (0.6 + 0.5 * h) + (R() - 0.3) * s * 0.7, vz * w + (R() - 0.5) * s); } else if (bot) { if (i > 7 ? (i - 8) % 3 === 0 : !(i & 1)) set(J, vx * 0.4 + (p[0] - e.x) * 13 + (R() - 0.5) * 2, 2.6 + R() * 2, vz * 0.4 + (p[2] - e.z) * 13 + (R() - 0.5) * 2); } else if (LOOSE(i)) { if (i & 1) { const f = i < 5 ? 0.75 : 0.5; set(J, vx * f + (R() - 0.5) * 1.3, (i < 5 ? 0.9 : i < 7 ? 1 : i < 25 ? 0.8 : 1.7) + R() * 0.6, vz * f + (R() - 0.5) * 1.3); } } else set(J, vx * h * 0.78 + (R() - 0.5) * 0.6, 0.35 * h - 0.4, vz * h * 0.78 + (R() - 0.5) * 0.6);
      for (let q = 0; q < 3; q++) this.O[i * 3 + q] = p[q] - J[q] * k * 0.016 * (0.85 + R() * 0.3);
    }
  }
  step(dt) {
    const { P, O, L, D, bot } = this; this.t += dt; this.acc = min(this.acc + dt, 0.05); let slam = false;
    while (this.acc >= 0.016) {
      this.acc -= 0.016; const fold = bot ? 1 : 1 - 0.46 * ease((this.t - 0.3) / 0.7); for (let i = 0; i < P.length; i++) { const p = P[i], o = i * 3; for (let k = 0; k < 3; k++) { const v = (p[k] - O[o + k]) * 0.992; O[o + k] = p[k]; p[k] += v; } p[1] -= G16; }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < L.length; i++) { const q = L[i], a = P[q[0]], b = P[q[1]]; let l = D[i]; if (!bot) l *= i < 13 ? fold : i < 21 ? 0.5 + 0.5 * fold : 1; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = hypot(dx, dy, dz) || 1e-5; if (q[2]) { l *= q[2]; if (d > l) continue; } const k = (d - l) / d * 0.5; a[0] += dx * k; a[1] += dy * k; a[2] += dz * k; b[0] -= dx * k; b[1] -= dy * k; b[2] -= dz * k; }
        for (let i = 0; i < P.length; i++) { const p = P[i], g = this.floor + (bot ? (i < 2 ? 0.13 : 0.03) : RAD[i]), o = i * 3; if (p[1] >= g) continue; const v = p[1] - O[o + 1]; p[1] = g; if (!it) { O[o + 1] = g + v * (bot || LOOSE(i) ? 0.42 : 0.05); if (i < 3 && !this.down) slam = this.down = true; } O[o] += (p[0] - O[o]) * 0.12; O[o + 2] += (p[2] - O[o + 2]) * 0.12; }
      }
      const g = exp(-(this.t > 0.7 ? 6 : 1.2) * 0.016); for (let i = 0; i < this.w.length; i++) if (bot ? i < 4 || !(i & 1) : i === 2 || i === 3 || i === 16 || i === 17) { const u = this.up[i], w = this.w[i]; cross(T0, w, u); off(u, u, T0, 0.016); norm(u); w[0] *= g; w[1] *= g; w[2] *= g; }
    }
    return slam;
  }
  sink(y) { for (const p of this.P) p[1] -= y; }
}
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), VP = new THREE.Vector3(), VS = new THREE.Vector3();
export class Bits {                                          // loose bones or gears that bounce and settle
  constructor(name, n, scene) { this.n = n; this.i = 0; const m = this.m = new THREE.InstancedMesh(geo(name), material(name), n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; scene.add(m); this.q = Array.from({ length: n }, () => ({ t: 9, p: v3(), v: v3(), r: v3(), w: v3(), f: 0, s: 1 })); }
  toss(x, y, z, vx, vy, vz, floor, s = 1) { const b = this.q[this.i = (this.i + 1) % this.n]; b.t = 0; set(b.p, x, y, z); set(b.v, vx, vy, vz); set(b.r, R() * 6, R() * 6, R() * 6); set(b.w, (R() - 0.5) * 22, (R() - 0.5) * 12, (R() - 0.5) * 22); b.f = floor; b.s = s * (0.75 + R() * 0.5); }
  frame(dt) {
    let c = 0; for (const b of this.q) {
      if (b.t > 3.2) continue; b.t += dt; b.v[1] -= 13 * dt; off(b.p, b.p, b.v, dt); const g = b.f + 0.025 * b.s; if (b.p[1] < g) { b.p[1] = g; b.v[1] = abs(b.v[1]) > 1 ? -b.v[1] * 0.42 : 0; b.v[0] *= 0.62; b.v[2] *= 0.62; b.w[0] *= 0.5; b.w[1] *= 0.6; b.w[2] *= 0.5; if (!b.v[1]) { b.r[0] = damp(b.r[0], Math.round(b.r[0] / PI) * PI, 14, dt); b.r[2] = damp(b.r[2], Math.round(b.r[2] / PI) * PI, 14, dt); } } off(b.r, b.r, b.w, dt);
      M4.compose(VP.set(b.p[0], b.p[1] - max(0, b.t - 2.4) * 0.12, b.p[2]), QT.setFromEuler(EU.set(b.r[0], b.r[1], b.r[2])), VS.setScalar(b.s)); this.m.setMatrixAt(c++, M4);
    } this.m.count = c; this.m.visible = c > 0; if (c) this.m.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const b of this.q) b.t = 9; }
}
export class Globes {                                        // in the headmaster's hand, and on their way
  constructor(scene) { const m = this.m = new THREE.InstancedMesh(geo('globe'), material('globe'), 10); m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); }
  begin() { this.m.count = 0; this.m.visible = false; }
  add(x, y, z, spin, s = 1) { if (this.m.count >= 10) return; M4.compose(VP.set(x, y, z), QT.setFromEuler(EU.set(0.4 + spin * 0.37, spin, 0.2)), VS.setScalar(s)); this.m.setMatrixAt(this.m.count++, M4); this.m.visible = true; this.m.instanceMatrix.needsUpdate = true; }
}
// A small halo on every eye: one draw call, never smaller than three pixels, so a horde can be counted from across the courtyard.
export class Halos {
  constructor(n, scene) {
    this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.BufferAttribute(new Float32Array(n * 3), 3); for (const b of [this.p, this.c]) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.p); g.setAttribute('position', this.c);
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uRes: U.uRes }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 aP; uniform vec2 uRes; varying vec3 c; void main(){ vec4 v=viewMatrix*vec4(aP.xyz,1.); float d=max(-v.z,.2); v.xyz*=1.-min(.07/d,.3); gl_Position=projectionMatrix*v; float s=aP.w*projectionMatrix[1][1]*uRes.y*.5/d, k=max(s,3.2); gl_PointSize=min(k,120.); c=position*min(1.,.35+.65*s/k); }', fragmentShader: 'varying vec3 c; void main(){ float e=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(c*(e*e*.5+pow(e,6.)*.9),1.); }' })); this.m.frustumCulled = false; this.m.renderOrder = 4; scene.add(this.m);
  }
  begin() { this.i = 0; }
  add(x, y, z, size, c, k) { if (this.i >= this.n || k <= 0.01) return; this.p.setXYZW(this.i, x, y, z, size); this.c.setXYZ(this.i++, c[0] * k, c[1] * k, c[2] * k); }
  end() { this.g.setDrawRange(0, this.i); this.m.visible = this.i > 0; if (this.i) this.p.needsUpdate = this.c.needsUpdate = true; }
  eyes(e, eye, k) {
    const P = e.P, c = LOOK[e.rig].eye, bot = e.rig === 'bot', o = bot ? P[7] : P[4], f = bot ? norm(set(T0, o[0] - P[6][0], o[1] - P[6][1], o[2] - P[6][2])) : e.up[2], x = eye.x - o[0], y = eye.y - o[1], z = eye.z - o[2], v = clamp((f[0] * x + f[1] * y + f[2] * z) / (hypot(x, y, z) || 1) * 2.2 + 0.1, 0, 1) * k;
    if (bot) return this.add(o[0] + f[0] * 0.03, o[1] + f[1] * 0.03, o[2] + f[2] * 0.03, 0.34 + e.u.flash * 0.3, c, v * (0.8 + e.u.flash)); const b = P[3], q = len(b, o) / 0.255, up = norm(set(T0, o[0] - b[0], o[1] - b[1], o[2] - b[2])), r = cross(T1, f, up), h = 0.115 * q, d = 0.095 * q, w = 0.038 * q; for (let s = -w; s < w * 1.1; s += w * 2) this.add(b[0] + up[0] * h + f[0] * d + r[0] * s, b[1] + up[1] * h + f[1] * d + r[1] * s, b[2] + up[2] * h + f[2] * d + r[2] * s, (__ZENITH__ ? .105 : .15) * min(q, 1.1) * (1 + e.u.wind * 0.6), c, v * (e.k === 'principal' ? 0.4 : __ZENITH__ ? .32 : .55) * (1 + e.u.wind * 0.8));
  }
}
