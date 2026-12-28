import './compat.js';
import { View } from './view.js';
import { Arms } from './arms.js';
import { Input } from './input.js';
import { Online, Solo } from './net.js';
import * as snd from './audio.js';
import { me, gun, rec, look, fx, opt, saveOpt, store, held, fill } from './state.js';
import { movePlayer, assist, weapons, gotGun, aim, dirFrom } from './player.js';
import * as hud from './hud.js';
import * as tips from './tips.js';
import { NINJA, NINJA_NAME } from './palette.js';
import { KINDS, FIRST_DRAGON, ELEMENTS, cleanName } from '../shared/sim.js';
import { GUNS, GUN, PERKS, POWER } from '../shared/guns.js';
import { EYE, SPAWN, DOORS, WINDOWS, TURRET_AT, raycast, clamp, lerp, angDiff } from '../shared/world.js';
const { $, css, text, sty, tog, feed, banner } = hud, body = document.body;
const NICE = { teacher: 'Teacher', sub: 'Substitute', principal: 'Principal', bot: 'Robot', fire: 'Fire Dragon', ice: 'Ice Dragon', storm: 'Storm Dragon', earth: 'Earth Dragon', mega: 'MEGA DRAGON' };
const SOLO_ONLY = !!window.SOLO_ONLY;

let view, arms, inp;
let net = null, playing = false, paused = false, now = 0, snaps = [], clockOff = null, latest = null, roster = new Map(), sendT = 0, use = null, useT = 0, demo = null, color = store.get('color', Math.random() * 8 | 0);

/* ================= network in ================= */
function onNet(m) {
  if (m.t === 'hi') {
    if (m.build && m.build !== __BUILD__ && session.get('built') !== m.build) { session.set('built', m.build); comeBack(); return; }      // the game was updated while we played: fetch the new one and rejoin
    const back = m.same && latest; me.id = m.id; snaps = []; latest = null; clockOff = null; $('lost').classList.remove('on'); text('lostText', 'Reconnecting'); view.clear(); if (!back) spawnMe();      // a dropped signal does not send you back to the bunker
  }
  else if (m.t === 'who') { roster = new Map(m.p.map(p => [p[0], p])); for (const id of [...view.ninjas.keys()]) if (!roster.has(id)) view.dropNinja(id); for (const p of m.p) if (p[0] !== me.id && !view.ninjas.has(p[0])) { view.ninja(...p); feed([[p[1], css(NINJA[p[2]])], [' joined']]); } hud.clearBoard(); }
  else if (m.t === 's') onSnap(m);
  else if (m.t === 'lost') { $('lost').classList.add('on'); if (m.tries > 4) text('lostText', 'Still trying. Check your Wi-Fi.'); if (!latest && m.tries >= 3) { leave(); say('Could not reach the game server. You can still play solo.'); } }
  else if (m.t === 'full') { leave(); say(`That room is full (${m.max} ninjas).`); }
  else if (m.t === 'bye') { leave(); say('You left the match, or opened it somewhere else.'); }
}
let wave = -1;
function onSnap(m) {
  if (!net) return; const o = net.solo ? 0 : m.T - performance.now(); clockOff = clockOff === null || o > clockOff ? o : clockOff + (o - clockOff) * 0.02;
  latest = m; m.pm = new Map(m.p.map(p => [p[0], p])); m.em = new Map(m.e.map(e => [e[0], e])); snaps.push(m); if (snaps.length > 12) snaps.shift();
  me.open = m.m[0]; me.boards = m.m[1]; view.sync(m); me.turret = m.m[7] === me.id;
  const p = m.pm.get(me.id);
  if (p) {
    if (p[8] !== me.pts) { hud.money(p[8] - me.pts); me.pts = p[8]; }
    me.hp = p[7]; me.maxHp = p[17] & 1 ? 230 : 100; me.death = p[13]; me.perks = p[17]; me.lives = p[15]; me.rev = p[12]; if (p[11] > 0 && !me.down) { inp.held.aim = false; gun.reload = 0; } me.down = p[11];
    const own = p[18].map(v => v >> 1), sameSet = own.length === gun.slots.length && own.every((g, i) => g === gun.slots[i]); for (const v of p[18]) gun.up[v >> 1] = v & 1; if (!sameSet) { gun.slots = own; gun.at = Math.min(gun.at, own.length - 1); }
  }
  for (const e of m.e) { let q = view.enemies.get(e[0]); if (!q) q = view.enemy(e[0], e[1], e[2], e[3], e[4], e[5]); if (e[6] < q.hp) q.shown = 3; q.hp = e[6]; q.st = e[7]; q.el = e[8]; }
  for (const v of m.ev) try { event(v); } catch (e) { oops(e); }
  for (const q of [...view.enemies.values()]) if (!m.em.has(q.id)) view.gone(q);
  if (m.w !== wave) { wave = m.w; hud.round(m.w); }
  tog('downed', 'on', me.down > 0 && m.ph !== 'over'); if (me.down) { text('downText', net.solo || m.p.length < 2 ? `Back up in ${Math.ceil(me.down)}. Self revives left: ${Math.max(0, me.lives)}` : me.rev > 0 ? 'Getting revived' : `A teammate can revive you. Respawn in ${Math.ceil(me.down)}`); sty('revfill', 'transform', `scaleX(${me.rev})`); }
  const over = m.ph === 'over'; tog('over', 'on', over); if (over) text('overTimer', `New match in ${Math.ceil(m.tm)}`);
  let hurt = null; if (!me.down) for (const q of m.p) if (q[0] !== me.id && q[11] > 0 && Math.hypot(q[1] - me.x, q[3] - me.z) < 2.4) hurt = q; tog('reviving', 'on', !!hurt); if (hurt) { text('revName', 'Reviving ' + (roster.get(hurt[0])?.[1] || 'ninja')); sty('revbar', 'transform', `scaleX(${hurt[12]})`); }
  snd.setHeat(m.ph === 'fight' ? (view.enemies.size > 9 ? 0.9 : view.enemies.size > 3 ? 0.6 : 0.3) : 0.1);
}
const far = (x, y, z) => Math.hypot(x - me.x, y - me.y, z - me.z), jolt = (d, r, k = 0.8) => { fx.shake = Math.max(fx.shake, clamp(k * (1.1 - d / r), 0, k)); };
function event(v) {
  const [t, a, b, c, d, e, f, g, h, k] = v, nm = id => roster.get(id)?.[1] || 'Ninja', col = id => css(NINJA[roster.get(id)?.[2] || 0]), mine = a === me.id;
  if (t === 'K') { if (c === me.id) tips.did$('kill'); const n = KINDS[b]; view.kill(a, d, k); if (b >= FIRST_DRAGON) feed([[nm(c), col(c)], [d ? ' headshot ' : ' slayed '], [NICE[n], '#f1c27a']]); if (c === me.id) hud.pop('hit', d ? 'dead head' : 'dead'), snd.play('kill'); snd.play(b >= FIRST_DRAGON ? 'roar' : 'die', far(e, f, g)); if (n === 'mega') banner('Mega Dragon slain', nm(c) + ' got the last hit', 'gold'); }
  else if (t === 'P') { view.shot(a, b, c, d, e, f, g, h); snd.play(b === 3 ? 'spit' : 'whoosh', far(c, d, e)); }
  else if (t === 'X') { view.shots.delete(a); view.boom(b, c, d, e); const q = far(c, d, e); if (b === 0 || b === 2) { snd.play('boom', q); jolt(q, 14); } }
  else if (t === 'E') { view.explode(a, b, c); const q = far(a, b, c); snd.play('boom', q); jolt(q, 12, 0.6); }
  else if (t === 'L') { view.arc(a, b, c, d, e, f, 0.8); snd.play('zap', far(a, b, c)); }
  else if (t === 'Z') { view.zone(a, b, c, d, e); if (far(a, b, c) < 8) snd.play('warn'); }
  else if (t === 'B') { view.bolt(a, b, c); const q = far(a, b, c); snd.play('thunder', q); jolt(q, 18); }
  else if (t === 'R') { view.slam(a, b, c, d); const q = far(a, b, c); snd.play('boom', q * 0.6); jolt(q, 26, 1); }
  else if (t === 'D') { if (mine) { hud.hurtFrom(c, d); snd.play('hurt'); fx.shake = Math.max(fx.shake, 0.45); rec.gy += (Math.random() - 0.5) * 0.05; if (e === 'ice') me.slow = 1.5; } }
  else if (t === 'N') { if (mine) snd.play('down'); else feed([[nm(a), col(a)], [' is down, go help']]); }
  else if (t === 'U') { if (mine) { snd.play('up'); if (b && me.y < -5) spawnMe(); } }
  else if (t === 'V') { feed([[nm(a), col(a)], [' revived '], [nm(b), col(b)]]); }
  else if (t === 'W') { snd.play('gong'); hud.best(a); if (b === 2) banner('Robot swarm', 'Small, fast and everywhere. Keep moving.', 'red'); else if (b) banner('Mega Dragon', 'Every element. Aim for the head.', 'red'); else if (a === 1) banner('Hold the bunker', 'Rebuild windows, earn points, open the gates'); }
  else if (t === 'C') snd.play('clear');
  else if (t === '10') { banner('Round 10', 'Death Machine for everyone. The tower turret is live.', 'red'); snd.play('power'); }
  else if (t === 'O') { text('overWave', `You survived ${a} round${a === 1 ? '' : 's'}`); text('overBest', 'Best on this phone: round ' + hud.best(a)); snd.play('down'); }
  else if (t === 'G') { snd.play('power', mine ? 0 : 12); const p = POWER[b]; banner(p.name, p.id === 'death' ? nm(a) + ' has the minigun' : '', 'power'); if (p.id === 'ammo') for (const s of gun.slots) fill(s); if (p.id === 'nuke') { view.flashSky(); jolt(0, 1, 1); } if (p.id === 'death' && mine) gun.spin = 0; }
  else if (t === 'A') { if (b >= FIRST_DRAGON) snd.play('roar', far(c, d, e) * (KINDS[b] === 'mega' ? 0.4 : 1)); else if (Math.random() < 0.55) snd.play('growl', far(c, d, e)); }
  else if (t === 'Q') { if (view.enemies.has(a)) feed([['Attack interrupted', '#8fe3ff']]); }
  else if (t === 'Y') { if (mine) { const own = latest.pm.get(me.id)[18].map(q => q >> 1); gotGun(b, own, 0); snd.play('buy'); } }
  else if (t === 'M') { if (mine) { fill(b); snd.play('buy'); } }
  else if (t === 'F') { if (mine) { gun.up[b] = 1; fill(b); banner(GUNS[b].name + ' forged', 'Double damage, bigger magazine', 'power'); } snd.play('power', mine ? 0 : 20); }
  else if (t === 'S') { if (mine) banner(PERKS[b].name, PERKS[b].note, 'gold'); snd.play('perk', mine ? 0 : 16); }
  else if (t === 'O!') { snd.play('door'); view.puffDoor(a); feed([[nm(b), col(b)], [' opened ' + DOORS[a].name]]); }
  else if (t === 'W-') { const w = WINDOWS[a]; snd.play('crack', far(w.x, 1, w.z)); view.board(a, b, false); }
  else if (t === 'W+') { if (c === me.id) tips.did$('board'); const w = WINDOWS[a]; snd.play('hammer', far(w.x, 1, w.z)); view.board(a, b, true); }
  else if (t === 'T') { if (a === 1) snd.play('box', far(view.boxAt.x, 0, view.boxAt.z)); if (a === 3) { feed([['The box slithered away. Points refunded.', '#f1c27a']]); snd.play('laugh'); } if (a === 2) snd.play('perk', far(view.boxAt.x, 0, view.boxAt.z)); }
  else if (t === '?') { if (mine) { snd.play('dry'); hud.pop('use', 'on poor shake'); } }
}
function spawnMe() { me.good = null; me.lostT = 0; const i = Math.max(0, [...roster.keys()].indexOf(me.id)); Object.assign(me, { x: SPAWN.x + (i % 4 - 1.5) * 1.6, z: SPAWN.z + 1 + (i >> 2) * 1.5, y: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0 }); gun.reload = 0; }

/* ================= interpolation ================= */
function lerpWorld(dt) {
  if (!snaps.length) return; const T = net.solo ? (net.clock || 0) - 50 + net.acc * 1000 : performance.now() + clockOff - 115;
  let i = snaps.length - 1; while (i > 0 && snaps[i].T > T) i--; const s0 = snaps[i], s1 = snaps[i + 1] || s0, u = s1 === s0 ? 1 : clamp((T - s0.T) / (s1.T - s0.T), 0, 1);
  for (const e of view.enemies.values()) { const b = s1.em.get(e.id) || latest.em.get(e.id); if (!b) continue; const a = s0.em.get(e.id) || b; e.x = lerp(a[2], b[2], u); e.y = lerp(a[3], b[3], u); e.z = lerp(a[4], b[4], u); e.yaw = a[5] + angDiff(a[5], b[5]) * u; }
  const tp = latest.m[7];
  for (const n of view.ninjas.values()) {
    const b = s1.pm.get(n.id) || latest.pm.get(n.id); if (!b) continue; const a = s0.pm.get(n.id) || b; n.x = lerp(a[1], b[1], u); n.y = lerp(a[2], b[2], u); n.z = lerp(a[3], b[3], u); n.yaw = a[4] + angDiff(a[4], b[4]) * u; n.pitch = lerp(a[5], b[5], u); n.fl = b[6]; n.down = b[11] > 0; n.g.visible = !b[14]; n.gunId = b[16]; n.turret = tp === n.id;
    if (n.shots === null || b[10] < n.shots) n.shots = b[10]; if (b[10] > n.shots) { n.shots = b[10]; n.fired = 1; dirFrom(n.pitch, n.yaw); const F = dirFrom(n.pitch, n.yaw), x = n.x + F.x, y = n.y + 1.38 + F.y, z = n.z + F.z, q = raycast(x, y, z, F.x, F.y, F.z, 90, me.open); const D = [x + F.x * q, y + F.y * q, z + F.z * q]; if (GUNS[n.gunId].chain) view.arc(x, y, z, ...D, 1); else view.tracer(x, y, z, ...D, 0); view.glow(x, y, z); snd.shot(GUNS[n.gunId].id, far(x, y, z) + 7); }
  }
}

/* ================= frame ================= */
let last = 0, bad = 0, savedT = 0;
const oops = e => { if (bad < 5) console.error(e); };
// One failed frame is skipped, not fatal. If they keep failing, start the page afresh and rejoin.
function frame(ts) { requestAnimationFrame(frame); try { draw(ts); bad = Math.max(0, bad - 0.1); } catch (e) { oops(e); if (++bad > 90) { bad = -1e9; comeBack(); } } }
let idle = 0;
function draw(ts) {
  if (paused && (idle = (idle + 1) % 4)) return;      // behind the pause sheet a quarter of the frames will do, and the phone cools down
  const raw = Math.min(0.25, (ts - last) / 1000); last = ts; if (raw <= 0) return; const dt = Math.min(raw, 0.05); now += dt; if (!paused) view.adapt(raw); const cam = view.cam;
  if (!playing) { menuScene(dt); view.frame(dt, now, null); return; }
  if (!net) return; net.frame(raw, paused); if (!playing || !net) return; if ((savedT -= raw) < 0) { savedT = 10; note(); view.remember(); if (now > 60) session.set('lost', 0); } const busy = paused || $('over').classList.contains('on'), h = held();
  const zoom = lerp(1, h.def.scope ? 0.27 : 0.62, gun.ads), sens = 0.0054 * opt.sens * zoom * (aim.slow || 1); look.dx = busy ? 0 : inp.look.x * sens; look.dy = busy ? 0 : inp.look.y * sens * (opt.invert ? -1 : 1); inp.look.x = inp.look.y = 0;
  me.yaw -= look.dx; me.pitch = clamp(me.pitch - look.dy, -1.45, 1.45); if (inp.take('menu') && !paused) openMenu(true);
  lerpWorld(dt); assist(dt, Math.hypot(look.dx, look.dy), inp, view);
  for (let left = dt; left > 0.0005; left -= 1 / 60) movePlayer(Math.min(left, 1 / 60), inp, view); weapons(dt, inp, view, net, on); interact(dt);
  fx.shake *= Math.exp(-6 * dt); const q = fx.shake * fx.shake * 0.05, wide = view.w >= view.h, z = gun.ads * gun.ads * (3 - 2 * gun.ads), sway = Math.min(1, me.speed / 4.5) * (me.air ? 0.2 : 1) * (1 - gun.ads * 0.85), run = me.sprint ? 1.7 : 1;
  const base = wide ? clamp(2 * Math.atan(Math.tan(0.72) / cam.aspect) * 57.3, 45, 62) : 72, fov = base * lerp(1, h.def.zoom, z) * (1 + (arms.run || 0) * 0.06 + (me.dash > 0 ? 0.08 : 0)); cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-24 * dt)); cam.updateProjectionMatrix();
  me.fall = lerp(me.fall, me.down ? 1 : 0, 1 - Math.exp(-5 * dt)); const breathe = h.def.scope && gun.ads > 0.8 ? 0.0011 : 0.0004, slash = gun.blade > 0 ? Math.sin(clamp((0.65 - gun.blade) / 0.4, 0, 1) * 3.14) : 0;
  cam.position.set(me.x + Math.cos(me.yaw) * Math.sin(me.bob) * 0.022 * sway * run, me.y + EYE + me.eyeOff - me.land * 0.16 - me.fall * 1.15 - Math.abs(Math.cos(me.bob)) * 0.045 * sway * run, me.z - Math.sin(me.yaw) * Math.sin(me.bob) * 0.022 * sway * run);
  cam.rotation.set(me.pitch + rec.p + (Math.random() - 0.5) * q + Math.sin(now * 1.3) * breathe - me.land * 0.05 + Math.cos(me.bob * 2) * 0.0028 * sway * run, me.yaw + rec.y + (Math.random() - 0.5) * q + Math.sin(now * 0.8) * breathe + slash * 0.05, me.fall * 0.5 + (Math.random() - 0.5) * q - me.lean * 0.016 + Math.sin(me.bob) * 0.0045 * sway * run - slash * 0.05); cam.updateMatrixWorld();
  view.turretAim(me.turret ? me.yaw : null, me.pitch, gun.spin); arms.frame(dt, now, view); view.frame(dt, now, arms); hud.frame(dt, view, aim, inp, latest, roster); tips.frame(dt, latest, look, inp.touch, busy);
  if ((sendT -= dt) <= 0) { sendT = Math.max(0, sendT + 1 / 15); const f = (gun.ads > 0.5 ? 1 : 0) | (me.sprint ? 2 : 0) | (gun.reload > 0 ? 8 : 0) | (me.air ? 16 : 0) | (gun.blade > 0.2 ? 32 : 0), r = v => Math.round(v * 100) / 100; net.send(['s', r(me.x), r(me.y), r(me.z), r(me.yaw), r(me.pitch + rec.p), f, gun.shots, h.g]); }
}
const on = { mark(kind) { hud.pop('hit', kind); snd.play(kind === 'head' ? 'head' : 'hit'); } };
let useScan = 0;
function interact(dt) {
  if ((useScan -= dt) <= 0) { useScan = 0.08; use = hud.usable(view, latest, latest?.p.length === 1); hud.prompt(use); } useT -= dt; const tap = inp.take('use');
  if (use?.msg && (tap || (use.hold && inp.held.use)) && useT <= 0) { useT = use.hold ? 0.5 : 0.35; net.send(use.msg); arms.reach = 1; } if (me.turret && inp.take('jump')) net.send(['u', 'turret']);
}
function menuScene(dt) {
  demo ||= [view.enemy(-1, KINDS.indexOf('fire'), 0, 14, 0, 0), ...[0, 1, 2, 3].map(i => view.enemy(-2 - i, 0, -3 + i * 2.1, 0, -1 - i, Math.PI))]; const wide = view.w > view.h, e = demo[0], a = now * 0.3;
  e.x = -12.5 + Math.cos(a) * 5; e.z = -9 + Math.sin(a) * 5; e.y = 6.6 + Math.sin(a * 2) * 0.9; e.yaw = Math.atan2(Math.sin(a), -Math.cos(a)); e.st = Math.sin(now * 0.5) > 0.6 ? 1 : 0;
  demo.slice(1).forEach((s, i) => { const u = (now * 0.42 + i * 2.7) % 11; s.x = -10.5 + i * 2.3 + Math.sin(now * 0.7 + i) * 0.3; s.z = -7.5 + u; s.y = 0; s.yaw = Math.PI + Math.sin(now + i) * 0.15; s.st = 0; s.hp = 100; if (u < 0.05) s.trail = null; });
  cam0(wide); void dt;
}
function cam0(wide) { const c = view.cam; c.fov = wide ? 50 : 74; c.updateProjectionMatrix(); c.position.set(-1.6 + Math.sin(now * 0.09) * 0.7, 1.7, 1.2); c.lookAt(wide ? -5.6 : -11, wide ? 4.7 : 4.4, -10); c.updateMatrixWorld(); }

/* ================= menu ================= */
const params = new URLSearchParams(location.search), roomOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), pending = [];
const say = t => { $('msg').textContent = t; };
const paint = () => { [...$('colors').children].forEach((b, i) => { b.classList.toggle('sel', i === color); b.setAttribute('aria-pressed', i === color); }); };
// Coming back: what we were playing is noted every few seconds, so a crash, a reload or a lost graphics context costs seconds, not the match.
const session = { get(k) { try { return JSON.parse(sessionStorage.getItem('nvd.' + k)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem('nvd.' + k, JSON.stringify(v)); } catch {} } };
const note = auto => session.set('back', playing ? { solo: !!net?.solo, room: roomOf($('room').value), at: Date.now(), auto: !!auto, n: auto ? (session.get('back')?.n || 0) + 1 : now > 60 ? 0 : session.get('back')?.n || 0 } : null);
const comeBack = () => { note(true); setTimeout(() => location.reload(), 300); };
const saveGame = s => { store.set('solo', s); offer(); };
function offer() { const s = store.get('solo'), w = s?.game?.wave; $('cont').hidden = !(w > 0); if (w > 0) $('cont').textContent = `Continue, round ${w + 1}`; $('solo').textContent = w > 0 ? 'New solo game' : 'Play solo'; }
// No goodbye was written: the tab was killed, almost always for memory. That counts as a crash, so we rejoin by ourselves and ease off if it happens again.
let gone = false; { const b = session.get('back'); if (b && !b.auto && !session.get('bye')) session.set('back', { ...b, auto: true, n: (b.n || 0) + 1 }); session.set('bye', 0); }
function resume() {
  const b = session.get('back'); if (!b || Date.now() - b.at > 240000) return;
  if (b.auto && b.n <= 3) { if (!b.solo) $('room').value = b.room; if (b.n > 1) { view.quality('low'); } start(b.solo, b.solo); return; }      // two crashes in a row: ease off the graphics
  if (!b.solo) say('Your match may still be going. Tap Play together to jump back in.');
}
function start(solo, cont) {
  snd.unlock(); $('name').blur(); $('room').blur(); say(''); const name = cleanName($('name').value || 'Ninja ' + (10 + Math.random() * 89 | 0)); $('name').value = name; store.set('name', name);
  view.clear(); demo = null; me.color = color; arms.setColor(color); Object.assign(gun, { slots: [GUN.pistol], up: {}, at: 0, want: -1, ammo: {}, reload: 0, swap: 0, ads: 0, shots: 0, blade: 0, spin: 0 }); Object.assign(rec, { p: 0, y: 0, gp: 0, gy: 0 }); Object.assign(me, { pts: 500, perks: 0, death: 0, turret: false, down: 0, fall: 0 }); wave = -1; hud.clearBoard(); latest = null; tips.reset();
  playing = true; paused = false; inp.reset(); inp.pressed = {}; inp.enabled = true; body.classList.add('playing'); body.classList.toggle('touch', inp.touch); const room = roomOf($('room').value) || 'DOJO'; $('invite').hidden = !!solo;
  if (!solo) { const u = new URL(location.href); if (room === 'DOJO') u.searchParams.delete('room'); else u.searchParams.set('room', room); history.replaceState(null, '', u); }
  if (solo) { net = null; net = new Solo({ name, color, easy: opt.easy, save: cont ? store.get('solo') : null }, m => { if (!net?.solo) pending.push(m); else onNet(m); }, saveGame); pending.splice(0).forEach(onNet); } else net = new Online({ room, name, color, key: playerKey(), easy: opt.easy }, onNet);
  savedT = 1;
  if (inp.touch && !SOLO_ONLY) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); awake(); hintTurn();
}
const awake = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
const playerKey = () => { let k = store.get('key'); if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); store.set('key', k); } return k; };
function leave() { net?.close(); net = null; playing = false; session.set('back', null); offer(); tog('tip', 'on', false); paused = false; inp.enabled = false; inp.reset(); snd.setHeat(0); snd.spin(0); view.clear(); view.sync(null); for (const id of ['over', 'downed', 'reviving', 'boss', 'use', 'scope']) tog(id, 'on', false); $('lost').classList.remove('on'); body.classList.remove('playing', 'paused'); document.exitPointerLock?.(); }
function openMenu(v) { paused = v; body.classList.toggle('paused', v); inp.enabled = !v; inp.reset(); if (v) document.exitPointerLock?.(); }
let upright = false; const hintTurn = () => $('turn').classList.toggle('on', playing && inp.touch && innerHeight > innerWidth && !upright);
function wire() {
  NINJA.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = css(c); b.setAttribute('aria-label', NINJA_NAME[i] + ' ninja'); b.onclick = () => { color = i; store.set('color', i); paint(); }; $('colors').append(b); }); paint();
  PERKS.forEach((p, i) => { const s = $('perk' + i); s.style.setProperty('--c', css(p.color)); s.title = p.name; });
  $('room').value = roomOf(params.get('room')); $('name').value = store.get('name', ''); $('form').onsubmit = e => { e.preventDefault(); start(SOLO_ONLY); }; $('solo').onclick = () => start(true); $('cont').onclick = () => start(true, true); offer(); if (SOLO_ONLY) { $('solo').hidden = true; $('roomRow').hidden = true; $('go').textContent = 'Play'; }
  $('again').onclick = () => net?.send(['again']); $('quit').onclick = $('quit2').onclick = leave; $('resume').onclick = () => openMenu(false); $('gear').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); openMenu(true); }, { passive: false }); $('gear').onclick = () => openMenu(true);
  for (const id of ['assist', 'auto', 'sound', 'invert']) { $(id).checked = opt[id]; $(id).onchange = () => { opt[id] = $(id).checked; saveOpt(); if (id === 'sound') snd.setSound(opt.sound); }; } snd.setSound(opt.sound);
  for (const id of ['easy', 'easy2']) $(id).onchange = () => { opt.easy = $('easy').checked = $('easy2').checked = $(id).checked; saveOpt(); net?.send(['easy', opt.easy ? 1 : 0]); if (net?.q) net.q.set('easy', opt.easy ? 1 : 0); }; $('easy').checked = $('easy2').checked = !!opt.easy;
  const size = () => $('pads').style.setProperty('--size', opt.size); $('size').value = opt.size; $('size').oninput = () => { opt.size = +$('size').value; size(); saveOpt(); }; size(); $('sens').value = opt.sens; $('sens').oninput = () => { opt.sens = +$('sens').value; saveOpt(); }; $('gfx').value = opt.gfx; $('gfx').onchange = () => { opt.gfx = $('gfx').value; saveOpt(); view.quality(opt.gfx); };
  $('invite').onclick = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: 'Ninjas vs Mega Dragons', text: 'Come fight dragons with me', url }); else { await navigator.clipboard.writeText(url); $('invite').textContent = 'Link copied'; setTimeout(() => $('invite').textContent = 'Invite with a link', 1600); } } catch {} };
  $('upright').onclick = () => { upright = true; hintTurn(); }; const fit = () => { view.resize(); hintTurn(); }; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); visualViewport?.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => { session.set('bye', document.hidden ? 1 : 0); if (!document.hidden) { last = performance.now(); net?.wake(); if (playing) { snd.unlock(); awake(); } } else { inp.reset(); if (playing && net?.solo) openMenu(true); } });
  // Safari takes the graphics away when memory runs out. Start afresh, but do not go round in circles.
  $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); if (gone) return; const n = (session.get('lost') || 0) + 1; session.set('lost', n); if (n > 4) { session.set('lost', 0); net?.close(); body.classList.remove('ready', 'playing'); $('loading').textContent = 'This phone ran out of graphics memory. Close other tabs and apps, then open the game again.'; } else comeBack(); });
  addEventListener('pagehide', e => { session.set('bye', 1); if (!e.persisted) { gone = true; view.r.forceContextLoss(); } }); addEventListener('pageshow', () => session.set('bye', 0));      // hand the memory back at once, or a reload needs room for two games
}
async function boot() {
  try { view = new View($('c')); } catch (e) { $('loading').textContent = 'The 3D graphics could not start. This needs iOS 15 or newer (iPhone 6s and up). Closing other tabs can help.'; window.bootDone?.(); throw e; }
  try { await view.load(p => { $('loadbar').style.transform = `scaleX(${p})`; }, (session.get('back')?.n || 0) > 1 || session.get('lost') > 1); } catch (e) { window.bootFail?.(); throw e; }
  arms = new Arms(view); arms.setColor(color); inp = new Input($('play'), () => snd.unlock()); view.quality(opt.gfx); wire(); await view.warm();
  window.__game = { me, gun, rec, view, arms, inp, opt, aim, fx, get net() { return net; }, get latest() { return latest; }, start, leave, TURRET_AT, ELEMENTS }; body.classList.add('ready'); window.bootDone?.(); requestAnimationFrame(t => { last = t - 16; frame(t); }); resume();
}
boot();
