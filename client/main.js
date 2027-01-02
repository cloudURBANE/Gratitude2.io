import { recoveryReason } from './recovery.js';
import { signal } from './watch.js';
import { acceptWatchCue, clearWatchClips, playWatchClip, prepareWatchClip } from './watch-audio.js';
import { nextWatchClip, watchClipForStage, watchRadioClip } from './watch-audio-manifest.js';
import './compat.js';
import { View } from './view.js';
import { Arms } from './arms.js';
import { Input } from './input.js';
import { Online, Solo } from './net.js';
import * as snd from './audio.js';
import { voice, toss, shatter, pile, murmur } from './voices.js';
import { me, gun, rec, look, fx, opt, saveOpt, store, held, fill, SAVE } from './state.js';
import { wire as line, drop as cutLine, WireView, anchor } from './wire.js';
import { movePlayer, assist, weapons, gotGun, aim, dirFrom, cue } from './player.js';
import * as hud from './hud.js';
import * as tips from './tips.js';
import { powerPop } from './powericons.js';
import { sting } from './stingers.js';
import { wirePads, offer as offerPreset, withdraw, G, hit, layout } from './pads.js';
import * as menu from './menu.js';
import * as score from './score.js';
import { NINJA } from './palette.js';
import { KINDS, FIRST_DRAGON, isHuge, ELEMENTS, TICK } from '../shared/sim.js';
import { playerKey, myName } from './friends.js';
import { offline, peek } from './offline.js';
import { iceRoom } from '../shared/frost.js';
import { GUNS, GUN, PERKS, POWER, forgeNote } from '../shared/guns.js';
import { EYE, SPAWN, DOORS, WINDOWS, SHRINES, FORGE_AT, TURRET_AT, raycast, solids, clamp, lerp, angDiff, LOWEST, RIDES } from '../shared/world.js';
import { rides, heard, deckOf } from './rides.js';
import { Clock, between, leapt, settle, jumpY } from './smooth.js';
const { $, css, text, sty, tog, feed, banner } = hud, body = document.body;
import { debrief } from './tower-ui.js';
const NICE = { teacher: 'Teacher', sub: 'Coach Rattle', principal: 'Headmaster Marrow', bot: 'Sharpener', fire: 'Fire Dragon', ice: 'Ice Dragon', storm: 'Storm Dragon', earth: 'Earth Dragon', mega: 'MEGA DRAGON', frost: 'Elder Ice Dragon' };
const SOLO_ONLY = !!window.SOLO_ONLY;

let view, arms, inp;
const GATEWAY_SEAL = 'act1-gateway-seal';
const watchCueSeen = new Set();
const world = new Clock(60, 250);      // the server's time, as this phone shows it. Never more than a quarter second late: a blow must still look like it lands when it lands
let net = null, playing = false, paused = false, now = 0, snaps = [], latest = null, roster = new Map(), sendT = 0, use = null, useT = 0;


/* ================= network in ================= */
function onNet(m) {
  if (m.t === 'hi') {
    if (m.build && m.build !== __BUILD__ && !(session.get('built')?.b === m.build && Date.now() - session.get('built').at < 60000)) { session.set('built', { b: m.build, at: Date.now() }); comeBack(true); return; }      // the game was updated while we played: fetch the new one and rejoin
    const back = m.same && latest; me.id = m.id; same = !!m.same; snaps = []; latest = null; world.reset(); unlost(); if (!menu.diving()) view.clear(); if (!back) spawnMe();      // a dropped signal does not send you back to the bunker
  }
  else if (m.t === 'who') { roster = new Map(m.p.map(p => [p[0], p])); for (const id of [...view.ninjas.keys()]) if (id > 0 && !roster.has(id)) view.dropNinja(id); for (const p of m.p) if (p[0] !== me.id && !view.ninjas.has(p[0])) { view.ninja(...p); feed([[p[1], css(NINJA[p[2]])], [' joined']]); } hud.clearBoard(); }
  else if (m.t === 's') onSnap(m);
  else if (m.t === 'lost') { if (!latest && (!navigator.onLine || (offline() && m.tries > 1))) { leave(); alone(true); return; } lost(m.tries > 4 ? 'Still trying. Check your Wi-Fi.' : 'Reconnecting', m.tries > 1 || !navigator.onLine); if (!latest && m.tries >= 3) { leave(); say('Could not reach the game server. You can still play solo.'); } }
  else if (m.t === 'full') { leave(); say(`That room is full (${m.max} ninjas).`); }
  else if (m.t === 'bye') { leave(); say('You left the match, or opened it somewhere else.'); }
}
let wave = -1, told = false, run = 0, late = false, same = false;      // run: which match this is. late: came in while the last one still showed its result
// Empty pockets, full pistol. The start of every match, the second one in the same room too.
function outfit() {
  Object.assign(gun, { slots: [GUN.pistol], up: {}, at: 0, want: -1, ammo: {}, next: 0, reload: 0, swap: 0, ads: 0, run: 0, bloom: 0, blade: 0, spin: 0, queued: false, knife: false }); Object.assign(rec, { p: 0, y: 0, gp: 0, gy: 0 }); fx.shake = 0;
  Object.assign(me, { pts: 500, perks: 0, death: 0, turret: false, down: 0, fall: 0, open: 0, mask: 0, slow: 0, run: 0, eyeOff: 0, land: 0, sway: 0, pace: 1 }); told = false;
}
function report(a) {
  told=true;
  const best=hud.best(a);
  if (__ZENITH__) {
    const r=debrief(latest.watch,a,best);
    $('over').querySelector('.school').textContent=r.title;
    $('grades').style.display='none';
    text('overWave',r.outcome); text('overBest',r.record); text('remark',[r.quest,r.next].filter(Boolean).join(' · '));
    return;
  }
  text('overWave', `You survived ${a} round${a === 1 ? '' : 's'}`);
  text('overBest','Best on this device: Round '+best);
  const p=latest.pm.get(me.id);
  menu.report(a,p?[p[8],p[9],p[19]]:[0,0,0]);
}
function onSnap(m) {
  const previousRelay=latest?.g===m.g ? latest.watch?.relay||0 : undefined;
  const priorWatchStage = latest?.g === m.g ? latest.watch?.stage : undefined;
  if (!net) return; const t0 = performance.now(); if (!net.solo) world.feed(m.T, t0);
  if (run && m.g !== run) { if (__ZENITH__) { clearWatchClips(); watchCueSeen.clear(); } outfit(); spawnMe(); wave = -1; view.marks.m.count = 0; } run = m.g; if (!latest && !same && m.ph === 'over') { late = told = true; banner('Next match', 'Starts in a moment'); } else if (m.ph !== 'over') late = false;      // a new match: back in the bunker, whose gate has just shut, with a full pistol
  latest = m; m.pm = new Map(m.p.map(p => [p[0], p])); m.em = new Map(m.e.map(e => [e[0], e])); snaps.push(m); if (snaps.length > 16) snaps.shift();
  if (!net.solo) for (const p of m.p) { const n = p[0] !== me.id && view.ninjas.get(p[0]); if (!n) continue; const t = m.T - p[20], c = n.clock ||= new Clock(); if (c.last !== null && t < c.last - 1500) { c.reset(); n.path = null; } if (c.feed(t, t0)) { (n.path ||= []).push({ t, p }); if (n.path.length > 24) n.path.shift(); } }
  if (__ZENITH__) {
    me.watch = m.watch;
    const relay=m.watch?.relay;
    if(relay && previousRelay!==undefined && relay>previousRelay){
      const [title,line]=[null,
        ["1411 · Last entry","We led the dragon away from the children. Reverse the east intake."],
        ["Intake reversed","They made it to the library. Send the all-clear from the west relay."],
        ["Channel open","Stay near the west transmitter for 18 seconds."],
        ["Library · Received","All twelve accounted for. Double points for 30 seconds."]][relay];
      banner(title,line,"",5); snd.play("clear");
    }
    if (net.solo && m.watch?.seal && !store.get(GATEWAY_SEAL, false)) store.set(GATEWAY_SEAL, true);
  }
  me.open = m.m[0]; me.mask = solids(m.m[0], m.m[2]); me.boards = m.m[1]; if (RIDES.length) heard(m.m[10]); view.sync(m); me.turret = m.m[7] === me.id;
  const p = m.pm.get(me.id);
  if (p) {
    if (p[8] !== me.pts) { hud.money(p[8] - me.pts); me.pts = p[8]; }
    me.hp = p[7]; me.maxHp = p[17] & 1 ? 230 : 100; me.death = p[13]; me.perks = p[17]; me.lives = p[15]; me.rev = p[12]; if (p[11] > 0 && !me.down) { inp.held.aim = false; gun.reload = 0; } me.down = p[11];
    const own = p[18].map(v => v >> 1), sameSet = own.length === gun.slots.length && own.every((g, i) => g === gun.slots[i]); for (const v of p[18]) gun.up[v >> 1] = v & 1; if (!sameSet) { gun.slots = own; gun.at = Math.min(gun.at, own.length - 1); }
  }
  for (const e of m.e) { let q = view.enemies.get(e[0]); if (!q) q = view.enemy(e[0], e[1], e[2], e[3], e[4], e[5]); if (e[6] < q.hp) q.shown = 3; q.hp = e[6]; q.st = e[7]; q.el = e[8]; }
  for (const v of m.ev) try { event(v); } catch (e) { oops(e); }
  if (__ZENITH__ && m.watch && priorWatchStage !== m.watch.stage) {
    // A snapshot can arrive without the event on a late join or reconnect.
    const w = m.watch, id = watchClipForStage(w.stage);
    if (id) receiveWatchClip(id, w.elapsed, 'stage:' + w.stage);
    if (w.stage === 2 && w.radioSeq) {
      const recent = w.elapsed - w.radioAt < 3;
      receiveWatchClip(watchRadioClip(recent && w.radioSeq === 1), recent ? w.radioAt : w.elapsed, 'radio:' + w.radioSeq);
    }
  }
  for (const q of [...view.enemies.values()]) if (q.id > 0 && !m.em.has(q.id)) view.gone(q);
  if (m.w !== wave) { wave = m.w; hud.round(m.w); } if (p && inp.touch && !menu.diving() && !$('chalk').classList.contains('on')) offerPreset(me.hp < me.maxHp);
  tog('downed', 'on', me.down > 0 && m.ph !== 'over'); if (me.down) { text('downText', net.solo || m.p.length < 2 ? `Back up in ${Math.ceil(me.down)}. Self revives left: ${Math.max(0, me.lives)}` : me.rev > 0 ? 'Getting revived' : `A teammate can revive you. Respawn in ${Math.ceil(me.down)}`); sty('revfill', 'transform', `scaleX(${me.rev})`); }
  const over = m.ph === 'over' && !late; tog('over', 'on', over); if (over && !told) report(m.w); if (over) {
    const ready=m.stats?.[me.id]?.[1], active=m.p.filter(p=>!p[14]), total=active.filter(p=>m.stats?.[p[0]]?.[1]).length;
    $('again').disabled=!!ready&&!net.solo;
    text('again',net.solo?'Play again':ready?'Ready ✓':'Ready');
    text('overTimer',net.solo?'':m.tm>0?'New match in '+Math.ceil(m.tm):total+' / '+active.length+' ready');
  }
  let hurt = null; if (!me.down && m.ph !== 'over') for (const q of m.p) if (q[0] !== me.id && q[11] > 0 && Math.hypot(q[1] - me.x, q[3] - me.z) < 2.4) hurt = q; tog('reviving', 'on', !!hurt); if (hurt) { text('revName', 'Reviving ' + (roster.get(hurt[0])?.[1] || 'ninja')); sty('revbar', 'transform', `scaleX(${hurt[12]})`); }
  snd.setWeak(p && !me.down && m.ph !== 'over' ? clamp(1 - me.hp / me.maxHp / 0.4, 0, 1) : 0); snd.setHeat(m.ph === 'fight' ? (view.enemies.size > 9 ? 1 : view.enemies.size > 3 ? 0.7 : 0.4) : 0.15);
}
const far = (x, y, z) => { const dx = x - me.x, dz = z - me.z, l = Math.hypot(dx, dz); snd.from(l < 0.5 ? 0 : (dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw)) / l * 0.75); return Math.hypot(dx, y - me.y, dz); }, jolt = (d, r, k = 0.8) => { fx.shake = Math.max(fx.shake, clamp(k * (1.1 - d / r), 0, k)); };
function event(v) {
  const [t, a, b, c, d, e, f, g, h, k] = v, nm = id => roster.get(id)?.[1] || 'Ninja', col = id => css(NINJA[roster.get(id)?.[2] || 0]), mine = a === me.id;
  if (__ZENITH__ && t === 'watch') {
    signal(a, banner);
    const id=watchClipForStage(a);
    if(id) receiveWatchClip(id,b,`stage:${a}`);
  }
  else if (__ZENITH__ && t === 'radio' && me.watch) {
    if (b) feed([[nm(a), col(a)], [' tuned the radio in 1411']]);
    receiveWatchClip(watchRadioClip(!!b), c, `radio:${d}`);
  }
  else if (__ZENITH__ && t === 'watchEcho') {
    feed([[nm(a), col(a)], [b ? ' restored the watchman’s recording' : ' found part of a recording']]);
    if (b) receiveWatchClip('song', c, 'echo:complete');
    else if (mine) snd.play('click');
  }
  else if (__ZENITH__ && t === 'precision' && mine) {
    if(opt.showStreak) feed([['Precision streak', '#f1c27a'], [`  +${b}`]]);
    snd.play('clear');
  }
  else if (__ZENITH__ && t === 'forgeShock') {
    view.forgeShock(b, c, d, e);
    const distance = far(b, c, d);
    snd.play('boom', distance, .55);
    jolt(distance, 7, .27);
    if (mine && f) feed([['Forge shock', '#8fe3ff'], [`  ${f} knocked down`]]);
  }
  else if (__ZENITH__ && t === 'vent') signal(12, () => {});
  else if (__ZENITH__ && t === 'landing' && mine) {
    Object.assign(me, { x:b, y:c, z:d, vx:0, vy:0, vz:0, good:[b,c,d], yaw:c===-4?Math.PI:0 });
    view.snap=true; snd.play('clack');
  }
  else if (t === 'K') { if (c === me.id) tips.did$('kill'); const n = KINDS[b]; view.kill(a, d, k); if (b >= FIRST_DRAGON) feed([[nm(c), col(c)], [d ? ' headshot ' : ' slayed '], [NICE[n], '#f1c27a']]); if (c === me.id) hud.pop('hit', d ? 'dead head' : 'dead'), snd.play('kill'); if (b >= FIRST_DRAGON) snd.play('roar', far(e, f, g)); else voice(n, 'die', far(e, f, g)); if (isHuge(n)) banner(NICE[n] === NICE.frost ? 'Elder Ice Dragon down' : 'Mega Dragon slain', nm(c) + ' got the last hit', 'gold'); }
  else if (t === 'P') { view.shot(a, b, c, d, e, f, g, h); if (b === 3) toss(far(c, d, e)); else snd.play('whoosh', far(c, d, e)); }
  else if (t === 'X') { view.shots.delete(a); view.boom(b, c, d, e); const q = far(c, d, e); if (b === 3) shatter(q); if (b === 0 || b === 2) { snd.play('boom', q); jolt(q, 14); } }
  else if (t === 'E') { view.explode(a, b, c); const q = far(a, b, c); snd.play('boom', q); jolt(q, 12, 0.6); }
  else if (t === 'L') { view.arc(a, b, c, d, e, f, 0.8); snd.play('zap', far(a, b, c)); }
  else if (t === 'GL') { if (!mine) { view.wonders.gust(b, c, d, e, f); jolt(far(b, c, d), 12, 0.6); } }
  else if (t === 'IR') view.wonders.iron(a, b, [c, d, e], [f, g, h], v[9], v[10], v[11], v[12]);
  else if (t === 'IX') { view.wonders.crush(a, b, c, d); const q = far(b, c, d); cue('lodeCrush', q) || snd.play('boom', q, 0.62); jolt(q, 16, 0.7); }
  else if (t === 'Z') { view.zone(a, b, c, d, e); if (far(a, b, c) < 8) snd.play('warn'); }
  else if (t === 'B') { view.bolt(a, b, c); const q = far(a, b, c); snd.play('thunder', q); jolt(q, 18); }
  else if (t === 'R') { view.slam(a, b, c, d); const q = far(a, b, c); snd.play('boom', q * 0.6); jolt(q, 26, 1); }
  else if (t === 'D') { if (mine) { hud.hurtFrom(c, d); view.hit = 1; snd.play('hurt'); fx.shake = Math.max(fx.shake, 0.45); rec.gy += (Math.random() - 0.5) * 0.05; if (e === 'ice') me.slow = 1.5; } }
  else if (t === 'N') { if (mine) snd.play('down'); else feed([[nm(a), col(a)], [' is down, go help']]); }
  else if (t === 'U') { if (mine) { snd.play('up'); if (b && me.y < (__SCHOOL__ ? LOWEST + 1 : -5)) spawnMe(); } }
  else if (t === 'V') { feed([[nm(a), col(a)], [' revived '], [nm(b), col(b)]]); }
  else if (t === 'W') { snd.play(b === 1 || b === 3 ? 'boss' : 'gong'); hud.best(a); if (b === 2) banner('Robot swarm', 'Small, fast and everywhere. Keep moving.', 'red'); else if (b === 3) banner('Elder Ice Dragon', __ZENITH__ ? 'It has come in off the lake' : __SCHOOL__ ? 'It is waiting in the yard' : 'Watch the ground', 'power'); else if (b) banner('Mega Dragon', 'Every element. Aim for the head.', 'red'); else if (a === 1) banner(...(__ZENITH__ ? ['Hold the tower', 'Rebuild windows, earn points, open the doors'] : __SCHOOL__ ? ['Hold the school', 'Rebuild windows, earn points, open the doors'] : ['Hold the bunker', 'Rebuild windows, earn points, open the gates'])); }
  else if (t === 'C') snd.play('clear');
  else if (t === '10') { banner('Round 10', __ZENITH__ ? 'Death Machine for everyone. The turret on Superior Street is live.' : __SCHOOL__ ? 'The great doors are down. Death Machine for everyone.' : 'Death Machine for everyone. The tower turret is live.', 'red'); sting('death'); }
  else if (t === 'O') { report(a); snd.play('over'); }
  else if (t === 'G') { const p = POWER[b]; view.power.take(b, a, mine, $('cash')); if(!__ZENITH__) powerPop(b); sting(p.id, mine ? 0 : 9); if(__ZENITH__ && p.id!=='death') feed([[p.name,'#f1c27a']]); else banner(p.name, p.id === 'death' ? mine ? 'Hold fire, it never runs out' : nm(a) + ' has the minigun' : '', 'power'); if (p.id === 'ammo') for (const s of gun.slots) fill(s); if (p.id === 'death' && mine) gun.spin = 0; }
  else if (t === 'FS') { view.frost.spike(a, b, c); const q = far(a, b, c); snd.play('crack', q, 0.7); jolt(q, 9, 0.5); }
  else if (t === 'A') { if (b >= FIRST_DRAGON) snd.play('roar', far(c, d, e) * (isHuge(KINDS[b]) ? 0.4 : 1)); else voice(KINDS[b], 'wind', far(c, d, e)); }
  else if (t === 'Q') { if (view.enemies.has(a)) feed([['Attack interrupted', '#8fe3ff']]); }
  else if (t === 'Y') { if (mine) { const own = latest.pm.get(me.id)[18].map(q => q >> 1); gotGun(b, own, 0); snd.play('buy'); } }
  else if (t === 'M') { if (mine) { fill(b); snd.play('buy'); } }
  else if (t === 'F') { view.power.reward(FORGE_AT, 0, [0.35, 0.75, 1]); if (mine) { gun.up[b] = 1; fill(b); banner(GUNS[b].forged, __ZENITH__ && !GUNS[b].cone && !GUNS[b].pull ? '3 headshot kills trigger Forge Shock' : forgeNote(b), 'power'); } snd.play('power', mine ? 0 : 20); }
  else if (t === 'S') { const o = SHRINES.find(q => q.perk === b); if (o) view.power.reward(o, 1, PERKS[b].color); if (mine) banner(PERKS[b].name, PERKS[b].note, 'gold'); snd.play('perk', mine ? 0 : 16); }
  else if (t === 'O!' && a > 90) { snd.play('door'); snd.play('boom', 14); fx.shake = Math.max(fx.shake, 0.8); DOORS.forEach((d, i) => { if (d.late) view.puffDoor(i); }); feed([['The yard is open', '#8fe3ff']]); }
  else if (__ZENITH__ && t === 'O!' && DOORS[a].sw) { snd.play('power'); banner('Power on', 'The elevator runs to the fourteenth floor', 'power'); feed([[nm(b), col(b)], [' turned on the power']]); }
  else if (__ZENITH__ && t === 'r') { snd.play(c === -1 ? 'perk' : 'door', far(RIDES[a].x, RIDES[a].from[b], RIDES[a].z)); }
  else if (t === 'O!') { snd.play('door'); view.puffDoor(a); feed([[nm(b), col(b)], [' opened ' + DOORS[a].name]]); }
  else if (t === 'W-') { const w = WINDOWS[a]; snd.play('crack', far(w.x, 1, w.z)); view.board(a, b, false); }
  else if (t === 'W+') { if (c === me.id) tips.did$('board'); const w = WINDOWS[a]; snd.play('hammer', far(w.x, 1, w.z)); view.board(a, b, true); }
  else if (t === 'T') { snd.chest(a, far(view.boxAt.x, view.boxAt.f || 0, view.boxAt.z), !!GUNS[c]?.wonder, b > 0); if (a === 3) feed([['The box is taken away. Points refunded.', '#f1c27a']]); if (a === 2) view.power.reward(view.boxAt, 0.5, [0.45, 0.75, 1]); }
  else if (t === '?' && b === 'iron') { if (mine) { const q = gun.ammo[GUN.lodestone]; if (q) q.mag++; snd.play('dry'); } }      // no room for another lump: the round goes back in
  else if (t === '?') { if (mine) { snd.play('dry'); hud.pop('use', 'on poor shake'); } }
}
function spawnMe() { if (__WIRE__) cutLine(); me.good = null; me.lostT = 0; const i = Math.max(0, [...roster.keys()].indexOf(me.id)); Object.assign(me, { x: SPAWN.x + (i % 4 - 1.5) * 1.6, z: SPAWN.z + 1 + (i >> 2) * 1.5, y: SPAWN.y || 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, run: 0 }); gun.reload = 0; }

/* ================= interpolation ================= */
const time = q => q.T;
function lerpWorld(dt) {
  if (!snaps.length) return; const at = performance.now(), T = net.solo ? (net.clock || 0) - 50 + net.acc * 1000 : world.tick(at, dt * 1000), [s0, s1, u] = between(snaps, T, time), v = Math.min(u, 1), ms = s1.T - s0.T;
  for (const e of view.enemies.values()) {
    const b = s1.em.get(e.id) || latest.em.get(e.id); if (!b) continue; let a = s0.em.get(e.id) || b; if (a !== b && leapt(b[2] - a[2], b[3] - a[3], b[4] - a[4], ms)) a = b; e.yaw = a[5] + angDiff(a[5], b[5]) * v;
    settle(e, lerp(a[2], b[2], u), lerp(a[3], b[3], v), lerp(a[4], b[4], u), u > 1, dt);
  }
  const tp = latest.m[7];
  for (const n of view.ninjas.values()) {
    // A friend is shown on the clock of their own phone: when they were there, not when the server happened to look
    const now = latest.pm.get(n.id); if (!now) continue; let a = now, b = now, w = 1, span=0; if (n.path?.length) { const [q0, q1, k] = between(n.path, n.clock.tick(at, dt * 1000)); a = q0.p; b = q1.p; w = k; span=q1.t-q0.t; if (a !== b && leapt(b[1] - a[1], b[2] - a[2], b[3] - a[3], q1.t - q0.t)) a = b; }
    const c = Math.min(w, 1); n.yaw = a[4] + angDiff(a[4], b[4]) * c; n.pitch = lerp(a[5], b[5], c); settle(n, lerp(a[1], b[1], w), __ZENITH__ ? jumpY(a,b,w,span) : lerp(a[2], b[2], c), lerp(a[3], b[3], w), w > 1, dt);
    n.fl = b[6]; if (RIDES.length && n.fl & 64) n.y = deckOf(n) ?? n.y; n.down = now[11] > 0; n.g.visible = !now[14]; n.gunId = b[16]; n.forged=!!b[18]?.some(g=>(g>>1)===n.gunId&&(g&1)); n.wire = b[21]; n.turret = tp === n.id;
    if (n.shots === null || b[10] < n.shots) n.shots = b[10]; if (b[10] > n.shots) { n.shots = b[10]; n.fired = 1; dirFrom(n.pitch, n.yaw); const F = dirFrom(n.pitch, n.yaw), x = n.x + F.x, y = n.y + 1.38 + F.y, z = n.z + F.z, q = raycast(x, y, z, F.x, F.y, F.z, 90, me.mask); const D = [x + F.x * q, y + F.y * q, z + F.z * q]; const w = GUNS[n.gunId]; if (w.chain) view.arc(x, y, z, ...D, 1); else if (!w.cone && !w.pull) view.tracer(x, y, z, ...D, 0); if (!w.cone) view.glow(x, y, z); snd.shot(GUNS[n.gunId].id, far(x, y, z) + 7); }
  }
}

/* ================= frame ================= */
let last = 0, bad = 0, savedT = 0;
const oops = e => { if (bad < 5) console.error(e); };
// One failed frame is skipped, not fatal. If they keep failing, start the page afresh and rejoin.
let work = 0;      // what the code takes of a frame, for ?fps
function frame(ts) { requestAnimationFrame(frame); const t0 = performance.now(); try { draw(ts); work += (performance.now() - t0 - work) * 0.05; bad = Math.max(0, bad - 0.1); } catch (e) { oops(e); if (++bad > 90) { bad = -1e9; retryGraphics('frames'); } } }
let idle = 0, hooks = null;
const meter = /[?&]fps\b/.test(location.search) && document.body.appendChild(Object.assign(document.createElement('div'), { style: 'position:fixed;left:8px;bottom:4px;max-width:45vw;z-index:99;font:600 12px monospace;color:#fff;text-shadow:0 1px 2px #000;pointer-events:none' }));      // ?fps in the address shows speed, sharpness and how much of the picture's finish is on
function draw(ts) {
  if (paused && (idle = (idle + 1) % 4)) return;      // behind the pause sheet a quarter of the frames will do, and the phone cools down
  const raw = Math.min(0.25, (ts - last) / 1000); last = ts; if (raw <= 0) return; const still = paused && !!net?.solo, dt = still ? 0 : Math.min(raw, 0.05);      // a solo pause stops everything, reloads and falls too
  now += dt; if (!paused) view.adapt(raw); if (meter) meter.textContent = `${Math.round(1000 / view.ms)} fps  ${view.res.toFixed(2)}x  ${view.rich ? 'ultra' : view.low ? 'smoothest' : 'high'}${view.plush ? '' : ' thinned'}  code ${work.toFixed(0)} ms  start ${view.timed ? view.timed.toFixed(0) + ' ms' : 'known'}  ${screen.width}x${screen.height} ${view.guess === 'rich' ? 'strong' : 'unsure'}${net && !net.solo ? `  ping ${Math.round(net.ping)} ms  shown ${Math.round(world.delay)} ms late` : ''}`; const cam = view.cam;
  if (menu.busy()) return; if (!playing) { snd.prep(); const d = menu.scene(dt, now); if (d) { view.spare(now); view.frame(d, now, null); } return; }
  if (!net) return; net.frame(raw, paused); if (!playing || !net) return; if ((savedT -= raw) < 0) { savedT = 10; note(); view.remember(); if (now > 60) session.set('lost', 0); } const busy = paused || $('over').classList.contains('on'), h = held();
  inp.poll(raw); const zoom = lerp(1, h.def.scope ? 0.27 : 0.62, gun.ads), sens = 0.0054 * opt.sens * zoom * (aim.slow || 1); look.dx = busy ? 0 : inp.look.x * sens; look.dy = busy ? 0 : inp.look.y * sens * (opt.invert ? -1 : 1); inp.look.x = inp.look.y = 0;
  me.yaw -= look.dx; me.pitch = clamp(me.pitch - look.dy, -1.45, 1.45); if (inp.take('menu')) openMenu(!paused);
  lerpWorld(dt); assist(dt, Math.hypot(look.dx, look.dy), inp, view);
  for (let left = dt; left > 0.0005; left -= 1 / 60) movePlayer(Math.min(left, 1 / 60), inp, view); if (still) snd.spin(0); else { weapons(dt, inp, view, net, on); interact(dt); }
  fx.shake *= Math.exp(-6 * dt); const q = fx.shake * fx.shake * 0.05, wide = view.w >= view.h, z = gun.ads * gun.ads * (3 - 2 * gun.ads), sway = me.sway * (1 - gun.ads * 0.85), run = me.pace;
  const base = wide ? clamp(2 * Math.atan(Math.tan(0.72) / cam.aspect) * 57.3, 45, 62) : 72, fov = base * lerp(1, h.def.zoom, z) * (1 + (arms.run || 0) * 0.06); cam.fov = lerp(cam.fov, fov, 1 - Math.exp(-24 * dt)); cam.updateProjectionMatrix();
  me.fall = lerp(me.fall, me.down ? 1 : 0, 1 - Math.exp(-5 * dt)); const breathe = h.def.scope && gun.ads > 0.8 ? 0.0011 : 0.0004, slash = gun.blade > 0 ? Math.sin(clamp((0.65 - gun.blade) / 0.4, 0, 1) * 3.14) : 0;
  cam.position.set(me.x + Math.cos(me.yaw) * Math.sin(me.bob) * 0.022 * sway * run, me.y + EYE + me.eyeOff - me.land * 0.16 - me.fall * 1.15 - Math.abs(Math.cos(me.bob)) * 0.045 * sway * run, me.z - Math.sin(me.yaw) * Math.sin(me.bob) * 0.022 * sway * run);
  cam.rotation.set(me.pitch + rec.p + (Math.random() - 0.5) * q + Math.sin(now * 1.3) * breathe - me.land * 0.05 + Math.cos(me.bob * 2) * 0.0028 * sway * run, me.yaw + rec.y + (Math.random() - 0.5) * q + Math.sin(now * 0.8) * breathe + slash * 0.05, me.fall * 0.5 + (Math.random() - 0.5) * q - me.lean * 0.016 + Math.sin(me.bob) * 0.0045 * sway * run - slash * 0.05); cam.updateMatrixWorld();
  const dive = menu.diveCam(cam, dt); view.turretAim(me.turret ? me.yaw : null, me.pitch, gun.spin); if (dive === 'bare') arms.shown = null; else arms.frame(dt, now, view); if (hooks) { hooks.frame(dt, arms.wrist); if ((line.scan = (line.scan || 0) - dt) < 0) { line.scan = 0.12; line.can = !line.out && !me.down && !!anchor(dirFrom(me.pitch + rec.p, me.yaw + rec.y)); } } view.frame(dt, now, dive === 'bare' ? null : arms); murmur(now, view.enemies, me, far); hud.frame(dt, view, aim, inp, latest, roster); tips.frame(dt, latest, look, inp.touch, busy);
  if ((sendT -= dt) <= 0) { sendT = Math.max(0, sendT + TICK); const f = (gun.ads > 0.5 ? 1 : 0) | (me.sprint ? 2 : 0) | (gun.reload > 0 ? 8 : 0) | (me.air ? 16 : 0) | (gun.blade > 0.2 ? 32 : 0) | (rides.on >= 0 ? 64 : 0), r = v => Math.round(v * 100) / 100; net.send(['s', r(me.x), r(me.y), r(me.z), r(me.yaw), r(me.pitch + rec.p), f, gun.shots, h.g, Math.round(performance.now()), latest?.T || 0, ...(__WIRE__ && line.out && !line.miss ? line.p.map(r) : [])]); }
}
const on = { mark(kind) { hud.pop('hit', kind); snd.play(kind === 'head' ? 'head' : 'hit'); } };
let useScan = 0;
function interact(dt) {
  if ((useScan -= dt) <= 0) { useScan = 0.08; use = hud.usable(view, latest, latest?.p.length === 1); hud.prompt(use); } useT -= dt; const tap = inp.take('use');
  if (use?.msg && (tap || (use.hold && inp.held.use)) && useT <= 0) { useT = use.hold ? 0.5 : 0.35; net.send(use.msg); arms.reach = 1; } if (me.turret && inp.take('jump')) net.send(['u', 'turret']);
}
/* ================= session ================= */
const pending = [], { say } = menu;
// Coming back: what we were playing is noted every few seconds, so a crash, a reload or a lost graphics context costs seconds, not the match.
const NOTE = __ZENITH__ ? 'nvd.z.' : __SCHOOL__ ? 'nvd.f.' : 'nvd.', session = { get(k) { try { return JSON.parse(sessionStorage.getItem(NOTE + k)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(NOTE + k, JSON.stringify(v)); } catch {} } };
let gone = false;      // a reload is on its way or the page is closing: nothing may overwrite the note it reads
const note = auto => gone || session.set('back', playing ? { solo: !!net?.solo, room: menu.room(), at: Date.now(), auto: !!auto, n: auto ? (session.get('back')?.n || 0) + 1 : now > 60 ? 0 : session.get('back')?.n || 0 } : null);
const comeBack = fresh => { if (gone) return; note(true); gone = true; const u = new URL(location.href); if (fresh === true) u.searchParams.set('new', 1); setTimeout(() => fresh === true ? location.replace(u) : location.reload(), 300); };
const saveGame = s => { store.set(SAVE, s); menu.offer(); };
const failureKey = (__ZENITH__ ? 'z.' : __SCHOOL__ ? 'f.' : '') + 'graphicsFailure';
const previous = session.get('back'), bye = session.get('bye');
const recovery = recoveryReason({ failure: store.get(failureKey) || session.get('failure'), boot: session.get('boot'), back: previous, bye });
function graphicsFailure(reason) {
  const failure = { reason, at: Date.now() };
  store.set(failureKey, failure);
  session.set('failure', failure);
}
function retryGraphics(reason) {
  if (gone) return;
  graphicsFailure(reason);
  const failures = (session.get('lost') || 0) + 1;
  session.set('lost', failures);
  if (failures <= 4) return comeBack();
  session.set('lost', 0);
  if (playing) leave();
  if (window.__game) menu.hide();
  gone = true;
  body.classList.remove('ready', 'show3d', 'logo2');
  window.bootStop('Graphics could not recover. Close other tabs and apps, then try again.');
}
if (previous && !previous.auto && !bye) session.set('back', { ...previous, auto: true, n: (previous.n || 0) + 1 });
session.set('bye', 0);
const left = () => { const b = session.get('back'); return b && Date.now() - b.at < 240000 ? b : null; }, crashed = b => !!b && b.auto && b.n <= 3;
function resume(b) { if (!b.solo) menu.setRoom(b.room); start(b.solo, b.solo, true); }
const lost = (t, way) => { text('lostText', t); $('lost').classList.add('on'); $('alone').hidden = !way; const w = store.get(SAVE)?.game?.wave; $('alone').textContent = w > 0 ? 'Continue solo, round ' + (w + 1) : 'Play solo'; }, unlost = () => { clearTimeout(slowT); $('lost').classList.remove('on'); };
// No server: carry on alone, from the saved solo match if there is one so it is never overwritten, and say so when the others can be reached again.
let slowT = 0;
function alone(quiet) { start(true, store.get(SAVE)?.game?.wave > 0, quiet); feed([['No internet. Playing solo.', '#f1c27a']]); const mine = net, room = menu.room() || 'DOJO', t = setInterval(async () => { if (net !== mine) clearInterval(t); else if (navigator.onLine && await peek(room) && net === mine) { clearInterval(t); banner('Internet is back', 'Leave the match to play with friends', 'gold'); } }, 10000); }
function receiveWatchClip(id, at, key) {
  if(key && !acceptWatchCue(watchCueSeen,key)) return;
  const next=nextWatchClip(id); if(next) prepareWatchClip(next);
  const lag = net.solo || world.off === null ? 0 : Math.max(0, performance.now() + world.off - latest.T) / 1000;
  playWatchClip(id, { age: Math.max(0, me.watch.elapsed - (at ?? me.watch.elapsed)) + lag, caption: (title,line,duration)=>banner(title,line,'',duration) });
}

function start(solo, cont, quiet) {
  if (playing) return; snd.unlock(); menu.hide(); say(''); const color = menu.pickedColor(); const name = myName() || 'Ninja ' + (10 + Math.random() * 89 | 0);
  watchCueSeen.clear(); if (__ZENITH__) prepareWatchClip('tag');
  me.color = color; arms.setColor(color); outfit(); gun.shots = arms.shots = 0; wave = -1; hud.clearBoard(); snaps = []; latest = null; world.reset(); run = 0; late = same = false; tips.reset();
  playing = true; paused = false; view.gov.rest(4); inp.reset(); inp.pressed = {}; body.classList.add('playing'); body.classList.toggle('touch', inp.touch); const dived = !quiet && menu.go(); if (!dived) menu.strike(); inp.enabled = !dived; const room = menu.room() || 'DOJO'; $('invite').hidden = !!solo;
  if (!solo) { const u = new URL(location.href); if (room === 'DOJO') u.searchParams.delete('room'); else u.searchParams.set('room', room); history.replaceState(null, '', u); }
  if (solo) { net = null; net = new Solo({ name, color, easy: opt.easy, ice: iceRoom(room), save: cont ? store.get(SAVE) : null, gatewaySeal: __ZENITH__ && store.get(GATEWAY_SEAL, false) }, m => { if (!net?.solo) pending.push(m); else onNet(m); }, saveGame); pending.splice(0).forEach(onNet); } else net = new Online({ room, name, color, key: playerKey(), easy: opt.easy, back: quiet }, onNet), slowT = setTimeout(() => { if (net && !net.solo && !latest) lost('Connecting', true); }, 3500);
  note(); savedT = 1; if (!dived && !quiet) menu.ring();
  if (inp.touch && !SOLO_ONLY) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {}); awake(); hintTurn();
}
const awake = () => { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} };
function leave() { if (__ZENITH__) clearWatchClips(); unlost(); net?.close(); net = null; playing = false; snaps = []; latest = null; hud.tidy(); session.set('back', null); menu.offer(); tog('tip', 'on', false); paused = false; inp.enabled = false; inp.reset(); snd.setHeat(0); snd.setWeak(0); snd.spin(0); view.clear(); view.sync(null); for (const id of ['over', 'downed', 'reviving', 'boss', 'use', 'scope']) tog(id, 'on', false); body.classList.remove('playing', 'paused'); withdraw(); document.exitPointerLock?.(); menu.show(); }
function openMenu(v) { paused = v; body.classList.toggle('paused', v); inp.enabled = !v; inp.reset(); if (v) document.exitPointerLock?.(); }
let upright = false; const hintTurn = () => $('turn').classList.toggle('on', playing && inp.touch && innerHeight > innerWidth && !upright && !G.tab && !menu.diving());
function wire() {
  PERKS.forEach((p, i) => { const s = $('perk' + i); s.style.setProperty('--c', css(p.color)); s.title = p.name; });
  $('again').onclick = () => net?.send(['again']); $('quit').onclick = $('quit2').onclick = leave; $('alone').onclick = () => { leave(); alone(true); }; $('resume').onclick = () => openMenu(false); $('gear').addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); openMenu(true); }, { passive: false }); $('gear').onclick = () => openMenu(true);
  wirePads(); $('sound').checked = opt.sound; $('sound').onchange = () => { opt.sound = $('sound').checked; saveOpt(); snd.setSound(opt.sound); score.sound(opt.sound); }; snd.setSound(opt.sound);
  for (const id of ['easy', 'easy2']) $(id).onchange = () => { opt.easy = $('easy').checked = $('easy2').checked = $(id).checked; saveOpt(); net?.send(['easy', opt.easy ? 1 : 0]); if (net?.q) net.q.set('easy', opt.easy ? 1 : 0); }; $('easy').checked = $('easy2').checked = !!opt.easy;
  $('gfx').value = view.mode;
  if (recovery) {
    const msg = document.createElement('small');
    msg.id = 'gfxRecovery';
    const cause = { context: 'graphics reset', frames: 'frame errors', renderer: 'graphics startup failure', memory: 'memory pressure' };
    msg.textContent = 'Smoothest after ' + (cause[recovery] || 'an interruption') + '. Choose a setting to override.';
    $('gfx').parentElement.after(msg);
  }
  $('gfx').onchange = () => {
    store.set(failureKey, null); session.set('failure', null); $('gfxRecovery')?.remove();
    opt.gfx = $('gfx').value; saveOpt(); view.quality(opt.gfx);
  };
  $('upright').onclick = () => { upright = true; hintTurn(); }; const fit = () => { view.resize(); hintTurn(); }; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); visualViewport?.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', () => { session.set('bye', document.hidden ? 1 : 0); if (!document.hidden) { last = performance.now(); net?.wake(); if (playing) { snd.unlock(); awake(); } } else { inp.reset(); if (playing && net?.solo) openMenu(true); } });

}
async function boot() {
  const back = left(), again = crashed(back); menu.early(again);
  session.set('boot', Date.now());
  // Safari takes the graphics away when memory runs out. Start afresh, but do not go round in circles.
  $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); retryGraphics('context'); });
  addEventListener('pagehide', e => { session.set('bye', 1); session.set('boot', null); if (!e.persisted) { gone = true; view?.r.forceContextLoss(); } }); addEventListener('pageshow', () => session.set('bye', 0));      // hand the memory back at once, or a reload needs room for two games
  try { view = new View($('c'), !!recovery); } catch (e) { graphicsFailure('renderer'); window.bootStop?.('The 3D graphics could not start. This needs iOS 15 or newer (iPhone 6s and up). Closing other tabs can help.'); throw e; }
  try { await view.load(menu.progress, !!recovery); } catch (e) {
    session.set('boot', null);
    if (e instanceof RangeError || e.name === 'QuotaExceededError') graphicsFailure('memory');
    if (!gone) window.bootFail?.();
    throw e;
  }
  if (gone) return;
  if (__WIRE__) hooks = new WireView(view); arms = new Arms(view); arms.setColor(menu.pickedColor()); inp = new Input($('play'), () => snd.unlock()); view.wonders.onLand = o => { const q = far(...o.p); snd.play('hammer', q, 0.6); cue('lodePull', far(...o.p)); jolt(q, 7, 0.35); }; view.zoo.onHeap = e => pile(e, far(e.x, e.y, e.z)); if (!opt.tiers) { opt.tiers = 1; if (opt.gfx === 'high' && view.guess === 'rich') opt.gfx = 'ultra'; } view.quality(recovery ? 'low' : opt.gfx); wire();      // what used to be called Best looking is Ultra on a strong device
 
  menu.init({ view, on: { start, alone, landed() { inp.reset(); inp.pressed = {}; inp.enabled = playing && !paused; hintTurn(); }, round: () => latest ? latest.w + (latest.ph === 'wait' ? 1 : 0) : net?.game ? net.game.wave + 1 : 1 } });
  window.__game = { me, gun, rec, view, arms, inp, opt, aim, fx, menu, get net() { return net; }, get latest() { return latest; }, start, leave, TURRET_AT, ELEMENTS, pads: { G, hit, layout } }; await view.warm(); if (gone) return; session.set('boot', null); menu.loaded(again); view.fine(); window.bootDone?.(); requestAnimationFrame(t => { last = t - 16; frame(t); });
  if (again) resume(back); else if (back && !back.solo) say('Your match may still be going. Press Play to jump back in.');
}
boot();
