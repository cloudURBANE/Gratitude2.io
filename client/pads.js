import { promptBand } from './tower-ui.js';
// Where the controls sit and what a finger lands on. Sizes are in points, not percentages, because thumbs do not grow with the screen.
// Phones: a fan round the bottom corner. iPads: the same fan raised to where the hands hold the sides.
import { opt, saveOpt } from './state.js';
import { sty } from './hud.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), body = document.body;
// [in from the firing hand's edge, up from the bottom (tab: from the fan's middle), size]. use and card are pills: their near edge is given, their width follows the text.
const SETS = {
  wide: { fire: [124, 100, 88], aim: [102, 194, 64], jump: [42, 70, 60], blade: [180, 179, 60], use: [178, 113, 50], card: [240, 36, 52], fire2: [46, 196, 60], rest: [106, 106] },
  tall: { fire: [98, 142, 88], aim: [60, 234, 62], jump: [44, 60, 58], blade: [144, 226, 58], use: [12, 292, 48], card: [8, 36, 52], fire2: [46, 262, 56], rest: [84, 152] },
  tab: { fire: [132, 0, 92], aim: [112, 100, 70], jump: [46, -34, 66], blade: [200, 84, 66], use: [192, 14, 58], card: [20, -146, 60], fire2: [60, 130, 64], rest: [132, 0] },
};
if (__WIRE__) { SETS.wide.wire = [198, 54, 60]; SETS.tall.wire = [176, 118, 56]; SETS.tab.wire = [214, -54, 66]; }
const EL = { fire: 'fireB', aim: 'aimB', jump: 'jumpB', blade: 'bladeB', use: 'use', card: 'ammoBox', fire2: 'fire2B', ...(__WIRE__ ? { wire: 'wireB' } : {}) }, IDS = Object.keys(EL), PILL = { use: 1, card: 1 };
export const G = { w: 1, h: 1, tab: false, tall: false, R: 52, gain: 1, rest: [0, 0], key: '', at: {}, editing: false };
export const SPLIT = 0.42;                                   // this much of the screen belongs to the walking thumb
export const onStickSide = x => (opt.lefty ? G.w - x : x) < G.w * SPLIT;
const custom = () => (opt.pads ||= {})[G.key] ||= {};

// Reading the page is slow, so it happens only when the screen changes. place() just does sums, and sty() skips values that have not changed.
let probe, st = 0, sr = 0, sb = 0, sl = 0;
export function layout() {
  if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:var(--st) var(--sr) var(--sb) var(--sl)'; body.append(probe); }
  const pad = getComputedStyle(probe); [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(pad['padding' + s]) || 0); G.w = body.clientWidth; G.h = body.clientHeight; place();
}
function place() {
  const w = G.w, h = G.h, short = Math.min(w, h);
  G.tab = short >= 600; G.tall = h > w; G.key = (G.tab ? 'tab' : 'phone') + (G.tall ? 'P' : 'L');
  G.gain = G.tab ? (short < 760 ? 1.12 : 1.3) : 1;           // iPads pack 132 points to the inch, iPhones and the mini about 160: the same thumb travel must turn you as far
  const T = SETS[G.tab ? 'tab' : G.tall ? 'tall' : 'wide'], base = G.tab ? Math.max(214, h * 0.35) : 0, room = h - st - sb, S = Math.min(opt.size, G.tab ? (room - base - 90) / 136 : G.tall ? Math.min((h / 2 - sb - 15) / 316, (w - 136) / 176) : Math.min((room - (h < 300 ? 84 : 54)) / 226, (h / 2 - sb - 15) / 138)), mine = custom(), near = opt.lefty ? sl : sr, away = opt.lefty ? sr : sl;
  G.R = (G.tab ? 50 : 52) * clamp(S, 0.9, 1.2); const flip = x => opt.lefty ? w - x : x; G.rest = [flip(away + T.rest[0]), h - sb - base - T.rest[1]];
  for (const id of IDS) {
    const [x, y, size] = T[id], c = mine[id] || [0, 0, 1], d = size * S * c[2], r = d / 2, far = id === 'fire2' || (id === 'card' && G.tall && !G.tab); let u = x * S + c[0], v = base + y * S + c[1]; if (__ZENITH__ && G.tall && !G.tab && id==='blade') v-=10; u = clamp(u, PILL[id] ? 6 : r + 6, w - near - away - r - 6) + (far ? away : near); v = clamp(v, r + 6, h - st - sb - r - 6) + sb;
    const e = EL[id], side = opt.lefty !== far ? 'left' : 'right'; sty(e, side === 'left' ? 'right' : 'left', 'auto'); sty(e, side, (PILL[id] ? u : u - r) + 'px'); sty(e, 'bottom', v - r + 'px'); sty(e, 'height', d + 'px'); if (PILL[id]) sty(e, 'font-size', 16 * S * c[2] * (G.tall && !G.tab ? (id === 'card' ? 0.86 : 0.94) : 1) + 'px'); else sty(e, 'width', d + 'px');
    G.at[id] = { x: far ? w - flip(w - u) : flip(w - u), y: h - v, r };
  }
  if (__ZENITH__ && !G.editing) {
    const controls=['fire','aim','jump','blade',...(opt.fire2?['fire2']:[])].map(id=>G.at[id]);
    controls.push({x:G.rest[0],y:G.rest[1],r:43});
    const card=G.at.card;
    // The reload and swap buttons share a variable-width card.
    const extent=G.tab?282:G.tall?210:245;
    const cx=card.x+(card.x<w/2?1:-1)*extent/2;
    const band=promptBand(w,h,sb,[...controls,{x:cx,y:card.y,r:card.r,half:extent/2}],opt.lefty);
    const {x,y,width,height}=band;
    sty('use','left',(x-width/2)+'px');sty('use','right','auto');
    sty('use','bottom',(h-y-height/2)+'px');sty('use','width',width+'px');
    sty('use','height',height+'px');sty('use','font-size',Math.min(16,width/15,height/3.1)+'px');
    G.at.use={x,y,r:height/2};
  } else if (__ZENITH__) sty('use','width','auto');
  sty('stick', '--R', G.R + 'px'); sty('stick', '--rx', G.rest[0] + 'px'); sty('stick', '--ry', G.rest[1] + 'px');
  body.classList.toggle('radarOff', __ZENITH__ && !opt.showRadar); body.classList.toggle('tab', G.tab); body.classList.toggle('tall', G.tall); body.classList.toggle('lefty', !!opt.lefty); body.classList.toggle('two', !!opt.fire2);
}
// The nearest control to a finger. Areas reach past the drawn edge and meet each other, so nothing falls in a crack.
const REACH = { fire: 26, use: 10, swap: 8, reload: 8 };
const shown = id => G.editing || (id === 'use' ? $('use').classList.contains('on') : id !== 'fire2' || opt.fire2);
export function hit(x, y) {
  let b = null, bd = 1e9; const try1 = (id, d) => { const over = d - (REACH[id] || 17) * (G.tab ? 1.25 : 1); if (over <= 0 && d < bd) { bd = d; b = id; } };
  for (const id of IDS) {
    if (!shown(id)) continue; if (!PILL[id]) { const a = G.at[id]; try1(id, Math.hypot(x - a.x, y - a.y) - a.r); continue; }
    for (const k of id === 'card' ? ['swap', 'reload'] : ['use']) { const q = $(k === 'use' ? 'use' : k + 'B').getBoundingClientRect(); try1(k, Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom))); }
  }
  return b;
}
export const elOf = b => $(EL[b] || b + 'B');

/* ---------- how much help: three presets, offered once ---------- */
const PRESET = { easy: { auto: true, assist: true, help: 1.8, lock: false, fire2: false }, standard: { auto: false, assist: true, help: 1, lock: true, fire2: false }, pro: { auto: false, assist: true, help: 0.4, lock: true, fire2: true } };
function paint() {
  for (const id of ['assist', 'auto', 'invert', 'lefty', 'showRadar', 'showStreak']) $(id).checked = !!opt[id]; $('sens').value = opt.sens; $('size').value = opt.size;
  const same = PRESET[opt.preset] && ['auto', 'assist'].every(k => PRESET[opt.preset][k] === opt[k]); for (const b of document.querySelectorAll('#preset button')) { const on = same && b.dataset.p === opt.preset; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
}
export function choose(p) { Object.assign(opt, PRESET[p], { preset: p }); saveOpt(); layout(); paint(); $('pick').classList.remove('on'); }
let offered = false;
export const offer = hurt => { if (opt.preset) return; if (hurt) choose('standard'); else if (!offered) { offered = true; $('pick').classList.add('on'); } };      // the fight does not wait for an answer
export const withdraw = () => { offered = false; $('pick').classList.remove('on'); edit(false); };

/* ---------- move my buttons ---------- */
let sel = null, grab = null;
const mark = () => {
  for (const id of IDS) { const a = G.at[id], e = $(EL[id]), clash = !PILL[id] && IDS.some(k => k !== id && !PILL[k] && shown(k) && (k !== 'fire2' || opt.fire2) && Math.hypot(a.x - G.at[k].x, a.y - G.at[k].y) < a.r + G.at[k].r - 2); e.classList.toggle('sel', G.editing && id === sel); e.classList.toggle('clash', G.editing && clash); }
  $('edSmall').disabled = $('edBig').disabled = !sel; $('edHint').textContent = sel ? 'Drag it, or change its size' : 'Drag a button to move it';
};
export function edit(on) { if (G.editing === on) return; G.editing = on; sel = grab = null; body.classList.toggle('editing', on); if (on) { $('useText').textContent ||= 'Use'; } else saveOpt(); layout(); mark(); }
const scale = k => { if (!sel) return; const c = custom()[sel] ||= [0, 0, 1]; c[2] = clamp(c[2] * k, 0.75, 1.7); layout(); mark(); };
export function wirePads() {
  layout(); paint(); const later = () => { layout(); if (G.editing) mark(); setTimeout(layout, 350); }; addEventListener('resize', later); addEventListener('orientationchange', later); visualViewport?.addEventListener('resize', later);
  for (const id of ['assist', 'auto', 'invert', 'lefty', 'showRadar', 'showStreak']) $(id).onchange = () => { opt[id] = $(id).checked; saveOpt(); layout(); paint(); };
  $('sens').oninput = () => { opt.sens = +$('sens').value; saveOpt(); }; $('size').oninput = () => { opt.size = +$('size').value; layout(); saveOpt(); };
  for (const b of document.querySelectorAll('#preset button,#pick button')) b.onclick = () => choose(b.dataset.p);
  $('move').onclick = () => edit(true); $('edDone').onclick = () => edit(false); $('edSmall').onclick = () => scale(1 / 1.1); $('edBig').onclick = () => scale(1.1); $('edReset').onclick = () => { delete opt.pads[G.key]; sel = null; layout(); mark(); };
  const E = $('edit'); E.addEventListener('pointerdown', e => { if (e.target !== E) return; let b = hit(e.clientX, e.clientY); if (b === 'swap' || b === 'reload') b = 'card'; sel = b; mark(); if (!b) return; const c = custom()[b] ||= [0, 0, 1]; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, c, u: c[0], v: c[1] }; E.setPointerCapture?.(e.pointerId); });
  E.addEventListener('pointermove', e => { if (grab?.id !== e.pointerId) return; const side = $(EL[sel]).style.left !== 'auto' ? 1 : -1; grab.c[0] = grab.u + (e.clientX - grab.x) * side; grab.c[1] = grab.v - (e.clientY - grab.y); place(); });
  for (const n of ['pointerup', 'pointercancel']) E.addEventListener(n, e => { if (grab?.id === e.pointerId) { grab = null; mark(); saveOpt(); } });
  E.addEventListener('touchstart', e => { if (e.target === E) e.preventDefault(); }, { passive: false }); E.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
}
