import * as THREE from 'three';
import { View, lit } from './view.js';
import * as MODEL from './models.js';
import { hex } from './geo.js';
import { Input } from './input.js';
import { Online, Solo } from './net.js';
import * as snd from './audio.js';
import { GUNS, KINDS, ELEMENTS, cleanName } from '../shared/sim.js';
import { EYE, BODY_H, ground, ceiling, pushOut, raycast, sees, clamp, lerp, angDiff, terrain } from '../shared/world.js';

const $ = id => document.getElementById(id), body = document.body;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nvd.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nvd.' + k, JSON.stringify(v)); } catch {} } };
const opt = Object.assign({ sens: 1, assist: true, auto: false, sound: true, invert: false }, store.get('opt', {}));
const saveOpt = () => store.set('opt', opt);
const NICE = { viper: 'Sand Viper', cobra: 'Giant Cobra', fire: 'Fire Dragon', ice: 'Ice Dragon', storm: 'Storm Dragon', earth: 'Earth Dragon', mega: 'MEGA DRAGON' };
const view = (() => { try { return new View($('c')); } catch (e) { const d = document.createElement('div'); d.id = 'nogl'; d.textContent = 'This phone cannot run the 3D graphics. It needs iOS 15 or newer (iPhone 6s and up).'; body.append(d); throw e; } })(), cam = view.cam, inp = new Input($('play'), () => snd.unlock());
const cssCol = i => '#' + MODEL.NINJA[i].toString(16).padStart(6, '0');

/* ================= state ================= */
let net = null, myId = 0, playing = false, paused = false, now = 0, snaps = [], clockOff = null, latest = null, roster = new Map();
const me = { x: 0, y: 0, z: 18, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, air: false, jumps: 0, coyote: 0, buffer: 0, dash: 0, dashCd: 0, slow: 0, hp: 100, down: 0, step: 0, bob: 0, land: 0, sprint: false, color: 0, alive: true };
const gun = { i: 0, want: 0, ammo: GUNS.map(g => g.mag), next: 0, reload: 0, swap: 0, ads: 0, kick: 0, kickV: 0, twist: 0, run: 0, shots: 0, flash: 0, bolt: 9, snap: 0, bloom: 0, swayX: 0, swayY: 0, stage: 0 };
const rec = { p: 0, y: 0, gp: 0, gy: 0 };             // camera recoil and the point it chases
const look = { dx: 0, dy: 0 };
let shake = 0, sendT = 0;

/* ================= first-person weapons ================= */
const rig = new THREE.Group(), gmat = lit({}, { uFogN: { value: 50 } }); view.gunScene.add(rig);
let rigs = [];
function buildRigs(ci) {
  rig.clear();
  rigs = [MODEL.rifleGeo(), MODEL.sniperGeo()].map((d, i) => {
    const g = new THREE.Group(), M = q => new THREE.Mesh(q, gmat), r = { g, d, mag: M(d.mag), bolt: M(d.bolt), left: M(MODEL.handGeo(ci, true)), right: M(MODEL.handGeo(ci, false)) };
    r.left.position.set(...d.left); r.right.position.set(...d.right); g.add(M(d.gun), r.mag, r.bolt, r.left, r.right);
    if (!i) { const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0021, 10), new THREE.MeshBasicMaterial({ color: 0xff3322, depthTest: false })); dot.position.set(0, d.sight, -0.045); dot.renderOrder = 3; g.add(dot); r.dot = dot; }
    g.visible = false; rig.add(g); return r;
  });
}
const flashGeo = (() => { const v = [], n = 7; for (let i = 0; i < n; i++) { const a = i / n * 6.283, w = 0.3, l = i % 2 ? 1 : 0.62; v.push(0, 0, 0, Math.cos(a - w) * 0.24, Math.sin(a - w) * 0.24, 0, Math.cos(a) * l, Math.sin(a) * l, 0, 0, 0, 0, Math.cos(a) * l, Math.sin(a) * l, 0, Math.cos(a + w) * 0.24, Math.sin(a + w) * 0.24, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; })();
const flash = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color: 0xffc45a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide })); rig.add(flash);

/* ================= HUD ================= */
const set = (() => { const c = new Map(); return (id, v) => { if (c.get(id) !== v) { c.set(id, v); $(id).textContent = v; } }; })();
const sty = (() => { const c = new Map(); return (id, k, v) => { const q = id + k; if (c.get(q) !== v) { c.set(q, v); $(id).style.setProperty(k, v); } }; })();
const tog = (() => { const c = new Map(); return (el, k, v) => { const q = el.id + k; if (c.get(q) !== v) { c.set(q, v); el.classList.toggle(k, v); } }; })();
const pop = (el, cls) => { el.setAttribute('class', ''); void el.getBoundingClientRect().width; el.setAttribute('class', cls); };
function banner(big, small = '', cls = '') { set('bigtext', big); set('smalltext', small); pop($('banner'), 'show ' + cls); }
function feed(parts) { const d = document.createElement('div'); for (const [t, c] of parts) { const s = document.createElement('span'); s.textContent = t; if (c) s.style.color = c; d.append(s); } $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 5000); }
let gain = 0, gainT = 0;
function points(n, label) { gain += n; gainT = 1.5; set('points', '+' + gain); set('pointsWhy', label || ''); pop($('gain'), 'show'); }
function hitmark(kind) { pop($('hit'), kind); snd.play(kind === 'head' ? 'head' : kind === 'dead' ? 'kill' : 'hit'); }
const mapC = $('map').getContext('2d'); let mapT = 0;
function drawMap() {
  const S = 184, R = S / 2, k = R / 46, c = mapC; c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.fillStyle = 'rgba(38,20,34,.62)'; c.fill(); c.strokeStyle = 'rgba(255,214,150,.75)'; c.lineWidth = 3; c.stroke();
  const C = Math.cos(me.yaw), N = Math.sin(me.yaw), at = (x, z) => { const dx = x - me.x, dz = z - me.z; let u = (dx * C - dz * N) * k, v = (dx * N + dz * C) * k; const d = Math.hypot(u, v), m = R - 12; if (d > m) { u *= m / d; v *= m / d; } return [R + u, R + v]; };
  const dot = (x, z, r, col) => { const [u, v] = at(x, z); c.beginPath(); c.arc(u, v, r, 0, 7); c.fillStyle = col; c.fill(); };
  c.fillStyle = 'rgba(255,214,150,.16)'; c.beginPath(); c.moveTo(R, R); c.arc(R, R, R - 4, -2.2, -0.94); c.fill();
  for (const o of view.orbs) dot(o[1], o[3], 7, '#fff');
  for (const n of view.ninjas.values()) if (n.g.visible) dot(n.x, n.z, 7, cssCol(n.ci));
  for (const e of view.enemies.values()) dot(e.x, e.z, e.k === 'mega' ? 14 : e.mesh ? 10 : 6, e.mesh ? '#' + MODEL.ELEMENT[e.k === 'mega' ? 0 : KINDS.indexOf(e.k) - 2].toString(16).padStart(6, '0') : '#ff4a4a');
  c.beginPath(); c.moveTo(R, R - 11); c.lineTo(R + 8, R + 8); c.lineTo(R, R + 3); c.lineTo(R - 8, R + 8); c.fillStyle = '#fff'; c.fill(); c.restore();
}
function hud(dt) {
  const g = GUNS[gun.i]; set('ammo', gun.reload > 0 ? '--' : String(gun.ammo[gun.i])); set('mag', '/' + g.mag); set('gunname', g.name); tog($('ammoBox'), 'low', gun.ammo[gun.i] <= g.mag * 0.25);
  sty('hpfill', 'transform', `scaleX(${(me.hp / 100).toFixed(2)})`); set('hpnum', String(me.hp)); tog($('hpBox'), 'low', me.hp <= 35);
  sty('hurt', 'opacity', me.down ? '0.85' : clamp((62 - me.hp) / 70, 0, 0.8).toFixed(2));
  const spread = 5 + gun.bloom * 26 + (gun.i ? 9 : 0) + (me.air ? 8 : 0), hide = gun.ads > 0.5 || me.sprint || me.down || gun.reload > 0; sty('cross', '--g', spread.toFixed(0) + 'px'); sty('cross', 'opacity', hide ? '0' : '1'); tog($('cross'), 'hot', !!aim.hot);
  const scoped = gun.i === 1 && gun.ads > 0.82 && !me.down; tog($('scope'), 'on', scoped); tog($('hud'), 'scoped', scoped);
  sty('dashB', '--cd', (me.dashCd > 0 ? me.dashCd / 2.2 : 0).toFixed(2)); tog($('aimB'), 'lock', !!inp.held.aim);
  if ((gainT -= dt) < 0) gain = 0;
  if ((mapT -= dt) < 0) { mapT = 0.1; drawMap(); board(); }
}
let boardKey = '';
function board() {
  if (!latest) return; const rows = latest.p.map(p => [p[0], roster.get(p[0])?.[1] || 'Ninja', roster.get(p[0])?.[2] || 0, p[8], p[9], p[11] > 0, p[14]]).sort((a, b) => b[3] - a[3]), key = JSON.stringify(rows);
  if (key !== boardKey) { boardKey = key; for (const [id, n] of [['board', 8], ['finalRows', 8]]) { const el = $(id); el.textContent = ''; for (const r of rows.slice(0, n)) { const d = document.createElement('div'), a = document.createElement('b'), b = document.createElement('span'); a.textContent = r[1]; a.style.color = cssCol(r[2]); b.textContent = id === 'board' ? (r[5] ? 'down' : r[6] ? 'away' : r[3]) : `${r[3]} points, ${r[4]} kills`; if (r[5] && id === 'board') d.className = 'down'; if (r[0] === myId) d.classList.add('me'); d.append(a, b); el.append(d); } } }
  const boss = [...view.enemies.values()].find(e => e.k === 'mega'); tog($('boss'), 'on', !!boss); if (boss) { sty('bossfill', 'transform', `scaleX(${boss.hp / 100})`); sty('bossfill', 'background', '#' + MODEL.ELEMENT[boss.el].toString(16)); set('bossname', `Mega Dragon: ${ELEMENTS[boss.el]}`); }
  const left = view.enemies.size + (latest.q || 0); set('wave', latest.w ? 'Wave ' + latest.w : 'Get ready'); set('left', latest.ph === 'fight' ? `${left} left` : latest.ph === 'wait' ? `Next in ${Math.ceil(latest.tm)}` : '');
}
function hurtFrom(sx, sz) { const a = Math.atan2(sx - me.x, -(sz - me.z)) + me.yaw, el = document.createElement('i'); el.style.transform = `rotate(${a}rad)`; $('dirs').append(el); setTimeout(() => el.remove(), 1100); }

/* ================= network in ================= */
function onNet(m) {
  if (m.t === 'hi') { myId = m.id; snaps = []; clockOff = null; $('lost').classList.remove('on'); for (const id of [...view.ninjas.keys()]) view.dropNinja(id); for (const e of [...view.enemies.values()]) view.gone(e); view.shots.clear(); spawnMe(); }
  else if (m.t === 'who') { roster = new Map(m.p.map(p => [p[0], p])); for (const id of [...view.ninjas.keys()]) if (!roster.has(id)) view.dropNinja(id); for (const p of m.p) if (p[0] !== myId && !view.ninjas.has(p[0])) { view.ninja(...p); if (playing) feed([[p[1], cssCol(p[2])], [' joined']]); } boardKey = ''; }
  else if (m.t === 's') onSnap(m);
  else if (m.t === 'lost') { $('lost').classList.add('on'); if (m.tries > 4) set('lostText', 'Still trying. Check your Wi-Fi.'); if (!latest && m.tries >= 3) { leave(); say('Could not reach the game server. You can still play solo.'); } }
  else if (m.t === 'full') { leave(); say(`That room is full (${m.max} ninjas).`); }
  else if (m.t === 'bye') { leave(); say('You left the match, or opened it somewhere else.'); }
}
function onSnap(m) {
  if (!net) return;
  const o = net.solo ? 0 : m.T - performance.now(); clockOff = clockOff === null || o > clockOff ? o : clockOff + (o - clockOff) * 0.02;
  latest = m; m.pm = new Map(m.p.map(p => [p[0], p])); m.em = new Map(m.e.map(e => [e[0], e])); snaps.push(m); if (snaps.length > 12) snaps.shift(); view.orbs = m.o;
  const p = m.pm.get(myId); if (p) { me.hp = p[7]; me.buff = p[13]; const d = p[11] > 0; if (d !== me.down > 0) { if (d) { inp.held.aim = false; gun.reload = 0; } } me.down = p[11]; me.rev = p[12]; me.lives = p[15]; }
  for (const e of m.e) { let q = view.enemies.get(e[0]); if (!q) { q = view.enemy(e[0], e[1], e[2], e[3], e[4], e[5]); } if (e[6] < q.hp) q.shown = 3; q.hp = e[6]; q.st = e[7]; q.el = e[8]; }
  for (const v of m.ev) event(v);
  for (const q of [...view.enemies.values()]) if (!m.em.has(q.id)) view.gone(q);
  tog($('downed'), 'on', me.down > 0 && m.ph !== 'over'); if (me.down) { set('downText', net.solo || m.p.length < 2 ? `Back up in ${Math.ceil(me.down)}` : me.rev > 0 ? 'Getting revived' : `A teammate can revive you. Respawn in ${Math.ceil(me.down)}`); sty('revfill', 'transform', `scaleX(${me.rev})`); }
  const over = m.ph === 'over'; tog($('over'), 'on', over); if (over) set('overTimer', `New match in ${Math.ceil(m.tm)}`);
  let near = null; if (!me.down) for (const q of m.p) if (q[0] !== myId && q[11] > 0 && Math.hypot(q[1] - me.x, q[3] - me.z) < 2.4) near = q; tog($('reviving'), 'on', !!near); if (near) { set('revName', 'Reviving ' + (roster.get(near[0])?.[1] || 'ninja')); sty('revbar', 'transform', `scaleX(${near[12]})`); }
  snd.setHeat(m.ph === 'fight' ? (view.enemies.size > 6 ? 0.9 : view.enemies.size > 2 ? 0.6 : 0.3) : 0);
}
const far = (x, y, z) => Math.hypot(x - me.x, y - me.y, z - me.z);
function event(v) {
  const [t, a, b, c, d, e, f, g, h] = v, nm = id => roster.get(id)?.[1] || 'Ninja', col = id => cssCol(roster.get(id)?.[2] || 0);
  if (t === 'K') { const k = KINDS[b]; view.kill(a); feed([[nm(c), col(c)], [d ? ' headshot ' : ' slayed '], [NICE[k], '#ffd9a0']]); if (c === myId) { hitmark('dead'); points(h, (d ? 'Headshot: ' : '') + NICE[k]); } snd.play(b >= 2 ? 'roar' : 'hissy', far(e, f, g)); if (k === 'mega') banner('Mega Dragon slain', nm(c) + ' got the last hit', 'gold'); }
  else if (t === 'P') { view.shot(a, b, c, d, e, f, g, h); snd.play(b === 3 ? 'hissy' : 'whoosh', far(c, d, e)); }
  else if (t === 'X') { view.shots.delete(a); view.boom(b, c, d, e); const q = far(c, d, e); if (b === 0 || b === 2) { snd.play('boom', q); shake = Math.max(shake, clamp(1 - q / 14, 0, 0.8)); } }
  else if (t === 'Z') { view.zone(a, b, c, d, e); if (far(a, b, c) < 8) snd.play('warn'); }
  else if (t === 'B') { view.bolt(a, b, c); const q = far(a, b, c); snd.play('zap', q); shake = Math.max(shake, clamp(1 - q / 18, 0, 0.8)); }
  else if (t === 'R') { view.slam(a, b, c, d); const q = far(a, b, c); snd.play('boom', q * 0.6); shake = Math.max(shake, clamp(1.2 - q / 26, 0, 1)); }
  else if (t === 'D') { if (a === myId) { hurtFrom(c, d); snd.play('hurt'); shake = Math.max(shake, 0.35); if (e === 'ice') me.slow = 1.6; } }
  else if (t === 'N') { if (a === myId) snd.play('down'); else feed([[nm(a), col(a)], [' is down, go help']]); }
  else if (t === 'U') { if (a === myId) { snd.play('up'); if (b) spawnMe(); } }
  else if (t === 'V') { feed([[nm(a), col(a)], [' revived '], [nm(b), col(b)]]); if (a === myId) points(100, 'Revive'); }
  else if (t === 'W') { banner(b ? 'MEGA DRAGON' : 'Wave ' + a, b ? 'Every element. Aim for the head.' : a === 1 ? 'Protect the watchtower' : ELEMENTS[(a - 1) % 4][0].toUpperCase() + ELEMENTS[(a - 1) % 4].slice(1) + ' dragons incoming', b ? 'red' : ''); snd.play('gong'); best(a); }
  else if (t === 'C') { banner('Wave cleared', 'Reload and regroup', 'gold'); snd.play('clear'); }
  else if (t === 'O') { set('overWave', 'You reached wave ' + a); set('overBest', 'Best on this phone: wave ' + best(a)); snd.play('down'); }
  else if (t === 'G') { snd.play('orb', a === myId ? 0 : 25); feed([[nm(a), col(a)], [' took a dragon orb: double damage']]); }
  else if (t === 'A') { snd.play(b >= 2 ? 'roar' : 'hissy', far(c, d, e) * (b === 6 ? 0.4 : 1)); }
  else if (t === 'Q') { const q = view.enemies.get(a); if (q) feed([['Attack interrupted', '#8fe3ff']]); }
}
const best = w => { const b = Math.max(w, store.get('best', 0)); store.set('best', b); return b; };
view.onThud = e => { const q = far(e.x, e.y, e.z); snd.play('boom', q); shake = Math.max(shake, clamp(0.9 - q / 30, 0, 0.8)); };
function spawnMe() { const i = Math.max(0, [...roster.keys()].indexOf(myId)); Object.assign(me, { x: (i % 4 - 1.5) * 1.8, z: 8.5 + (i >> 2) * 2, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0 }); me.y = terrain(me.x, me.z); gun.ammo = GUNS.map(g => g.mag); gun.reload = 0; }

/* ================= movement ================= */
function movePlayer(dt) {
  const ads = gun.ads > 0.4; let ix = inp.move.x, iy = inp.move.y; const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  if (me.down) { ix = iy = 0; }
  const push = inp.touch ? m > 0.93 : inp.keySprint; me.sprint = push && iy > 0.6 && !inp.held.aim && !inp.held.fire && gun.reload <= 0 && !me.down && gun.next < 0.02 && !autoHot;
  let top = me.sprint ? 7.7 : 5.3; if (ads) top = gun.i ? 2.5 : 3.4; me.slow = Math.max(0, me.slow - dt); if (me.slow) top *= 0.55;
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw), wx = (ix * c - iy * s) * top, wz = (-ix * s - iy * c) * top;
  me.dashCd = Math.max(0, me.dashCd - dt);
  if (inp.take('dash') && me.dashCd <= 0 && !me.down) { const l = Math.hypot(wx, wz), dx = l > 0.5 ? wx / l : -s, dz = l > 0.5 ? wz / l : -c; me.dash = 0.19; me.dashCd = 2.2; me.vx = dx * 18; me.vz = dz * 18; me.vy = Math.max(me.vy, 1.2); snd.play('dash'); for (let i = 0; i < 9; i++) view.fx.add(me.x + dx * i * 0.25, me.y + 0.3 + Math.random() * 1.2, me.z + dz * i * 0.25, dx * 2, 0.4, dz * 2, [0.3, 0.26, 0.38], 0.8, 0.5, { glow: 0, alpha: 0.35, grow: 1 }); }
  if (me.dash > 0) me.dash -= dt; else {
    const rate = me.air ? 14 : 62, dvx = wx - me.vx, dvz = wz - me.vz, d = Math.hypot(dvx, dvz), k = d > 0 ? Math.min(1, rate * dt / d) : 0; me.vx += dvx * k; me.vz += dvz * k;
  }
  me.coyote = me.air ? me.coyote - dt : 0.1; me.buffer -= dt; if (inp.take('jump')) me.buffer = 0.13;
  if (me.buffer > 0 && !me.down) {
    if (me.coyote > 0 && me.vy <= 0.1) { me.vy = 7.4; me.air = true; me.coyote = 0; me.jumps = 1; me.buffer = 0; snd.play('jump'); }
    else if (me.air && me.jumps < 2) { me.vy = 7; me.jumps = 2; me.buffer = 0; snd.play('jump'); view.fx.burst(me.x, me.y, me.z, 8, 2, [0.9, 0.85, 0.75], 0.5, 0.4, { glow: 0, alpha: 0.4, grow: 1 }); }
  }
  const n = Math.max(1, Math.ceil(Math.hypot(me.vx, me.vz) * dt / 0.3));
  for (let i = 0; i < n; i++) { me.x += me.vx * dt / n; me.z += me.vz * dt / n; pushOut(me); }
  me.vy -= 20.5 * dt; const head = me.y + BODY_H; me.y += me.vy * dt; if (me.vy > 0) { const lid = ceiling(me.x, me.z, head - 0.05); if (me.y + BODY_H > lid) { me.y = lid - BODY_H; me.vy = 0; } }
  const g = ground(me.x, me.z, me.y - Math.min(0, me.vy * dt));
  if (me.y <= g || (!me.air && me.vy <= 0 && me.y - g < 0.55)) { if (me.air && me.vy < -5) { me.land = Math.min(1, -me.vy / 14); snd.play('step'); } me.eyeOff = (me.eyeOff || 0) + (me.air ? 0 : me.y - g); me.y = g; me.vy = 0; me.air = false; me.jumps = 0; } else me.air = true;
  me.eyeOff = (me.eyeOff || 0) * Math.exp(-14 * dt); me.land *= Math.exp(-9 * dt);           // stairs glide instead of jolting
  const sp = Math.hypot(me.vx, me.vz); if (!me.air) { me.bob += sp * dt * 1.55; me.step += sp * dt; if (me.step > (me.sprint ? 2.5 : 2)) { me.step = 0; snd.play('step'); } } me.speed = sp;
}

/* ================= aim assist ================= */
const aim = { id: 0, edge: 9, hot: false, clear: false, t: 0 }; let autoHot = false;
const fwd = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
function dirFrom(p, y) { const c = Math.cos(p); return fwd.set(-Math.sin(y) * c, Math.sin(p), -Math.cos(y) * c); }
function assist(dt, turn) {
  dirFrom(me.pitch + rec.p, me.yaw + rec.y); let b = null, be = 0.3; const ex = me.x, ey = me.y + EYE, ez = me.z;
  for (const e of view.enemies.values()) for (const s of e.sph) { const dx = s[0] - ex, dy = s[1] - ey, dz = s[2] - ez, d = Math.hypot(dx, dy, dz); if (d > 130 || d < 0.5) continue; const dot = (dx * fwd.x + dy * fwd.y + dz * fwd.z) / d; if (dot < 0.9) continue; const edge = Math.acos(Math.min(1, dot)) - Math.asin(Math.min(1, s[3] / d)); if (edge < be) { be = edge; b = { e, dx, dy, dz, d, s }; } }
  if ((aim.t -= dt) < 0 || aim.id !== b?.e.id) { aim.t = 0.12; aim.id = b?.e.id || 0; aim.clear = !!b && sees(ex, ey, ez, ...b.s); }
  const good = b && aim.clear; aim.hot = good && be < 0.004; aim.slow = 1; if (!good || !opt.assist || !inp.touch || me.down) return;
  if (be < 0.055) aim.slow = 0.56;                                      // look slows as you cross a target
  const ty = Math.atan2(-b.dx, -b.dz), tp = Math.atan2(b.dy, Math.hypot(b.dx, b.dz)); let k = 0;
  if (gun.snap > 0 && be < 0.15) k = 13; else if (be < 0.06 && (inp.held.fire || autoHot || inp.held.aim)) k = turn > 0.02 ? 1 : 2.6;   // a gentle pull that yields to your thumb
  k = 1 - Math.exp(-k * dt); me.yaw += angDiff(me.yaw, ty) * k; me.pitch += (tp - me.pitch - rec.p * 0.5) * k;
}

/* ================= guns ================= */
function shoot() {
  const g = GUNS[gun.i], ads = gun.ads > 0.8, i = gun.i; gun.ammo[i]--; gun.next = g.gap; gun.shots++; gun.run++; gun.flash = 1; gun.bolt = 0;
  let spread = ads ? (i ? 0 : 0.0016) : (i ? 0.055 : 0.011 + gun.bloom * 0.024) * (me.air ? 1.7 : 1); const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
  dirFrom(me.pitch + rec.p + Math.sin(a) * r, me.yaw + rec.y + Math.cos(a) * r); const d = fwd.clone(), ox = me.x, oy = me.y + EYE, oz = me.z;
  let best = raycast(ox, oy, oz, d.x, d.y, d.z, 200), hit = null; const wall = best, fat = inp.touch && opt.assist ? 1 : 0;
  for (const e of view.enemies.values()) for (const s of e.sph) {
    const cx = s[0] - ox, cy = s[1] - oy, cz = s[2] - oz, along = cx * d.x + cy * d.y + cz * d.z; if (along < 0) continue; const R = s[3] + fat * (0.06 + along * 0.0028), off = cx * cx + cy * cy + cz * cz - along * along; if (off > R * R) continue;
    const t = along - Math.sqrt(R * R - off); if (t < wall && (t < best || (hit && hit.e === e && s[4] && t < best + 1.6 * (e.size || 0.4)))) { best = Math.max(0.1, t); hit = { e, crit: s[4] || (hit?.e === e && hit.crit) }; }
  }
  const px = ox + d.x * best, py = oy + d.y * best, pz = oz + d.z * best; rt.set(Math.cos(me.yaw), 0, -Math.sin(me.yaw));
  const side = ads ? 0 : 0.14, drop = ads ? 0.05 : 0.12; view.tracer(ox + rt.x * side + d.x * 0.9, oy - drop + d.y * 0.9, oz + rt.z * side + d.z * 0.9, px, py, pz, i);
  if (hit) { net.send(['h', hit.e.id, hit.crit, i]); hit.e.hit = 1; hit.e.shown = 3; view.impact(px, py, pz, hit.crit ? [1, 0.9, 0.4] : hex(hit.e.mesh ? MODEL.ELEMENT[hit.e.el] : 0xffb070)); hitmark(hit.crit ? 'head' : 'body'); }
  else if (best < 199) view.impact(px, py, pz);
  // Recoil: a small climb with a repeatable wander, and it settles back by itself.
  const calm = ads ? 0.8 : 1; if (i) { rec.gp += 0.042; rec.gy += (Math.random() - 0.5) * 0.012; gun.kickV += 2.1; shake = Math.max(shake, 0.18); } else { const first = gun.run < 4 ? 0.75 : 1; rec.gp += 0.0061 * calm * first; rec.gy += (Math.sin(gun.run * 0.62) * 0.0021 + (Math.random() - 0.5) * 0.0022) * calm; gun.kickV += 0.72; }
  gun.twist += (Math.random() - 0.5) * (i ? 0.12 : 0.05); gun.bloom = Math.min(1, gun.bloom + (i ? 1 : 0.14)); snd.play(i ? 'sniper' : 'ar');
}
function weapons(dt) {
  const g = GUNS[gun.i], can = !me.down && gun.swap <= 0; gun.next -= dt; gun.bolt += dt; gun.snap -= dt; gun.bloom = Math.max(0, gun.bloom - dt * (gun.i ? 1.4 : 3.2));
  if (inp.take('gun1') && gun.i !== 0) inp.pressed.swap = true; if (inp.take('gun2') && gun.i !== 1) inp.pressed.swap = true;
  if (inp.take('swap') && can) { gun.swap = 0.42; gun.want = 1 - gun.i; gun.reload = 0; inp.held.aim = false; snd.play('click'); }
  if (gun.swap > 0) { const was = gun.swap; gun.swap -= dt; if (was > 0.21 && gun.swap <= 0.21) { gun.i = gun.want; gun.run = 0; gun.next = 0; gun.bolt = 9; snd.play('clack'); } }
  const start = () => { if (gun.reload <= 0 && gun.ammo[gun.i] < g.mag) { gun.reload = g.reload; gun.stage = 0; snd.play('click'); if (gun.i) inp.held.aim = false; } };
  if (inp.take('reload') && can) start();
  if (gun.reload > 0) { gun.reload -= dt; const u = 1 - gun.reload / g.reload; if (gun.stage === 0 && u > 0.3) { gun.stage = 1; snd.play('click'); } if (gun.stage === 1 && u > 0.66) { gun.stage = 2; snd.play('clack'); } if (gun.reload <= 0) { gun.ammo[gun.i] = g.mag; snd.play('click'); } }
  autoHot = opt.auto && aim.hot && can && gun.reload <= 0 && (!gun.i || gun.ads > 0.85);
  const tap = inp.take('fire'), trigger = gun.i ? tap || autoHot || (gun.queued && gun.ads > 0.85) : inp.held.fire || tap || autoHot;
  if (trigger && can && gun.reload <= 0) { if (gun.ammo[gun.i] <= 0) { if (tap) snd.play('dry'); start(); } else if (gun.next <= 0) { gun.queued = false; shoot(); if (gun.ammo[gun.i] <= 0) setTimeout(start, 180); } else if (gun.i && tap && gun.next < 0.3) gun.queued = true; }
  if (!inp.held.fire && !autoHot && gun.next < -0.08) gun.run = 0;
  if (gun.i && gun.bolt > 0.35 && gun.bolt - dt <= 0.35) snd.play('clack');
  const wantAds = inp.held.aim && can && !(gun.reload > 0 && gun.i) && !me.down; if (wantAds && !gun.wasAds) gun.snap = 0.17; gun.wasAds = wantAds; gun.ads = clamp(gun.ads + (wantAds ? dt / (gun.i ? 0.24 : 0.17) : -dt / 0.15), 0, 1);
  rec.gp *= Math.exp(-(trigger && !gun.i ? 5 : gun.i ? 5.5 : 9) * dt); rec.gy *= Math.exp(-6 * dt); const k = 1 - Math.exp(-(gun.i ? 24 : 34) * dt); rec.p += (rec.gp - rec.p) * k; rec.y += (rec.gy - rec.y) * k;
  gun.kickV += (-gun.kick * 420 - gun.kickV * 26) * dt; gun.kick += gun.kickV * dt; gun.twist *= Math.exp(-12 * dt); gun.flash -= dt * 22;
}
const ease = t => t * t * (3 - 2 * t);
function poseGun(dt, t) {
  const r = rigs[gun.i]; rigs.forEach((q, i) => q.g.visible = i === gun.i && !(i === 1 && gun.ads > 0.82) && !me.down); if (!r) return;
  const a = ease(gun.ads), port = view.w < view.h, G = r.g, d = GUNS[gun.i], hipX = port ? 0.08 : 0.145, run = gun.runPose = lerp(gun.runPose || 0, me.sprint ? 1 : 0, 1 - Math.exp(-11 * dt)), b = Math.min(1, (me.speed || 0) / 5) * (me.air ? 0.15 : 1) * (1 - a * 0.88);
  gun.swayX = lerp(gun.swayX, clamp(-look.dx * 0.9, -0.05, 0.05), 1 - Math.exp(-12 * dt)); gun.swayY = lerp(gun.swayY, clamp(look.dy * 0.9, -0.04, 0.04), 1 - Math.exp(-12 * dt)); const sw = 1 - a * 0.8;
  const bx = Math.sin(me.bob) * 0.011 * b * (1 + run), by = -Math.abs(Math.cos(me.bob)) * 0.011 * b * (1 + run), dip = gun.swap > 0 ? Math.sin(Math.min(1, gun.swap / 0.42) * Math.PI) : 0, u = gun.reload > 0 ? 1 - gun.reload / d.reload : 0, rl = u ? ease(clamp(Math.min(u / 0.18, (1 - u) / 0.16), 0, 1)) : 0;
  const cyc = gun.i && gun.bolt < 1 ? Math.sin(clamp((gun.bolt - 0.25) / 0.6, 0, 1) * Math.PI) : 0;
  G.position.set(lerp(hipX, 0, a) + bx + gun.swayX * sw, lerp(-0.135, -r.d.sight, a) + by + gun.swayY * sw - dip * 0.28 - me.land * 0.05 - rl * 0.045 + Math.sin(t * 1.4) * 0.0014 - run * 0.02 + clamp(me.vy, -6, 6) * -0.0018 * sw, lerp(-0.4, -0.235, a) + gun.kick * (gun.i ? 1 : 0.62) + rl * 0.03);
  G.rotation.set(gun.kick * (0.9 - a * 0.55) - dip * 0.7 + rl * 0.35 - run * 0.28 + gun.swayY * 1.2 * sw + cyc * 0.06, lerp(0.045, 0, a) + gun.swayX * 1.5 * sw + run * 0.55 - rl * 0.25, gun.twist * (1 - a * 0.7) + rl * 0.55 + run * 0.16 + bx * 1.3 + cyc * 0.2);
  r.mag.position.y = u ? -0.3 * ease(clamp(Math.min((u - 0.2) / 0.16, (0.68 - u) / 0.18), 0, 1)) : 0; r.left.position.y = r.d.left[1] + (u ? -0.3 * ease(clamp(Math.min((u - 0.14) / 0.16, (0.72 - u) / 0.18), 0, 1)) : 0); r.left.position.z = r.d.left[2] + (u > 0.1 && u < 0.78 ? 0.16 * rl : 0);
  r.bolt.position.z = gun.i ? cyc * 0.09 : gun.flash > 0 ? 0.03 : 0; r.right.position.x = r.d.right[0] + cyc * 0.05; r.right.position.y = r.d.right[1] + cyc * 0.08; if (r.dot) r.dot.visible = a > 0.6;
  flash.visible = gun.flash > 0 && G.visible; if (flash.visible) { G.updateMatrix(); flash.position.set(...r.d.muzzle).applyMatrix4(G.matrix); flash.rotation.z = gun.shots * 1.9; flash.scale.setScalar((gun.i ? 0.16 : 0.085) * (0.7 + Math.random() * 0.5) * (a > 0.8 ? 0.6 : 1)); }
}

/* ================= interpolation ================= */
function lerpWorld(dt) {
  if (!snaps.length) return; const T = net.solo ? (net.clock || 0) - 50 + net.acc * 1000 : performance.now() + clockOff - 115;
  let i = snaps.length - 1; while (i > 0 && snaps[i].T > T) i--; const s0 = snaps[i], s1 = snaps[i + 1] || s0, u = s1 === s0 ? 1 : clamp((T - s0.T) / (s1.T - s0.T), 0, 1);
  for (const e of view.enemies.values()) { const b = s1.em.get(e.id) || latest.em.get(e.id); if (!b) continue; const a = s0.em.get(e.id) || b; e.x = lerp(a[2], b[2], u); e.y = lerp(a[3], b[3], u); e.z = lerp(a[4], b[4], u); e.yaw = a[5] + angDiff(a[5], b[5]) * u; }
  for (const n of view.ninjas.values()) {
    const b = s1.pm.get(n.id) || latest.pm.get(n.id); if (!b) continue; const a = s0.pm.get(n.id) || b; n.x = lerp(a[1], b[1], u); n.y = lerp(a[2], b[2], u); n.z = lerp(a[3], b[3], u); const yaw = a[4] + angDiff(a[4], b[4]) * u, pitch = lerp(a[5], b[5], u); n.g.visible = !b[14]; view.poseNinja(n, yaw, pitch, b[6], b[11] > 0, dt, cam);
    if (n.shots === null || b[10] < n.shots) n.shots = b[10]; if (b[10] > n.shots) { n.shots = Math.min(b[10], Math.max(n.shots + 1, b[10] - 2)); n.shots = b[10]; const g = b[6] & 4 ? 1 : 0; dirFrom(pitch, yaw); const x = n.x + fwd.x, y = n.y + 1.35 + fwd.y, z = n.z + fwd.z, d = raycast(x, y, z, fwd.x, fwd.y, fwd.z, 90); view.tracer(x, y, z, x + fwd.x * d, y + fwd.y * d, z + fwd.z * d, g); view.fx.add(x, y, z, 0, 0, 0, [1, 0.75, 0.35], 0.7, 0.06); snd.play(g ? 'sniper' : 'ar', far(x, y, z) + 9); }
  }
}

/* ================= frame ================= */
let last = performance.now(), demo = null;
function frame(ts) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (ts - last) / 1000); last = ts; if (raw <= 0) return; const dt = Math.min(raw, 0.05); now += dt; view.adapt(raw);
  if (!playing) { menuScene(dt); view.frame(dt, now, false); return; }
  net.frame(raw, paused); const busy = paused || $('over').classList.contains('on');
  const zoom = lerp(1, gun.i ? 0.27 : 0.62, ease(gun.ads)), sens = 0.0054 * opt.sens * zoom * (aim.slow || 1); look.dx = busy ? 0 : inp.look.x * sens; look.dy = busy ? 0 : inp.look.y * sens * (opt.invert ? -1 : 1); inp.look.x = inp.look.y = 0;
  me.yaw -= look.dx; me.pitch = clamp(me.pitch - look.dy, -1.45, 1.45); if (inp.take('menu') && !paused) openMenu(true);
  lerpWorld(dt); assist(dt, Math.hypot(look.dx, look.dy));
  for (let left = dt; left > 0.0005; left -= 1 / 60) movePlayer(Math.min(left, 1 / 60)); weapons(dt); poseGun(dt, now);
  shake *= Math.exp(-6 * dt); const q = shake * shake * 0.05, land = me.land * 0.13, wide = view.w >= view.h;
  const base = wide ? clamp(2 * Math.atan(Math.tan(0.74) / cam.aspect) * 57.3, 46, 64) : 74, fov = base * lerp(1, gun.i ? 0.27 : 0.7, ease(gun.ads)) * (1 + (gun.runPose || 0) * 0.05 + (me.dash > 0 ? 0.09 : 0)); cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-26 * dt)); cam.updateProjectionMatrix();
  me.fall = lerp(me.fall || 0, me.down ? 1 : 0, 1 - Math.exp(-7 * dt)); const breathe = gun.i && gun.ads > 0.8 ? 0.0011 : 0;
  cam.position.set(me.x, me.y + EYE + (me.eyeOff || 0) - land - me.fall * 1.1 - Math.abs(Math.cos(me.bob)) * 0.03 * (1 - gun.ads), me.z);
  cam.rotation.set(me.pitch + rec.p + (Math.random() - 0.5) * q + Math.sin(now * 1.3) * breathe, me.yaw + rec.y + (Math.random() - 0.5) * q + Math.sin(now * 0.8) * breathe, me.fall * 0.5 + (Math.random() - 0.5) * q); cam.updateMatrixWorld();
  view.frame(dt, now, true); hud(dt);
  if ((sendT -= dt) <= 0) { sendT += 1 / 15; if (sendT < 0) sendT = 0; const f = (gun.ads > 0.5 ? 1 : 0) | (me.sprint ? 2 : 0) | (gun.i ? 4 : 0) | (gun.reload > 0 ? 8 : 0) | (me.air ? 16 : 0), r = v => Math.round(v * 100) / 100; net.send(['s', r(me.x), r(me.y), r(me.z), r(me.yaw), r(me.pitch + rec.p), f, gun.shots]); }
}
function menuScene(dt) {
  demo ||= ['fire', 'ice'].map((k, i) => view.enemy(-1 - i, KINDS.indexOf(k), 0, 14, 0, 0)); const wide = view.w > view.h;
  demo.forEach((e, i) => { const a = now * 0.33 + i * 3.3, R = 13 + i * 4; e.x = Math.cos(a) * R + 3; e.z = -14 + Math.sin(a) * R; e.y = 10 + i * 2 + Math.sin(a * 2) * 2.5; e.yaw = Math.atan2(-(-Math.sin(a)), -Math.cos(a)); e.st = Math.sin(now * 0.5 + i * 2) > 0.7 ? 1 : 0; });
  cam.fov = wide ? 52 : 76; cam.updateProjectionMatrix(); cam.position.set(9 + Math.sin(now * 0.07) * 4, 3.1, 25); cam.lookAt(wide ? -3 : 0, 6.4, -8); cam.updateMatrixWorld();
}

/* ================= menu ================= */
let color = store.get('color', Math.random() * 8 | 0); const SOLO_ONLY = !!window.SOLO_ONLY, params = new URLSearchParams(location.search);
const roomOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); $('room').value = roomOf(params.get('room')); $('name').value = store.get('name', '');
const key = store.get('key') || (() => { const k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); store.set('key', k); return k; })();
function say(t) { $('msg').textContent = t; }
MODEL.NINJA.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = cssCol(i); b.setAttribute('aria-label', ['Red', 'Blue', 'Green', 'Gold', 'Purple', 'Orange', 'Teal', 'Pink'][i] + ' ninja'); b.onclick = () => { color = i; store.set('color', i); paint(); }; $('colors').append(b); });
function paint() { [...$('colors').children].forEach((b, i) => { b.classList.toggle('sel', i === color); b.setAttribute('aria-pressed', i === color); }); $('title').style.setProperty('--me', cssCol(color)); } paint();
function start(solo) {
  snd.unlock(); $('name').blur(); $('room').blur(); say(''); const name = cleanName($('name').value || 'Ninja ' + (10 + Math.random() * 89 | 0)); $('name').value = name; store.set('name', name);
  demo?.forEach(e => view.gone(e)); demo = null; me.color = color; buildRigs(color); Object.assign(gun, { i: 0, reload: 0, swap: 0, ads: 0, shots: 0, ammo: GUNS.map(g => g.mag) }); rec.p = rec.y = rec.gp = rec.gy = 0; boardKey = ''; latest = null;
  playing = true; paused = false; inp.reset(); inp.pressed = {}; inp.enabled = true; body.classList.add('playing'); body.classList.toggle('touch', inp.touch); const room = roomOf($('room').value) || 'DOJO'; $('invite').hidden = !!solo;
  if (!solo) { const u = new URL(location.href); if (room === 'DOJO') u.searchParams.delete('room'); else u.searchParams.set('room', room); history.replaceState(null, '', u); }
  if (solo) net = new Solo({ name, color }, soloIn); else net = new Online({ room, name, color, key }, onNet);
  if (solo) { const q = pending.splice(0); q.forEach(onNet); }
  document.documentElement.requestFullscreen && inp.touch && !SOLO_ONLY && document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {}
  hintTurn();
}
const pending = []; function soloIn(m) { if (!net || !net.solo) pending.push(m); else onNet(m); }
function leave() { net?.close(); net = null; playing = false; paused = false; inp.enabled = false; inp.reset(); snd.setHeat(0); for (const id of [...view.ninjas.keys()]) view.dropNinja(id); for (const e of [...view.enemies.values()]) view.gone(e); view.shots.clear(); view.orbs = []; for (const q of [...view.zones, ...view.waves]) { q.on = false; q.mesh.visible = false; } for (const id of ['over', 'downed', 'reviving', 'boss']) tog($(id), 'on', false); $('lost').classList.remove('on'); body.classList.remove('playing', 'paused'); document.exitPointerLock?.(); }
function openMenu(v) { paused = v; body.classList.toggle('paused', v); inp.enabled = !v; inp.reset(); if (v) document.exitPointerLock?.(); }
$('form').onsubmit = e => { e.preventDefault(); start(SOLO_ONLY); }; $('solo').onclick = () => start(true);
if (SOLO_ONLY) { $('solo').hidden = true; $('roomRow').hidden = true; $('go').textContent = 'Play'; }
$('again').onclick = () => net?.send(['again']); $('quit').onclick = $('quit2').onclick = leave; $('resume').onclick = () => openMenu(false);
$('gear').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); openMenu(true); }, { passive: false }); $('gear').onclick = () => openMenu(true);
for (const id of ['assist', 'auto', 'sound', 'invert']) { $(id).checked = opt[id]; $(id).onchange = () => { opt[id] = $(id).checked; saveOpt(); if (id === 'sound') snd.setSound(opt.sound); }; } snd.setSound(opt.sound); $('sens').value = opt.sens; $('sens').oninput = () => { opt.sens = +$('sens').value; saveOpt(); };
const invite = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: 'Ninjas vs Mega Dragons', text: 'Come fight dragons with me', url }); else { await navigator.clipboard.writeText(url); $('invite').textContent = 'Link copied'; setTimeout(() => $('invite').textContent = 'Invite with a link', 1600); } } catch {} }; $('invite').onclick = invite;
let upright = false; const hintTurn = () => $('turn').classList.toggle('on', playing && inp.touch && innerHeight > innerWidth && !upright); $('upright').onclick = () => { upright = true; hintTurn(); };
const fit = () => { view.resize(); hintTurn(); }; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); visualViewport?.addEventListener('resize', fit);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); net?.wake(); if (playing) { snd.unlock(); try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} } } else { inp.reset(); if (playing && net?.solo) openMenu(true); } });
$('c').addEventListener('webglcontextlost', () => setTimeout(() => location.reload(), 300));
// One hidden warm-up of every model and shader, so nothing hitches when the first dragon arrives.
for (const k of KINDS.slice(2)) view.gone(view.enemy(-50, KINDS.indexOf(k), 0, -50, 0, 0)); buildRigs(color); rigs.forEach(r => r.g.visible = true); view.r.compile(view.scene, cam); view.r.compile(view.gunScene, view.gunCam);
window.__game = { me, gun, rec, view, inp, opt, aim, get net() { return net; }, get latest() { return latest; }, start, leave };
body.classList.add('ready'); requestAnimationFrame(t => { last = t; frame(t); });
