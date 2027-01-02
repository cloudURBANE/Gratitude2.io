// The referee. Runs inside the Cloudflare Durable Object for multiplayer and
// inside the browser for solo. Owns rounds, enemies, points, purchases and damage.
// Phones own their own movement and aim, which is what makes shooting feel instant.
import { useCity, facing } from './city-watch.js';
import { terrain, ground, pushOut, sees, angDiff, clamp, ARENA, raycast, DOORS, WINDOWS, BOARDS, BURROWS, WALLBUYS, SHRINES, BOXES, FORGE_AT, TURRET_AT, SPAWN, flow, newField, downhill, walkable, zoneOf, zoneOpen, cellOf, solids, roundOf, START, dropTop, outside, orbitIn, PLAY, LEVELS, RIDES, GATES } from './world.js';
import { rideY, aboard, gateOf, hold } from './rides.js';
import { clearance, lane, PADS, PERCHES, HOLE } from './sky.js';
import { GUNS, GUN, FORGE, BLADE, TURRET, PERKS, POWER } from './guns.js';
import * as frost from './frost.js';
import { cleanName } from './names.js';
import { collectEcho } from './watch-audio.js';

const quest = RIDES[0]?.watch;
export const TICK = 1 / 20;
export const MAX_PLAYERS = 8;
export const KINDS = ['teacher', 'sub', 'principal', 'bot', 'fire', 'ice', 'storm', 'earth', 'mega', 'frost'];
export const FIRST_DRAGON = 4;             // everything from here on flies
export const ELEMENTS = ['fire', 'ice', 'storm', 'earth'];
// reach: how close it must be to strike. wind: seconds of warning before the hit lands.
export const STAT = {
  teacher: { hp: 1, dmg: 28, size: 1, reach: 1.75, wind: 0.42, rest: 0.95 },
  sub: { hp: 0.55, dmg: 18, size: 1, reach: 2, wind: 0.55, rest: 1.3 },
  principal: { hp: 4, dmg: 38, size: 1.5, reach: 2.3, wind: 0.6, rest: 1.6 },
  bot: { hp: 0.3, dmg: 9, size: 0.55, reach: 1.35, wind: 0.3, rest: 0.9 },
  fire: { hp: 1500, dmg: 34, speed: 10, size: 1 }, ice: { hp: 1400, dmg: 18, speed: 11, size: 0.95 },
  storm: { hp: 1300, dmg: 40, speed: 12, size: 0.9 }, earth: { hp: 2200, dmg: 40, speed: 8, size: 1.2 },
  mega: { hp: 6000, dmg: 44, speed: 9.5, size: 2.5 }, frost: { hp: 3200, dmg: 18, speed: 10, size: 2.3 },      // frost: the Elder Ice Dragon, see frost.js
};
export const isDragon = k => KINDS.indexOf(k) >= FIRST_DRAGON;
export const isHuge = k => k === 'mega' || k === 'frost';
export const SHOTS = {                         // speed, gravity, blast radius, body radius
  fire: { v: 19, g: 5, r: 2.9, s: 0.42 }, ice: { v: 27, g: 0, r: 0.9, s: 0.26 }, rock: { v: 18, g: 11, r: 2.6, s: 0.55 }, chalk: { v: 15, g: 6, r: 1.3, s: 0.22 },
};
const SHOT_KEYS = Object.keys(SHOTS);
// What an enemy is doing, sent as one number so phones can pick the animation.
export const ST = { walk: 0, aim: 1, strike: 2, wind: 3, swoop: 2, land: 3, stand: 4, rise: 5, tear: 6, climb: 7, stun: 8, fell: 9, haul: 10 };      // fell: knocked flat. haul: dragged by a Lodestone
export const PTS = { hit: 10, body: 60, head: 100, blade: 130, dragon: 500, mega: 2000, board: 10, round: 50 };
const KIT = ['pts', 'kills', 'heads', 'guns', 'perks', 'lives', 'revives', 'gatewaySeal'], SAVE = 1;
export const kit = p => Object.fromEntries(KIT.map(k => [k, k === 'guns' ? p.guns.map(g => ({ ...g })) : k==='revives'?p.revives||0:p[k]]));      // what a player keeps when they drop out and come back
const r2 = v => Math.round(v * 100) / 100;
const stretch = (p, e) => (!(p.fl & 16) && Math.abs(p.y - e.y) > 0.8 ? 0.5 : 0);      // extra reach for someone standing on a crate or rock
const num = (v, lo, hi) => (Number.isFinite(v) ? clamp(v, lo, hi) : 0);
const near = (p, o, d) => Math.hypot(p.x - o.x, p.z - o.z) < d && (o.f === undefined || Math.abs(p.y - o.f) < 2.6);      // f: the floor it stands on, where a map has several
const ALL = (1 << DOORS.length) - 1;

export { cleanName };

const slim = z => z > 2 ? 1.3 * z : 0.3;      // half the width of a dragon with its wings folded for a dive, beyond the 0.9 m the height map already keeps clear
const EYE = 1.6, IRONS = 3, away = e => e.mode === 'rise' || e.mode === 'climb', outdoors = e => e.win >= 0 && !e.inside;      // IRONS: Lodestone lumps that may lie in one game at a time
export class Game {
  constructor(random = Math.random, ice = false) { this.rand = random; this.ice = ice; this.players = new Map(); this.time = 0; this.events = []; this.nextId = 1; this.field = newField(); this.reset(7); }
  reset(wait) {
    Object.assign(this, {
      enemies: [], shots: [], zones: [], rings: [], irons: [], drops: [], queue: [], wave: 0, phase: 'wait', timer: wait, spawnT: 0, flowT: 0, dropsLeft: 0, bots: false,
      open: 0, boards: WINDOWS.map(() => BOARDS), box: { at: this.rand() < 0.5 ? 0 : 1, st: 0, t: 0, gun: 0, pid: 0, uses: 0 }, turret: { on: false, pid: 0, ammo: 10 }, insta: 0, double: 0, boards$: new Map(), rides: RIDES.map(() => ({ end: 0, t: 0 })),
    });
    this.run = 1 + (Math.random() * 1e9 | 0); this.restart = null;      // which match this is: nothing anybody carried in another one counts here
    if (quest) this.watch = quest.initial();
    for (const p of this.players.values()) this.fresh(p);
  }
  fresh(p) { Object.assign(p, { forgeJob:null, ready: false, revives: 0, cross: false, hp: 100, down: 0, rev: 0, hurtT: 9, safe: 3, pts: 500, kills: 0, heads: 0, precision: 0, precisionUntil: 0, lives: 2, guns: [{ g: GUN.pistol, up: this.watch && p.gatewaySeal ? 1 : 0 }], perks: 0, death: 0, held: 0, tip: 0, ammoT: GUNS.map(() => 2), bladeT: 0 }); }
  // Enough to pick the match up again at the start of a round, after a crash, a deploy or a closed tab
  save() { return { v: SAVE, run: this.run, ...(this.watch && { watch: { ...this.watch } }), wave: this.phase === 'fight' ? this.wave - 1 : this.wave, open: this.open & ~GATES, box: this.box.at, ...(this.ice && { ice: 1 }) }; }
  restore(s) {
    if (s?.v !== SAVE || !(s.wave > 0)) return false;
    this.reset(8); if (s.run > 0) this.run = s.run;
    if (this.watch && s.watch) {
      this.watch = { ...s.watch };
      // A resumed game starts at the lobby, with the round's enemies rebuilt.
      if (this.watch.stage === 3) Object.assign(this.watch, { stage: 2, valves: 0 });
      if (this.watch.stage === 9) this.watch.stage = 8;
    }
    if (s.ice) this.ice = true; this.wave = Math.min(999, s.wave | 0); this.open = s.open & ALL & ~GATES | roundOf(this.wave, 1, this.ice).open; this.box.at = clamp(s.box | 0, 0, BOXES.length - 1); this.turret.on = this.wave >= 10; return true;
  }
  addPlayer(id, name, color, saved, easy, gatewaySeal = false) {
    const p = { id, name: cleanName(name), color: num(color | 0, 0, 7), x: SPAWN.x, y: SPAWN.y || 0, z: SPAWN.z, yaw: SPAWN.yaw || 0, pitch: 0, fl: 0, shots: 0, seen: this.time, easy: !!easy };
    p.gatewaySeal = !!(this.watch && (gatewaySeal || saved?.gatewaySeal));
    this.fresh(p);
    if (saved) { Object.assign(p, kit(saved), { gatewaySeal: p.gatewaySeal }); p.hp = this.maxHp(p); }
    else if (this.wave > 1) p.pts = Math.min(3000, 500 + this.wave * 250);     // a late arrival can afford a gun
    // Whoever presses Play while the last match still shows its result came for the next one
    if (this.phase === 'over' && !saved) p.ready = true;
    this.players.set(id, p); return p;
  }
  removePlayer(id) { const p = this.players.get(id); this.players.delete(id); if (this.turret.pid === id) this.turret.pid = 0; return p; }
  ev(...a) { this.events.push(a.map(v => (typeof v === 'number' ? r2(v) : v))); }
  live() { const out = []; for (const p of this.players.values()) if (!p.down && !p.away) out.push(p); return out; }
  crowd() { let n = 0; for (const p of this.players.values()) if (!p.away) n++; return Math.max(1, n); }
  has(p, i) { return (p.perks >> i & 1) === 1; }
  maxHp(p) { return this.has(p, 0) ? 230 : 100; }
  zoneOpen(z) { return zoneOpen(z, this.open); }
  get mask() { return solids(this.open, this.box.at); }             // what is solid right now
  earn(p, n) { p.pts += n * (this.double > 0 ? 2 : 1) * (this.watch?.multiplier || 1); }

  // at: when it arrived, on the server's clock. The phone says when it was there; how the two clocks compare is learned from the message that was quickest.
  message(id, m, at = 0) {
    const p = this.players.get(id); if (!p || !Array.isArray(m)) return;
    p.seen = this.time; p.away = false;
    if (this.phase === 'over') {
      if (m[0] === 'again') {
        if (this.solo) this.reset(5);
        else p.ready = true;
      }
      return;
    }
    if (m[0] === 's') {
      p.x = num(m[1], -ARENA, ARENA); p.y = num(m[2], -10, 60); p.z = num(m[3], -ARENA, ARENA); p.yaw = num(m[4], -1e4, 1e4); p.pitch = num(m[5], -1.6, 1.6);
      p.fl = num(m[6] | 0, 0, 1023); p.shots = num(m[7] | 0, 0, 1e9); p.held = num(m[8] | 0, 0, GUNS.length - 1);
      p.wire = m.length > 13 ? [num(m[11], -ARENA, ARENA), num(m[12], -10, 60), num(m[13], -ARENA, ARENA)] : null;      // where the wire has bitten, for friends to see
      if (at && m[9] > 0) { const o = num(m[9], 0, 1e13) - at; p.clock = p.clock === undefined || o > p.clock || o < p.clock - 30000 ? o : p.clock + (o - p.clock) * 0.004; p.was = at - Math.min(1000, p.clock - o); }
    } else if (m[0] === 'h') this.hit(p, m[1] | 0, m[2] ? 1 : 0, m[3] | 0, num(m[4] ?? 1, 1, 12) | 0);
    else if (m[0] === 'x') this.explode(p, num(m[1], -ARENA, ARENA), num(m[2], -5, 50), num(m[3], -ARENA, ARENA));
    else if (m[0] === 'g') this.gale(p, num(m[1], -1e4, 1e4), num(m[2], -1.6, 1.6));
    else if (m[0] === 'i') this.cast(p, num(m[1], -1e4, 1e4), num(m[2], -1.6, 1.6));
    else if (m[0] === 'u') this.use(p, String(m[1]), m[2] | 0, m[3] | 0);
    else if (m[0] === 'easy') p.easy = !!m[1];
  }

  /* ----- players hurting enemies ----- */
  // gun: index into GUNS, or 100 blade, 101 turret. Rate limited per weapon; pellets arrive as one hit. A weapon may save up a second and a half of shots, because a phone's signal stalls and then delivers them all at once.
  spend(p, gun) {
    if (gun === 100) { if (p.bladeT > 0) return null; p.bladeT = BLADE.gap * 0.8; return { dmg: BLADE.dmg + this.wave * 25, head: 1 }; }
    if (gun === 101) { if (this.turret.pid !== p.id || p.ammoT[GUN.minigun] < 1) return null; p.ammoT[GUN.minigun]--; return TURRET; }
    const g = GUNS[gun], own = p.guns.find(q => q.g === gun), death = gun === GUN.minigun && p.death > 0;
    if (!g || (!own && !death) || p.ammoT[gun] < 1) return null;
    p.ammoT[gun] -= g.pierce ? 1 / g.pierce : 1; return { ...g, dmg: g.dmg * (own?.up ? FORGE.dmg : 1) };
  }
  hit(p, eid, crit, gun, pellets) {
    if (p.down || GUNS[gun]?.cone || GUNS[gun]?.pull) return; const w = this.spend(p, gun); if (!w) return;
    const e = this.enemies.find(q => q.id === eid); if (!e || !near(e, p, gun === 100 ? BLADE.reach + 2.5 * STAT[e.k].size : 190)) return;
    let d = w.dmg * Math.min(pellets, w.pellets || 1);
    const far = Math.hypot(e.x - p.x, e.z - p.z) - (w.range || 200); if (far > 0) d *= Math.max(0.35, 1 - far / (w.range * 1.5));
    this.wound(e, p, d * (crit ? w.head ?? 1.5 : 1), crit, gun);
    if (w.chain) {                                   // Storm Caller: jumps to whatever is close
      let from = e, left = w.chain; const done = new Set([e.id]);
      while (left-- > 0) { let b = null, bd = 7; for (const q of this.enemies) { const l = Math.hypot(q.x - from.x, q.z - from.z); if (!done.has(q.id) && l < bd && Math.abs(q.y - from.y) < 6) { bd = l; b = q; } } if (!b) break; this.ev('L', from.x, from.y + 1, from.z, b.x, b.y + 1, b.z); done.add(b.id); this.wound(b, p, w.dmg * 0.75, 0, gun); from = b; }
    }
  }
  explode(p, x, y, z) {
    const g = GUNS[GUN.crossbow], own = p.guns.find(q => q.g === GUN.crossbow); if (p.down || !own || (p.boomT || 0) > this.time) return; p.boomT = this.time + 0.6;
    this.ev('E', x, y, z);
    for (const e of [...this.enemies]) { const s = STAT[e.k].size, d = Math.hypot(e.x - x, e.y + (isDragon(e.k) ? 0 : 0.8) - y, e.z - z) - (isDragon(e.k) ? 1.5 * s : 0.3); if (d < g.blast) this.wound(e, p, g.blastDmg * (own.up ? FORGE.dmg : 1) * (d < g.blast * 0.5 ? 1 : 0.6), 0, GUN.crossbow); }
  }
  // How far a body is from a point, how thick it is, and whether anything solid stands between: head, chest or shin showing is enough
  body(e) { const s = STAT[e.k].size, drag = isDragon(e.k); return [e.x, e.y + (drag ? 0 : 0.95 * s), e.z, drag ? 1.5 * s : 0.35 * s]; }
  bare(x, y, z, e) { const s = STAT[e.k].size; return isDragon(e.k) ? sees(x, y, z, e.x, e.y, e.z, this.mask) || sees(x, y, z, e.x, e.y + 1.2 * s, e.z, this.mask) : sees(x, y, z, e.x, e.y + 1 * s, e.z, this.mask) || sees(x, y, z, e.x, e.y + 1.6 * s, e.z, this.mask) || sees(x, y, z, e.x, e.y + 0.35, e.z, this.mask); }
  // November Gale: the phone says which way the horn pointed, the referee works out what stood in the wind
  gale(p, yaw, pitch) {
    if (p.down) return; const w = this.spend(p, GUN.gale); if (!w) return; const c = Math.cos(pitch), dx = -Math.sin(yaw) * c, dy = Math.sin(pitch), dz = -Math.cos(yaw) * c, x = p.x, y = p.y + EYE, z = p.z; this.ev('GL', p.id, x, y, z, yaw, pitch);
    for (const e of [...this.enemies]) {
      const [ex, ey, ez, r] = this.body(e), ax = ex - x, ay = ey - y, az = ez - z, d = Math.hypot(ax, ay, az) || 0.01; if (d - r > w.range) continue;
      if (Math.acos(clamp((ax * dx + ay * dy + az * dz) / d, -1, 1)) > w.cone + Math.asin(Math.min(1, r / d)) || !this.bare(x, y, z, e)) continue;
      const u = clamp((d - r) / w.range, 0, 1), l = Math.hypot(ax, az) || 1, k = 1 - 0.55 * u, ux = d < 0.5 ? dx : ax / l, uz = d < 0.5 ? dz : az / l; this.wound(e, p, w.dmg * (u < 0.5 ? 1 : 1.3 - 0.6 * u), 0, GUN.gale); if (e.hp <= 0) continue;
      if (isDragon(e.k)) { const b = isHuge(e.k); if (b && e.blown > this.time) continue; e.blown = this.time + 6; e.vx += ux * (b ? 7 : 13) * k; e.vz += uz * (b ? 7 : 13) * k; e.vy += b ? 2 : 4; if (e.mode === 'aim' || e.mode === 'line' || e.mode === 'swoop' || (e.mode === 'land' && !b)) { this.rest(e, 2.5); this.ev('Q', e.id); } }
      else this.floor(e, ux * 9 * k, uz * 9 * k, e.k === 'principal' ? 1.9 : 1.6);
    }
  }
  // Off its feet and sliding. Something still climbing in or digging out keeps doing that
  floor(e, vx, vz, t) { if (away(e)) return; if (e.mode === 'tear' || e.mode === 'window') { e.mode = 'stun'; e.t = t; return; } Object.assign(e, { mode: 'fell', t, kx: vx, kz: vz, speed: 0 }); if (vx || vz) e.yaw = Math.atan2(vx, vz); }
  // Moves a body the way something else wants it to go. Never into a wall, off the edge of a floor or where it could not have walked itself
  slide(e, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2)), ok = () => walkable(e.x, e.z, e.y) && this.zoneOpen(zoneOf(e.x, e.z, e.y));
    for (let i = 0; i < n; i++) { const x = e.x, z = e.z, was = ok(); e.x += dx / n; e.z += dz / n; if (e.ride) { hold(e.ride - 1, e, e.y, 0.38); continue; } pushOut(e, this.mask, 0.38, 1.2); const g = ground(e.x, e.z, e.y, this.mask); if (Math.abs(g - e.y) > 0.9 || Math.hypot(e.x - x, e.z - z) > 0.5 || (was && !ok())) { e.x = x; e.z = z; return; } e.y = g; }
  }
  // Lodestone: a lump of iron ore, too hot to look at, that sticks where it lands, or drops to the floor when it was a body that stopped it
  cast(p, yaw, pitch) {
    if (p.down || !p.guns.some(q => q.g === GUN.lodestone)) return; if (this.irons.length >= IRONS || this.irons.some(o => o.pid === p.id)) return this.ev('?', p.id, 'iron'); const w = this.spend(p, GUN.lodestone); if (!w) return;
    const c = Math.cos(pitch), dx = -Math.sin(yaw) * c, dy = Math.sin(pitch), dz = -Math.cos(yaw) * c, x = p.x, y = p.y + EYE, z = p.z; let t = raycast(x, y, z, dx, dy, dz, w.range, this.mask), air = t > w.range - 0.01;
    for (const e of this.enemies) { const s = STAT[e.k].size; for (const [h, r] of isDragon(e.k) ? [[0, 1.4 * s]] : [[0.4, 0.4], [1, 0.42 * s], [1.6 * s, 0.34 * s]]) { const ax = e.x - x, ay = e.y + h - y, az = e.z - z, a = ax * dx + ay * dy + az * dz; if (a > 0.3 && a < t && ax * ax + ay * ay + az * az - a * a < r * r) { t = a; air = true; } } }
    const q = Math.max(0.2, t - 0.2), o = { id: this.nextId++, pid: p.id, p, x: x + dx * q, y: y + dy * q, z: z + dz * q, dmg: w.dmg, pull: w.pull, t: w.hold, age: 0 }, h = o.y, g = ground(o.x, o.z, o.y + 0.2, this.mask) + 0.2; if (air && g < o.y) o.y = g;
    o.fly = q / 55; const fall = Math.sqrt(2 * Math.max(0, h - o.y) / 16); this.ev('IR', o.id, p.id, x, y, z, o.x, h, o.z, o.y, o.fly, fall, w.hold); o.fly += fall; this.irons.push(o);
  }
  stepIrons(dt) {
    for (const e of this.enemies) e.haul = 0; if (!this.irons.length) return;
    this.irons = this.irons.filter(o => {
      if ((o.fly -= dt) > 0) return true; o.age += dt; o.t -= dt; const near = [];
      for (const e of this.enemies) { const [x, y, z, r] = this.body(e), d = Math.hypot(x - o.x, y - o.y, z - o.z) - r; if (d < o.pull && this.bare(o.x, o.y, o.z, e)) near.push([e, Math.max(0, d)]); }
      if (o.t <= 0) {
        this.ev('IX', o.id, o.x, o.y, o.z); for (const [e, d] of near) { this.wound(e, o.p, o.dmg * (1 - 0.6 * d / o.pull), 0, GUN.lodestone); if (e.hp > 0 && !isDragon(e.k)) this.floor(e, 0, 0, 1.3); e.haul = 0; } return false;
      }
      near.sort((a, b) => a[1] - b[1]); for (let i = 0; i < near.length; i++) {
        const e = near[i][0]; if (e.haul || away(e)) continue; e.haul = o.id; if (isDragon(e.k) || outdoors(e)) continue; const dx = o.x - e.x, dz = o.z - e.z, l = Math.hypot(dx, dz), big = e.k === 'principal', v = Math.min(4.8, 0.8 + o.age * 5) * (big ? 0.5 : 1) * dt;
        e.yaw += clamp(angDiff(e.yaw, Math.atan2(dx, dz)), -7 * dt, 7 * dt); if (l < 0.75) continue; let sx = 0, sz = 0;      // turned away from it, dragged backwards
        for (let k = 0; k < i; k++) { const q = near[k][0]; if (isDragon(q.k)) continue; const ax = e.x - q.x, az = e.z - q.z, m = Math.hypot(ax, az), R = big || q.k === 'principal' ? 1 : 0.62; if (m < R && m > 0.01) { sx += ax / m * (1 - m / R); sz += az / m * (1 - m / R); } }
        this.slide(e, (dx / l + sx * 1.6) * Math.min(v, l), (dz / l + sz * 1.6) * Math.min(v, l));
      }
      return true;
    });
  }
  wound(e, p, d, crit, gun) {
    if (e.hp <= 0) return;
    if (this.insta > 0 && !isDragon(e.k)) d = e.hp;
    e.hp -= d; e.angry = p.id; if ((p.tip += GUNS[gun]?.pay ?? 1) >= 1) { p.tip--; this.earn(p, PTS.hit); }
    if (e.hp <= 0) return this.kill(e, p, crit, gun);
    if (isDragon(e.k)) { if (crit && d > 400 && e.mode === 'aim' && !isHuge(e.k)) { this.rest(e, 2.5); this.ev('Q', e.id); } }
    else if (d > e.max * 0.34 && e.mode !== 'rise' && e.mode !== 'climb' && !(e.stunCd > 0)) { if (e.mode === 'tear') e.t = Math.max(e.t, 0.42); else { e.mode = 'stun'; e.t = 0.42; } e.stunCd = 1.4; e.speed *= 0.3; }
  }
  // The finishing shot vents the forge at the target. Use the same collision
  // mask and knockdown as the Lodestone, without dealing secondary damage.
  forgeShock(p, origin) {
    const { x, y, z } = origin, radius = 3.6, mask = this.mask;
    let count = 0;
    for (const e of this.enemies) {
      if (isDragon(e.k) || outdoors(e) || away(e) || e.haul || e.mode === 'fell' || e.ride !== origin.ride && (e.ride || origin.ride)) continue;
      const dx = e.x - x, dy = e.y - y, dz = e.z - z, d = Math.hypot(dx, dy, dz);
      if (Math.abs(dy) > 1 || d >= radius) continue;
      if (d > .001 && raycast(x, y + 1, z, dx / d, dy / d, dz / d, d, mask) < d) continue;
      const kick = (5 - d) / Math.max(.25, d);
      this.floor(e, dx * kick, dz * kick, 1.25);
      count++;
    }
    this.ev('forgeShock', p.id, x, y, z, radius, count);
  }
  kill(e, p, crit, gun) {
    const drag = isDragon(e.k), pts = isHuge(e.k) ? PTS.mega : drag ? PTS.dragon : gun === 100 ? PTS.blade : crit ? PTS.head : PTS.body;
    if (isHuge(e.k)) for (const q of this.players.values()) this.earn(q, PTS.mega); else this.earn(p, pts);
    p.kills++; if (crit) p.heads++;
    this.remove(e); this.ev('K', e.id, KINDS.indexOf(e.k), p.id, crit, e.x, e.y, e.z, pts * (this.double > 0 ? 2 : 1), gun);
    if (this.watch && !drag) {
      if (!crit || p.down) p.precision = 0;
      else {
        p.precision = (this.time < p.precisionUntil ? p.precision : 0) + 1;
        p.precisionUntil = this.time + 12;
        if (p.precision === 3) {
          p.precision = 0;
          p.pts += 150;
          this.ev('precision', p.id, 150);
          if (p.guns.some(q => q.g === gun && q.up)) this.forgeShock(p, e);
        }
      }
    }
    if (this.robotReward(e)) return;
    else if (drag) this.drop(e.x, e.z, isHuge(e.k) ? 'ammo' : null, true);
    else if (this.dropsLeft > 0 && this.rand() < 0.035 && zoneOf(e.x, e.z) >= 0 && walkable(e.x, e.z, e.y)) { this.dropsLeft--; this.drop(e.x, e.z, null, false, e.y + 0.6); }
  }
  robotReward(e) {
    if (this.watch && quest.lastBot(this, e)) return true;
    if (!this.bots || this.queue.length || this.enemies.length) return false;
    this.drop(e.x, e.z, 'ammo', true, e.y + 0.6);
    return true;
  }
  remove(e) { const i = this.enemies.indexOf(e); if (i >= 0) this.enemies.splice(i, 1); }
  // top: the highest floor it may land on, so a drop in the bunker does not end up on the roof
  drop(x, z, want, far, top = dropTop(x, z)) {
    let b = { x, z, y: 0 };
    if (far && (!walkable(x, z, top) || !this.zoneOpen(zoneOf(x, z, top)) || !(this.field[cellOf(x, z, top)] < 1e8))) { const p = this.live()[0]; if (!p) return; const a = this.rand() * 6.283; b = { x: p.x + Math.cos(a) * 2.5, z: p.z + Math.sin(a) * 2.5, y: 0 }; top = p.y + 0.6; }
    if(this.watch && (b.x>50.4||b.z< -30)){
      const minX=b.z< -49&&b.z> -63?-23.25:-27.3,maxX=b.z< -30?14.65:95.35;
      b.x=clamp(b.x,minX,maxX);b.z=Math.max(-68.35,b.z);
      // Snap a blocked or edge cell to the nearest clear grid centre on
      // this deck. A stacked floor below the balcony is not a substitute.
      let best=Infinity;
      const cx=Math.floor(b.x)+.5,cz=Math.floor(b.z)+.5;
      for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
        const u=cx+i,v=cz+j,d=i*i+j*j;
        if(d>=best||u<minX||u>maxX||v< -68.35||!walkable(u,v,top))continue;
        const h=ground(u,v,top,this.mask);
        if(h>top+.05||h<top-1.95||!this.zoneOpen(zoneOf(u,v,h)))continue;
        best=d;b={x:u,y:h,z:v};
      }
      if(!Number.isFinite(best))b.y=ground(b.x,b.z,top,this.mask);
    }
    pushOut(b, this.mask); b.y = ground(b.x, b.z, top, this.mask);
    const pool = ['ammo', 'insta', 'double', 'nuke', ...(this.wave >= 10 ? ['death', 'death'] : [])], id = want || pool[(this.rand() * pool.length) | 0];
    this.drops.push({ id: this.nextId++, x: b.x, y: b.y, z: b.z, k: POWER.findIndex(q => q.id === id), t: 26 });
  }
  power(p, k) {
    const id = POWER[k].id; this.ev('G', p.id, k);
    if (id === 'insta') this.insta = 30; else if (id === 'double') this.double = 30; else if (id === 'death') p.death = 30;
    else if (id === 'nuke') { for (const e of [...this.enemies]) if (!isDragon(e.k)) { this.remove(e); this.robotReward(e); this.ev('K', e.id, KINDS.indexOf(e.k), 0, 0, e.x, e.y, e.z, 0, 0); } else { e.hp = Math.max(1, e.hp - e.max * 0.3); } for (const q of this.players.values()) this.earn(q, 400); }
  }

  /* ----- spending points ----- */
  use(p, kind, i, slot) {
    if (p.down) return; const no = why => this.ev('?', p.id, why), pay = (n, why) => { if (p.pts < n) { no('poor'); return false; } p.pts -= n; this.ev('$', p.id, -n, why); return true; };
    if (this.watch) {
      if (kind === 'city') return useCity(this,p,i,slot);
      if (kind === 'relay') return quest.relay(this,p,i);
      if (kind === 'watch') return quest.useWatch(this, p, i);
      if (kind === 'watchEcho') return collectEcho(this, p, i, q => sees(p.x, p.y + 1.6, p.z, q.x, q.y + .09, q.z, this.mask));
      if (kind === 'ride' && !i && this.watch.stage === 3) return;
      // The ordinary garage door never re-closes; extraction is a separate quest flag.
    }
    if (kind === 'door') { const d = DOORS[i]; if (d && !d.late && !(this.open >> i & 1) && near(p, d, 3.2) && pay(d.cost, 'door')) { this.open |= 1 << i; this.flowT = 0; if (!this.box.st && !this.zoneOpen(BOXES[this.box.at].zone)) this.moveBox(); this.ev('O!', i, p.id); } }
    else if (kind === 'wall') {
      const w = WALLBUYS[i]; if (!w || (w.venue && !facing(p,w,this.mask)) || !near(p, w, 3) || !this.zoneOpen(w.zone)) return; const g = GUN[w.gun], own = p.guns.find(q => q.g === g);
      if (own) { if (pay(own.up ? 2500 : Math.round(GUNS[g].price / 2), 'ammo')) this.ev('M', p.id, g); } else if (pay(GUNS[g].price, 'gun')) this.give(p, g, slot);
    } else if (kind === 'perk') { const s = SHRINES[i]; if (!s || !near(p, s, 3) || !this.zoneOpen(s.zone)) return; const q = PERKS[s.perk], cost = q.solo && this.crowd() === 1 ? q.solo : q.cost; if (!this.has(p, s.perk) && pay(cost, 'perk')) { p.perks |= 1 << s.perk; if (s.perk === 0) p.hp = 230; if (s.perk === 3 && this.crowd() === 1) p.lives++; this.ev('S', p.id, s.perk); } }
    else if (kind === 'forge') { if (!near(p, FORGE_AT, 3.4)) return; const own = p.guns.find(q => q.g === slot); if(this.watch){
        if(!own||own.up||p.forgeJob)return;
        if(p.pts<FORGE.cost)return no('poor');
        p.forgeJob={weapon:own,left:3};
      } else if (own && !own.up && pay(FORGE.cost, 'forge')) { own.up = 1; this.ev('F', p.id, slot); } }
    else if (kind === 'box') {
      const b = this.box; if (!near(p, BOXES[b.at], 3) || !this.zoneOpen(BOXES[b.at].zone)) return;          // nothing is sold through the wall of a room still shut
      if (b.st === 0) { if (!pay(950, 'box')) return; b.st = 1; b.t = 3.6; b.pid = p.id; b.uses++; const pool = []; GUNS.forEach((g, k) => { if (g.box && !p.guns.some(q => q.g === k)) for (let n = 0; n < g.box; n++) pool.push(k); }); b.gun = b.uses > 3 && this.rand() < 0.22 ? -1 : pool[(this.rand() * pool.length) | 0]; this.ev('T', 1, p.id); }
      else if (b.st === 2 && b.pid === p.id) { this.give(p, b.gun, slot); b.st = 0; b.t = 0; this.ev('T', 0, p.id); }
    } else if (kind === 'board') {
      const w = WINDOWS[i]; if (!w || !near(p, { x: w.inn[0], z: w.inn[1], f: w.f }, 2.4) || this.boards[i] >= BOARDS || (p.boardT || 0) > this.time) return; if (this.enemies.some(e => e.win === i && e.mode === 'climb')) return;
      p.boardT = this.time + 0.45; this.boards[i]++; const n = this.boards$.get(p.id) || 0; if (n < 8) { this.boards$.set(p.id, n + 1); this.earn(p, PTS.board); } this.ev('W+', i, this.boards[i], p.id);
    } else if (kind === 'ride') {
      const q = RIDES[i], r = this.rides[i]; if (!q || r.t > 0) return; if (!(this.open >> q.on & 1)) return no('power');
      if (aboard(i, p, q.from[r.end])) { if (pay(q.cost, 'ride')) this.depart(i, p.id); } else if (q.call.some(([x, z], k) => k !== r.end && near(p, { x, z, f: q.from[k] }, 2.6))) this.depart(i, 0);      // sending for it is free
    } else if (kind === 'turret') { const T = this.turret; if (T.pid === p.id) T.pid = 0; else if (T.on && !T.pid && Math.hypot(p.x - TURRET_AT.x, p.z - TURRET_AT.z) < 2.6 && Math.abs(p.y - TURRET_AT.y) < 1.5) T.pid = p.id; }
  }
  // Rides: its doors stand open only where it stands still. Whatever is in it goes along, friend or not. e.ride: one more than the moving cage it is in.
  depart(i, pid) { const r = this.rides[i], q = RIDES[i]; r.t = 1e-3; if (!q.closed) for (const e of this.enemies) if (!isDragon(e.k) && aboard(i, e, q.from[r.end])) e.ride = i + 1; this.gates(); this.ev('r', i, r.end, pid); }
  gates() { let o = this.open & ~GATES; this.rides.forEach((r, i) => { const g = gateOf(DOORS, i, r.end); if (g >= 0 && !r.t && o >> RIDES[i].on & 1) o |= 1 << g; }); if (o !== this.open) { this.open = o; this.flowT = 0; } }
  stepRides(dt) {
    this.rides.forEach((r, i) => {
      if (!r.t) return; const q = RIDES[i], was = r.t; r.t += dt;
      if (q.closed && was <= q.time / 2 && r.t > q.time / 2) for (const e of this.enemies) if (!isDragon(e.k) && aboard(i, e, q.from[r.end])) e.y += q.from[1 - r.end] - q.from[r.end];
      if (!q.closed) for (const e of this.enemies) if (e.ride === i + 1) { e.y = rideY(i, r.end, Math.min(r.t, q.time - 1e-3)); hold(i, e, e.y, 0.38); if (r.t >= q.time) e.ride = 0; }
      if (r.t >= q.time) {
        if (r.express) { quest.garageLanding(this, aboard); r.express = false; }
        r.t = 0; r.end = 1 - r.end; this.ev('r', i, r.end, -1); }
    }); this.gates();
  }
  give(p, g, slot) { if (p.guns.some(q => q.g === g)) return this.ev('M', p.id, g); const fresh = { g, up: 0 }, k = p.guns.findIndex(q => q.g === slot); if (p.guns.length < 2) p.guns.push(fresh); else p.guns[k < 0 ? 0 : k] = fresh; this.ev('Y', p.id, g); }

  // The box goes to another spot people can reach. If there is none, it stays put.
  moveBox() { const to = BOXES.map((_, i) => i).filter(i => i !== this.box.at && this.zoneOpen(BOXES[i].zone)); if (to.length) this.box.at = to[(this.rand() * to.length) | 0]; }

  /* ----- enemies hurting players ----- */
  hurt(p, dmg, sx, sz, kind) {
    if (p.down || p.away || p.safe > 0 || this.phase === 'over') return;
    if (p.easy) dmg *= 0.5;
    p.hp -= Math.round(dmg); p.hurtT = 0; this.ev('D', p.id, Math.round(dmg), sx, sz, kind);
    if (p.hp <= 0) { p.hp = 0; p.rev = 0; p.death = 0; p.precision = 0; p.down = this.crowd() > 1 ? 22 : 4; if (this.crowd() === 1) p.lives--; if (this.turret.pid === p.id) this.turret.pid = 0; this.ev('N', p.id); }
  }
  blast(x, y, z, r, dmg, kind) { for (const p of this.live()) { const d = Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z); if (d < r + 0.5 && (sees(x, y, z, p.x, p.y + 1.5, p.z, this.mask) || sees(x, y, z, p.x, p.y + 0.5, p.z, this.mask))) this.hurt(p, dmg * (d < r * 0.5 ? 1 : 0.6), x, z, kind); } }
  raise(p, how) { p.down = 0; p.rev = 0; p.hp = how ? this.maxHp(p) : 60; p.safe = 2.5; p.hurtT = 0; this.ev('U', p.id, how); }

  /* ----- rounds ----- */
  startWave() {
    const w = ++this.wave, n = this.crowd(), many = 1 + 0.5 * (n - 1), q = this.queue = [], { mega: boss, bots: scheduled, elder, dragons, open } = roundOf(w, n, this.ice);
    const bots = this.bots = scheduled && (!this.watch || this.watch.stage >= 4);
    if (bots) for (let i = 6 * Math.round((3 + w * 0.2) * many); i > 0; i--) q.push('bot');                 // rounds 5, 15, 25: nothing but fast little robots, in packs of six
    else {
      const horde = Math.round(Math.min(5 + (w - 1) * 2.5, 34) * many * (boss || elder ? 0.6 : 1)), heads = w >= 4 ? Math.round((w - 2) * 0.35 * many) : 0, subs = w >= 2 ? Math.round(horde * 0.2) : 0;
      for (let i = 0; i < horde; i++) q.push(i < heads ? 'principal' : i < heads + subs ? 'sub' : 'teacher');
      for (let i = q.length - 1; i > 0; i--) { const j = (this.rand() * (i + 1)) | 0;[q[i], q[j]] = [q[j], q[i]]; }
      if (boss) q.unshift('mega'); else if (elder) q.unshift('frost'); else for (let i = 0; i < dragons; i++) q.splice(2 + (this.rand() * (q.length - 2)) | 0, 0, ELEMENTS[(w - 2 + i) % 4]);
    }
    this.phase = 'fight'; this.spawnT = 1.5; this.dropsLeft = 2 + Math.min(3, w >> 2); this.boards$.clear(); this.ev('W', w, boss ? 1 : bots ? 2 : elder ? 3 : 0);
    if (open & ~this.open) { this.open |= open; this.flowT = 0; this.ev('O!', 99, 0); }                      // what stayed shut until now gives way
    if (w === 10) { this.turret.on = true; for (const p of this.players.values()) p.death = 30; this.ev('10'); }
    for (const p of this.players.values()) if (p.down) this.raise(p, 1);
  }
  baseHp() { const w = this.wave; return w <= 10 ? 90 + 36 * (w - 1) : 414 * Math.pow(1.08, w - 10); }
  spawn(k, at) {
    const s = STAT[k], drag = isDragon(k), n = this.crowd(), e = { id: this.nextId++, k, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, t: 1, cd: 0.5, st: 0, n: 0, still: 0, dir: this.rand() < 0.5 ? -1 : 1, px: 1e9, pz: 1e9, seed: this.rand() * 6.28, speed: 0, win: -1 };
    e.el = k === 'mega' ? ELEMENTS[((this.wave / 10 | 0) + 3) % 4] : k === 'frost' ? 'ice' : k;
    if (drag) {
      const a = this.rand() * 6.283; const x = Math.cos(a) * 66, z = Math.sin(a) * 66; Object.assign(e, { x, z, y: Math.max(24, clearance(x, z, 4.4 * s.size) + 3 * s.size), yaw: Math.atan2(x, z), w: 0, t: 3.5, mode: 'orbit' });
      e.max = e.hp = Math.round(k === 'frost' ? frost.elderHp(this.wave, n) : s.hp * (k === 'mega' ? Math.pow(this.wave / 6, 0.85) * (1 + 0.65 * (n - 1)) : (1 + (this.wave - 2) * 0.16) * (1 + 0.15 * (n - 1))));
    } else {
      e.max = e.hp = Math.round(this.baseHp() * s.hp * (k === 'principal' ? 1 + 0.2 * (n - 1) : 1));
      // Rounds 1 and 2 shamble, then more of them jog, then more of them run.
      const w = this.wave, r = this.rand(), run = clamp((w - 6) * 0.1, 0, 0.7), jog = clamp((w - 1) * 0.13, 0, 1);
      e.top = k === 'bot' ? 4.6 + Math.min(1.4, w * 0.05) + this.rand() * 0.5 : k === 'principal' ? 1.9 + Math.min(1, w * 0.05) : k === 'sub' ? 2.9 + Math.min(1.2, w * 0.08) : r < run ? 4.5 + this.rand() * 0.5 : r < jog ? 2.7 + this.rand() * 0.6 : 1.45 + this.rand() * 0.45;
      if (at) Object.assign(e, { x: at.x, z: at.z, y: at.y || 0, mode: 'rise', t: 1.5 }); else this.place(e);
      const p = this.target(e); if (p) e.yaw = Math.atan2(e.x - p.x, e.z - p.z);
    }
    this.enemies.push(e); this.ev('A', e.id, KINDS.indexOf(k), e.x, e.y, e.z); return e;
  }
  // Puts a walker at a window or burrow near the players, coming up out of the ground.
  place(e) {
    Object.assign(e, { y: 0, ride: 0, win: -1, inside: false, next: null, speed: 0, still: 0, px: 1e9, pz: 1e9 });
    // Come from somewhere near the action: windows if anyone is in the bunker, burrows in open zones
    const zs = new Set(this.live().map(p => zoneOf(p.x, p.z, p.y))), spots = []; WINDOWS.forEach((v, i) => { if (zs.has(v.zone) || (!this.open && v.zone === START)) spots.push(['w', i], ['w', i]); }); for (const b of BURROWS) if (zs.has(b[0]) && this.zoneOpen(b[0]) && !this.live().some(p => Math.hypot(p.x - b[1], p.z - b[2]) < 6)) spots.push(['b', b]);
    if(this.watch?.cityHold>0 && (this.watch.stage===0||this.watch.stage===10)){
      const breach=this.watch.city===2?[[60,2,4.04],[85,2,4.04]]:[[-14,-59,.04],[-22,-51,.04],[14,-60,.04]];
      const clear=breach.filter(([x,z])=>!this.live().some(p=>Math.hypot(p.x-x,p.z-z)<5));
      if(clear.length)spots.splice(0,spots.length,...clear.map(b=>['b',[7,...b]]));
    }
    if (!spots.length && LEVELS) {      // a room with no way in for them: come through the ones next to it
      const by = new Set(DOORS.flatMap((d, i) => (this.open >> i & 1 && d.zones.some(q => zs.has(q)) ? d.zones : []))); WINDOWS.forEach((v, i) => { if (by.has(v.zone)) spots.push(['w', i]); }); for (const b of BURROWS) if (by.has(b[0])) spots.push(['b', b]);
    }
    if (!spots.length) for (const b of BURROWS) if (this.zoneOpen(b[0])) spots.push(['b', b]);
    const [t, v] = spots.length ? spots[(this.rand() * spots.length) | 0] : ['w', 0];
    if (t === 'w' && e.k !== 'principal') { const o = WINDOWS[v], j = (this.rand() - 0.5) * 2.4; Object.assign(e, { x: o.from[0] + (o.nz ? j : 0), z: o.from[1] + (o.nx ? j : 0), y: o.y, win: v, mode: 'rise', t: 1.3, next: 'window' }); } else { const b = t === 'b' ? v : BURROWS.find(q => this.zoneOpen(q[0])) || [0, 0, 11]; Object.assign(e, { x: b[1] + this.rand() - 0.5, z: b[2] + this.rand() - 0.5, y: b[3] || 0, mode: 'rise', t: 1.6 }); }
  }
  target(e) { let best = null, bd = 1e9; for (const p of this.live()) { const d = Math.hypot(p.x - e.x, p.z - e.z) - (e.angry === p.id ? 5 : 0) + (HOLE.zone && isDragon(e.k) && !outside(p.x, p.z, p.y) ? 200 : 0); if (d < bd) { bd = d; best = p; } } return best; }

  step(dt) {
    this.time += dt;
    if (this.phase === 'over') {
      // Start the short countdown only after every player still present has chosen to go on.
      const here=[...this.players.values()].filter(p=>{p.away=this.time-p.seen>5;return !p.away;}), unanimous=here.length&&here.every(p=>p.ready);
      this.restart=unanimous ? Math.min(this.restart ?? 5,5)-dt : null;
      this.timer=Math.max(0,this.restart||0);
      if (unanimous && this.restart<=1e-6) this.reset(5);
      return;
    }
    this.insta = Math.max(0, this.insta - dt); this.double = Math.max(0, this.double - dt);
    for (const p of this.players.values()) {
      // The work order belongs to this receiver, even when the player
      // changes slots. Dropping it cancels the job without taking points.
      const job=p.forgeJob;
      if(job && (job.left-=dt)<=1e-6){
        p.forgeJob=null;
        if(p.guns.includes(job.weapon)&&!job.weapon.up){
          if(p.pts<FORGE.cost)this.ev('?',p.id,'poor');
          else {
            p.pts-=FORGE.cost; job.weapon.up=1;
            this.ev('$',p.id,-FORGE.cost,'forge'); this.ev('F',p.id,job.weapon.g);
          }
        }
      }
      p.away = this.time - p.seen > 5; p.safe = Math.max(0, p.safe - dt); p.hurtT += dt; p.death = Math.max(0, p.death - dt); p.bladeT -= dt;
      for (let i = 0; i < GUNS.length; i++) p.ammoT[i] = Math.min(Math.max(2, 1.5 / GUNS[i].gap), p.ammoT[i] + dt * 1.15 / GUNS[i].gap);
      if (!p.down && p.hurtT > (p.easy ? 2.5 : 4) && p.hp < this.maxHp(p)) p.hp = Math.min(this.maxHp(p), p.hp + 45 * dt);
      if (p.down) this.stepDown(p, dt);
    }
    const T = this.players.get(this.turret.pid); if (this.turret.pid && (!T || T.down || T.away)) this.turret.pid = 0;
    const b = this.box; if (b.st && (b.t -= dt) <= 0) { if (b.st === 1) { if (b.gun < 0) { const p = this.players.get(b.pid); if (p) p.pts += 950; b.st = 0; b.uses = 0; this.moveBox(); this.ev('T', 3, b.pid); } else { b.st = 2; b.t = 10; this.ev('T', 2, b.pid, b.gun); } } else { b.st = 0; this.ev('T', 0, 0); } }
    const here = [...this.players.values()].filter(p => !p.away);
    if (here.length && this.phase !== 'over' && here.every(p => p.down) && (here.length > 1 || here[0].lives < 0)) { this.phase = 'over'; this.timer = 16; this.ev('O', this.wave); }
    if (this.watch && this.phase !== 'over') quest.tickWatch(this, dt);
    if (this.phase === 'wait') { if (here.length) this.timer -= dt; if (this.timer <= 0) this.startWave(); }
    else if (this.phase === 'over') { this.timer=0; this.restart=null; return; }
    else if (here.length) {
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0) {
        const k = this.queue[0], drag = isDragon(k), room = drag ? this.enemies.filter(e => isDragon(e.k)).length < (this.crowd() > 2 ? 3 : 2) : this.enemies.filter(e => !isDragon(e.k)).length < Math.min(20, 9 + this.crowd() * 3);
        if (room) { this.spawn(this.queue.shift()); this.spawnT = this.watch?.stage === 3 ? 0.26 : this.watch?.stage === 7 ? 0.35 : this.bots ? (this.queue.length % 6 ? 0.14 : 3.4) : Math.max(0.35, 2.1 - this.wave * 0.14) / (1 + 0.25 * (this.crowd() - 1)); } else { this.queue.push(this.queue.shift()); this.spawnT = 0.4; }
      }
      if (!this.queue.length && !this.enemies.length) { this.phase = 'wait'; this.timer = 9; this.ev('C', this.wave); for (const p of this.players.values()) { p.pts += PTS.round; if (p.down) this.raise(p, 1); } }
    }
    if (this.watch?.stage === 11) return;
    if (this.watch?.stage === 10) this.spawnT -= dt * .35;
    if (RIDES.length) this.stepRides(dt);
    if ((this.flowT -= dt) <= 0) { this.flowT = 0.25; flow(this.field, this.live(), this.mask); }
    this.stepIrons(dt);
    for (const e of [...this.enemies]) { const p = this.target(e); if (isDragon(e.k)) this.stepDragon(e, p, e.haul ? dt * (isHuge(e.k) ? 0.65 : 0.4) : dt); else this.stepWalker(e, p, dt); }
    this.stepHazards(dt);
  }
  stepDown(p, dt) {
    p.down = Math.max(0.01, p.down - dt); let helper = null;
    for (const q of this.live()) if (Math.hypot(q.x - p.x, q.z - p.z) < 2.4 && Math.abs(q.y - p.y) < 2.5) helper = q;
    p.rev = clamp(p.rev + (helper ? dt / (this.has(helper, 3) ? 1.3 : 2.6) : -dt), 0, 1);
    if (p.rev >= 1) { helper.revives++; this.earn(helper, 100); this.ev('V', helper.id, p.id); this.raise(p, 0); }
    else if (p.down <= 0.02 && this.phase !== 'over' && (this.crowd() > 1 ? this.live().length : p.lives >= 0)) this.raise(p, 1);
  }

  /* ----- the horde ----- */
  stepWalker(e, p, dt) {
    const s = STAT[e.k]; e.t -= dt; e.cd -= dt; e.stunCd = (e.stunCd || 0) - dt;
    if (e.mode === 'rise') { e.st = ST.rise; if (e.t <= 0) e.mode = e.next || 'hunt'; return; }
    if (e.haul && !away(e)) { e.st = outdoors(e) ? ST.stun : ST.haul; e.speed = 0; e.cd = Math.max(e.cd, 0.4); if (!outdoors(e)) e.mode = 'hunt'; return; }
    if (e.mode === 'fell') { e.st = e.t < 0.5 ? ST.stun : ST.fell; if (e.kx || e.kz) { this.slide(e, e.kx * dt, e.kz * dt); const k = Math.exp(-4.5 * dt); e.kx *= k; e.kz *= k; if (Math.hypot(e.kx, e.kz) < 0.3) e.kx = e.kz = 0; } if (e.t <= 0) e.mode = 'hunt'; return; }
    if (e.mode === 'stun') { e.st = ST.stun; if (e.t <= 0) e.mode = e.after || (e.win >= 0 && !e.inside ? 'window' : 'hunt'); return; }
    if (e.mode === 'window' || e.mode === 'tear') {
      const w = WINDOWS[e.win], dx = w.out[0] - e.x, dz = w.out[1] - e.z, d = Math.hypot(dx, dz), busy = this.enemies.some(q => q !== e && q.win === e.win && (q.mode === 'climb' || (q.mode === 'tear' && q.id < e.id)));
      if (d > (busy ? 1.7 : 0.35)) { e.st = ST.walk; this.advance(e, dx / d, dz / d, e.top, dt); if (Math.hypot(e.x - w.out[0], e.z - w.out[1]) > d - 0.001) e.t = 0; return; }
      e.yaw += clamp(angDiff(e.yaw, Math.atan2(-w.nx, -w.nz)), -5 * dt, 5 * dt); e.speed = 0; if (busy) { e.st = ST.walk; return; }
      if (e.mode === 'window') { e.mode = 'tear'; e.t = 0.9; }
      if (this.boards[e.win] <= 0) { Object.assign(e, { mode: 'climb', t: 1.15, sx: e.x, sz: e.z }); return; }
      e.st = ST.tear;                                                    // tears boards, and claws anyone who stands too close
      if (e.t <= 0) { const v = this.live().find(q => Math.hypot(q.x - w.inn[0], q.z - w.inn[1]) < 1.0 && Math.abs(q.y - w.y) < 2.5); if (v && e.cd <= 0 && this.boards[e.win] < 4) { e.cd = 1.6; this.hurt(v, s.dmg * 0.6, e.x, e.z, 'claw'); } this.boards[e.win]--; e.t = e.k === 'bot' ? 0.6 : 1.25; this.ev('W-', e.win, this.boards[e.win]); }
      return;
    }
    if (e.mode === 'climb') { e.st = ST.climb; const w = WINDOWS[e.win], u = clamp(1 - e.t / 1.15, 0, 1); e.x = e.sx + (w.inn[0] - e.sx) * u; e.z = e.sz + (w.inn[1] - e.sz) * u; e.y = w.y + Math.sin(u * Math.PI) * 0.95; if (e.t <= 0) { e.y = w.y; e.mode = 'hunt'; e.inside = true; } return; }
    if (e.mode === 'wind') {                                              // the tell: rears back, then lunges. Step away and it misses
      e.st = ST.wind; e.speed *= Math.exp(-6 * dt); if (p) e.yaw += clamp(angDiff(e.yaw, Math.atan2(e.x - p.x, e.z - p.z)), -2.6 * dt, 2.6 * dt);
      if (e.t <= 0) { e.mode = 'strike'; e.st = ST.strike; e.t = 0.32; e.cd = s.rest; for (const q of this.live()) { const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(e.yaw, Math.atan2(-dx, -dz))); if (d < s.reach + 0.45 + stretch(q, e) && a < 1 && Math.abs(q.y - e.y) < (q.fl & 16 ? 1.7 : 2.5) && (Math.abs(q.y - e.y) >= 0.8 || sees(e.x, e.y + 1.2, e.z, q.x, q.y + 1.2, q.z, this.mask))) this.hurt(q, s.dmg, e.x, e.z, 'bite'); } }
      return;
    }
    if (e.mode === 'strike') { e.st = ST.strike; if (e.t <= 0) e.mode = 'hunt'; return; }
    if (e.mode === 'spit') { e.st = ST.aim; e.speed = 0; if (p) e.yaw += clamp(angDiff(e.yaw, Math.atan2(e.x - p.x, e.z - p.z)), -3 * dt, 3 * dt); if (e.t <= 0) { e.mode = 'hunt'; e.sp = 5 + this.rand() * 2; /* from the raised left hand */ if (p) { const c = Math.cos(e.yaw), n = Math.sin(e.yaw); this.shoot('chalk', e.x - c * 0.3 - n * 0.35, e.y + 2.35, e.z + n * 0.3 - c * 0.35, p, 22); } } return; }
    e.st = ST.walk; if (!p) { e.speed = 0; return; }
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1, up = Math.abs(p.y - e.y);
    if (d < s.reach * 0.92 + stretch(p, e) && up < (p.fl & 16 ? 1.5 : 2.4) && e.cd <= 0) { e.mode = 'wind'; e.st = ST.wind; e.t = s.wind; this.ev('A', e.id, KINDS.indexOf(e.k), e.x, e.y, e.z); return; }
    if (e.k === 'principal' && (e.sp = (e.sp ?? 3) - dt) <= 0 && d > 5 && d < 20 && sees(e.x, e.y + 1.8, e.z, p.x, p.y + 1.2, p.z, this.mask)) { e.mode = 'spit'; e.st = ST.aim; e.t = 0.9; return; }
    // Wedged somewhere it cannot get out of? Dig down and come up nearer, so a round can always be finished.
    if (d < 3.2 || Math.hypot(e.x - e.px, e.z - e.pz) > 1.2) { e.px = e.x; e.pz = e.z; e.still = 0; } else if ((e.still += dt) > 9) { this.place(e); return; }
    let dir = e.ride ? aboard(e.ride - 1, p, e.y) ? [dx / d, dz / d] : [0, 0] : d < 9 && up < 1.2 && (!LEVELS || ground(e.x + dx / d * 0.9, e.z + dz / d * 0.9, e.y, this.mask) > e.y - 1.2) && sees(e.x, e.y + 0.45, e.z, p.x, p.y + 0.45, p.z, this.mask) ? [dx / d, dz / d] : downhill(this.field, e.x, e.z, e.y);
    if (RIDES.length) { if (dir) e.lost = 0; else if ((e.lost = (e.lost || 0) + dt) > 2.5) { e.lost = 0; this.place(e); return; } }      // they took the lift: come up where they are now
    if (!dir) dir = [dx / d, dz / d]; e.leap = !!dir[2];
    this.advance(e, dir[0], dir[1], d < 1.1 && up < 2.6 ? 0 : e.top, dt);
  }
  advance(e, dx, dz, top, dt) {
    let sx = dx, sz = dz, separateX=0, separateZ=0;                                                  // spread out instead of stacking up
    for (const q of this.enemies) if (q !== e && !isDragon(q.k) && q.mode !== 'climb' && (!RIDES.length || Math.abs(q.y-e.y)<1.15)) { const ax = e.x - q.x, az = e.z - q.z, l = Math.hypot(ax, az), R = e.k === 'principal' || q.k === 'principal' ? 1.7 : 1.15; if (RIDES.length && l<.74 && !e.ride && !(e.win>=0&&!e.inside)) {
        // A stationary pair at a bottleneck still needs contact resolution.
        // Never displace through walls or over a ledge: resolve before pushOut.
        const force=(.74-l)*.5;
        separateX+=force*(l>.001?ax/l:e.id<q.id?-1:1);
        separateZ+=force*(l>.001?az/l:0);
      }
      if (l < R && l > 0.01) { const f = (R - l) / R * 1.5; sx += ax / l * f; sz += az / l * f; } }
    for (const q of this.enemies) if (q.st === ST.stand && isDragon(q.k) && q.y - e.y < 4) { const ax = e.x - q.x, az = e.z - q.z, l = Math.hypot(ax, az) || 1, R = 2.6 * STAT[q.k].size; if (l < R) { sx += ax / l * (R - l) * 2; sz += az / l * (R - l) * 2; } }      // round a landed dragon, not through it
    const want = Math.atan2(-sx, -sz), off = angDiff(e.yaw, want); e.yaw += clamp(off, -4.2 * dt, 4.2 * dt);
    const lurch = e.top < 2.4 ? 1 + 0.35 * Math.sin(this.time * 3.4 + e.seed) : 1, go = top * lurch * Math.max(0.15, Math.cos(clamp(off, -1.4, 1.4)));
    const ox = e.x, oz = e.z; e.speed += (go - e.speed) * Math.min(1, dt * 5); e.x -= Math.sin(e.yaw) * e.speed * dt; e.z -= Math.cos(e.yaw) * e.speed * dt;
    if (e.ride) { hold(e.ride - 1, e, e.y, 0.38); return; }
    if(separateX||separateZ){
      const amount=Math.min(1,1.65*dt/Math.hypot(separateX,separateZ));
      e.x+=separateX*amount; e.z+=separateZ*amount;
    }
    if (!(e.win >= 0 && !e.inside)) pushOut(e, this.mask, 0.38, 1.2);
    let g = ground(e.x, e.z, e.y, this.mask); if (LEVELS && !e.leap && g < e.y - 1.2) { const was = ground(ox, oz, e.y, this.mask); if (was > e.y - 1.2) { e.x = ox; e.z = oz; g = was; e.speed *= 0.5; } }      // jostled at the edge of a floor: keeps its feet, unless down is the way it wants to go
    e.y += clamp(g - e.y, -9 * dt, 6 * dt);
  }

  /* ----- dragons ----- */
  // They fly the way they face, bank into turns, look ahead and climb before they reach something, and never cross what stands in the arena.
  // They come down in two ways only: a dive along a lane checked to be free, or straight down onto a pad (sky.js) where all of them fits.
  stepDragon(e, p, dt) {
    const s = STAT[e.k], z = s.size, big = isHuge(e.k), body = e.mode === 'swoop' ? slim(z) : 2 * z; e.t -= dt; e.st = 0;
    if (!p) { p = { x: PLAY.x, y: 0, z: PLAY.z }; if (e.mode !== 'orbit' && e.mode !== 'land') e.mode = 'orbit'; if (e.mode === 'orbit') e.t = 2; }
    const indoors = !outside(p.x, p.z, p.y), c = indoors ? HOLE : p, d = Math.hypot(c.x - e.x, c.z - e.z), high = clearance(e.x, e.z, 4.4 * z) + 1.4 * z, others = this.enemies.filter(q => q !== e && isDragon(q.k)), rank = others.filter(q => q.id < e.id).length;
    let tx = e.x, tz = e.z, ty, speed = s.speed, turn = big ? 0.9 : 1.6, hover = false, dive = false, pad = null;
    if (e.mode === 'orbit') {
      const R = indoors ? big ? 16 : 11 : big ? 24 : 16, a = Math.atan2(e.z - c.z, e.x - c.x) + e.dir * 0.7; [tx, tz] = orbitIn(c.x + Math.cos(a) * R, c.z + Math.sin(a) * R);
      ty = Math.max(high, (indoors ? 0 : p.y) + (big ? 13 : 9)) + rank * 3.5 + Math.sin(this.time * 0.7 + e.id) * 1.2; if (e.t <= 0 && d < R + 15 && (!indoors || HOLE.zone === zoneOf(p.x, p.z, p.y))) this.choose(e, p, indoors);
    } else if (e.mode === 'aim') {
      e.st = ST.aim; hover = true; speed = 3; ty = Math.max(high, Math.min(e.y, p.y + (big ? 15 : 11))); const clear = this.mark(e, p);
      if (indoors || d > 22 || !clear) { tx = c.x; tz = c.z; speed = 7; }
      if (e.t <= 0 && (clear || (e.wait += dt) > 2.6)) { this.attack(e, clear || !indoors ? p : { x: HOLE.x + this.rand() * 2 - 1, y: HOLE.y, z: HOLE.z + this.rand() * 2 - 1 }); if (--e.n > 0) e.t = e.el === 'ice' ? 0.6 : 0.85; else this.rest(e); }
    } else if (e.mode === 'line') {                                       // flies round to the start of the lane, then dives
      tx = p.x - e.ux * 23; tz = p.z - e.uz * 23; ty = Math.max(high, p.y + 9); if (Math.hypot(tx - e.x, tz - e.z) < 6) e.go = true; if (e.go) { tx = p.x - e.ux * 8; tz = p.z - e.uz * 8; turn *= 1.5; } const D = Math.hypot(tx - e.x, tz - e.z), l = d || 1, ux = (p.x - e.x) / l, uz = (p.z - e.z) / l;
      if (d > 11 && d < 24 && -Math.sin(e.yaw) * ux - Math.cos(e.yaw) * uz > 0.8 && this.runway(e, p, ux, uz)) { Object.assign(e, { mode: 'swoop', t: 4.2, past: false, hits: [] }); this.ev('A', e.id, KINDS.indexOf(e.k), e.x, e.y, e.z); }
      else if (e.t <= 0 || D < 3 || indoors) this.rest(e, 0.4);
    } else if (e.mode === 'swoop') {
      e.st = ST.swoop; speed = big ? 15 : 17; turn = 1.25; dive = true; if (!e.past) { e.sx = p.x; e.sz = p.z; e.sy = p.y + 1.3 * z; } const D = Math.hypot(e.sx - e.x, e.sz - e.z); if (D < 0.8 || (e.sx - e.x) * e.vx + (e.sz - e.z) * e.vz < 0) e.past = true;
      if (e.past) { const l = Math.hypot(e.vx, e.vz) || 1; tx = e.x + e.vx / l * 20; tz = e.z + e.vz / l * 20; ty = e.y + 10; } else { tx = e.sx; tz = e.sz; ty = e.sy + Math.max(0, D - 5) * 0.75; }
      for (const q of this.live()) if (!e.hits.includes(q.id) && Math.hypot(q.x - e.x, (q.y + 0.9 - e.y) * 0.8, q.z - e.z) < 1.8 * z + 0.5 && sees(e.x, e.y, e.z, q.x, q.y + 1, q.z, this.mask)) { e.hits.push(q.id); this.hurt(q, s.dmg, e.x, e.z, 'claw'); }
      if (e.t <= 0 || (e.past && e.y > high)) this.rest(e);
    } else {
      pad = e.pad; const floor = pad.y + 0.75 * z, away = Math.hypot(pad.x - e.x, pad.z - e.z); tx = pad.x; tz = pad.z;
      if (e.n === 0) { ty = Math.max(high, pad.y + 8 * z); pad = null; if (away < 9) { hover = true; speed = 6; } if (away < 0.7) { e.n = 1; this.ev('Z', tx, e.pad.y, tz, 2.4 * z, Math.min(3, (e.y - floor) / 6.5)); } else if (e.t <= 0) this.rest(e, 0.4); }      // over the pad first, and everyone under it is warned
      else if (e.n < 4) { hover = true; ty = floor; e.st = e.n > 1 ? ST.stand : ST.land; if (e.n === 1 && e.y - floor < 0.12) { e.n = 2; e.t = 0.95; } else if (e.n === 2 && e.t <= 0) { e.n = 3; e.t = big ? 1.8 : 3; const r = big ? 24 : 15; this.rings.push({ x: e.x, y: e.pad?.y || 0, z: e.z, r: 1, max: r, hit: [], dmg: s.dmg }); this.ev('R', e.x, pad.y > 1 ? 0 : 0.05, e.z, r); } else if (e.n === 3 && e.t <= 0) e.n = 4; }
      else { hover = true; e.st = ST.land; ty = pad.y + 14; if (e.y > high) this.rest(e); }
    }
    // How it moves: along its nose with wings spread, or beating on the spot
    const dx = tx - e.x, dz = tz - e.z, l = Math.hypot(dx, dz), k = 1 - Math.exp(-(dive ? 5 : 3.2) * dt); let gx, gz;
    if (hover) { e.w = 0; const v = Math.min(speed, l * 1.6); gx = l > 0.01 ? dx / l * v : 0; gz = l > 0.01 ? dz / l * v : 0; e.yaw += clamp(angDiff(e.yaw, Math.atan2(e.x - p.x, e.z - p.z)), -1.9 * dt, 1.9 * dt); }
    else { const off = angDiff(e.yaw, Math.atan2(-dx, -dz)); e.w += (clamp(off * 2.4, -turn, turn) - e.w) * (1 - Math.exp(-5 * dt)); e.yaw += e.w * dt; const v = speed * Math.max(0.45, Math.cos(clamp(off, -1.3, 1.3))); gx = -Math.sin(e.yaw) * v; gz = -Math.cos(e.yaw) * v; }
    for (const q of others) { const ax = e.x - q.x, az = e.z - q.z, m = Math.hypot(ax, az) || 1, R = 4.2 * (z + STAT[q.k].size); if (m < R && Math.abs(e.y - q.y) < 2.6 * (z + STAT[q.k].size) && !pad && !dive) { const f = (R - m) / R * 9; gx += ax / m * f; gz += az / m * f; } }      // never through each other
    e.vx += (gx - e.vx) * k; e.vz += (gz - e.vz) * k; const v = Math.hypot(e.vx, e.vz);
    if (!pad) for (let a = 2; a <= 20; a += 2) { const u = v > 0.5 ? a / v : 0; ty = Math.max(ty, clearance(e.x + e.vx * u, e.z + e.vz * u, body) + 0.9 * z - Math.max(0, a - 3) * (dive ? 0.8 : 0.4)); }
    const up = Math.max(7, v * 0.7), vy = clamp((ty - e.y) * (pad ? 2.2 : dive ? 6 : 1.8), dive ? -15 : -6.5, up); e.vy += (vy - e.vy) * (1 - Math.exp(-(dive ? 9 : 5) * dt)); if (pad && e.n < 4) e.vy = Math.max(e.vy, -(e.y - ty) / dt);
    const floor = pad ? 0 : clearance(e.x + e.vx * dt, e.z + e.vz * dt, body) + 0.7 * z; if (!pad && e.y + e.vy * dt < floor - 0.01) { e.vx *= 0.2; e.vz *= 0.2; e.vy = Math.max(e.vy, 6); if (clearance(e.x, e.z, body) + 0.7 * z < floor) e.vx = e.vz = 0; }      // not high enough yet: hold and climb
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    if (this.watch) quest.protectFlight(e,z,dt);
  }
  rest(e, t) { e.mode = 'orbit'; e.t = t ?? (isHuge(e.k) ? 2 : 3.6) + this.rand() * 2.2 - Math.min(1, this.wave * 0.05); }
  mark(e, p) { const z = STAT[e.k].size; return sees(e.x - Math.sin(e.yaw) * 4 * z, e.y + z, e.z - Math.cos(e.yaw) * 4 * z, p.x, p.y + 1.2, p.z, this.mask); }
  runway(e, p, ux, uz) { return lane(p.x, p.z, p.y + 2.4 * STAT[e.k].size, ux, uz, slim(STAT[e.k].size)); }
  choose(e, p, indoors) {
    const r = this.rand(), big = isHuge(e.k), busy = m => this.enemies.some(q => q !== e && q.mode === m); e.n = 0;
    if (!indoors && ((e.k === 'earth' && r < 0.65) || (big && r < 0.3))) {      // a free place to land in the yard you are in, near but not on top of you
      const zone = zoneOf(p.x, p.z, p.y), best = (big ? PERCHES : PADS).map(q => ({ q, d: Math.hypot(q.x - p.x, q.z - p.z) })).filter(({ q, d }) => q.zone === zone && this.zoneOpen(zone) && d > (big ? 0 : 4) && d < (big ? 30 : 19) && !this.enemies.some(o => o !== e && o.mode === 'land' && Math.hypot(o.pad.x - q.x, o.pad.z - q.z) < 12)).sort((a, b) => a.d - b.d);
      if (best.length) { Object.assign(e, { mode: 'land', t: 9, pad: best[(this.rand() * Math.min(2, best.length)) | 0].q }); return this.ev('A', e.id, KINDS.indexOf(e.k), e.x, e.y, e.z); }
    }
    if (!indoors && r < (big ? 0.5 : 0.45) && !busy('swoop') && !busy('line')) {      // the free lane that needs the least turning
      const from = Math.atan2(p.z - e.z, p.x - e.x); for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) { const ux = Math.cos(from + o), uz = Math.sin(from + o); if (this.runway(e, p, ux, uz)) { Object.assign(e, { mode: 'line', t: 9, ux, uz, go: false }); return; } }
    }
    Object.assign(e, { mode: 'aim', t: 1.05, wait: 0, n: big ? 3 : e.el === 'ice' ? 2 : this.wave > 6 ? 2 : 1 }); if (e.k === 'mega') e.el = ELEMENTS[(this.rand() * 4) | 0];
    this.ev('A', e.id, KINDS.indexOf(e.k), e.x, e.y, e.z);
  }
  attack(e, p) {
    const s = STAT[e.k], z = s.size, hx = e.x - Math.sin(e.yaw) * 4 * z, hy = e.y + z, hz = e.z - Math.cos(e.yaw) * 4 * z;
    if (e.k === 'frost') frost.attack(this, e, p, hx, hy, hz);
    else if (e.el === 'storm') { for (const q of this.live().slice(0, 4)) this.strike(q.x, q.y, q.z, s.dmg); this.strike(p.x + this.rand() * 10 - 5, p.y, p.z + this.rand() * 10 - 5, s.dmg); }
    else if (e.el === 'ice') for (let i = -1; i <= 1; i++) this.shoot('ice', hx, hy, hz, p, s.dmg, i * 0.1); else this.shoot(e.el === 'earth' ? 'rock' : 'fire', hx, hy, hz, p, s.dmg);
  }
  // Lightning needs open sky. In the bunker it comes in through the hole in the roof.
  strike(x, y, z, dmg) {
    if (raycast(x, y + 1, z, 0, 1, 0, 40, this.mask) < 39.9) { if (zoneOf(x, z, y) !== HOLE.zone) return; x = HOLE.x + this.rand() * 1.6 - 0.8; z = HOLE.z + this.rand() * 1.6 - 0.8; y = HOLE.y; }
    const o = { x, z, y: ground(x, z, y + 0.3, this.mask), r: 2.2, t: 1.25, dmg }; this.zones.push(o); this.ev('Z', o.x, o.y, o.z, o.r, o.t);
  }
  shoot(k, x, y, z, p, dmg, fan = 0) {
    const S = SHOTS[k], dx = p.x - x, dz = p.z - z, dy = p.y + (S.r > 2 ? 0.2 : 1.1) - y, d = Math.hypot(dx, dy, dz) || 1, T = d / S.v, c = Math.cos(fan), n = Math.sin(fan), vx = dx / T, vz = dz / T;
    const o = { id: this.nextId++, k, x, y, z, vx: vx * c - vz * n, vy: dy / T + S.g * T / 2, vz: vx * n + vz * c, dmg, t: 5 }; this.shots.push(o); this.ev('P', o.id, SHOT_KEYS.indexOf(k), x, y, z, o.vx, o.vy, o.vz);
  }
  stepHazards(dt) {
    this.shots = this.shots.filter(o => {
      const S = SHOTS[o.k]; o.t -= dt; const sp = Math.hypot(o.vx, o.vy, o.vz), L = sp * dt, f = raycast(o.x, o.y, o.z, o.vx / sp, o.vy / sp, o.vz / sp, L, this.mask) / L;
      o.x += o.vx * dt * f; o.y += o.vy * dt * f; o.z += o.vz * dt * f; o.vy -= S.g * dt; let boom = f < 0.999 || o.t <= 0, direct = null;
      if (!boom) for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < 0.6 + S.s && o.y > p.y - 0.2 && o.y < p.y + 2) { boom = true; direct = p; }
      if (!boom) return true;
      if (S.r > 1.5) this.blast(o.x - o.vx / sp * 0.3, o.y - o.vy / sp * 0.3, o.z - o.vz / sp * 0.3, S.r, o.dmg, o.k); else if (direct) this.hurt(direct, o.dmg, o.x - o.vx, o.z - o.vz, o.k);
      this.ev('X', o.id, SHOT_KEYS.indexOf(o.k), o.x, o.y, o.z); return false;
    });
    this.zones = this.zones.filter(o => { if ((o.t -= dt) > 0) return true; for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < o.r && Math.abs(p.y - o.y) < 3.5) this.hurt(p, o.dmg, o.x, o.z, o.k || 'storm'); this.ev(o.k === 'ice' ? 'FS' : 'B', o.x, o.y, o.z); return false; });
    this.rings = this.rings.filter(o => { o.r += 11 * dt; for (const p of this.live()) { const d = Math.hypot(p.x - o.x, p.z - o.z); if (!o.hit.includes(p.id) && Math.abs(d - o.r) < 0.75) { if (p.y < (o.y || 0) + 0.45 && zoneOf(p.x, p.z, p.y) === zoneOf(o.x, o.z, o.y || 0)) this.hurt(p, o.dmg, o.x, o.z, 'slam'); o.hit.push(p.id); } } return o.r < o.max; });
    const got = []; this.drops = this.drops.filter(o => { for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < 1.7 && Math.abs(p.y - o.y) < 2.5) { got.push([p, o.k]); return false; } return (o.t -= dt) > 0; });
    for (const [p, k] of got) this.power(p, k);          // after the list is made: a nuke may leave a drop of its own
  }

  roster() { return { t: 'who', p: [...this.players.values()].map(p => [p.id, p.name, p.color]) }; }
  snapshot(now) {
    const b = this.box, msg = {
      t: 's', T: Math.round(now), g: this.run, w: this.wave, ph: this.phase, tm: r2(Math.max(0, this.timer)), q: this.queue.length,
      m: [this.open, this.boards.join(''), b.at, b.st, b.pid, b.gun, this.turret.on ? 1 : 0, this.turret.pid, Math.ceil(this.insta), Math.ceil(this.double), ...(RIDES.length ? [this.rides.map(r => [r.end, r2(r.t)])] : [])],
      p: [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), p.fl, Math.ceil(p.hp), p.pts, p.kills, p.shots, r2(p.down), r2(p.rev), r2(p.death), p.away ? 1 : 0, p.lives, p.held, p.perks, p.guns.map(g => g.g * 2 + g.up), p.heads, p.was ? Math.max(0, Math.round(now - p.was)) : 0, ...(p.wire ? [p.wire] : [])]),
      e: this.enemies.map(e => [e.id, KINDS.indexOf(e.k), r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), Math.ceil(e.hp / e.max * 100), e.st, ELEMENTS.indexOf(e.el)]),
      o: this.drops.map(o => [o.id, r2(o.x), r2(o.y), r2(o.z), o.k, Math.ceil(o.t)]), ev: this.events,
    };
    for(const p of this.players.values())if(p.forgeJob)(msg.forge??={})[p.id]=Math.ceil(p.forgeJob.left);
    msg.stats = Object.fromEntries([...this.players.values()].map(p=>[p.id,[p.revives,!!p.ready]]));
    if (this.watch) {
      const w = this.watch;
      msg.watch = { ...w, hold: r2(w.hold), timer: r2(w.timer), elapsed: r2(w.elapsed) };
    }
    this.events = []; return msg;
  }
}
