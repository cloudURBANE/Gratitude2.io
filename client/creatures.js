import { me } from './state.js';
// Every moving body. A pose is just a list of joint positions in the world; bones stretch between them.
// That makes the same rig serve hand-made animation, foot planting and ragdolls. The faculty and robots live in horde.js.
import * as THREE from 'three';
import { A, U, geo, material, depthOf, LOW } from './gfx.js';
import { terrain, ground, clamp, lerp, angDiff } from '../shared/world.js';
import { STAT, ST, KINDS, FIRST_DRAGON } from '../shared/sim.js';
import { sculptFrost, FROST_SKIN } from './frost.js';
import { pose, write, Collapse, Bits, Globes, Halos, LOOK } from './horde.js';
const { sin, cos, exp, hypot, min, max, abs, PI } = Math, damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), ease = u => u * u * (3 - 2 * u);
const norm = v => { const l = hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], len = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), off = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

export class Batch {                                         // all creatures of one kind, one draw call. `far` draws the light version; shadows always do
  constructor(name, max, scene, shadow, far) {
    const rig = this.rig = A.meta.rigs[name].map(([a, b, up]) => { const z = norm(sub(b, a)), x = norm(cross(up, z)), y = cross(z, x); return { a, len: len(a, b), x, y, z }; }); this.w = 4 + rig.length * 3; this.data = new Float32Array(this.w * max * 4); this.max = max;
    this.tex = new THREE.DataTexture(this.data, this.w, max, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.tex.onUpdate = () => { this.tex.onUpdate = null; this.sent = true; }; const base = geo(name), make = index => { const g = new THREE.InstancedBufferGeometry(); g.index = index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = 0; return g; }, light = base.far || base.index, g = this.g = make(far ? light : base.index), sg = this.sg = far || light === base.index ? g : make(light);
    this.mesh = new THREE.Mesh(g, material(name, { SKIN: '' }, { uBones: { value: this.tex } })); this.mesh.frustumCulled = false; scene.add(this.mesh); this.cast = new THREE.Mesh(sg, depthOf(name, { SKIN: '' }, { uBones: { value: this.tex } })); this.cast.frustumCulled = false; shadow.add(this.cast);
  }
  begin() { this.n = 0; }
  row(c0, c1, c2, c3, hit, glow, burn) { if (this.n >= this.max) return -1; const r = this.n++, o = r * this.w * 4, d = this.data; d[o] = c0[0]; d[o + 1] = c0[1]; d[o + 2] = c0[2]; d[o + 3] = hit; d[o + 4] = c1[0]; d[o + 5] = c1[1]; d[o + 6] = c1[2]; d[o + 7] = glow; d[o + 8] = c2[0]; d[o + 9] = c2[1]; d[o + 10] = c2[2]; d[o + 11] = burn; d[o + 12] = c3[0]; d[o + 13] = c3[1]; d[o + 14] = c3[2]; return r; }
  bone(r, i, a, b, up, S = 1) {
    const q = this.rig[i]; let zx = b[0] - a[0], zy = b[1] - a[1], zz = b[2] - a[2]; const l = hypot(zx, zy, zz) || 1e-6; zx /= l; zy /= l; zz /= l; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; const k = 1 / (hypot(xx, xy, xz) || 1e-6); xx *= k; xy *= k; xz *= k; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, s = l / q.len, X = q.x, Y = q.y, Z = q.z, A = q.a, D = this.data; let o = (r * this.w + 4 + i * 3) * 4;
    for (let k = 0; k < 3; k++) { const p = (k === 0 ? xx : k === 1 ? xy : xz) * S, u = (k === 0 ? yx : k === 1 ? yy : yz) * S, w = (k === 0 ? zx : k === 1 ? zy : zz) * s, m0 = p * X[0] + u * Y[0] + w * Z[0], m1 = p * X[1] + u * Y[1] + w * Z[1], m2 = p * X[2] + u * Y[2] + w * Z[2]; D[o++] = m0; D[o++] = m1; D[o++] = m2; D[o++] = a[k] - m0 * A[0] - m1 * A[1] - m2 * A[2]; }
  }
  end() { this.g.instanceCount = this.sg.instanceCount = this.n; this.mesh.visible = this.cast.visible = this.n > 0; if (this.n) { if (this.sent) this.tex.image.height = this.n; this.tex.needsUpdate = true; } }      // after the first time only the rows in use are sent
}
// Two-segment limb: where does the elbow go?
export function bend(a, c, l1, l2, pole) { let d = sub(c, a), D = hypot(...d); const M = (l1 + l2) * 0.995; if (D > M) { d = d.map(v => v * M / D); D = M; c[0] = a[0] + d[0]; c[1] = a[1] + d[1]; c[2] = a[2] + d[2]; } const u = [d[0] / D, d[1] / D, d[2] / D], x = clamp((l1 * l1 - l2 * l2 + D * D) / (2 * D), -l1, l1), h = Math.sqrt(max(0, l1 * l1 - x * x)), k = dot(pole, u), p = norm([pole[0] - u[0] * k, pole[1] - u[1] * k, pole[2] - u[2] * k]); return [a[0] + u[0] * x + p[0] * h, a[1] + u[1] * x + p[1] * h, a[2] + u[2] * x + p[2] * h]; }
/* ---------- dragons ---------- */
const DR = [[0, 1.12, -3.35], [0, 0.98, -2.7], [0, 0.6, -2.0], [0, 0.2, -1.3], [0, 0.02, -0.3], [0, 0.05, 0.75], [0, 0.12, 1.65], [0, 0.14, 2.6], [0, 0.13, 3.6], [0, 0.15, 4.6], [0, 0.2, 5.7]];
const DSKIN = { fire: [[0.42, 0.12, 0.08], [0.72, 0.42, 0.22], [0.5, 0.13, 0.06], [1, 0.4, 0.06]], ice: [[0.4, 0.52, 0.62], [0.88, 0.92, 0.95], [0.42, 0.62, 0.78], [0.35, 0.85, 1]], storm: [[0.26, 0.24, 0.36], [0.6, 0.56, 0.68], [0.32, 0.26, 0.52], [1, 0.85, 0.25]], earth: [[0.42, 0.38, 0.22], [0.76, 0.64, 0.44], [0.42, 0.34, 0.18], [0.62, 0.95, 0.2]], mega: [[0.2, 0.16, 0.18], [0.62, 0.4, 0.2], [0.42, 0.08, 0.07], [1, 0.25, 0.08]], frost: FROST_SKIN };
const BUILD = { frost: { wing: 1.1, fat: [1.18, 1.22, 1.16, 1.1, 1.04, 1, 1, 1, 1, 1] } };      // a heavier neck and a wider span for the elder
export const EL = ['fire', 'ice', 'storm', 'earth'];
function poseDragon(e, dt, t, eye) {
  const S = STAT[e.k].size, u = e.u ||= { ph: e.seed, fold: 0, jaw: 0, flap: 1, pit: 0, rol: 0, ny: 0, np: 0, stand: 0, tail: null }, vx = (e.x - (u.x ?? e.x)) / max(dt, 0.004), vy = (e.y - (u.y ?? e.y)) / max(dt, 0.004), vz = (e.z - (u.z ?? e.z)) / max(dt, 0.004), yr = angDiff(u.yaw ?? e.yaw, e.yaw) / max(dt, 0.004); u.x = e.x; u.y = e.y; u.z = e.z; u.yaw = e.yaw;
  const swoop = e.st === ST.swoop, down = e.st === ST.stand, land = e.st === ST.land, aim = e.st === ST.aim, dead = e.dead || 0, sp = hypot(vx, vz), climb = clamp(vy / 6, -1, 1); u.pit = damp(u.pit, down ? 0.1 : aim ? 0.42 : land ? 0.4 : clamp(vy * 0.05, -0.75, 0.6) + 0.06, 4, dt); u.rol = damp(u.rol, clamp(yr * 0.55, -0.8, 0.8) * (down ? 0 : 1), 4, dt); u.fold = damp(u.fold, swoop ? 0.62 : down ? 0.85 : dead ? 0.35 : 0, 5, dt); u.stand = damp(u.stand, down ? 1 : land ? 0.5 : 0, 5, dt); u.jaw = damp(u.jaw, aim ? 0.85 : swoop ? 0.6 : down ? 0.35 : 0.08 + 0.06 * sin(t * 2), 7, dt); u.flap = damp(u.flap, dead ? 0.1 : swoop ? 0.12 : down ? 0.05 : aim || land ? 1.1 : clamp(0.55 + climb * 0.5 + (sp < 5 ? 0.35 : 0), 0.25, 1.15), 4, dt); u.ph += dt * (e.k === 'mega' ? 3.6 : e.k === 'frost' ? 3.1 : 5.4) * (0.75 + u.flap * 0.4);
  const sf = sin(u.ph), hv = -cos(u.ph) * 0.16 * u.flap * S * (1 - u.stand), a = u.pit, b = u.rol + dead * 0.38 * (e.seed > 3 ? 1 : -1), ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), sy = sin(e.yaw), cy = cos(e.yaw);
  const D = (x, y, z) => { const X = x * cb - y * sb, Y = x * sb + y * cb, y2 = Y * ca - z * sa, z2 = Y * sa + z * ca; return [(X * cy + z2 * sy) * S, y2 * S, (-X * sy + z2 * cy) * S]; }, O = [e.x, e.y + hv, e.z], B = (x, y, z) => { const v = D(x, y, z); return [O[0] + v[0], O[1] + v[1], O[2] + v[2]]; }, P = DR.map(p => B(...p));
  // neck: aims the head at whoever it is looking at
  let wy = 0, wp = 0; if (eye && !dead) { const h = P[0], dx = eye.x - h[0], dy = eye.y - h[1], dz = eye.z - h[2]; wy = clamp(angDiff(e.yaw, Math.atan2(-dx, -dz)), -1.1, 1.1); wp = clamp(Math.atan2(dy, hypot(dx, dz)) - a, -1.1, 0.8); if (swoop) { wy *= 0.4; wp *= 0.5; } } u.ny = damp(u.ny, wy, 4, dt); u.np = damp(u.np, wp, 4, dt); const idle = sin(t * 1.3 + e.seed) * 0.05, arch = [0.55 + u.stand * 0.25 - swoop * 0.4, 0.5 + u.stand * 0.3 - swoop * 0.3, 0.15], sl = [0.806, 0.796, 0.665]; let p = DR[3];
  for (let i = 0; i < 3; i++) { const k = (i + 1) / 3, ya = u.ny * k + idle * k, pi = lerp(arch[i], u.np, k * 0.75); p = [p[0] - sin(ya) * cos(pi) * sl[i], p[1] + sin(pi) * sl[i] + sf * 0.02, p[2] - cos(ya) * cos(pi) * sl[i]]; P[2 - i] = B(...p); }
  const hy = u.ny, hp = u.np, hd = [-sin(hy) * cos(hp), sin(hp), -cos(hy) * cos(hp)], hu = [sin(hy) * sin(hp) * 1, cos(hp), cos(hy) * sin(hp)]; P.head = B(p[0] + hd[0] * 1.5, p[1] + 0.04 + hd[1] * 1.5, p[2] + hd[2] * 1.5); const jo = u.jaw * 0.62, jd = [0, 1, 2].map(i => hd[i] * cos(jo) - hu[i] * sin(jo)); P.jawA = B(p[0] - hu[0] * 0.12 + hd[0] * 0.15, p[1] - hu[1] * 0.12 + hd[1] * 0.15, p[2] - hu[2] * 0.12 + hd[2] * 0.15); P.jaw = off(P.jawA, D(...jd), 1.2); P.hu = norm(D(...hu)); P.up = norm(D(0, 1, 0)); P.right = norm(D(1, 0, 0));
  // tail drags behind like a rope
  u.tail ||= P.slice(5).map(q => q.slice()); for (let i = 1; i < 6; i++) { const A0 = i === 1 ? P[5] : u.tail[i - 1], rd = sub(P[5 + i], P[4 + i]), L = hypot(...rd), w = D(sin(u.ph * 0.45 - i * 0.8) * 0.35, sin(u.ph * 0.5 - i * 0.6) * 0.12, 0); let d = sub(u.tail[i], A0); const l = hypot(...d) || 1; d = norm([0, 1, 2].map(k => lerp(d[k] / l, rd[k] / L + w[k] / S * 0.5, 1 - exp(-dt * (5 - i * 0.5))))); u.tail[i] = off(A0, d, L); if (down || dead) u.tail[i][1] = max(u.tail[i][1], terrain(u.tail[i][0], u.tail[i][2]) + 0.12 * S); } for (let i = 1; i < 6; i++) P[5 + i] = u.tail[i];
  // wings: the stroke rolls out from shoulder to fingertip
  const span = BUILD[e.k]?.wing || 1, F = u.fold, fl = u.flap, el = [0.3 + sin(u.ph) * 0.62 * fl + F * 0.35, 0.02 + sin(u.ph - 0.55) * 0.8 * fl - F * 0.1, -0.12 + sin(u.ph - 1.05) * 0.85 * fl - F * 0.5]; P.wing = [1, -1].map(s => { const dir = (az, ev) => [s * cos(az) * cos(ev), sin(ev), sin(az) * cos(ev)], r = [s * 0.5, 0.5, -0.95], add = (q, d, l) => off(q, d, l * span), e1 = add(r, dir(lerp(0.03, 0.95, F), el[0]), 1.68), w = add(e1, dir(lerp(-0.58, -0.75, F), el[1]), 1.55), tip = (az, l, k) => add(w, dir(lerp(az, 1.5 - k * 0.08, F), el[2] - k * 0.05), l); return { r: B(...r), e: B(...e1), w: B(...w), t: [tip(0.35, 3.1, 0), tip(0.96, 3.7, 1), tip(1.42, 4.1, 2)].map(q => B(...q)), k: B(...add(e1, dir(lerp(1.5, 1.45, F), el[1] * 0.6 - 0.2), 3.28)) }; });
  // legs: tucked in flight, planted on landing
  P.leg = [1, -1].flatMap(s => [[0.5, -0.12, -1.05, 0.72, 0.52, 0], [0.5, -0.1, 0.75, 0.72, 0.72, 1]].map(([x, y, z, l1, l2, hind]) => { const h = B(s * x, y, z), tk = B(s * 0.82, -0.95 + sin(t * 2 + hind) * 0.05, z + (hind ? 1.0 : 0.55)), gp = B(s * 1.05, -1.2, z + (hind ? 0.1 : -0.35)); gp[1] = ground(gp[0], gp[2], O[1]) + 0.24 * S; const f = mid(tk, gp, ease(u.stand)), kn = bend(h, f, l1 * S, l2 * S, D(s * 0.5, 0.1, hind ? -1 : 1)), toe = off(f, D(0, lerp(-0.4, -0.35, u.stand), lerp(0.05, -0.3, u.stand)), 0.62); return { h, kn, f, toe, hind, s }; }));
  if (e.st === ST.aim) P.charge = 1; return P;
}
function writeDragon(B, r, P, S, fat) {
  for (let i = 0; i < 10; i++) { const z = norm(sub(P[i + 1], P[i])); B.bone(r, i, P[i], P[i + 1], cross(z, P.right), fat ? S * fat[i] : S); } B.bone(r, 10, P[0], P.head, P.hu, S); B.bone(r, 11, P.jawA, P.jaw, P.hu, S);
  P.wing.forEach((w, k) => { const o = 12 + k * 6, up = norm(cross(sub(w.t[2], w.w), sub(w.t[0], w.w)).map(v => v * (k ? -1 : 1))); B.bone(r, o, w.r, w.e, up, S); B.bone(r, o + 1, w.e, w.w, up, S); w.t.forEach((q, i) => B.bone(r, o + 2 + i, w.w, q, up, S)); B.bone(r, o + 5, w.e, w.k, up, S); });
  for (const l of P.leg) { const o = (l.hind ? 30 : 24) + (l.s < 0 ? 3 : 0), bk = P.right, up = q => norm(cross(bk, q).map(v => -v)); B.bone(r, o, l.h, l.kn, up(sub(l.kn, l.h)), S); B.bone(r, o + 1, l.kn, l.f, up(sub(l.f, l.kn)), S); B.bone(r, o + 2, l.f, l.toe, up(sub(l.toe, l.f)), S); }
}

/* ---------- ninjas ---------- */
const GUNM = new THREE.Matrix4(), GX = new THREE.Vector3();
export function poseNinja(n, dt, t, def) {
  const u = n.u ||= { ph: 0, sp: 0, fx: 0, fz: 0, down: 0, air: 0, blade: 0, kick: 0, yaw: n.yaw, land: 0, drop: 0 }, vx = (n.x - (u.x ?? n.x)) / max(dt, 0.004), vz = (n.z - (u.z ?? n.z)) / max(dt, 0.004); u.x = n.x; u.z = n.z; const sy = sin(n.yaw), cy = cos(n.yaw); u.fx = damp(u.fx, clamp(vx * cy - vz * sy, -8, 8), 9, dt); u.fz = damp(u.fz, clamp(-vx * sy - vz * cy, -8, 8), 9, dt); const sp = u.sp = hypot(u.fx, u.fz), run = clamp((sp - 4.6) / 2, 0, 1), mv = clamp(sp / 2.5, 0, 1), air = n.fl & 16 ? 1 : 0; u.air = damp(u.air, air, 12, dt); if (u.was && !air) u.drop = 1; u.was = air; u.drop = damp(u.drop, 0, 6, dt); u.land = damp(u.land, u.drop, 30, dt); u.down = damp(u.down, n.down ? 1 : 0, 6, dt); if (n.fired) { u.kick = 1; n.fired = 0; } u.kick = damp(u.kick, 0, 14, dt); u.blade = damp(u.blade, n.fl & 32 ? 1 : 0, 14, dt);
  // One turn of ph is two steps and carries the body `cyc` metres. A foot on the ground is carried back exactly `reach` for the share `duty` of the turn in which the body covers that much, so it does not slide.
  const cyc = 1.18 + sp * 0.19, jog = clamp((sp - 1.5) / 1.5, 0, 1), reach = lerp(0.72, 0.64, jog) + run * 0.16, duty = reach / cyc, X = u.down; u.ph = (u.ph + sp * dt / cyc) % 1; const sa = sin(u.ph * PI * 2), ca = cos(u.ph * PI * 2), s2 = 0.5 + 0.5 * cos((u.ph * 2 - duty) * PI * 2) * (2 * jog - 1), hipY = lerp(0.9 - s2 * 0.035 * mv - run * 0.05 - u.land * 0.14 + sin(t * 1.8 + n.id) * 0.006, 0.2, X), lean = (0.14 + jog * 0.12 + run * 0.2) * mv * (u.fz > 0 ? 1 : -0.4), G = (x, y, z) => [n.x + x * cy + z * sy, n.y + y, n.z - x * sy + z * cy], P = Array(20);
  const hz = X * 0.25, H = [sa * 0.025 * mv + (1 - mv) * (1 - X) * sin(t * 0.7 + n.id * 1.9) * 0.016, hipY, hz], pr = -ca * 0.05 * mv, wa = [H[0] * 0.6, hipY + lerp(0.18, 0.09, X), hz - lean * 0.08 - X * 0.14], ct = [H[0] * 0.2, wa[1] + lerp(0.315, 0.17, X), wa[2] - lean * 0.3 - X * 0.25 - 0.02], pit = clamp(n.pitch, -1.1, 1.1); P[0] = G(...H); P[1] = G(...wa); P[2] = G(...ct); const nb = [ct[0], ct[1] + 0.06, ct[2] - 0.01]; P[3] = G(...nb); P[4] = G(nb[0], nb[1] + 0.235 * cos(pit * 0.6), nb[2] - 0.235 * sin(-pit * 0.6) - 0.02);
  // the gun leads and the hands follow it
  const cp = cos(pit * (1 - X)), spp = sin(pit * (1 - X)), up = 0.03 + (n.sprint ? -0.05 : 0), gz = -0.3 + u.kick * 0.045 - (def.cup ? 0.17 : 0), gy = -0.06 + up - (def.low ? 0.22 : 0), swing = run * (1 - u.blade), gp = [0.085, ct[1] + gy * cp + -gz * spp * 0.9, ct[2] + gz * cp + gy * spp * -1], yawIn = swing * 0.75, pitIn = pit * (1 - X) - swing * 0.35 + u.kick * 0.05, cg = cos(yawIn), sg = sin(yawIn), cq = cos(pitIn), sq = sin(pitIn), fw = [-sg * cq, sq, -cg * cq], ri = [cg, 0, -sg], uu = cross(ri, fw), at = v => [0, 1, 2].map(k => gp[k] + ri[k] * v[0] + uu[k] * v[1] - fw[k] * v[2]);
  GUNM.set(ri[0], uu[0], -fw[0], gp[0], ri[1], uu[1], -fw[1], gp[1], ri[2], uu[2], -fw[2], gp[2], 0, 0, 0, 1); n.gunM ||= new THREE.Matrix4(); n.gunM.makeRotationY(n.yaw).setPosition(n.x, n.y, n.z).multiply(GUNM); GX.set(...def.muzzle).applyMatrix4(n.gunM); n.muzzle = [GX.x, GX.y, GX.z];
  const lift = [0, 0.05, 0.09]; for (const [s, i, g] of [[1, 5, def.right], [-1, 9, def.left]]) { const sh = [ct[0] + s * 0.185, ct[1] - 0.045, ct[2] + 0.01 - s * 0.05 - s * pr * 0.5], hnd = at([g[0] + s * 0.012, g[1], g[2]]), w = [hnd[0] - fw[0] * lift[2] - uu[0] * lift[1] + s * 0.02, hnd[1] - fw[1] * lift[2] - uu[1] * lift[1], hnd[2] - fw[2] * lift[2] - uu[2] * lift[1]]; if (u.blade > 0.02 && s < 0) { const q = sin(u.blade * PI); w[0] = lerp(w[0], 0.35 - q * 0.6, u.blade); w[1] = lerp(w[1], ct[1] + 0.2, u.blade); w[2] = lerp(w[2], -0.5, u.blade); } if (n.wire && s < 0) { const q = n.wire, dx = q[0] - n.x, dy = q[1] - n.y - sh[1], dz = q[2] - n.z, l = hypot(dx, dy, dz) || 1, v = [(dx * cy - dz * sy) / l, dy / l, (dx * sy + dz * cy) / l]; for (let k = 0; k < 3; k++) { w[k] = sh[k] + v[k] * 0.5; hnd[k] = w[k] + v[k] * 0.09; } } const el = bend(sh, w, 0.273, 0.258, [s * 0.65, -0.8, 0.35]); P[i] = G(...sh); P[i + 1] = G(...el); P[i + 2] = G(...w); P[i + 3] = G(hnd[0], hnd[1], hnd[2]); }
  // feet: planted on the stance half of the stride, lifted through the swing
  const q = 1 / max(sp, 0.6), dl = [u.fx * q, -u.fz * q]; for (const [s, i] of [[1, 13], [-1, 16]]) { const c = (u.ph + (s > 0 ? 0 : 0.5)) % 1, st = c < duty, w = st ? c / duty : (c - duty) / (1 - duty), k = st ? 0.5 - w : -0.5 + ease(w) - sin(w * PI * 2) * (0.1 + jog * 0.08 + run * 0.12), L = reach, hp = [H[0] + s * 0.095, hipY - 0.02, H[2] + s * pr], lf = st ? 0 : sin(w * PI) * (0.12 + run * 0.2) * mv; let ft = [s * (0.115 + 0.02 * (1 - mv)) + dl[0] * k * L, 0.09 + lf, dl[1] * k * L + (1 - mv) * s * -0.09]; const jump = [s * 0.13, 0.3 + (s > 0 ? 0.16 : 0), s > 0 ? -0.18 : 0.22]; ft = ft.map((v, q) => lerp(v, jump[q], u.air)); const lie = [s * 0.16, 0.1, 0.95 + (s > 0 ? 0 : -0.22)]; ft = ft.map((v, q) => lerp(v, lie[q], X)); const wp = G(...ft); if (!air && X < 0.5) { const gr = ground(wp[0], wp[2], n.y + 0.45); wp[1] += clamp(gr - n.y, -0.35, 0.45); } const hw = G(...hp), kn = bend(hw, wp, 0.432, 0.413, norm([-sy * (1 - X) + cy * s * (0.12 + X), X * 0.3, -cy * (1 - X) - sy * s * (0.12 + X)])), roll = st ? max(0, w - 0.7) * 1.2 - max(0, 0.2 - w) * 1.2 : lerp(0.36, -0.24, ease(w)), tf = [-sy, 0, -cy]; P[i] = hw; P[i + 1] = kn; P[i + 2] = wp; P[i + 3 - (i === 16 ? 0 : 0)] ??= null; P['t' + s] = [wp[0] + tf[0] * 0.2, wp[1] - 0.05 - roll * 0.12 * mv - u.air * 0.1, wp[2] + tf[2] * 0.2]; }
  P.fwd = [-sy, 0, -cy]; P.right = [cy, 0, -sy]; P.look = norm([-sy * cos(pit), sin(pit), -cy * cos(pit)]); P.gup = norm([uu[0] * cy + uu[2] * sy, uu[1], -uu[0] * sy + uu[2] * cy]); return P;
}
export function writeNinja(B, r, P) {
  const F = P.fwd; B.bone(r, 0, P[0], P[1], F); B.bone(r, 1, P[1], off(P[2], F, 0), F); B.bone(r, 2, P[3], P[4], P.look);
  for (const [i, s] of [[3, 5], [6, 9]]) { const m = mid(P[s], P[s + 2], 0.5), pole = norm(sub(P[s + 1], m)); B.bone(r, i, P[s], P[s + 1], pole); B.bone(r, i + 1, P[s + 1], P[s + 2], pole); B.bone(r, i + 2, P[s + 2], P[s + 3], P.gup.map(v => -v)); }
  for (const [i, s, k] of [[9, 13, 1], [12, 16, -1]]) { const bk = F.map(v => -v); B.bone(r, i, P[s], P[s + 1], bk); B.bone(r, i + 1, P[s + 1], P[s + 2], bk); B.bone(r, i + 2, P[s + 2], P['t' + k], [0, 1, 0]); }
}

/* ---------- the zoo: owns the batches, poses everyone, feeds the hit test ---------- */
const CLOSE = 6, ROWS = { teacher: 34, teacher2: 34, sub: 16, principal: 10, bot: 34 };
export class Zoo {
  constructor(scene, shadow) {
    sculptFrost();
    const B = (n, m, far) => new Batch(n, m, scene, shadow, far); this.near = {}; this.far = {}; for (const n in ROWS) { this.near[n] = B(n, CLOSE); this.far[n] = B(n, ROWS[n], true); } this.dragon = B('dragon', 7); this.frost = B('frost', 2); this.ninja = B('ninja', 9); this.all = [...Object.values(this.near), ...Object.values(this.far), this.dragon, this.frost, this.ninja];
    this.dead = []; this.order = []; this.bones = new Bits('femur', 40, scene); this.gears = new Bits('gear', 48, scene); this.globes = new Globes(scene); this.halos = new Halos(96, scene);
  }
  // Which look a teacher has comes from its number, so everyone in the room sees the same one
  spawn(id, ti, x, y, z, yaw) { const k = KINDS[ti], dragon = ti >= FIRST_DRAGON, n = Math.abs(id), rig = k === 'frost' ? k : dragon ? 'dragon' : k === 'teacher' && n % 2 ? 'teacher2' : k; return { id, k, rig, x, y, z, yaw, hp: 100, st: 0, hit: 0, sph: [], seed: (n * 1.7) % 6.28, shown: 0, el: 0, dragon, size: STAT[k].size, skin: dragon ? DSKIN[k] : LOOK[rig].skin[(n >> 1) % LOOK[rig].skin.length], d: 0 }; }
  clear() { this.dead.length = 0; this.bones.clear(); this.gears.clear(); }
  kill(e, from, big, crit, hurl) {                                 // hand the pose over to physics, shoved away from the shooter
    const P = e.P; if (!P) return; const dx = e.x - from.x, dz = e.z - from.z, l = hypot(dx, dz) || 1, v = hurl ? hurl.v : big ? 6 : 3.4, R = Math.random; e.dead = 0.001; this.dead.push(e); while (this.dead.length > (LOW ? 6 : 10)) this.dead.shift(); if (e.dragon) { e.fy = 1; return; }
    e.rag = new Collapse(e, dx / l * v, dz / l * v, !hurl && (big || crit), hurl?.up); const bot = e.rig === 'bot', c = P[bot ? 0 : 1], bag = bot ? this.gears : this.bones; if (bot || !__ZENITH__) for (let i = (bot ? 7 : hurl ? 7 : 3) * (LOW ? 0.5 : 1); i > 0; i--) bag.toss(c[0], c[1] + (bot ? 0.05 : (R() - 0.3) * 0.5), c[2], dx / l * v * 0.5 + (R() - 0.5) * 4.5, 2 + R() * 3.2, dz / l * v * 0.5 + (R() - 0.5) * 4.5, e.y, e.k === 'principal' ? 1.5 : 1);
  }
  put(e, P, spots) {
    const col = e.skin, dead = e.dead || 0;
    if (e.dragon) { const el = e.k === 'mega' ? DSKIN[EL[max(0, e.el)]][3] : col[3], burn = dead ? clamp((dead - 0.55) / 1.65, 0, 1) * 1.7 : 0, B = this[e.rig], r = B.row(col[0], col[1], col[2], el, e.hit * 0.5, (dead ? max(0, 1 - dead / 2.6) : 1) * (0.8 + (e.u?.jaw || 0) * 1.8), burn); if (r >= 0) { writeDragon(B, r, P, e.size, BUILD[e.k]?.fat); if (burn > 0) spots.push([P[0], e.size, el]); } return; }
    const fade = dead ? max(0, 1 - dead * 1.6) : e.st === ST.stun ? 0.55 + 0.45 * sin(e.u.rise * 60) : 1, B = e.close ? this.near[e.rig] : this.far[e.rig], r = B.row(col[0], col[1], col[2], LOOK[e.rig].eye, e.hit * 0.35, fade * (0.8 + e.u.wind * 0.9 + e.u.flash), __ZENITH__ ? -clamp((dead-2.25)/.7,0,1) : 0); if (r >= 0) { write(B, r, e); this.halos.eyes(e, this.eye, fade); }
  }
  frame(dt, t, enemies, ninjas, eye, team, guns, onThud) {
    for (const b of this.all) b.begin(); this.halos.begin(); this.globes.begin(); this.eye = eye; const spots = [], order = this.order; order.length = 0; for (const e of enemies.values()) if (!e.dragon) order.push(e); for (const e of this.dead) if (!e.dragon) order.push(e);
    for (const e of order) { e.d = (e.x - eye.x) ** 2 + (e.z - eye.z) ** 2 + (e.dead ? 9 : 0); e.close = false; } order.sort(nearer); for (let i = 0; i < min(order.length, LOW ? 2 : CLOSE); i++) order[i].close = order[i].d < 110;
    for (const e of enemies.values()) {
      e.hit = max(0, e.hit - dt * 7); e.shown = max(0, e.shown - dt);
      if (e.dragon) { const P = e.P = poseDragon(e, dt, t, eye), h = e.sph = [], z = e.size, s = (p, r, c = 0) => h.push([p[0], p[1], p[2], r, c]); s(mid(P[0], P.head, 0.35), 0.62 * z, 1); s(P[1], 0.45 * z); s(P[2], 0.5 * z); s(P[4], 0.98 * z); s(P[5], 0.8 * z); s(P[7], 0.4 * z); for (const w of P.wing) { s(w.e, 0.6 * z); s(mid(w.e, w.t[1], 0.4), 0.85 * z); } }
      else { pose(e, dt, t, eye, e.d < 500); if (e.k === 'principal' && e.u.aim > 0.15) { const h = e.P[14]; this.globes.add(h[0], h[1] + 0.2, h[2], t * 3, ease(min(1, e.u.aim * 1.15))); } }
      this.put(e, e.P, spots);
    }
    // A noncombat flyby uses the existing Mega Dragon rig, on the party's hold clock.
    if (__ZENITH__ && me.watch?.stage===7 && me.watch.hold>=18 && me.watch.hold<32) {
      const h=me.watch.hold-18, e=this.watchFlyby ||= this.spawn(-999, KINDS.indexOf('mega'),0,65,70,-Math.PI/2);
      e.x=-110+h*16; e.y=66+Math.sin(h*.22)*5; e.z=65-h*.6; e.yaw=-Math.PI/2; e.st=ST.walk;
      e.P=poseDragon(e,dt,t,eye); this.put(e,e.P,spots);
    }
    for (const e of this.dead) {
      e.dead += dt; e.hit = max(0, e.hit - dt * 5); if (!e.dragon) { if (e.dead < 2.2) { if (e.rag.step(dt)) this.onPile?.(e); } else if(!__ZENITH__) e.rag.sink(dt * 0.4); this.put(e, e.P, spots); continue; }
      e.vy = (e.vy ?? 1) - 12 * dt; e.y += e.vy * dt; const g = ground(e.x, e.z, e.y) + 1.35 * e.size; if (e.y < g) { if (!e.thud) { e.thud = 1; onThud?.(e); } e.y = g; e.vy = 0; } e.st = ST.walk; const d = e.dead; e.dead = min(1, d); const P = poseDragon(e, dt, t, null); for (const p of [...P.slice(0, 11), P.head, P.jawA, P.jaw]) p[1] = max(p[1], ground(p[0], p[2], e.y) + 0.06); e.dead = d; this.put(e, P, spots);
    }
    this.dead = this.dead.filter(e => e.dead < 3); this.bones.frame(dt); this.gears.frame(dt); this.halos.end();
    for (const n of ninjas.values()) { if (!n.on) continue; const P = n.P = poseNinja(n, dt, t, guns[n.gunName]), c = team[n.ci], r = this.ninja.row([0.46, 0.47, 0.52], [0.95, 0.7, 0.53], [0.3, 0.28, 0.28], c, 0, 0, 0); if (r >= 0) writeNinja(this.ninja, r, P); }
    for (const b of this.all) b.end(); return spots;
  }
}
const nearer = (a, b) => a.d - b.d;
void U;
