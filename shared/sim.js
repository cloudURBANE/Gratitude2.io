// The referee. Runs inside the Cloudflare Durable Object for multiplayer and
// inside the browser for solo. Owns enemies, damage, waves, health and scores.
// Phones own their own movement and aim, which is what makes shooting feel instant.
import { terrain, ground, pushOut, sees, angDiff, clamp, ARENA, raycast } from './world.js';

export const TICK = 1 / 20;
export const MAX_PLAYERS = 8;
export const KINDS = ['viper', 'cobra', 'fire', 'ice', 'storm', 'earth', 'mega'];
export const ELEMENTS = ['fire', 'ice', 'storm', 'earth'];
export const STAT = {
  viper: { hp: 70, pts: 50, dmg: 11, speed: 5.4, size: 0.8 },
  cobra: { hp: 230, pts: 125, dmg: 17, speed: 3, size: 1.5 },
  fire: { hp: 750, pts: 400, dmg: 24, speed: 11, size: 1 },
  ice: { hp: 700, pts: 400, dmg: 14, speed: 12, size: 0.95 },
  storm: { hp: 650, pts: 450, dmg: 30, speed: 13.5, size: 0.9 },
  earth: { hp: 1200, pts: 500, dmg: 28, speed: 8.5, size: 1.2 },
  mega: { hp: 5200, pts: 2500, dmg: 30, speed: 10, size: 2.5 },
};
export const isDragon = k => KINDS.indexOf(k) >= 2;
export const GUNS = [
  { name: 'Talon AR', dmg: 31, head: 1.5, gap: 0.082, mag: 30, reload: 1.9 },
  { name: 'Longfang', dmg: 240, head: 2.2, gap: 1.1, mag: 5, reload: 2.6 },
];
// Shots: speed, gravity, blast radius, body radius
export const SHOTS = {
  fire: { v: 21, g: 5, r: 3.1, s: 0.45 },
  ice: { v: 30, g: 0, r: 0.9, s: 0.28 },
  rock: { v: 19, g: 11, r: 2.8, s: 0.6 },
  venom: { v: 17, g: 6, r: 1.3, s: 0.24 },
};
const SHOT_KEYS = Object.keys(SHOTS);
const r2 = v => Math.round(v * 100) / 100;
const num = (v, lo, hi) => (Number.isFinite(v) ? clamp(v, lo, hi) : 0);

export function cleanName(s) {
  const n = String(s ?? '').replace(/[^\p{L}\p{N} _.'!-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return n || 'Ninja';
}

export class Game {
  constructor(random = Math.random) {
    this.rand = random;
    this.players = new Map();
    this.reset(8);
    this.time = 0;
  }
  reset(wait) {
    this.enemies = []; this.shots = []; this.zones = []; this.rings = []; this.orbs = [];
    this.queue = []; this.events = this.events || []; this.nextId = this.nextId || 1;
    this.wave = 0; this.phase = 'wait'; this.timer = wait; this.spawnT = 0; this.boss = null;
    for (const p of this.players.values()) this.refresh(p, true);
  }
  refresh(p, full) {
    Object.assign(p, { hp: 100, down: 0, rev: 0, hurtT: 9, buff: 0, safe: 3 });
    if (full) Object.assign(p, { score: 0, kills: 0, lives: 2 });
  }
  addPlayer(id, name, color, saved) {
    const p = { id, name: cleanName(name), color: num(color | 0, 0, 7), x: 0, y: 0, z: 16, yaw: 0, pitch: 0, fl: 0, shots: 0, seen: this.time, ammo: [6, 2], slow: 0 };
    this.refresh(p, true);
    if (saved) { p.score = saved.score; p.kills = saved.kills; }
    this.players.set(id, p);
    return p;
  }
  removePlayer(id) {
    const p = this.players.get(id);
    this.players.delete(id);
    return p;
  }
  ev(...a) { this.events.push(a.map(v => (typeof v === 'number' ? r2(v) : v))); }
  live() { const out = []; for (const p of this.players.values()) if (!p.down && !p.away) out.push(p); return out; }
  crowd() { let n = 0; for (const p of this.players.values()) if (!p.away) n++; return Math.max(1, n); }

  message(id, m) {
    const p = this.players.get(id);
    if (!p || !Array.isArray(m)) return;
    p.seen = this.time; p.away = false;
    if (m[0] === 's') {
      p.x = num(m[1], -ARENA, ARENA); p.y = num(m[2], -10, 60); p.z = num(m[3], -ARENA, ARENA);
      p.yaw = num(m[4], -1e4, 1e4); p.pitch = num(m[5], -1.6, 1.6); p.fl = num(m[6] | 0, 0, 255); p.shots = num(m[7] | 0, 0, 1e9);
    } else if (m[0] === 'h') this.hit(p, m[1] | 0, m[2] ? 1 : 0, m[3] === 1 ? 1 : 0);
    else if (m[0] === 'again' && this.phase === 'over' && this.timer < 10) this.reset(5);
  }

  hit(p, eid, crit, gun) {
    if (p.down) return;
    if (p.ammo[gun] < 1) return;                 // fire-rate limit, refilled in step()
    p.ammo[gun]--;
    const e = this.enemies.find(q => q.id === eid);
    if (!e || Math.hypot(e.x - p.x, e.z - p.z) > 190) return;
    const g = GUNS[gun];
    let d = g.dmg * (crit ? g.head : 1) * (p.buff > 0 ? 2 : 1);
    if (e.k === 'earth' && !crit) d *= 0.8;
    d = Math.min(d, e.hp);
    e.hp -= d; e.angry = p.id;
    p.score += Math.round(d / 10);
    if (e.hp <= 0) this.kill(e, p, crit);
    else if (crit && gun === 1 && e.mode === 'aim' && e.k !== 'mega') { e.mode = 'orbit'; e.t = 2.5; this.ev('Q', e.id); }
  }
  kill(e, p, crit) {
    const s = STAT[e.k], pts = Math.round(s.pts * (crit ? 1.5 : 1));
    p.score += pts; p.kills++;
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.ev('K', e.id, KINDS.indexOf(e.k), p.id, crit, e.x, e.y, e.z, pts);
    if (isDragon(e.k)) {
      const n = e.k === 'mega' ? this.crowd() + 1 : 1;
      for (let i = 0; i < n; i++) {
        const b = { x: e.x + (i ? this.rand() * 8 - 4 : 0), y: 0, z: e.z + (i ? this.rand() * 8 - 4 : 0) };
        pushOut(b); b.y = ground(b.x, b.z, 3);
        this.orbs.push({ id: this.nextId++, x: b.x, y: b.y, z: b.z, el: ELEMENTS.indexOf(e.el), t: 25 });
      }
    }
    if (e.k === 'mega') this.boss = null;
  }
  hurt(p, dmg, sx, sz, kind) {
    if (p.down || p.away || p.safe > 0 || this.phase === 'over') return;
    dmg = Math.round(dmg * (1 + Math.min(this.wave, 20) * 0.03));
    p.hp -= dmg; p.hurtT = 0;
    this.ev('D', p.id, dmg, sx, sz, kind);
    if (p.hp <= 0) {
      p.hp = 0; p.rev = 0; p.buff = 0;
      p.down = this.crowd() > 1 ? 14 : 4;
      if (this.crowd() === 1) p.lives--;
      this.ev('N', p.id);
    }
  }
  blast(x, y, z, r, dmg, kind) {
    for (const p of this.live()) {
      const d = Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z);
      if (d < r + 0.5) this.hurt(p, dmg * (d < r * 0.5 ? 1 : 0.6), x, z, kind);
    }
  }
  raise(p, how) {
    p.down = 0; p.rev = 0; p.hp = how ? 100 : 60; p.safe = 2.5; p.hurtT = 0;
    this.ev('U', p.id, how);
  }

  startWave() {
    const w = ++this.wave, many = 1 + 0.4 * (this.crowd() - 1), q = this.queue = [];
    const add = (k, n) => { for (let i = 0; i < n; i++) q.push(k); };
    const boss = w % 5 === 0;
    add('viper', Math.round((boss ? 4 : 3 + w * 1.1) * many));
    if (w > 1) add('cobra', Math.round((0.6 + w * 0.45) * many));
    if (boss) q.unshift('mega');
    else {
      const n = Math.min(7, Math.max(1, Math.round((0.6 + w * 0.42) * (1 + 0.25 * (this.crowd() - 1)))));
      for (let i = 0; i < n; i++) q.splice((this.rand() * (q.length + 1)) | 0, 0, ELEMENTS[(w - 1 + i) % 4]);
    }
    this.phase = 'fight'; this.spawnT = 0;
    this.ev('W', w, boss ? 1 : 0);
    for (const p of this.players.values()) if (p.down) this.raise(p, 1);
  }
  spawn(k, near) {
    const s = STAT[k], many = 1 + (k === 'mega' ? 0.65 : 0.12) * (this.crowd() - 1);
    const a = this.rand() * 6.283, d = isDragon(k) ? 75 : 30 + this.rand() * 22;
    const e = {
      id: this.nextId++, k, el: k === 'mega' ? ELEMENTS[(this.wave / 5 - 1) % 4 | 0] : k,
      x: near ? near.x + Math.cos(a) * 9 : Math.cos(a) * d, z: near ? near.z + Math.sin(a) * 9 : Math.sin(a) * d, y: 0, yaw: 0,
      vx: 0, vy: 0, vz: 0, t: 1, cd: 1 + this.rand(), mode: isDragon(k) ? 'orbit' : 'rise', ang: a, dir: this.rand() < 0.5 ? -1 : 1, st: 0, n: 0,
    };
    e.max = e.hp = Math.round(s.hp * many * (1 + (this.wave - 1) * (k === 'mega' ? 0.07 : 0.045)));
    if (isDragon(k)) { e.y = 22; e.t = 3.5; }
    else { pushOut(e, 0.6); e.y = ground(e.x, e.z, terrain(e.x, e.z)); }
    if (k === 'mega') this.boss = e;
    this.enemies.push(e);
    this.ev('A', e.id, KINDS.indexOf(k), e.x, e.y, e.z);
    return e;
  }
  target(e) {
    let best = null, bd = 1e9;
    for (const p of this.live()) {
      const d = Math.hypot(p.x - e.x, p.z - e.z) - (e.angry === p.id ? 12 : 0);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  step(dt) {
    this.time += dt;
    for (const p of this.players.values()) {
      p.away = this.time - p.seen > 5;
      p.safe = Math.max(0, p.safe - dt); p.buff = Math.max(0, p.buff - dt); p.hurtT += dt;
      p.ammo[0] = Math.min(6, p.ammo[0] + dt * 14); p.ammo[1] = Math.min(2, p.ammo[1] + dt * 1.1);
      if (!p.down && p.hurtT > 4 && p.hp < 100) p.hp = Math.min(100, p.hp + 28 * dt);
      if (p.down) this.stepDown(p, dt);
    }
    const here = [...this.players.values()].filter(p => !p.away);
    if (here.length && this.phase !== 'over' && here.every(p => p.down) && (here.length > 1 || here[0].lives < 0)) {
      this.phase = 'over'; this.timer = 14; this.ev('O', this.wave);
    }
    if (this.phase === 'wait') { if (here.length) this.timer -= dt; if (this.timer <= 0) this.startWave(); }
    else if (this.phase === 'over') { this.timer -= dt; if (this.timer <= 0) this.reset(5); }
    else if (this.phase === 'fight' && here.length) {
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0) {
        const k = this.queue[0], count = f => this.enemies.filter(f).length;
        const room = isDragon(k) ? count(e => isDragon(e.k)) < (this.crowd() > 2 ? 4 : 3) : count(e => !isDragon(e.k)) < 6 + this.crowd() * 2;
        if (room) { this.spawn(this.queue.shift()); this.spawnT = 0.7; }
        else { this.queue.push(this.queue.shift()); this.spawnT = 0.4; }
      }
      if (!this.queue.length && !this.enemies.length) {
        this.phase = 'wait'; this.timer = 9; this.ev('C', this.wave);
        for (const p of this.players.values()) { p.score += 100; if (p.down) this.raise(p, 1); }
      }
    }
    for (const e of [...this.enemies]) {
      const p = this.target(e);
      if (isDragon(e.k)) this.stepDragon(e, p, dt); else this.stepSnake(e, p, dt);
    }
    this.stepHazards(dt);
  }
  stepDown(p, dt) {
    p.down = Math.max(0.01, p.down - dt);
    let helper = false;
    for (const q of this.live()) if (Math.hypot(q.x - p.x, q.z - p.z) < 2.4 && Math.abs(q.y - p.y) < 2.5) helper = q;
    p.rev = clamp(p.rev + (helper ? dt / 2.2 : -dt), 0, 1);
    if (p.rev >= 1) { helper.score += 100; this.ev('V', helper.id, p.id); this.raise(p, 0); }
    else if (p.down <= 0.02 && this.phase !== 'over' && (this.crowd() > 1 ? this.live().length : p.lives >= 0)) this.raise(p, 1);
  }

  stepSnake(e, p, dt) {
    const s = STAT[e.k]; e.t -= dt; e.cd -= dt;
    if (e.mode === 'rise') { e.st = 5; if (e.t <= 0) e.mode = 'hunt'; return; }
    if (e.mode === 'leap') {
      e.st = 2; e.vy -= 16 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
      for (const q of this.live()) if (!e.bit && Math.hypot(q.x - e.x, q.y + 0.8 - e.y, q.z - e.z) < 1.5) { e.bit = true; this.hurt(q, s.dmg * 1.3, e.x, e.z, 'bite'); }
      const g = ground(e.x, e.z, e.y);
      if (e.vy < 0 && e.y <= g) { e.y = g; e.mode = 'hunt'; pushOut(e, 0.4, 0.6); }
      return;
    }
    e.st = 0;
    if (!p) return;
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1, up = p.y - e.y;
    let want = Math.atan2(-dx, -dz), speed = s.speed * (1 + Math.min(this.wave, 15) * 0.02);
    if (e.k === 'viper') {
      if (d < 7 && e.cd <= 0 && (d > 2 || up > 1)) {              // pounce, even up onto a ledge
        const T = 0.55; e.mode = 'leap'; e.cd = 2.6 + this.rand(); e.bit = false;
        e.vx = dx / T; e.vz = dz / T; e.vy = (up + 0.5) / T + 8 * T; this.ev('A', e.id, 0, e.x, e.y, e.z); return;
      }
      if (d < 1.7 && Math.abs(up) < 1.6) { speed = 0.5; if (e.cd <= 0) { e.cd = 1.2; e.st = 2; this.hurt(p, s.dmg, e.x, e.z, 'bite'); } }
    } else {
      const close = d < 24;
      if (d < 2.4 && Math.abs(up) < 2 && e.cd <= 0) { e.cd = 1.6; this.hurt(p, s.dmg * 1.2, e.x, e.z, 'bite'); }
      else if (close && e.cd <= 0.7 && sees(e.x, e.y + 1.7, e.z, p.x, p.y + 1.2, p.z)) {
        speed = 0; e.st = 1;                                       // rears up: your warning
        if (e.cd <= 0) { e.cd = 2.8 + this.rand(); this.shoot('venom', e.x, e.y + 1.8, e.z, p, s.dmg); }
      } else if (e.cd <= 0) e.cd = 0.8;
      if (d < 9) want += 1.4 * e.dir;
    }
    want += Math.sin(this.time * 3 + e.id) * 0.4;
    e.yaw += clamp(angDiff(e.yaw, want), -4 * dt, 4 * dt);
    const ox = e.x, oz = e.z;
    e.x -= Math.sin(e.yaw) * speed * dt; e.z -= Math.cos(e.yaw) * speed * dt;
    pushOut(e, 0.4, 0.8);
    for (const q of this.enemies) if (q !== e && !isDragon(q.k)) {
      const ax = e.x - q.x, az = e.z - q.z, l = Math.hypot(ax, az);
      if (l < 1.3 && l > 0.01) { e.x += ax / l * dt * 2; e.z += az / l * dt * 2; }
    }
    if (speed > 1 && Math.hypot(e.x - ox, e.z - oz) < speed * dt * 0.4) e.yaw += e.dir * 5 * dt;   // slide round obstacles
    const g = ground(e.x, e.z, e.y); e.y += clamp(g - e.y, -9 * dt, 9 * dt);
  }

  stepDragon(e, p, dt) {
    const s = STAT[e.k], big = e.k === 'mega'; e.t -= dt; e.st = 0;
    let tx, ty, tz, speed = s.speed, turn = 3, face = false;
    if (!p) { p = { x: 0, y: 0, z: 0 }; if (e.mode !== 'orbit') e.mode = 'orbit'; e.t = 2; }
    const d = Math.hypot(p.x - e.x, p.z - e.z);
    if (e.mode === 'orbit') {
      const R = big ? 27 : 20;
      e.ang += e.dir * speed / R * 0.8 * dt;
      tx = clamp(p.x + Math.cos(e.ang) * R, -72, 72); tz = clamp(p.z + Math.sin(e.ang) * R, -72, 72);
      ty = Math.max(terrain(tx, tz), p.y) + (big ? 13 : 9) + Math.sin(this.time * 0.7 + e.id) * 2.5;
      if (e.t <= 0 && d < 45) this.choose(e);
    } else if (e.mode === 'aim') {
      e.st = 1; tx = e.x; tz = e.z; ty = Math.max(terrain(e.x, e.z) + 6, e.y); speed = 2; face = true;
      if (d > 26) { tx = p.x; tz = p.z; speed = 6; }
      if (e.t <= 0) {
        this.attack(e, p);
        if (--e.n > 0) e.t = e.el === 'ice' ? 0.55 : 0.75; else { e.mode = 'orbit'; e.t = this.pause(e); }
      }
    } else if (e.mode === 'swoop') {
      e.st = 2; speed = big ? 17 : 19; turn = 1.3;
      if (!e.past) { e.sx = p.x; e.sz = p.z; e.sy = p.y + 1.2 * s.size; }
      const D = Math.hypot(e.sx - e.x, e.sz - e.z);
      if (D < 4) e.past = true;
      const l = Math.hypot(e.vx, e.vz) || 1;
      if (e.past) { tx = e.x + e.vx / l * 20; tz = e.z + e.vz / l * 20; ty = e.y + 9; } else { tx = e.sx; tz = e.sz; ty = e.sy + Math.max(0, D - 9) * 0.35; }
      for (const q of this.live()) if (!e.hits.includes(q.id) && Math.hypot(q.x - e.x, (q.y + 0.9 - e.y) * 0.8, q.z - e.z) < 1.9 * s.size + 0.6) { e.hits.push(q.id); this.hurt(q, s.dmg, e.x, e.z, 'claw'); }
      if (e.t <= 0) { e.mode = 'orbit'; e.t = this.pause(e); }
    } else {                                                        // 'land': come down, rear up, slam
      e.st = e.n ? 4 : 3; face = true;
      const g = ground(e.lx, e.lz, 60) + 0.75 * s.size; tx = e.lx; tz = e.lz; ty = g; speed = e.n ? 12 : 13;
      if (!e.n && Math.hypot(e.x - e.lx, e.z - e.lz) < 1.5 && Math.abs(e.y - g) < 0.7) { e.n = 1; e.t = 0.9; }
      else if (e.n === 1 && e.t <= 0) { e.n = 2; e.t = big ? 1.4 : 2.6; const r = big ? 26 : 17; this.rings.push({ x: e.x, z: e.z, r: 1, max: r, hit: [], dmg: s.dmg }); this.ev('R', e.x, g - 0.7 * s.size, e.z, r); }
      else if (e.t <= 0) { e.mode = 'orbit'; e.t = this.pause(e); }
    }
    const dx = tx - e.x, dy = ty - e.y, dz = tz - e.z, D = Math.hypot(dx, dy, dz) || 1, v = Math.min(speed, D * 2.2), k = 1 - Math.exp(-turn * dt);
    e.vx += (dx / D * v - e.vx) * k; e.vy += (dy / D * v - e.vy) * k; e.vz += (dz / D * v - e.vz) * k;
    e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
    e.y = Math.max(e.y, terrain(e.x, e.z) + 0.7 * s.size);
    const want = face ? Math.atan2(e.x - p.x, e.z - p.z) : Math.atan2(-e.vx, -e.vz);
    if (face || Math.hypot(e.vx, e.vz) > 1) e.yaw += clamp(angDiff(e.yaw, want), -3.2 * dt, 3.2 * dt);
  }
  pause(e) { return (e.k === 'mega' ? 1.6 : 2.6) + this.rand() * 2 - Math.min(1, this.wave * 0.06); }
  choose(e) {
    const r = this.rand(), big = e.k === 'mega';
    const p = this.target(e);
    if ((e.k === 'earth' && r < 0.55) || (big && r < 0.2)) {
      const a = Math.atan2(e.z - p.z, e.x - p.x), b = { x: p.x + Math.cos(a) * 8, y: 0, z: p.z + Math.sin(a) * 8 };
      pushOut(b, 2); Object.assign(e, { mode: 'land', n: 0, t: 6, lx: b.x, lz: b.z });
    } else if (r < (big ? 0.38 : 0.32)) Object.assign(e, { mode: 'swoop', t: 3.8, past: false, hits: [] });
    else {
      Object.assign(e, { mode: 'aim', t: 0.95, n: big ? 3 : e.el === 'ice' ? 2 : 1 + (this.wave > 3 ? 1 : 0) });
      if (big) { e.el = ELEMENTS[(this.rand() * 4) | 0]; if (this.enemies.length < 6) for (let i = 0; i < 2; i++) this.spawn('viper'); }
    }
    this.ev('A', e.id, KINDS.indexOf(e.k), e.x, e.y, e.z);
  }
  attack(e, p) {
    const s = STAT[e.k], z = s.size, hx = e.x - Math.sin(e.yaw) * 4 * z, hy = e.y + 1 * z, hz = e.z - Math.cos(e.yaw) * 4 * z;
    if (e.el === 'storm') {
      const list = this.live().slice(0, 4);
      for (const q of list) this.strike(q.x, q.y, q.z, s.dmg);
      for (let i = 0; i < 2; i++) this.strike(p.x + this.rand() * 12 - 6, p.y, p.z + this.rand() * 12 - 6, s.dmg);
    } else if (e.el === 'ice') for (let i = -1; i <= 1; i++) this.shoot('ice', hx, hy, hz, p, s.dmg, i * 0.1);
    else this.shoot(e.el === 'earth' ? 'rock' : 'fire', hx, hy, hz, p, s.dmg);
  }
  strike(x, y, z, dmg) { const o = { x, z, y: ground(x, z, y + 0.3), r: 2.4, t: 1.15, dmg }; this.zones.push(o); this.ev('Z', o.x, o.y, o.z, o.r, o.t); }
  shoot(k, x, y, z, p, dmg, fan = 0) {
    const S = SHOTS[k], dx = p.x - x, dz = p.z - z, dy = p.y + (S.r > 2 ? 0.2 : 1.1) - y, d = Math.hypot(dx, dy, dz) || 1, T = d / S.v;
    const c = Math.cos(fan), n = Math.sin(fan), vx = dx / T, vz = dz / T;
    const o = { id: this.nextId++, k, x, y, z, vx: vx * c - vz * n, vy: dy / T + S.g * T / 2, vz: vx * n + vz * c, dmg, t: 5 };
    this.shots.push(o);
    this.ev('P', o.id, SHOT_KEYS.indexOf(k), x, y, z, o.vx, o.vy, o.vz);
  }
  stepHazards(dt) {
    this.shots = this.shots.filter(o => {
      const S = SHOTS[o.k]; o.t -= dt;
      const sp = Math.hypot(o.vx, o.vy, o.vz), L = sp * dt;
      const free = raycast(o.x, o.y, o.z, o.vx / sp, o.vy / sp, o.vz / sp, L);
      const f = free / L; o.x += o.vx * dt * f; o.y += o.vy * dt * f; o.z += o.vz * dt * f; o.vy -= S.g * dt;
      let boom = f < 0.999 || o.t <= 0, direct = null;
      if (!boom) for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < 0.6 + S.s && o.y > p.y - 0.2 && o.y < p.y + 2) { boom = true; direct = p; }
      if (!boom) return true;
      if (S.r > 1.5) this.blast(o.x, o.y, o.z, S.r, o.dmg, o.k); else if (direct) { this.hurt(direct, o.dmg, o.x - o.vx, o.z - o.vz, o.k); }
      this.ev('X', o.id, SHOT_KEYS.indexOf(o.k), o.x, o.y, o.z);
      return false;
    });
    this.zones = this.zones.filter(o => {
      if ((o.t -= dt) > 0) return true;
      for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < o.r && Math.abs(p.y - o.y) < 3.5) this.hurt(p, o.dmg, o.x, o.z, 'storm');
      this.ev('B', o.x, o.y, o.z);
      return false;
    });
    this.rings = this.rings.filter(o => {
      o.r += 12 * dt;
      for (const p of this.live()) {                                // jump over it, or be up on something
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        if (!o.hit.includes(p.id) && Math.abs(d - o.r) < 0.8) { if (p.y - terrain(p.x, p.z) < 0.45) this.hurt(p, o.dmg, o.x, o.z, 'slam'); o.hit.push(p.id); }
      }
      return o.r < o.max;
    });
    this.orbs = this.orbs.filter(o => {
      for (const p of this.live()) if (Math.hypot(p.x - o.x, p.z - o.z) < 2 && Math.abs(p.y - o.y) < 3) { p.hp = 100; p.buff = 12; this.ev('G', p.id, o.el); return false; }
      return (o.t -= dt) > 0;
    });
  }

  roster() { return { t: 'who', p: [...this.players.values()].map(p => [p.id, p.name, p.color]) }; }
  snapshot(now) {
    const msg = {
      t: 's', T: Math.round(now), w: this.wave, ph: this.phase, tm: r2(Math.max(0, this.timer)), q: this.queue.length,
      p: [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), p.fl, Math.ceil(p.hp), p.score, p.kills, p.shots, r2(p.down), r2(p.rev), r2(p.buff), p.away ? 1 : 0, p.lives]),
      e: this.enemies.map(e => [e.id, KINDS.indexOf(e.k), r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), Math.ceil(e.hp / e.max * 100), e.st, ELEMENTS.indexOf(e.el)]),
      o: this.orbs.map(o => [o.id, r2(o.x), r2(o.y), r2(o.z), o.el]),
      ev: this.events,
    };
    this.events = [];
    return msg;
  }
}
