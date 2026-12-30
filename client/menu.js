// From the first tap to the first shot: title, loading scene, live 3D menu, the dive into the bunker, and the report card.
import * as THREE from 'three';
import * as snd from './audio.js';
import * as score from './score.js';
import * as reel from './film.js';
import { svg } from './letters.js';
import { offline, isSaved, peek, keep } from './offline.js';
import { geo, material } from './gfx.js';
import { me, opt, store, fx, SAVE } from './state.js';
import { $, css } from './hud.js';
import { NINJA, NINJA_NAME } from './palette.js';
import * as friends from './friends.js';
import { KINDS } from '../shared/sim.js';
import { clamp, lerp, angDiff } from '../shared/world.js';
const body = document.body, params = new URLSearchParams(location.search), SOLO = !!window.SOLO_ONLY, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const AUTO = navigator.webdriver && !params.has('show');      // scripted checks go straight to the menu and the match; ?show=1 gives them the whole ceremony
const roomOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// The intro film plays each time the game is opened, not again when the map changes. A tapped notification goes straight to the others.
const CALLED = params.has('bell'), seenNow = () => { try { return !!sessionStorage.getItem('nvd.film'); } catch { return true; } }, INTRO = !__ZENITH__ && !SOLO && !AUTO && !CALLED && !seenNow();
let view, on, ready = false, entered = false, inFilm = false, open = false, color = store.get('color', Math.random() * 8 | 0);
export const pickedColor = () => color, room = () => roomOf($('room').value), setRoom = r => { $('room').value = r; roomLabel(); }, busy = () => inFilm;
export const say = t => { $('msg').textContent = t; };

/* ================= before the game is here ================= */
const RULES = __ZENITH__ ? ['The dead come through the lobby windows. Keep them boarded.', 'Aim for the head. It pays 100 points, the body only 60.', 'Chalk on the wall means a gun. Bring points.', 'The switch in the boiler room starts the elevator.', 'The elevator is a way up. It is not a way out.', 'From the roof the swing stage goes down to Superior Street.', 'The lot has fallen into the old Bowery. You can drop in. Buy a way back.', 'Stay under a roof when the interceptors circle.', 'Never leave a friend on the floor. Stand close to revive them.', 'The forge burns in the Bowery, three floors under the street.'] : __SCHOOL__ ? ['The dead come through the windows. Keep them boarded.', 'Aim for the head. It pays 100 points, the body only 60.', 'Chalk on the wall means a gun. Bring points.', 'Every door opens another room, and another way in for them.', 'Upstairs is a way out as well as a trap. Know where you can drop.', 'The forge is under the yard. Both stairs lead to it.', 'Tap jump twice to jump again in the air.', 'Hold the wire on a beam or a wall and it pulls you there.', 'Never leave a friend on the floor. Stand close to revive them.', 'Nine rounds inside. In the tenth the great doors come down.'] : ['Rule 1. Never leave a window without boards.', 'Homework: aim for the head. It pays 100 points, the body only 60.', 'Art class: colors on the wall mean guns. Bring points.', 'Geography: open the gates. The best guns are far from the bunker.', 'Music class: when the blue light sings, spin the mystery box.', 'Sports: tap jump twice to jump again in the air.', 'Biology: dragons keep their weak spot where they keep their teeth.', 'Never leave a friend on the floor. Stand close to revive them.', 'Every fifth round the robots come out of the supply closet.', 'Round 10. Bring a friend. Bring two.', 'Detention lasts until you beat your best round.'];
let rule = Math.random() * RULES.length | 0, ruleT = 0, nailed = 0;
const nextRule = () => { const r = $('rule'); r.textContent = RULES[rule++ % RULES.length]; r.classList.remove('new'); void r.offsetWidth; r.classList.add('new'); };
export function progress(p) {
  const want = Math.floor(p * 8 + 0.01), win = document.querySelector('.win'); while (nailed < want) { const k = $('loading').querySelectorAll('.pk')[nailed++]; k.classList.add('in'); setTimeout(() => { win.classList.remove('hit'); void win.offsetWidth; win.classList.add('hit'); if (body.classList.contains('logo2')) score.ui('plank'); }, 250); }
}
// Runs as soon as this file does, long before the models and textures have arrived
export function early(resuming) {
  const first = () => { touched = performance.now(); snd.unlock(); if (open && !inFilm) score.start(); }; for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, first, { passive: true });
  fit(); addEventListener('resize', fit); visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', fit); setTimeout(nextRule, 2600); ruleT = setInterval(nextRule, 5200);
  if (resuming) { entered = true; body.classList.add('logo2'); return; }
  if (INTRO) reel.preloadFilm?.();
  $('enter').hidden = false; $('enter').onclick = enter;      // a real button over the whole screen: Safari only counts that as permission to make sound
}
async function enter() {
  if (entered) return; entered = true; snd.unlock(); score.ui('slash'); $('enter').hidden = true; body.classList.remove('gate');
  if (INTRO) await film(store.get('film') ? 0.4 : 2); body.classList.add('logo2'); if (ready) show(); else if (opt.sound) score.start();
}
async function film(skipAfter) {
  if (inFilm) return; inFilm = true; score.stop(0.3); const f = $('film'); f.hidden = false; let r = 'failed'; try { r = await reel.playFilm(f, { skipAfter }); } catch (e) { console.error(e); } if (r !== 'failed') { store.set('film', 1); try { sessionStorage.setItem('nvd.film', 1); } catch {} } f.hidden = true; f.textContent = ''; reel.dropFilm?.(); inFilm = false; if (open) score.start(); return r;
}
// Safari's bars and keyboard move the real edges about, so the layout is told where they are
function fit() { const s = document.documentElement.style, v = visualViewport; if (!body.classList.contains('typing')) s.setProperty('--vh', innerHeight / 100 + 'px'); s.setProperty('--vt', (v?.offsetTop || 0) + 'px'); }

/* ================= the menu itself ================= */
export function init(o) {
  ({ view, on } = o);
  NINJA.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', css(c)); b.setAttribute('aria-label', NINJA_NAME[i] + ' scarf'); b.onclick = () => { const same = i === color; color = i; store.set('color', i); paint(); score.ui('cloth'); if (!same) cheer(); }; $('colors').append(b); }); paint();
  const name = $('name'); $('room').value = roomOf(params.get('room') || window.ROOM); roomLabel(); signing(); note();
  $('form').onsubmit = e => { e.preventDefault(); if (!SOLO && !navigator.onLine) on.alone(); else on.start(SOLO); }; $('solo').onclick = () => on.start(true); $('cont').onclick = () => on.start(true, true); $('invite').onclick = $('invite0').onclick = invite;
  for (const q of document.querySelectorAll('.maplink')) q.onclick = e => { if (!navigator.onLine) { e.preventDefault(); say('The other maps need internet.'); return; } store.set('color', color); }; if (SOLO) { for (const q of document.querySelectorAll('.maplink')) q.hidden = true; $('solo').hidden = $('roomRow').hidden = $('invite0').hidden = true; } offer();
  for (const f of [name, $('room')]) { f.addEventListener('focus', () => { if (!matchMedia('(pointer:coarse)').matches) return; body.classList.add('typing'); body.classList.toggle('inroom', f.id === 'room'); }); f.addEventListener('blur', () => setTimeout(() => { if (document.activeElement === f) return; body.classList.remove('typing', 'inroom'); scrollTo(0, 0); fit(); }, 160)); }      // a moment later, or the button under the thumb moves away before the tap lands
  $('room').oninput = roomLabel; $('room').onchange = () => { $('room').value = room(); $('roomRow').open = false; ask(true); }; $('room').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('room').blur(); } };
  $('menu').addEventListener('pointerdown', e => { const b = e.target.closest('button,label,summary'); if (b && !b.closest('#colors')) score.ui(b.classList.contains('chalky') ? 'chalk' : 'tap'); if (!e.target.closest('#roomRow')) $('roomRow').open = false; });
  keep(back => { note(); if (!offline() && $('who').textContent.startsWith('No internet')) $('who').textContent = ''; status(); if (open && back) ask(true); });
  $('go').addEventListener('pointerdown', () => score.ui('plank')); nails = new THREE.InstancedMesh(geo('board'), material('board'), N); nails.frustumCulled = nails.visible = false; view.scene.add(nails);
}
const roomLabel = () => { $('roomText').textContent = room() ? 'Room ' + room() : 'Room code'; for (const q of document.querySelectorAll('.maplink')) q.href = q.pathname + (room() ? '?room=' + room() : ''); };      // the other maps, same room
const paint = () => { [...$('colors').children].forEach((b, i) => { b.classList.toggle('sel', i === color); b.setAttribute('aria-pressed', i === color); }); document.documentElement.style.setProperty('--team', css(NINJA[color])); };
const note = () => { $('myName').textContent = friends.myName() || (__ZENITH__?'Survivor':'Ninja'); $('goNote').textContent = !SOLO && !navigator.onLine ? $('cont').hidden ? 'Solo, no internet' : 'Continue solo, no internet' : !SOLO && offline() ? 'Solo if there is no answer' : 'Jump into the fight'; };
export function offer() { const w = store.get(SAVE)?.game?.wave; $('cont').hidden = !(w > 0); if (w > 0) words($('cont'), 'Continue, round ' + (w + 1)); words($('solo'), w > 0 ? 'New solo' : 'Play solo'); note(); }
const words = (el, t) => { el.innerHTML = svg(t.toUpperCase().replace(',', ''), { d: 5 }) + '<span class="sr"></span>'; el.lastChild.textContent = t; };
async function invite(e) {
  const b = e.currentTarget.querySelector('span') || e.currentTarget, was = b.textContent, u = new URL(location.href), r = room(); u.search = ''; if (r && r !== 'DOJO') u.searchParams.set('room', r);
  try { if (navigator.share) await navigator.share({ title: __ZENITH__?'Gateway Towers':'Ninjas vs Mega Dragons', text: __ZENITH__?'Hold the tower with me':'Come fight dragons with me', url: u.href }); else { await navigator.clipboard.writeText(u.href); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = was; }, 1600); } } catch {}
}
export function loaded(resuming) { ready = true; clearInterval(ruleT); body.classList.add('ready'); setTimeout(() => body.classList.add('show3d'), 950); if (resuming || inFilm) return; if (entered || !INTRO || offline()) show(); else body.classList.add('gate'); }
export function show() { entered = open = true; touched = performance.now(); $('enter').hidden = true; body.classList.remove('gate'); body.classList.add('inmenu', 'logo2'); if (dive) end(); note(); if (!AUTO && !step) hello(!friends.myName() ? claimed ? 'same' : 'name' : wantsRing() ? 'ring' : ''); view.clear(); cast = null; score.start(); clearInterval(whoT); asked = 0; if (played) setTimeout(ask, 6000, true); else ask(true); whoT = setInterval(ask, 12000); }
export function hide() { open = false; played = true; clearInterval(whoT); score.stop(1.4); $('name').blur(); $('room').blur(); $('roomRow').open = false; body.classList.remove('gate', 'inmenu'); $('enter').hidden = true; }
/* ================= who is playing on this device ================= */
// The first time: your name, then whether you want to hear when the others play. After that the menu greets you by name.
let step = '', trying = false, claimed = false;      // claimed: another phone has the name this one used so far
 const RING = { off: 'Get a notification on this device when friends or family start a match.', install: 'On an iPhone or iPad this works once the game is on your Home Screen. In Safari tap Share, then Add to Home Screen, and open the game from there.', blocked: 'Notifications are switched off for this game. Allow them in the settings of this device, then come back.', failed: 'That did not work. Check your connection and try again.' };
const wantsRing = () => !store.get('rang') && ['off', 'install'].includes(friends.bell());
function hello(s) { step = s; body.classList.toggle('hello', !!s); $('hello').dataset.step = s; $('bellRow').hidden = friends.bell() === 'none'; $('bell').checked = friends.bell() === 'on'; if (s === 'ring') ringSays(friends.bell()); if (s === 'name' && !matchMedia('(pointer:coarse)').matches) $('name').focus(); if (!s) note(); }
function ringSays(is) { $('ringText').textContent = RING[is] || RING.off; $('ringYes').hidden = is === 'install' || is === 'blocked'; $('ringNo').textContent = $('ringYes').hidden ? 'Got it' : 'Not now'; }
const next = () => hello(wantsRing() ? 'ring' : '');
async function signIn(mine) {
  if (trying) return; const n = friends.realName($('name').value); $('name').classList.toggle('ask', !n); if (!n) return $('name').focus(); trying = true; $('hello').classList.add('busy'); $('name').blur();
  const r = await friends.signIn(n, color, mine); trying = false; $('hello').classList.remove('busy'); if (r.is === 'taken') { $('sameName').textContent = r.name; return hello('same'); }
  if (mine && r.color >= 0) { color = r.color; store.set('color', color); paint(); } claimed = false; note(); next();
}
async function ringNow() { if (trying) return; trying = true; $('hello').classList.add('busy'); const is = await friends.ringOn(color); trying = false; $('hello').classList.remove('busy'); if (is === 'on') { store.set('rang', 1); hello(''); say('Notifications are on.'); setTimeout(() => { if ($('msg').textContent === 'Notifications are on.') say(''); }, 4000); } else { if (step !== 'ring') hello('ring'); ringSays(is === 'off' ? 'off' : is); } }
function signing() {
  $('hiName').onsubmit = e => { e.preventDefault(); signIn(); }; $('name').oninput = () => $('name').classList.remove('ask'); $('sameYes').onclick = () => signIn(true); $('sameNo').onclick = () => { claimed = false; $('name').value = ''; hello('name'); $('name').focus(); };
  $('notMe').onclick = () => { $('name').value = ''; hello('name'); $('name').focus(); }; $('ringYes').onclick = ringNow; $('ringNo').onclick = () => { store.set('rang', 1); hello(''); };
  $('bell').onchange = async () => { if (!$('bell').checked) { await friends.ringOff(); return hello(''); } if (friends.bell() === 'off') ringNow(); else { $('bell').checked = false; hello('ring'); } };
  // Someone who played before names were kept is signed in by the name they used last
  const old = friends.realName(store.get('name', '')); if (!friends.myName() && old) store.set('me', old); $('name').value = friends.myName(); hello('');
  if (CALLED) { const u = new URL(location.href); u.searchParams.delete('bell'); history.replaceState(null, '', u); }
  const hand = () => friends.check(color).then(r => { if (r?.is !== 'taken') return; store.set('me', ''); claimed = true; $('sameName').textContent = r.name; $('name').value = r.name; if (open) hello('same'); }); if (!AUTO && !SOLO) { setTimeout(hand, 1500); addEventListener('online', () => { if (store.get('due')) hand(); }); }
  friends.onTap(to => { if (!open || inFilm) return; const u = new URL(to, location.href); if (u.pathname === location.pathname && roomOf(u.searchParams.get('room')) === room()) ask(true); else location.href = u.href; });
}
// Who is already in there? Asked now and then for the first two minutes only, so a phone left on the menu costs nothing.
let whoT = 0, asked = 0, played = false;      // coming out of a match, wait until the room has noticed you left
const status = () => { const el = $('who'), t = el.textContent; if (offline()) el.textContent = 'No internet. You can still play solo.'; else if (!t && isSaved()) el.textContent = 'Saved on this device. Plays without internet too.'; };
async function ask(now) {
  if (SOLO || !open || document.hidden || (!now && !offline() && ++asked > 10)) return; const r = room() || 'DOJO', el = $('who');
  const q = await peek(r); if (!q) { if (!offline() && now !== 2) setTimeout(ask, 1500, 2); return status(); } if (!open || r !== (room() || 'DOJO')) return; const { p, w, max } = q, n = p.length, names = n > 3 ? p.slice(0, 2).join(', ') + ` and ${n - 2} more` : p.join(', ').replace(/, ([^,]*)$/, ' and $1');
  el.textContent = !n ? '' : `${names} ${n > 1 ? 'are' : 'is'} inside${w > 0 ? ', round ' + w : ''}${n >= max ? '. The room is full.' : ''}`; status();
}

/* ================= the live title scene ================= */
const OX = __ZENITH__ ? -15 : __SCHOOL__ ? 4.2 : 0, OY = __ZENITH__ ? -4 : 0, OZ = __ZENITH__ ? 16 : __SCHOOL__ ? -5 : 0, HOME = { x: 0.1 + OX, z: 3.5 + OZ }, LANES = [['teacher', -9, 1, 0.62, 0], ['teacher', 7, -1.5, 0.5, 5], ['sub', -13, -3.2, 0.9, 11]].map(l => [l[0], l[1] + OX, l[2] + OZ, l[3], l[4]]); let cast = null, clock = 0, cheerT = 0, turn = 0, touched = 0, odd = false, owed = 0;
const wide = () => view.w > view.h;
export function scene(dt, now) {      // returns the time to draw, or 0 to sit this frame out: left alone for a while, the phone gets to cool down
  if (performance.now() - touched > 20000 && (odd = !odd)) { owed = dt; return 0; } dt += owed; owed = 0;
  if (!cast) { view.gap = true; const n = view.ninja(-1, '', color); n.tag.visible = false; Object.assign(n, { x: HOME.x, y: OY, z: HOME.z, yaw: Math.PI, gunId: 1 }); cast = { n, foes: LANES.map((l, i) => Object.assign(view.enemy(-2 - i, KINDS.indexOf(l[0]), l[1], OY, l[2], 0), { lane: l })), fly: view.enemy(-9, KINDS.indexOf('fire'), 0, 14, 0, 0) }; clock = 0; }
  clock += dt; const { n, foes, fly } = cast, a = now * 0.27; n.ci = color; cheerT = Math.max(0, cheerT - dt); const c = cheerT > 0 ? 1 - cheerT / 0.75 : 1; n.fl = c < 0.55 ? 32 : 0; n.yaw = Math.PI + 0.42 + Math.sin(now * 0.4) * 0.22 + turn * (1 - ease(c)); n.pitch = 0.04 + Math.sin(now * 0.7) * 0.04; n.y = OY + (c < 1 ? Math.sin(Math.min(1, c * 1.6) * Math.PI) * 0.5 : 0); if (c < 0.6) n.fl |= 16;
  for (const e of foes) { const [, x0, z, v, t0] = e.lane, s = Math.sign(OX - x0), run = (clock * v + t0) % 26; e.x = x0 + s * run * 0.85; e.z = z + Math.sin(now * 0.5 + t0) * 0.35; e.yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2; e.st = 0; e.y = OY; }
  fly.x = -7 + OX + Math.cos(a) * 9; fly.z = (__ZENITH__ ? -4 : __SCHOOL__ ? -17 : -15) + Math.sin(a) * 6; fly.y = (__ZENITH__ ? 48 : __SCHOOL__ ? 27 : 9) + Math.sin(a * 2) * 1.3; fly.yaw = Math.atan2(Math.sin(a), -Math.cos(a)); fly.st = Math.sin(now * 0.5) > 0.7 ? 1 : 0;
  shot(now); const cam = view.cam; cam.fov = lens(); cam.updateProjectionMatrix(); cam.position.copy(P0); cam.rotation.set(R0.x, R0.y, Math.sin(now * 0.21) * 0.006); cam.updateMatrixWorld(); if (!still) view.light(P0.x - 0.7, OY + 2.3, HOME.z + 1.9, 7 + Math.sin(now * 7) * 0.5 + Math.sin(now * 11.3) * 0.4); return dt;
}
const P0 = new THREE.Vector3(), R0 = new THREE.Vector2(), T = new THREE.Vector3(), lens = () => wide() ? 50 : 66;
function shot(now) {      // eye level, always gliding, the ninja kept between the logo and the banner
  const g = still ? 0 : now, s = Math.sin(g * 0.13), w = wide(); P0.set(OX + (w ? 1.55 + s * 0.75 : 0.5 + s * 0.6), OY + 1.32 + Math.sin(g * 0.19) * 0.12, OZ + (w ? 6.75 + Math.cos(g * 0.13) * 0.35 : 7.35)); T.set(HOME.x + (w ? 0.95 : 0), OY + (w ? 1.72 : 0.58), HOME.z); const dx = T.x - P0.x, dy = T.y - P0.y, dz = T.z - P0.z; R0.set(Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(-dx, -dz));
}
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
function smoke(n, k) { const c = rgb(NINJA[color]); view.fx.burst(n.x, n.y + 0.9, n.z, 14 * k | 0, 2.6 * k, c.map(v => v * 0.55), 0.55 * k, 0.8, { glow: 0, grow: 1.1, alpha: 0.7, kind: 2, drag: 2.5 }); view.fx.burst(n.x, n.y + 1, n.z, 12 * k | 0, 5, c, 0.09, 0.7, { grav: 5 }); }
function cheer() { if (!cast) return; cheerT = 0.75; turn = (Math.random() < 0.5 ? -1 : 1) * Math.PI * 2; smoke(cast.n, 0.6); score.ui('slash', 0.12); }

/* ================= pressing play: out of the yard, through the gate, into your own eyes ================= */
const LEN = 2.25, SHUT = 1.28, STEP = 0.075, N = 7; let dive = null, nails = null;
export const diving = () => !!dive;
export function go() {      // the match has already been started behind this
  if (!cast || still || AUTO || __SCHOOL__) return false;
  body.classList.add('dive', 'leaving'); setTimeout(() => body.classList.remove('leaving'), 420); dive = { t0: performance.now(), hit: 0, p: P0.clone(), r: R0.clone(), fov: lens(), rang: false, foes: cast.foes.map((e, i) => [e.x = [-2.6, 1.7, 0.2][i], e.z = [-1.2, -0.4, -3.4][i]]) };
  smoke(cast.n, 1.5); score.ui('puff'); score.ui('whoosh', 0.2); for (const e of ['touchstart', 'mousedown', 'keydown']) addEventListener(e, skip, { capture: true }); return true;
}
const skip = () => { if (dive && performance.now() - dive.t0 > 350) end(); };
function end() { dive = null; for (const e of ['touchstart', 'mousedown', 'keydown']) removeEventListener(e, skip, { capture: true }); body.classList.remove('dive', 'leaving'); strike(); on.landed(); if (!open && !$('chalk').classList.contains('on')) chalk(); }
export const ring = () => { chalk(); score.ui('bell'); };
export function strike() { nails.visible = false; view.gap = false; view.dirty = true; if (cast) { view.dropNinja(-1); for (const id of [...view.enemies.keys()]) if (id < 0) view.enemies.delete(id); cast = null; } }
function chalk() { const w = on.round(); $('chalk').innerHTML = svg('ROUND ' + w, { d: 5 }).replace('>', '><defs><pattern id="ht" width="7" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 2.500H7M0 6.200H5" stroke="#f6f2e4" stroke-width="2.600"/></pattern></defs>'); $('chalk').classList.remove('on'); void $('chalk').offsetWidth; $('chalk').classList.add('on'); setTimeout(() => $('chalk').classList.remove('on'), 1750); }
const Q = new THREE.Object3D(), shutIs = () => !(me.open & 1);
// Called after the player's own camera is placed; bends it back towards the title shot. False once it is over.
export function diveCam(cam, dt) {
  if (!dive) return false; const u = (performance.now() - dive.t0) / 1000; if (u >= LEN) { end(); return false; }
  const k = ease((u - 0.2) / 1.25), q = 1 - k, y = cam.position.y, w0 = q * q, w1 = 2 * q * k, w2 = k * k, back = Math.sin(clamp(u / 0.3, 0, 1) * Math.PI) * 0.35, D = dive;
  const ex = cam.position.x, ez = cam.position.z, ry = cam.rotation.y, rx = cam.rotation.x, m = ease((u - 1.45) / 0.7), f = cam.fov;
  cam.position.set(D.p.x * w0 + 0.1 * w1 + ex * w2, D.p.y * w0 + 1.55 * w1 + y * w2, (D.p.z - back) * w0 + 8.6 * w1 + ez * w2);
  // keep looking out through the gate, then settle on where the player looks
  const gy = Math.atan2(-(0 - cam.position.x), cam.position.z - 5.5), look = lerp(D.r.y, gy, ease(u / 0.6)), hit = fx.shake * fx.shake * 0.05;
  cam.rotation.set(lerp(lerp(D.r.x, -0.02, ease(u / 0.8)), rx, m) + (Math.random() - 0.5) * hit, look + angDiff(look, ry) * m + (Math.random() - 0.5) * hit, Math.sin(k * Math.PI) * -0.09 + (Math.random() - 0.5) * hit);
  cam.fov = lerp(D.fov, f, ease(u / 1.4)) + Math.sin(k * Math.PI) * 17; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (cast) { if (u > 0.12) cast.n.g.visible = false; cast.foes.forEach((e, i) => { const s = clamp((u - 0.1) / 1.35, 0, 1), [x, z] = D.foes[i]; e.x = lerp(x, [-0.62, 0.7, 0.05][i], s); e.z = lerp(z, [6.9, 6.75, 5.4][i], s); e.yaw = Math.atan2(-(cam.position.x * 0.3 - e.x), -(cam.position.z - e.z)); e.st = 0; }); }
  if (shutIs()) {
    nails.visible = u > SHUT - 0.2 && u < SHUT + N * STEP + 0.1; let on2 = 0;
    for (let i = 0; i < N; i++) { const s = clamp((u - SHUT - i * STEP) / 0.17 + 1, 0, 1), o = 1 - s * s, side = i % 2 ? 1 : -1; Q.position.set(side * o * 2.4, 0.2 + i * 0.36 + o * 0.9, 8.42 + o * 5); Q.rotation.set(o * 2.2, o * side * 1.4, side * 0.045 + o * side * 1.9); Q.scale.set(s > 0 ? 1.42 : 0, 1.35, 1.3); Q.updateMatrix(); nails.setMatrixAt(i, Q.matrix); if (s >= 1) on2++; } nails.instanceMatrix.needsUpdate = true;
    while (dive.hit < on2) { const i = dive.hit++; view.dustAt((i % 2 ? 1 : -1) * 0.9, 0.2 + i * 0.36, 8.5, 2, 0.5); fx.shake = Math.max(fx.shake, 0.5); score.ui(i === N - 1 ? 'gate' : 'plank'); if (i === N - 1) { view.gap = false; view.dirty = true; fx.shake = 0.85; for (let j = 0; j < 9; j++) view.dustAt(Math.random() * 2.4 - 1.2, Math.random() * 2.3, 8.55, 1, 1); } }
  } else if (view.gap && u > SHUT) view.gap = false;
  if (!dive.rang && u > SHUT + N * STEP - 0.05) { dive.rang = true; score.ui('bell'); chalk(); } if (!body.classList.contains('dive')) return false;
  return u < 1.6 ? 'bare' : 'armed';
}

/* ================= the report card ================= */
const MARKS = ['D', 'C', 'B', 'A', 'A+'], HUE = ['#ff9d7a', '#ffd37a', '#d6e58a', '#9be08d', '#8fe3ff'], REMARK = ['Shows promise. See me after class.', 'Getting sharper. Practise the headshots.', 'Good work. The dragons are nervous.', 'Excellent. A credit to the academy.', 'Top of the class. The teachers are afraid of you.'];
export function report(round, row) {
  const [pts, kills, heads] = row, hs = kills ? heads / kills : 0, at = (v, s) => s.reduce((n, q) => n + (v >= q), 0), g = [['Survival', at(round, [3, 6, 10, 15])], ['Slaying', at(kills, [12, 35, 80, 160])], ['Aim', kills < 5 ? 0 : at(hs, [0.12, 0.25, 0.42, 0.6])], ['Savings', at(pts, [800, 2000, 4500, 9000])]], box = $('grades'); box.textContent = '';
  g.forEach(([t, m], i) => { const d = document.createElement('div'); d.style.setProperty('--g', HUE[m]); d.style.animationDelay = 0.45 + i * 0.32 + 's'; d.innerHTML = svg(MARKS[m], { d: 4 }) + '<small></small>'; d.lastChild.textContent = t; d.setAttribute('aria-label', `${t} ${MARKS[m]}`); box.append(d); score.ui('mark', 0.45 + i * 0.32); }); $('remark').textContent = REMARK[Math.round(g.reduce((s, q) => s + q[1], 0) / 4)];
}
