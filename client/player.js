// Movement, aim assist and shooting. Everything here is local so it answers instantly.
import * as THREE from 'three';
import { me, gun, rec, look, fx, opt, held, has, fill, armed, KNIFE } from './state.js';
import { GUNS, GUN, BLADE, magOf } from '../shared/guns.js';
import { STAT, isHuge } from '../shared/sim.js';
import { EYE, BODY_H, BODY_R, TURRET_AT, ground, ceiling, pushOut, allowed, perched, raycast, sees, zoneOf, outside, clamp, lerp, angDiff, LOWEST, RIDES } from '../shared/world.js';
import * as snd from './audio.js';
import { pull } from './wire.js';
import { stepRides, rides } from './rides.js';
import { hold } from '../shared/rides.js';

// A sound that may not have been written yet: says whether it was there
export const cue = (name, dist = 0) => { try { snd.play(name, dist); return true; } catch { return false; } };
export const aim = { id: 0, hot: false, clear: false, t: 0, slow: 1, auto: false, by: null, d: 0 };
const fwd = new THREE.Vector3();
export function dirFrom(p, y) { const c = Math.cos(p); return fwd.set(-Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c); }

// Out of the walls, or, in a cage on its way, inside its bars
const solidly = cage => cage < 0 ? pushOut(me, me.mask) : hold(cage, me, rides.S[cage].y, BODY_R);
export function movePlayer(dt, inp, view) {
  me.slow = Math.max(0, me.slow - dt); me.eyeOff *= Math.exp(-13 * dt); me.land *= Math.exp(-7 * dt);
  if (me.turret) { if (RIDES.length) stepRides(dt, view); me.lean *= Math.exp(-8 * dt); me.sway *= Math.exp(-14 * dt); me.pace = 1; Object.assign(me, { x: TURRET_AT.x + Math.sin(me.yaw) * 0.95, y: TURRET_AT.y, z: TURRET_AT.z + Math.cos(me.yaw) * 0.95, vx: 0, vy: 0, vz: 0, air: false, sprint: false, run: 0, speed: 0 }); return; }
  const h = held(), ads = gun.ads > 0.4, cage = RIDES.length ? stepRides(dt, view) : -1, high = !me.air && cage < 0 && perched(me); let ix = inp.move.x, iy = inp.move.y; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; } if (me.down) ix = iy = 0; if (high) { ix *= 0.2; iy *= 0.2; const k = Math.exp(-13.4 * dt); me.vx *= k; me.vz *= k; }
  const push = inp.soft ? inp.sprint : inp.keySprint, wind = has(2);
  me.sprint = push && iy > 0.4 && !inp.held.aim && !inp.held.fire && gun.reload <= 0 && !me.down && gun.next < 0.02 && !aim.auto && gun.blade <= 0;
  me.run = clamp(me.run + (me.sprint ? dt / (wind ? 0.2 : 0.4) : -dt / 0.2), 0, 1);      // a run is built up and eased out of, never switched on
  let top = lerp(4.7, 7, me.run * me.run * (3 - 2 * me.run)) * (wind ? 1.13 : 1) * h.def.move * (me.watch?.stage===10 ? 1.12 : 1); if (iy < -0.2) top *= 0.85; if (ads) top *= h.def.scope ? 0.45 : 0.62; if (me.slow) top *= 0.55;
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw), wx = (ix * c - iy * s) * top, wz = (-ix * s - iy * c) * top;
  const line = __WIRE__ && pull(dt, inp, dirFrom(me.pitch + rec.p, me.yaw + rec.y), gun.blade > 0.3);
  {                                                            // weight: quick to start, a beat to stop
    const moving = Math.hypot(wx, wz) > 0.1, rate = line ? 3 : me.air && Math.hypot(me.vx, me.vz) > 8 ? 5 : me.air ? 16 : moving ? 38 : 30, dvx = wx - me.vx, dvz = wz - me.vz, d = Math.hypot(dvx, dvz), k = d > 0 ? Math.min(1, rate * dt / d) : 0; me.vx += dvx * k; me.vz += dvz * k;
  }
  me.coyote = me.air ? me.coyote - dt : 0.1; me.buffer -= dt; if (inp.take('jump')) me.buffer = 0.13;
  if (me.buffer > 0 && !me.down) {
    if (me.coyote > 0 && !me.jumps) { me.vy = 6.9; me.air = true; me.coyote = 0; me.jumps = 1; me.buffer = 0; snd.play('jump'); }
    else if (me.air && me.jumps < 2) { me.vy = 6.6; me.jumps = 2; me.buffer = 0; snd.play('jump'); view.puff(me.x, me.y, me.z, 5); }
  }
  const n = Math.max(1, Math.ceil(Math.hypot(me.vx, me.vz) * dt / 0.2)), x0 = me.x, z0 = me.z;
  for (let i = 0; i < n; i++) { me.x += me.vx * dt / n; me.z += me.vz * dt / n; solidly(cage); }
  // What really moved is what counts for footsteps and sway. A wall eats whatever speed you are not still pushing into it, so you never have to peel yourself off.
  const mx = me.x - x0, mz = me.z - z0, px = mx - me.vx * dt, pz = mz - me.vz * dt, pl = Math.hypot(px, pz), sp = Math.min(Math.hypot(me.vx, me.vz), Math.hypot(mx, mz) / dt);
  if (pl > 1e-5) { const nx = px / pl, nz = pz / pl, into = -(me.vx * nx + me.vz * nz) - Math.max(0, -(wx * nx + wz * nz)); if (into > 0) { me.vx += nx * into; me.vz += nz * into; } }
  // Bodies are solid: you get shoved round the horde rather than walking through it
  if (!me.down) for (const e of view.enemies.values()) if (!isHuge(e.k)) { const R = e.dragon ? 1.4 * e.size : e.k === 'principal' ? 0.95 : e.k === 'bot' ? 0.45 : 0.72, dx = me.x - e.x, dz = me.z - e.z, d = Math.hypot(dx, dz); if (d < R && d > 0.01 && Math.abs(e.y - me.y) < 1.3 && e.st !== 5) { me.x += dx / d * (R - d) * Math.min(1, dt * 14); me.z += dz / d * (R - d) * Math.min(1, dt * 14); solidly(cage); } }
  me.vy -= (line ? 9 : 20.5) * dt; const head = me.y + BODY_H; me.y += me.vy * dt; if (me.vy > 0) { const lid = cage < 0 ? ceiling(me.x, me.z, head - 0.05, me.mask) : rides.S[cage].y + 2.45; if (me.y + BODY_H > lid) { me.y = lid - BODY_H; me.vy = 0; } }
  const g = cage < 0 ? ground(me.x, me.z, me.y - Math.min(0, me.vy * dt), me.mask) : rides.S[cage].y;
  if (me.y <= g || (!me.air && me.vy <= 0 && me.y - g < 0.55)) { if (me.air && me.vy < -4) { me.land = Math.min(1, -me.vy / 12); snd.play('land'); } me.eyeOff += me.air ? Math.min(0, me.y - g - Math.min(0, me.vy * dt)) : me.y - g; me.y = g; me.vy = 0; me.air = false; me.jumps = 0; } else me.air = true;
  // Rooftops, wall tops and cactuses are slippery, and there is no way round a shut gate: you end up back where you last stood fairly.
  const fair = allowed(me.x, me.z, me.open, me.y); if (!me.air && !perched(me) && fair) { me.good = [me.x, me.y, me.z]; me.lostT = 0; }
  else if (me.good && cage < 0 && (!fair || perched(me))) {
    const G = me.good, dx = G[0] - me.x, dz = G[2] - me.z, l = Math.hypot(dx, dz) || 1; me.lostT = (me.lostT || 0) + dt;
    if (me.lostT > 2.2 || me.y < LOWEST) { [me.x, me.y, me.z] = G; me.vx = me.vy = me.vz = 0; me.lostT = 0; } else if (!me.air) { me.x += dx / l * 5 * dt; me.z += dz / l * 5 * dt; pushOut(me, me.mask); }
  }
  const side = (me.vx * c - me.vz * s) / 7; me.lean = lerp(me.lean, clamp(side, -1, 1), 1 - Math.exp(-8 * dt));
  me.sway += (Math.min(1, sp / 4.5) * (me.air ? 0.2 : 1) - me.sway) * (1 - Math.exp(-14 * dt)); me.pace += ((me.sprint ? 1.7 : 1) - me.pace) * (1 - Math.exp(-9 * dt)); me.speed = sp;
  if (!me.air) { const was = Math.floor(me.bob / Math.PI); me.bob += sp * dt * Math.PI / (me.sprint ? 2.3 : 1.85); if (Math.floor(me.bob / Math.PI) !== was) snd.play('step'); }      // half a turn of the bob is one step, and the foot is heard where the view is lowest
}

// Aim help, for thumbs and gamepads only. The view slows down over a target, turns with it as either of you moves, and bullets bend a little.
// Knee-high robots and far heads get more, dragons less. opt.help sets how much: 0.4 pro, 1 standard, 1.8 easy.
const helpOf = inp => opt.assist && inp.soft ? opt.help : 0;
const bend = (e, s, a, help) => help * (0.05 + a * 0.003) * (e.k === 'bot' ? 1.6 : 1) * (s[4] && a > 14 ? 1.3 : 1);      // metres added round a target at distance a
export function assist(dt, turn, inp, view) {
  const help = me.down ? 0 : helpOf(inp), yaw = me.yaw + rec.y, pitch = me.pitch + rec.p, ex = me.x, ey = me.y + EYE, ez = me.z, c = Math.cos(pitch); dirFrom(pitch, yaw);
  let b = null, bs = null, bd = 0, edge = 0, be = 0.3, ty = 0, tp = 0;
  for (const e of view.enemies.values()) {
    const low = help > 0 && e.k === 'bot'; for (const s of e.sph) {
      const dx = s[0] - ex, dy = s[1] - ey, dz = s[2] - ez, d = Math.hypot(dx, dy, dz); if (d > 110 || d < 0.4) continue; if ((dx * fwd.x + dy * fwd.y + dz * fwd.z) / d < (low ? 0.7 : 0.88)) continue;
      const sy = Math.atan2(-dx, -dz), sp = Math.atan2(dy, Math.hypot(dx, dz)), y = angDiff(yaw, sy) * c, p = sp - pitch, r = Math.asin(Math.min(1, s[3] / d));
      const q = Math.hypot(y, low && d < 12 ? p * (help > 1 ? 0.28 : 0.55) : p) - r - (e.id === aim.id ? 0.012 : 0); if (q < be) { be = q; b = e; bs = s; bd = d; ty = sy; tp = sp; edge = Math.hypot(y, p) - r; }      // robots at your feet: being off to the side counts, being above them hardly does
    }
  }
  if ((aim.t -= dt) < 0 || aim.id !== b?.id) { aim.t = 0.1; if (aim.id !== b?.id) aim.by = null; aim.id = b?.id || 0; aim.clear = !!b && sees(ex, ey, ez, bs[0], bs[1], bs[2], me.mask); }
  const good = b && aim.clear; aim.d = bd; aim.hot = !!good && edge < 0.004 + bend(b, bs, bd, help) / bd * 0.6; aim.slow = 1; if (!good || !help) { aim.by = null; return; }
  const small = !b.dragon, bot = b.k === 'bot', rate = turn / dt, cone = (bot ? 0.115 : small ? 0.085 : 0.055) * (0.6 + 0.4 * help) * clamp(16 / bd, 0.6, 1), near = 1 - clamp(be / cone, 0, 1), oy = angDiff(me.yaw, ty), leaving = -look.dx * oy < 0 && edge > -0.01 && rate > 0.3;
  aim.slow = 1 - near * Math.min(0.62, 0.45 * help) * (leaving ? 0.35 : 1);                                                      // brakes on the way in, lets go on the way out
  const by = Math.atan2(ex - b.x, ez - b.z), was = aim.by; aim.by = by; if (was !== null && near > 0 && bd > 1.2) me.yaw += clamp(angDiff(was, by), -0.08, 0.08) * Math.min(1, near * 2) * Math.min(bot ? 0.93 : 0.75, (bot ? 0.6 : 0.42) * help) * (leaving ? 0.5 : 1);
  let k = 0; if (gun.snap > 0 && be < 0.2 && help > 0.5) k = 15; else if (be < cone + 0.02) k = (inp.held.fire || aim.auto || inp.held.aim ? 3.8 : help > 1 ? 2 : me.speed > 1 ? 0.7 : 0) * help * (small ? 1.2 : 1) * (leaving ? 0.25 : rate > 1.2 ? 0.45 : 1) * (edge < 0 ? 0.6 : 1);      // holds the target, yields to your thumb
  if (k) { k = 1 - Math.exp(-k * dt); me.yaw += oy * k; me.pitch += (tp - me.pitch - rec.p * 0.5) * k; }
}

/* ---------- shooting ---------- */
export function weapons(dt, inp, view, net, on) {
  snd.prep(); if (__ZENITH__) snd.air('zenith', outside(me.x, me.z, me.y) ? 0 : me.y < -4.6 ? 2 : 1); else snd.inside(__SCHOOL__ ? !outside(me.x, me.z, me.y) : zoneOf(me.x, me.z) === 0); const h = held(), g = h.def, A = h.ammo, can = !me.down && gun.swap <= 0 && gun.blade <= 0.12; gun.next -= dt; gun.bolt += dt; gun.snap -= dt; gun.blade -= dt; gun.bloom = Math.max(0, gun.bloom - dt * 3);
  const quick = has(1) ? 0.5 : 1, reloadT = g.reload * quick * (me.watch?.stage===10 ? .8 : 1);
  if (h.special !== gun.special) { gun.special = h.special; gun.reload = 0; gun.swap = 0.3; gun.want = -1; gun.next = 0.25; inp.held.aim = false; }
  if (gun.slots.length > 1) gun.knife = false; const steel = armed(h); let out = false;
  const swapTo = i => { if (i === KNIFE ? steel || gun.slots.length > 1 : (i === gun.at && !steel) || (!gun.slots[i] && gun.slots[i] !== 0)) return; if (h.special) return; out = true; gun.want = i; gun.swap = 0.42; gun.reload = 0; inp.held.aim = false; snd.play('click'); };
  for (const [k, i] of [['gun1', 0], ['gun2', 1]]) if (inp.take(k) && can) swapTo(i && gun.slots.length < 2 ? KNIFE : i); if (inp.take('swap') && can) swapTo(steel ? gun.at : gun.slots.length > 1 ? 1 - gun.at : KNIFE);
  if (gun.swap > 0) { const was = gun.swap; gun.swap -= dt; if (was > 0.21 && gun.swap <= 0.21 && gun.want >= 0) { gun.knife = gun.want === KNIFE; if (!gun.knife) gun.at = gun.want; gun.want = -1; gun.run = 0; gun.next = 0; gun.bolt = 9; gun.spin = 0; snd.play(gun.knife ? 'swish' : 'clack'); return; } }
  if (steel && !out) {      // the katana is out: FIRE cuts, and nothing else a gun does applies
    inp.take('reload'); inp.held.aim = false; const tap = inp.take('fire'), near = opt.auto && aim.hot && aim.d < BLADE.reach + 0.4; if ((tap || inp.held.fire || near || inp.take('blade')) && !me.down && !me.turret && gun.swap <= 0 && gun.blade <= 0) { gun.blade = BLADE.gap; gun.bladeHit = false; snd.play('swish'); }
  }
  const start = () => { if (gun.reload <= 0 && gun.swap <= 0 && A.mag < magOf(h.g, h.up) && A.res > 0) { gun.reload = reloadT; gun.stage = 0; snd.play('click'); if (g.scope) inp.held.aim = false; } };
  if (inp.take('reload') && can && !steel) start();
  if (gun.reload > 0) { gun.reload -= dt; const u = 1 - gun.reload / reloadT; const Q = g.cues, dry = A.mag === 0; if (gun.stage === 0 && u > Q[0]) { gun.stage = 1; snd.cue(g.id, 1); } if (gun.stage === 1 && u > Q[1]) { gun.stage = 2; snd.cue(g.id, 2); } if (gun.stage === 2 && Q[2] && u > Q[2]) { gun.stage = 3; snd.cue(g.id, 3, dry); } if (gun.reload <= 0) { const n = Math.min(A.res, magOf(h.g, h.up) - A.mag); A.mag += n; A.res -= n; if (!Q[2]) snd.cue(g.id, 3); } }
  if (inp.take('blade') && !me.down && gun.blade <= 0 && !me.turret) { gun.blade = BLADE.gap; gun.bladeHit = false; gun.reload = 0; snd.play('swish'); }
  if (gun.blade > 0 && gun.blade < BLADE.gap - 0.13 && !gun.bladeHit) { gun.bladeHit = true; slash(view, net, on); }
  if (steel) { aim.auto = false; gun.queued = false; gun.run = 0; gun.spin = 0; gun.wasAds = false; gun.ads = clamp(gun.ads - dt / 0.15, 0, 1); ease(dt, false, g); return; }
  const tap = inp.take('fire');
  aim.auto = opt.auto && aim.hot && aim.d < Math.min(48, g.range * 1.15) && can && gun.reload <= 0 && (!g.scope || gun.ads > 0.85);
  const pull = g.auto ? inp.held.fire || tap || aim.auto : tap || aim.auto || gun.queued || (inp.held.fire && inp.soft && gun.next < -0.03);      // on glass, holding FIRE keeps a single-shot gun going
  if (can && gun.reload <= 0 && A.mag <= 0 && gun.next < g.gap - 0.2 && !me.turret) { if (A.res > 0) start(); else if ((tap || inp.held.fire || (opt.auto && aim.hot)) && !h.special && gun.slots.length > 1) { const o = gun.slots[1 - gun.at], q = gun.ammo[o]; if (!q || q.mag + q.res > 0) swapTo(1 - gun.at); } else if ((tap || inp.held.fire) && !h.special) swapTo(KNIFE); }      // empty: reload, or reach for the other gun
  gun.spin = clamp(gun.spin + (g.spin && (inp.held.fire || aim.auto) && can && gun.reload <= 0 ? dt / g.spin : -dt / 0.7), 0, 1); if (g.spin && gun.spin > 0.05) snd.spin(gun.spin); else snd.spin(0);
  const held1 = g.pull && [...view.irons.values()].some((o, _, all) => o.pid === me.id || all.length > 2); if (held1) { if (tap) snd.play('dry'); gun.queued = false; }      // one lump of ore at a time
  if (pull && can && !held1 && gun.reload <= 0) { if (A.mag <= 0) { if (tap) snd.play('dry'); start(); gun.queued = false; } else if (g.spin && gun.spin < 0.95) { /* spooling */ } else if (gun.next <= 0) { gun.queued = false; shoot(h, inp, view, net, on); } else if (!g.auto && tap && gun.next < 0.25) gun.queued = true; }
  if (g.gap < 0.12 && gun.bolt > g.gap * 1.8 && gun.bolt - dt <= g.gap * 1.8) snd.ring(gun.run);
  if (!inp.held.fire && !aim.auto && gun.next < -0.08) gun.run = 0;
  if (g.bolt && gun.bolt > 0.34 && gun.bolt - dt <= 0.34) snd.cue(g.id, 4);
  const wantAds = inp.held.aim && can && !(gun.reload > 0 && g.scope) && !me.down; if (wantAds && !gun.wasAds) gun.snap = 0.17; gun.wasAds = wantAds; gun.ads = clamp(gun.ads + (wantAds ? dt / g.adsT : -dt / 0.15), 0, 1);
  ease(dt, pull, g);
}
function ease(dt, pull, g) {      // recoil and kick settling
  const settle = pull && g.auto ? 5 : g.auto ? 9 : 6; rec.gp *= Math.exp(-settle * dt); rec.gy *= Math.exp(-6 * dt); const k = 1 - Math.exp(-(g.heave || (g.auto ? 34 : 24)) * dt); rec.p += (rec.gp - rec.p) * k; rec.y += (rec.gy - rec.y) * k;
  gun.kickV += (-gun.kick * 420 - gun.kickV * 26) * dt; gun.kick += gun.kickV * dt; gun.twist *= Math.exp(-12 * dt); gun.flash -= dt * (g.gap < 0.07 ? 36 : 20);
}
const muzzleAt = (d, ads) => { const s = ads ? 0 : 0.15, q = ads ? 0.05 : 0.13; return [me.x + Math.cos(me.yaw) * s + d.x * 0.95, me.y + EYE - q + d.y * 0.95, me.z - Math.sin(me.yaw) * s + d.z * 0.95]; };
function cast(ox, oy, oz, d, view, range, fat, pierce) {
  const wall = raycast(ox, oy, oz, d.x, d.y, d.z, range, me.mask), hits = [];
  for (const e of view.enemies.values()) {
    let t = 1e9, crit = 0, tc = 1e9;
    for (const s of e.sph) { const cx = s[0] - ox, cy = s[1] - oy, cz = s[2] - oz, a = cx * d.x + cy * d.y + cz * d.z; if (a < 0) continue; const R = s[3] + bend(e, s, a, fat), off = cx * cx + cy * cy + cz * cz - a * a; if (off > R * R) continue; const q = Math.max(0.1, a - Math.sqrt(R * R - off)); if (s[4]) tc = Math.min(tc, q); t = Math.min(t, q); }
    if (t < wall) { if (tc < t + (e.dragon ? 1.7 * e.size : 0.4)) crit = 1; hits.push({ e, t, crit }); }
  }
  hits.sort((a, b) => a.t - b.t); hits.length = Math.min(hits.length, pierce); return { wall, hits };
}
function shoot(h, inp, view, net, on) {
  const g = h.def, ads = gun.ads > 0.8, A = h.ammo; A.mag--; const gap = me.turret ? 0.045 : g.gap; gun.next = gun.run && gun.next > -gap ? gun.next + gap : gap;      // the part of a frame a shot came late is taken off the next wait, so the real rate is the same at 30 and 120 pictures a second
  gun.shots++; gun.run++; gun.flash = g.cone ? 0 : 1; gun.bolt = 0;
  // What a shot does comes first: damage, hit mark, sound, kick. What it looks like is kept in `show` and drawn last, so a fault in an effect can never take the shot itself away.
  const ox = me.x, oy = me.y + EYE, oz = me.z, fat = clamp(helpOf(inp), 0.25, 1.4), tally = new Map(), show = [];
  for (let i = 0; i < (g.cone || g.pull ? 0 : g.pellets); i++) {
    const cone = lerp(g.hip * (1 + gun.bloom * 1.4) * (me.air ? 1.5 : 1), g.ads, gun.ads > 0.6 ? 1 : 0), a = Math.random() * 6.283, r = Math.sqrt((i + Math.random()) / g.pellets) * cone;
    const d = dirFrom(me.pitch + rec.p + Math.sin(a) * r, me.yaw + rec.y + Math.cos(a) * r).clone(), c = cast(ox, oy, oz, d, view, 160, fat, g.pierce || 1), last = c.hits.length >= (g.pierce || 1) ? c.hits.at(-1).t : c.wall, m = muzzleAt(d, ads), end = [ox + d.x * last, oy + d.y * last, oz + d.z * last];
    show.push(() => { if (g.chain) view.arc(...m, ...end, 1.2); else if (g.blast) view.dart(...m, ...end); else if (g.pellets === 1 || i % 2 === 0) view.tracer(...m, ...end, h.up ? 2 : g.scope ? 1 : 0); });
    for (const q of c.hits) { const v = tally.get(q.e) || { n: 0, crit: 0 }; v.n++; v.crit = Math.max(v.crit, q.crit); tally.set(q.e, v); show.push(() => view.blood(ox + d.x * q.t, oy + d.y * q.t, oz + d.z * q.t, d, q.e, q.crit)); }
    if (!c.hits.length && c.wall < 159 && !g.blast) show.push(() => view.impact(...end, d));
    if (g.blast) setTimeout(() => net.send(['x', ...end.map(v => Math.round(v * 100) / 100)]), last / 62 * 1000);
  }
  let top = 0; for (const [e, v] of tally) { net.send(['h', e.id, v.crit, h.code, v.n]); e.hit = 1; e.head = v.crit; e.shown = 3; top = Math.max(top, v.crit ? 2 : 1); } if (top) on.mark(top === 2 ? 'head' : 'body');
  // Recoil: a small climb with a repeatable wander, and it settles back by itself.
  const [ku, ks] = g.kick, calm = ads ? 0.8 : 1, first = g.auto && gun.run < 4 ? 0.75 : 1; rec.gp += ku * calm * first; rec.gy += (Math.sin(gun.run * 0.62) * ks * 0.7 + (Math.random() - 0.5) * ks) * calm;
  gun.kickV += clamp(ku * 90, 0.45, 2.4); gun.twist += (Math.random() - 0.5) * clamp(ku * 6, 0.04, 0.16); gun.bloom = Math.min(1, gun.bloom + (g.auto ? 0.13 : 0.5)); if (ku > 0.02 || g.rattle) fx.shake = Math.max(fx.shake, g.rattle || 0.2); if (g.id === 'garand' && A.mag === 0) cue('ping'); snd.shot(g.id, 0, h.up);
  if (g.cone || g.pull) wonder(g, view, net, on); for (const f of show) f();
}
// The two weapons whose work is done by the referee: the phone only says where they pointed, and shows what it can at once
function wonder(g, view, net, on) {
  const yaw = me.yaw + rec.y, pitch = clamp(me.pitch + rec.p, -1.6, 1.6), r = v => Math.round(v * 1000) / 1000; net.send([g.cone ? 'g' : 'i', r(yaw), r(pitch)]); if (!g.cone) return;
  view.gust?.(me.x, me.y + EYE, me.z, yaw, pitch); const d = dirFrom(pitch, yaw), back = me.air ? 5 : 3.4; me.vx -= d.x * back; me.vz -= d.z * back; fx.shake = Math.max(fx.shake, 0.85);
  for (const e of view.enemies.values()) { const x = e.x - me.x, y = e.y + 0.9 * e.size - me.y - EYE, z = e.z - me.z, l = Math.hypot(x, y, z) || 1; if (l < g.range && (x * d.x + y * d.y + z * d.z) / l > Math.cos(g.cone) && sees(me.x, me.y + EYE, me.z, e.x, e.y + 0.9, e.z, me.mask)) { e.hit = 1; e.shown = 3; on.mark('body'); } }
}
function slash(view, net, on) {
  dirFrom(me.pitch, me.yaw); let b = null, bd = 99;
  for (const e of view.enemies.values()) { const s = STAT[e.k].size, dx = e.x - me.x, dz = e.z - me.z, d = Math.hypot(dx, dz) - (e.dragon ? 1.4 * s : 0.3), dot = -(dx * Math.sin(me.yaw) + dz * Math.cos(me.yaw)) / (Math.hypot(dx, dz) || 1); if (d < BLADE.reach && dot > 0.45 && Math.abs(e.y - me.y) < 2.5 * s && d < bd) { bd = d; b = e; } }
  if (!b) return; net.send(['h', b.id, 0, 100, 1]); b.hit = 1; b.shown = 3; on.mark('body'); snd.play('slice'); fx.shake = Math.max(fx.shake, 0.22);
  if (bd > 0.7) { const l = Math.hypot(b.x - me.x, b.z - me.z); me.vx += (b.x - me.x) / l * 5; me.vz += (b.z - me.z) / l * 5; }
  const q = b.sph[1] || [b.x, b.y + 1, b.z]; view.blood(q[0], q[1], q[2], fwd, b, 1);
}
export function gotGun(g, slotList, up) { gun.up[g] = up; fill(g); const i = slotList.indexOf(g); gun.slots = slotList; if (i >= 0) { gun.at = i; gun.swap = 0.2; gun.want = -1; gun.reload = 0; gun.bolt = 9; gun.knife = false; } }
void GUNS; void GUN;
