import { relays } from "../shared/undertow.js";
const under=()=>me.y< -6 && me.z<8 && zoneOpen(5,me.open) && (me.watch.relay||0)<4;
import { facing, stops, availableCity, cityZone, LIBRARY } from '../shared/city-watch.js';
import { prompt as watchPrompt, status } from './watch.js';
import { canCollectEcho, watchEchoes } from '../shared/watch-audio.js';
import { sees as seesEcho } from '../shared/world.js';
import { goal, stations } from '../shared/watch.js';
// All screen furniture. DOM is only touched when a value changes.
import { wire as line } from './wire.js';
import { me, gun, opt, held, has, store, armed } from './state.js';
import { GUNS, GUN, FORGE, PERKS, POWER, magOf, nameOf, forgeNote } from '../shared/guns.js';
import { ELEMENTS, isHuge } from '../shared/sim.js';
import { DOORS, WINDOWS, WALLBUYS, SHRINES, BOXES, FORGE_AT, TURRET_AT, BOARDS, RIDES, clamp, zoneOpen } from '../shared/world.js';
import { offer } from './rides.js';
import { plan } from './plans.js';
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
export function banner(big, small = '', cls = '', duration = 3) { bannerAt = performance.now(); sty('banner','animation-duration',`${duration}s`); text('bigtext', big); text('smalltext', small); pop('banner', 'show ' + cls); }
export function feed(parts) { const d = document.createElement('div'); for (const [t, c] of parts) { const s = document.createElement('span'); s.textContent = t; if (c) s.style.color = c; d.append(s); } $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 4500); }
export function money(n) { const el = document.createElement('i'); el.textContent = (n > 0 ? '+' : '') + n; el.className = n > 0 ? 'up' : 'dn'; el.style.setProperty('--x', (18 + Math.random() * 50 | 0) + 'px'); el.style.setProperty('--y', (-30 + Math.random() * 46 | 0) + 'px'); $('cash').append(el); if ($('cash').children.length > 9) $('cash').children[1].remove(); setTimeout(() => el.remove(), 1000); }
// Everything that plays once would play again when the screen comes back for the next match
export function tidy() { notice=''; for (const id of ['banner', 'powerBig', 'hit', 'round']) $(id)?.setAttribute('class', ''); for (const id of ['feed', 'dirs']) $(id).textContent = ''; powerIcons([0, 0, 0, 0, 0]); crowd = false; tog('hud', 'crowd', false); bannerAt = -9e9; }
export function hurtFrom(sx, sz) { const a = Math.atan2(sx - me.x, -(sz - me.z)) + me.yaw, el = document.createElement('i'); el.style.transform = `rotate(${a}rad)`; $('dirs').append(el); setTimeout(() => el.remove(), 1100); }

// Round tally: scratched strokes to five, then numerals, like chalk on a cell wall.
export function round(n) {
  const el = $('round'); el.textContent = ''; el.setAttribute('aria-label', 'Round ' + n);
  if (n > 0 && n <= 5) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 70 56'); let d = ''; for (let i = 0; i < Math.min(4, n); i++) d += `M${10 + i * 14 + (i % 2)} ${6 + i % 3 * 2}q3 20 ${-2 + i} ${43 - i}`; if (n === 5) d += 'M2 42Q30 30 66 12'; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); el.append(s); } else el.append(n ? String(n) : '');
  pop('round', 'flash');
}

const mapC = $('map').getContext('2d'); let mapT = 0;
function drawMap(view) {
  const S = 184, R = S / 2, k = R / 30, c = mapC; c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(R, R, R - 2, 0, 7); c.fillStyle = 'rgba(16,13,10,.62)'; c.fill(); c.strokeStyle = 'rgba(214,200,170,.5)'; c.lineWidth = 3; c.stroke(); c.clip();
  const C = Math.cos(me.yaw), N = Math.sin(me.yaw), at = (x, z, edge) => { const dx = x - me.x, dz = z - me.z; let u = (dx * C - dz * N) * k, v = (dx * N + dz * C) * k; const d = Math.hypot(u, v), m = R - 12; if (edge && d > m) { u *= m / d; v *= m / d; } return [R + u, R + v]; };
  c.strokeStyle = 'rgba(214,200,170,.55)'; c.lineWidth = 3; c.beginPath(); for (const [ax, az, bx, bz] of plan(me.y)) { c.moveTo(...at(ax, az)); c.lineTo(...at(bx, bz)); } c.stroke();
  const dot = (x, z, r, col) => { const [u, v] = at(x, z, true); c.beginPath(); c.arc(u, v, r, 0, 7); c.fillStyle = col; c.fill(); };
  const b = BOXES[view.box.at]; if (b) { const [u, v] = at(b.x, b.z, true); c.fillStyle = '#e8b84a'; c.fillRect(u - 5, v - 5, 10, 10); }
  DOORS.forEach((d, i) => { if (!(me.open >> i & 1) && d.gate === undefined && (!__ZENITH__ || Math.abs(me.y - (d.f || 0)) < 3)) { const [u, v] = at(d.x, d.z, true); c.fillStyle = '#7fd0ff'; c.fillRect(u - 4, v - 4, 8, 8); } });
  if (__ZENITH__ && me.watch && under()){
    const q=relays[Math.min(2,me.watch.relay||0)]; dot(q.x,q.z,8,"#5bffe1");
  }
  if (__ZENITH__ && me.watch && availableCity(me.watch) && zoneOpen(7,me.open)){
    const step=me.watch.city||0, zone=cityZone(step);
    // Guide the team through the gap in the street dividers before the door.
    const q=zone===LIBRARY && me.x<42.4 ? {x:43.6,z:-10} :
      zoneOpen(zone,me.open)?stops[step]:DOORS.find(d=>d.venue&&d.zones[1]===zone);
    if(q)dot(q.x,q.z,9,'#ffc263');
  }
  if (__ZENITH__ && me.watch) for (const i of goal(me.watch, me.y)) { const [u, v] = at(stations[i][0], stations[i][2], true); c.beginPath(); c.moveTo(u, v - 14); c.lineTo(u + 11, v); c.lineTo(u, v + 14); c.lineTo(u - 11, v); c.closePath(); c.fillStyle = '#fff3d0'; c.fill(); c.strokeStyle = '#1a1410'; c.lineWidth = 2.5; c.stroke(); }
  for (const o of view.drops) dot(o[1], o[3], 8, css(POWER[o[4]].color)); for (const n of view.ninjas.values()) if (n.g.visible) { if (n.down) dot(n.x, n.z, 9 + 4 * Math.sin(performance.now() / 110), '#fff'); dot(n.x, n.z, 7, css(NINJA[n.ci])); }
  for (const e of view.enemies.values()) { c.globalAlpha = __SCHOOL__ && !e.dragon && Math.abs(e.y - me.y) > 2.6 ? 0.4 : 1; dot(e.x, e.z, isHuge(e.k) ? 14 : e.dragon ? 10 : 6, e.dragon ? css(ELEMENT[Math.max(0, e.el)]) : '#ff4433'); } c.globalAlpha = 1;
  c.beginPath(); c.moveTo(R, R - 11); c.lineTo(R + 8, R + 8); c.lineTo(R, R + 3); c.lineTo(R - 8, R + 8); c.fillStyle = '#fff'; c.fill(); c.restore();
}

export function frame(dt, view, aim, inp, latest, roster) {
  const h = held(), g = h.def; text('ammo', h.ammo.mag === Infinity ? '\u221e' : String(h.ammo.mag)); text('mag', h.ammo.mag === Infinity ? '' : ' / ' + h.ammo.res); text('gunname', h.special || nameOf(h.g, h.up)); tog('ammoBox', 'low', h.ammo.mag <= magOf(h.g, h.up) * 0.25); tog('ammoBox', 'forged', !!h.up);
  const steel = armed(h), full = magOf(h.g, h.up), other = h.special ? '' : steel ? nameOf(h.g, h.up) : gun.slots.length > 1 ? nameOf(gun.slots[1 - gun.at], gun.up[gun.slots[1 - gun.at]]) : 'Katana'; if (steel) text('gunname', 'Katana'); tog('ammoBox', 'steel', steel); sty('magfill', 'transform', `scaleX(${(gun.reload > 0 ? 1 - gun.reload / (g.reload * (me.watch?.stage===10 ? .8 : 1) * (has(1) ? 0.5 : 1)) : Math.min(1, h.ammo.mag / full)).toFixed(2)})`); tog('ammoBox', 'busy', gun.reload > 0); text('gunnext', other); tog('ammoBox', 'solo', !other);
  const life = me.down ? 0 : clamp(me.hp / me.maxHp, 0, 1); sty('hpfill', 'transform', `scaleX(${life.toFixed(2)})`); tog('hp', 'low', life < 0.4);
  text('pts', String(me.pts)); sty('hurt', 'opacity', me.down ? '0.9' : clamp((0.72 - me.hp / me.maxHp) * 1.35, 0, 0.92).toFixed(2));
  const spread = 4 + (g.hip * 260 | 0) + gun.bloom * 14 + (me.air ? 8 : 0) + Math.min(6, me.speed), hide = gun.ads > 0.5 || me.sprint || me.down || gun.reload > 0 || gun.blade > 0.1; sty('cross', '--g', spread.toFixed(0) + 'px'); sty('cross', 'opacity', hide ? '0' : '0.9'); tog('cross', 'hot', !!aim.hot); if (__WIRE__) tog('cross', 'wire', line.can && !hide);
  const scoped = !!g.scope && gun.ads > 0.82 && !me.down; tog('scope', 'on', scoped);
  tog('aimB', 'idle', steel); tog('aimB', 'lock', !!inp.held.aim); tog('pads', 'dim', me.down > 0);
  PERKS.forEach((p, i) => tog('perk' + i, 'on', has(i)));
  if ((mapT -= dt) < 0) { mapT = 0.1; if (!__ZENITH__ || opt.showRadar) drawMap(view); blade(view); if (latest) board(view, latest, roster); }
}
// The katana button never moves or vanishes. It lights up when something is close enough to cut, or the gun has nothing left.
let bladeT = 0;
function blade(view) {
  let on = false; const A = held().ammo; if (!me.down && !me.turret) { if (A.mag + A.res <= 0) on = true; else for (const e of view.enemies.values()) if (Math.hypot(e.x - me.x, e.z - me.z) < (e.dragon ? 3 + 1.4 * e.size : 3.6) && Math.abs(e.y - me.y) < 3) { on = true; break; } }
  bladeT = on ? 0.9 : bladeT - 0.1; tog('bladeB', 'on', bladeT > 0); if (__WIRE__) { tog('wireB', 'on', line.can || line.out); }
}
let boardKey = '';
export const clearBoard = () => { boardKey = ''; };
function board(view, latest, roster) {
  const rows = latest.p.map(p => [p[0], roster.get(p[0])?.[1] || 'Ninja', roster.get(p[0])?.[2] || 0, p[8], p[9], p[11] > 0, p[14], p[19],latest.stats?.[p[0]]?.[0]||0]), key = JSON.stringify(rows);
  if (key !== boardKey) {
    boardKey = key; const live = $('board'), end = $('finalRows'); live.textContent = end.textContent = '';
    for (const r of rows) { if (r[0] !== me.id) { const d = document.createElement('div'), b = document.createElement('b'), a = document.createElement('span'); b.textContent = r[5] ? 'down' : r[6] ? 'away' : r[3]; a.textContent = r[1]; a.style.color = css(NINJA[r[2]]); if (r[5]) d.className = 'down'; d.append(b, a); live.append(d); } }
    for (const r of [...rows].sort((a, b) => b[4] - a[4])) { const d = document.createElement('div'); for (const v of [r[1], r[4], r[7], ...(__ZENITH__?[r[8]]:[]), r[3]]) { const s = document.createElement('span'); s.textContent = v; d.append(s); } d.firstChild.style.color = css(NINJA[r[2]]); end.append(d); }
  }
  const boss = [...view.enemies.values()].find(e => isHuge(e.k)); tog('boss', 'on', !__ZENITH__ && !!boss); if (boss) { sty('bossfill', 'transform', `scaleX(${boss.hp / 100})`); sty('bossfill', 'background', css(ELEMENT[Math.max(0, boss.el)])); text('bossname', boss.k === 'frost' ? 'Elder Ice Dragon' : `Mega Dragon, ${ELEMENTS[Math.max(0, boss.el)]}`); }
  text('left', latest.ph === 'over' ? (latest.tm > 0 ? `Next match in ${Math.ceil(latest.tm)}` : '') : __ZENITH__ && me.watch && under() && (me.x>19 || me.watch.stage===4) ? (me.watch.relay===3?'Hold west '+Math.ceil(18-me.watch.transmit)+'s':relays[me.watch.relay||0].label) : __ZENITH__ && latest.watch && (latest.watch.city || latest.watch.stage > 0 || latest.w < 2) ? me.y < -2 && latest.watch.stage===4 ? 'Return to lobby' : status(latest.watch) : latest.ph === 'wait' ? `Next in ${Math.ceil(latest.tm)}` : latest.ph === 'fight' ? `${view.enemies.size + (latest.q || 0)} left` : '');
  const m = latest.m, death = Math.ceil(me.death); powerIcons([0, m[8], m[9], 0, death]); crowd = !!boss || m[8] > 0 || m[9] > 0 || death > 0; tog('hud', 'crowd', crowd);
}

/* ---------- what can I use from here? ---------- */
export function usable(view, latest, solo) {
  if (me.down || !latest) return null; if (me.turret) return { label: 'Leave the turret', msg: ['u', 'turret'] };
  const near = (o, d) => Math.hypot(me.x - o.x, me.z - o.z) < d && (!__SCHOOL__ || Math.abs(me.y - (o.f || 0)) < 2), slot = gun.slots[gun.at], m = latest.m; let r = null;
  WINDOWS.forEach((w, i) => { if (+me.boards[i] < BOARDS && near({ x: w.inn[0], z: w.inn[1], f: w.f }, 1.7)) r = { label: 'Hold to rebuild', msg: ['u', 'board', i], hold: true }; });
  DOORS.forEach((d, i) => { if (!(me.open >> i & 1) && near(d, 2.7)) r = d.gate !== undefined ? r : d.sw ? { label: 'Turn on the power', note: 'Starts the elevator', msg: ['u', 'door', i] } : d.late ? { label: 'Barred from outside', note: 'Gives way at round 10' } : { label: 'Open ' + d.name, cost: d.cost, msg: ['u', 'door', i] }; });
  WALLBUYS.forEach((w, i) => { const g = GUN[w.gun]; if ((!w.venue || facing(me,w,me.mask)) && near(w, 2.3) && zoneOpen(w.zone, me.open) && (__SCHOOL__ || me.y < 2)) r = gun.slots.includes(g) ? { label: nameOf(g, gun.up[g]) + ' ammo', cost: gun.up[g] ? 2500 : Math.round(GUNS[g].price / 2), msg: ['u', 'wall', i] } : { label: GUNS[g].name, cost: GUNS[g].price, msg: ['u', 'wall', i, slot] }; });
  SHRINES.forEach((s, i) => { const p = PERKS[s.perk]; if (!has(s.perk) && near(s, 2.3) && zoneOpen(s.zone, me.open)) r = { label: p.name, note: p.note, cost: p.solo && solo ? p.solo : p.cost, msg: ['u', 'perk', i] }; });
  if (near(BOXES[m[2]], 2.5) && zoneOpen(BOXES[m[2]].zone, me.open)) r = m[3] === 0 ? { label: 'Mystery box', cost: 950, msg: ['u', 'box', 0, slot] } : m[3] === 2 && m[4] === me.id ? { label: 'Take ' + GUNS[m[5]].name, msg: ['u', 'box', 0, slot] } : r;
  if (near(FORGE_AT, 3) && !me.death) r = latest.forge?.[me.id] ? {label:'Tempering · '+latest.forge[me.id]+'s'} : gun.up[slot] ? { label: 'Already forged' } : { label: 'Forge ' + GUNS[slot].name, note: forgeNote(slot), cost: FORGE.cost, msg: ['u', 'forge', 0, slot] };
  if (RIDES.length) r = offer(near, me.open) || r;
  if (m[6] && !m[7] && Math.hypot(me.x - TURRET_AT.x, me.z - TURRET_AT.z) < 2.2 && Math.abs(me.y - TURRET_AT.y) < 2) r = { label: 'Man the turret', msg: ['u', 'turret'] };
  if (!m[6] && (!__ZENITH__ || ![...view.enemies.values()].some(e=>isHuge(e.k))) && Math.hypot(me.x - TURRET_AT.x, me.z - TURRET_AT.z) < 2.2 && Math.abs(me.y - TURRET_AT.y) < 2) r = { label: __ZENITH__ ? 'Street turret' : 'Tower turret', note: 'Unlocks at round 10' };
  if (__ZENITH__ && me.watch) {
    if (r?.msg?.[1] === 'ride' && !r.msg[2] && me.watch.stage===3) r={label:'Lockdown',note:'Use the stairs'};
    const iRelay=me.watch.relay||0,q=relays[iRelay];
    if(under() && q && facing(me,q,me.mask))return {label:q.label,note:"Undertow",msg:["u","relay",iRelay]};
    const step=me.watch.city||0,stop=stops[step];
    if(availableCity(me.watch)&&stop&&!stop.duration&&facing(me,stop,me.mask)&&zoneOpen(cityZone(step),me.open))
      return {label:stop.label,msg:['u','city',step,slot]};
    const watchUse = watchPrompt(me,me.watch,{end:m[10][0][0],t:m[10][0][1]});
    const i = watchEchoes.findIndex((_, i) => canCollectEcho(me, me.watch, i, q => seesEcho(me.x, me.y + 1.6, me.z, q.x, q.y + .09, q.z, me.mask)));
    return watchUse || (i >= 0 ? { label: watchEchoes[i].label, msg: ['u', 'watchEcho', i] } : r);
  }
  return r;
}
let notice='', noticeUntil=0;
export function prompt(u) {
  // Fade idle hints only. Looking away and back restores a purchase.
  const key=__ZENITH__ && (u?.label==='Already forged'||u?.msg?.[1]==='box'&&u.label==='Mystery box') ? u.label : '';
  if(key!==notice){ notice=key; noticeUntil=performance.now()+1500; }
  if(key && performance.now()>noticeUntil){
    if(!u.msg)u=null;
    else u={...u,label:'Roll',note:''};
  }
  tog('use', 'on', !!u); if (!u) return; text('useText', u.label); text('useNote', u.note || ''); text('useCost', u.cost ? String(u.cost) : ''); tog('use', 'poor', !!u.cost && me.pts < u.cost); }
const BEST = __ZENITH__ ? 'best3' : __SCHOOL__ ? 'best2' : 'best'; export const best = w => { const b = Math.max(w, store.get(BEST, 0)); store.set(BEST, b); return b; };
