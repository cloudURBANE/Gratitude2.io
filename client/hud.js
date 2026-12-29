// All screen furniture. DOM is only touched when a value changes.
import { wire as line } from './wire.js';
import { me, gun, held, has, store, armed } from './state.js';
import { GUNS, GUN, FORGE, PERKS, POWER, magOf } from '../shared/guns.js';
import { ELEMENTS, isHuge } from '../shared/sim.js';
import { DOORS, WINDOWS, WALLBUYS, SHRINES, BOXES, FORGE_AT, TURRET_AT, BOARDS, clamp } from '../shared/world.js';
import { NINJA, ELEMENT } from './palette.js';
import { powerIcons } from './powericons.js';

export const $ = id => document.getElementById(id);
export const css = c => '#' + c.toString(16).padStart(6, '0');
const memo = f => { const c = Object.create(null); return (id, k, v) => { const o = c[id] ||= Object.create(null); if (o[k] !== v) { o[k] = v; f(id, k, v); } }; };
export const text = (() => { const m = memo((id, _, v) => { $(id).textContent = v; }); return (id, v) => m(id, 't', v); })();
export const sty = memo((id, k, v) => $(id).style.setProperty(k, v));
export const tog = memo((id, k, v) => $(id).classList.toggle(k, v));
export const pop = (id, cls) => { const el = $(id); el.setAttribute('class', ''); void el.getBoundingClientRect().width; el.setAttribute('class', cls); };
let bannerAt = -9e9, crowd = false; export const quiet = () => !crowd && performance.now() - bannerAt > 3000;      // nothing big on screen
export function banner(big, small = '', cls = '') { bannerAt = performance.now(); text('bigtext', big); text('smalltext', small); pop('banner', 'show ' + cls); }
export function feed(parts) { const d = document.createElement('div'); for (const [t, c] of parts) { const s = document.createElement('span'); s.textContent = t; if (c) s.style.color = c; d.append(s); } $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 4500); }
export function money(n) { const el = document.createElement('i'); el.textContent = (n > 0 ? '+' : '') + n; el.className = n > 0 ? 'up' : 'dn'; el.style.setProperty('--x', (18 + Math.random() * 50 | 0) + 'px'); el.style.setProperty('--y', (-30 + Math.random() * 46 | 0) + 'px'); $('cash').append(el); if ($('cash').children.length > 9) $('cash').children[1].remove(); setTimeout(() => el.remove(), 1000); }
// Everything that plays once would play again when the screen comes back for the next match
export function tidy() { for (const id of ['banner', 'powerBig', 'hit', 'round']) $(id)?.setAttribute('class', ''); for (const id of ['feed', 'dirs']) $(id).textContent = ''; powerIcons([0, 0, 0, 0, 0]); crowd = false; tog('hud', 'crowd', false); bannerAt = -9e9; }
export function hurtFrom(sx, sz) { const a = Math.atan2(sx - me.x, -(sz - me.z)) + me.yaw, el = document.createElement('i'); el.style.transform = `rotate(${a}rad)`; $('dirs').append(el); setTimeout(() => el.remove(), 1100); }

// Round tally: scratched strokes to five, then numerals, like chalk on a cell wall.
export function round(n) {
  const el = $('round'); el.textContent = ''; el.setAttribute('aria-label', 'Round ' + n);
  if (n > 0 && n <= 5) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 70 56'); let d = ''; for (let i = 0; i < Math.min(4, n); i++) d += `M${10 + i * 14 + (i % 2)} ${6 + i % 3 * 2}q3 20 ${-2 + i} ${43 - i}`; if (n === 5) d += 'M2 42Q30 30 66 12'; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); el.append(s); } else el.append(n ? String(n) : '');
  pop('round', 'flash');
}

// The school on the round map: the ground plan, or the vault when you are under it
const ring = (a, b, c, d) => [[a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]], WALLS = [...ring(-33.3, -25, -22.4, 18), [-33.3, 3.7, -22.4, 3.7], [-33.3, -13.3, -22.4, -13.3], ...ring(-21.5, -24.5, -13.5, -16.5), ...ring(-12.8, -30.3, 12.3, -18.2), ...ring(12.3, -30.3, 33.3, -18.4), ...ring(22.4, -18.4, 33.3, 18), [22.4, 0.3, 33.3, 0.3], [-22.4, 18, 22.4, 18]], DEEP = [...ring(-11, 3, 11, 17), [-22.8, 14.1, -11, 14.1], [-22.8, 17, -11, 17], [11, 14.1, 22.8, 14.1], [11, 17, 22.8, 17]];
const mapC = $('map').getContext('2d'); let mapT = 0;
function drawMap(view) {
  const S = 184, R = S / 2, k = R / 30, c = mapC; c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.fillStyle = 'rgba(16,13,10,.62)'; c.fill(); c.strokeStyle = 'rgba(214,200,170,.5)'; c.lineWidth = 3; c.stroke(); c.clip();
  const C = Math.cos(me.yaw), N = Math.sin(me.yaw), at = (x, z, edge) => { const dx = x - me.x, dz = z - me.z; let u = (dx * C - dz * N) * k, v = (dx * N + dz * C) * k; const d = Math.hypot(u, v), m = R - 12; if (edge && d > m) { u *= m / d; v *= m / d; } return [R + u, R + v]; };
  c.strokeStyle = 'rgba(214,200,170,.55)'; c.lineWidth = 3; c.beginPath(); for (const [ax, az, bx, bz] of __SCHOOL__ ? (me.y < -0.6 ? DEEP : WALLS) : [[-8, 8, 8, 8], [8, 8, 8, 20], [8, 20, -8, 20], [-8, 20, -8, 8], [14, -24, 14, 7], [-4, -13, 4, -13], [4, -13, 4, -5], [4, -5, -4, -5], [-4, -5, -4, -13]]) { c.moveTo(...at(ax, az)); c.lineTo(...at(bx, bz)); } c.stroke();
  const dot = (x, z, r, col) => { const [u, v] = at(x, z, true); c.beginPath(); c.arc(u, v, r, 0, 7); c.fillStyle = col; c.fill(); };
  const b = BOXES[view.box.at]; if (b) { const [u, v] = at(b.x, b.z, true); c.fillStyle = '#e8b84a'; c.fillRect(u - 5, v - 5, 10, 10); }
  DOORS.forEach((d, i) => { if (!(me.open >> i & 1)) { const [u, v] = at(d.x, d.z, true); c.fillStyle = '#7fd0ff'; c.fillRect(u - 4, v - 4, 8, 8); } });
  for (const o of view.drops) dot(o[1], o[3], 8, css(POWER[o[4]].color)); for (const n of view.ninjas.values()) if (n.g.visible) { if (n.down) dot(n.x, n.z, 9 + 4 * Math.sin(performance.now() / 110), '#fff'); dot(n.x, n.z, 7, css(NINJA[n.ci])); }
  for (const e of view.enemies.values()) { c.globalAlpha = __SCHOOL__ && !e.dragon && Math.abs(e.y - me.y) > 2.6 ? 0.4 : 1; dot(e.x, e.z, isHuge(e.k) ? 14 : e.dragon ? 10 : 6, e.dragon ? css(ELEMENT[Math.max(0, e.el)]) : '#ff4433'); } c.globalAlpha = 1;
  c.beginPath(); c.moveTo(R, R - 11); c.lineTo(R + 8, R + 8); c.lineTo(R, R + 3); c.lineTo(R - 8, R + 8); c.fillStyle = '#fff'; c.fill(); c.restore();
}

export function frame(dt, view, aim, inp, latest, roster) {
  const h = held(), g = h.def; text('ammo', h.ammo.mag === Infinity ? '\u221e' : String(h.ammo.mag)); text('mag', h.ammo.mag === Infinity ? '' : ' / ' + h.ammo.res); text('gunname', h.special || (h.up ? g.forged || g.name + ' +' : g.name)); tog('ammoBox', 'low', h.ammo.mag <= magOf(h.g, h.up) * 0.25); tog('ammoBox', 'forged', !!h.up);
  const steel = armed(h), full = magOf(h.g, h.up), other = h.special ? '' : steel ? g.name : gun.slots.length > 1 ? GUNS[gun.slots[1 - gun.at]].name : 'Katana'; if (steel) text('gunname', 'Katana'); tog('ammoBox', 'steel', steel); sty('magfill', 'transform', `scaleX(${(gun.reload > 0 ? 1 - gun.reload / (g.reload * (has(1) ? 0.5 : 1)) : Math.min(1, h.ammo.mag / full)).toFixed(2)})`); tog('ammoBox', 'busy', gun.reload > 0); text('gunnext', other); tog('ammoBox', 'solo', !other);
  const life = me.down ? 0 : clamp(me.hp / me.maxHp, 0, 1); sty('hpfill', 'transform', `scaleX(${life.toFixed(2)})`); tog('hp', 'low', life < 0.4);
  text('pts', String(me.pts)); sty('hurt', 'opacity', me.down ? '0.9' : clamp((0.72 - me.hp / me.maxHp) * 1.35, 0, 0.92).toFixed(2));
  const spread = 4 + (g.hip * 260 | 0) + gun.bloom * 14 + (me.air ? 8 : 0) + Math.min(6, me.speed), hide = gun.ads > 0.5 || me.sprint || me.down || gun.reload > 0 || gun.blade > 0.1; sty('cross', '--g', spread.toFixed(0) + 'px'); sty('cross', 'opacity', hide ? '0' : '0.9'); tog('cross', 'hot', !!aim.hot); if (__SCHOOL__) tog('cross', 'wire', line.can && !hide);
  const scoped = !!g.scope && gun.ads > 0.82 && !me.down; tog('scope', 'on', scoped);
  const cd = me.dashCd > 0 ? me.dashCd / (me.dashMax || 2.4) : 0; sty('dashRing', 'stroke-dashoffset', Math.ceil(cd * 25) * 4); tog('dashB', 'cool', cd > 0); tog('aimB', 'lock', !!inp.held.aim); tog('pads', 'dim', me.down > 0);
  PERKS.forEach((p, i) => tog('perk' + i, 'on', has(i)));
  if ((mapT -= dt) < 0) { mapT = 0.1; drawMap(view); blade(view); if (latest) board(view, latest, roster); }
}
// The katana button is there when something is close enough to cut, or the gun has nothing left.
let bladeT = 0;
function blade(view) {
  let on = false; const A = held().ammo; if (!me.down && !me.turret) { if (A.mag + A.res <= 0) on = true; else for (const e of view.enemies.values()) if (Math.hypot(e.x - me.x, e.z - me.z) < (e.dragon ? 3 + 1.4 * e.size : 3.6) && Math.abs(e.y - me.y) < 3) { on = true; break; } }
  bladeT = on ? 0.9 : bladeT - 0.1; tog('bladeB', 'on', bladeT > 0); if (__SCHOOL__) { tog('wireB', 'on', line.can || line.out); }
}
let boardKey = '';
export const clearBoard = () => { boardKey = ''; };
function board(view, latest, roster) {
  const rows = latest.p.map(p => [p[0], roster.get(p[0])?.[1] || 'Ninja', roster.get(p[0])?.[2] || 0, p[8], p[9], p[11] > 0, p[14], p[19]]), key = JSON.stringify(rows);
  if (key !== boardKey) {
    boardKey = key; const live = $('board'), end = $('finalRows'); live.textContent = end.textContent = '';
    for (const r of rows) { if (r[0] !== me.id) { const d = document.createElement('div'), b = document.createElement('b'), a = document.createElement('span'); b.textContent = r[5] ? 'down' : r[6] ? 'away' : r[3]; a.textContent = r[1]; a.style.color = css(NINJA[r[2]]); if (r[5]) d.className = 'down'; d.append(b, a); live.append(d); } }
    for (const r of [...rows].sort((a, b) => b[4] - a[4])) { const d = document.createElement('div'); for (const v of [r[1], r[4], r[7], r[3]]) { const s = document.createElement('span'); s.textContent = v; d.append(s); } d.firstChild.style.color = css(NINJA[r[2]]); end.append(d); }
  }
  const boss = [...view.enemies.values()].find(e => isHuge(e.k)); tog('boss', 'on', !!boss); if (boss) { sty('bossfill', 'transform', `scaleX(${boss.hp / 100})`); sty('bossfill', 'background', css(ELEMENT[Math.max(0, boss.el)])); text('bossname', boss.k === 'frost' ? 'Elder Ice Dragon' : `Mega Dragon, ${ELEMENTS[Math.max(0, boss.el)]}`); }
  text('left', latest.ph === 'wait' ? `Next in ${Math.ceil(latest.tm)}` : latest.ph === 'fight' ? `${view.enemies.size + (latest.q || 0)} left` : '');
  const m = latest.m, death = Math.ceil(me.death); powerIcons([0, m[8], m[9], 0, death]); crowd = !!boss || m[8] > 0 || m[9] > 0 || death > 0; tog('hud', 'crowd', crowd);
}

/* ---------- what can I use from here? ---------- */
export function usable(view, latest, solo) {
  if (me.down || !latest) return null; if (me.turret) return { label: 'Leave the turret', msg: ['u', 'turret'] };
  const near = (o, d) => Math.hypot(me.x - o.x, me.z - o.z) < d && (!__SCHOOL__ || Math.abs(me.y - (o.f || 0)) < 2), slot = gun.slots[gun.at], m = latest.m; let r = null;
  WINDOWS.forEach((w, i) => { if (+me.boards[i] < BOARDS && near({ x: w.inn[0], z: w.inn[1], f: w.f }, 1.7)) r = { label: 'Hold to rebuild', msg: ['u', 'board', i], hold: true }; });
  DOORS.forEach((d, i) => { if (!(me.open >> i & 1) && near(d, 2.7)) r = d.late ? { label: 'Barred from outside', note: 'Gives way at round 10' } : { label: 'Open ' + d.name, cost: d.cost, msg: ['u', 'door', i] }; });
  WALLBUYS.forEach((w, i) => { const g = GUN[w.gun]; if (near(w, 2.3) && (__SCHOOL__ || me.y < 2)) r = gun.slots.includes(g) ? { label: GUNS[g].name + ' ammo', cost: gun.up[g] ? 2500 : Math.round(GUNS[g].price / 2), msg: ['u', 'wall', i] } : { label: GUNS[g].name, cost: GUNS[g].price, msg: ['u', 'wall', i, slot] }; });
  SHRINES.forEach((s, i) => { const p = PERKS[s.perk]; if (!has(s.perk) && near(s, 2.3)) r = { label: p.name, note: p.note, cost: p.solo && solo ? p.solo : p.cost, msg: ['u', 'perk', i] }; });
  if (near(BOXES[m[2]], 2.5)) r = m[3] === 0 ? { label: 'Mystery box', cost: 950, msg: ['u', 'box', 0, slot] } : m[3] === 2 && m[4] === me.id ? { label: 'Take ' + GUNS[m[5]].name, msg: ['u', 'box', 0, slot] } : r;
  if (near(FORGE_AT, 3) && !me.death) r = gun.up[slot] ? { label: 'Already forged' } : { label: 'Forge ' + GUNS[slot].name, note: 'Double damage, bigger magazine', cost: FORGE.cost, msg: ['u', 'forge', 0, slot] };
  if (m[6] && !m[7] && Math.hypot(me.x - TURRET_AT.x, me.z - TURRET_AT.z) < 2.2 && me.y > 3 && me.y < 9) r = { label: 'Man the turret', msg: ['u', 'turret'] };
  if (!m[6] && Math.hypot(me.x - TURRET_AT.x, me.z - TURRET_AT.z) < 2.2 && me.y > 3 && me.y < 9) r = { label: 'Tower turret', note: 'Unlocks at round 10' };
  return r;
}
export function prompt(u) { tog('use', 'on', !!u); if (!u) return; text('useText', u.label); text('useNote', u.note || ''); text('useCost', u.cost ? String(u.cost) : ''); tog('use', 'poor', !!u.cost && me.pts < u.cost); }
const BEST = __SCHOOL__ ? 'best2' : 'best'; export const best = w => { const b = Math.max(w, store.get(BEST, 0)); store.set(BEST, b); return b; };
