// How strong is this device? A guess from what a browser tells (Safari names no model, but its screens are known), then a short timed run of the real picture decides.
//   rich:  what a chip of the last years can draw: close-up textures, mirrored streets, full sharpness (iPhone 14 Pro and later, iPad Pro, most computers)
//   full:  the ordinary picture, from which a measured run may go up or down
const IPHONES = ['393x852', '430x932', '402x874', '440x956', '420x912'], IPADS = ['834x1194', '1024x1366', '834x1210', '1032x1376', '970x1408'];      // iPad Pro only: the last three are M4 and M5, the very last with More Space switched on
export const device = () => { const ua = navigator.userAgent, pad = /iPad/.test(ua) || /Mac/.test(ua) && navigator.maxTouchPoints > 0; return { w: Math.min(screen.width, screen.height), h: Math.max(screen.width, screen.height), dpr: window.devicePixelRatio || 1, coarse: matchMedia('(pointer: coarse)').matches, apple: pad || /iPhone/.test(ua), memory: navigator.deviceMemory || 0 }; };
export function guess(d) {
  if (d.apple) return IPHONES.includes(d.w + 'x' + d.h) || IPADS.includes(d.w + 'x' + d.h) ? 'rich' : 'full';
  return !d.coarse && !(d.memory && d.memory < 8) && d.w >= 700 ? 'rich' : 'full';      // Android phones say too little: they start in the middle and are measured
}
// Pixels drawn for one point of the screen, at most and to begin with. Old iPads have many pixels and few muscles
export function sharpness(d, rich) {
  const area = d.w * d.h, most = rich ? Math.min(d.dpr, d.coarse ? Math.min(d.zenith ? 2 : 2.5, Math.sqrt(4.4e6 / area)) : 2) : Math.min(d.dpr, 2, d.coarse ? Math.sqrt(2.6e6 / area) : 2);
  return { most, first: rich ? Math.min(most, d.coarse ? Math.max(1.35, Math.sqrt(1.5e6 / area)) : 1.5) : Math.min(most, 1.5, Math.max(1, Math.sqrt(1.1e6 / area))) };
}
// ms: what one frame of an empty street took. Enemies, guns, smoke and a warm phone come on top. A chip that was asleep a moment ago reads slow, so a device known by its screen keeps
// the top tier unless it is far off: the Governor below sees to the rest while the game runs
export const judge = (rich, ms) => !(ms > 0) ? (rich ? 'rich' : 'full') : rich ? (ms < 16 ? 'rich' : 'full') : ms < 4.5 ? 'rich' : ms > 24 ? 'plain' : 'full';
// The least sharp each tier gets before the next plainer one takes over
export const floor = (s, d) => s.low ? 0.6 : s.rich ? Math.max(Math.min(1.3, sharpness(d, true).most * 0.85), sharpness(d, true).first * 0.75) : 0.85;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/* Steers the picture while the game runs. State: { rich, low, res }. Three rules:
   a stutter is not a slow device: a window of frames is judged without its worst tenth, and one slow window counts only if it is very slow or a second one follows;
   a cut has to earn its keep: if frames come no faster after it, the picture was not what took so long (code, network, a screen recording), so the picture is given back and left alone for a while;
   a steady 30 is Low Power Mode or a hot phone: one deep cut tells (asked once a minute at most, or the picture would pulse), and if nothing changes the looks stay and the game runs at 30. */
export class Governor {
  constructor(d) { this.d = d; this.pace = 16; this.set({ rich: false, low: false, res: 1 }); }
  // keep: the tier was picked by hand, only the sharpness may move
  set(s, keep) { this.keep = !!keep; this.s = { ...s }; this.was = this.trial = null; this.capped = false; this.tries = this.cuts = this.hold = this.again = this.easy = this.spared = this.roof = this.bad = this.good = this.near = 0; this.w = []; this.t = this.calm = this.span = 0; }
  rest(sec) { this.calm = Math.max(this.calm, this.t + sec); this.w.length = 0; this.span = this.bad = this.near = 0; }      // loading, new shaders, the first seconds of a match: nothing to learn from those
  plainer(k) { const s = this.s, f = this.keep ? 0.8 : floor(s, this.d); if (s.res > f * 1.02) return { ...s, res: Math.max(f, s.res * k) }; return s.low ? null : this.lower(); }
  // How sharp it may get by itself. A handheld at its very limit falls to 30 at the first pane of glass, so it keeps a fifth of its pixels in reserve
  top(rich) { const q = sharpness(this.d, rich); return rich && this.d.coarse && !this.keep ? Math.max(q.first, q.most * 0.88) : q.most; }
  lower() { const s = this.s; if (this.keep) return null; return s.rich ? { rich: false, low: false, res: sharpness(this.d, false).first } : { rich: false, low: true, res: Math.min(sharpness(this.d, false).most, 1) }; }
  go(s) { const same = s.rich === this.s.rich && s.low === this.s.low; this.s = s; this.rest(same ? 0.3 : 2.5); return s; }
  // Seconds since the last frame; answers with a new state when the picture should change
  feed(dt) {
    this.t += dt; if (dt > 0.2 || this.t < this.calm) return null; const w = this.w; w.push(dt * 1000); this.span += dt; if (w.length < 70 && !(w.length > 29 && this.span > 1)) return null;      // seventy frames, or a second's worth when they come slowly: at 30 a phone lowers its clock and stays there until the picture gets much lighter, so do not wait
    w.sort((a, b) => a - b); const n = Math.floor(w.length * 0.9); let ms = 0; for (let i = 0; i < n; i++) ms += w[i] / n; const even = w[n - 1] - w[w.length - n] < 9; w.length = 0; this.span = 0; this.pace = ms;
    const at30 = Math.abs(ms - 33.4) < 1.8 && even; if (this.trial) { const s = this.trial; this.trial = null; if (at30) { this.capped = true; return this.go(s); } this.s = s; const q = this.plainer(0.8); this.cuts++; if (q) { this.was = { s, ms: 33.4 }; return this.go(q); } return this.go(s); } else if (at30 && !this.capped && !(this.t < this.again)) { this.trial = this.s; this.again = this.t + 60; return this.go({ ...this.s, res: Math.max(0.6, this.s.res * 0.6) }); } if (ms < 26) this.capped = false;
    if (this.was) {      // the window after a cut: did it help?
      const { s, ms: old } = this.was; this.was = null;      // a cut of a few percent proves nothing: then the next plainer tier has to show it
      if (ms > old * 0.94 && ms > 18) { if ((ms > 26 || this.s.res > s.res * 0.9 && this.s.rich === s.rich) && !this.s.low && !this.keep) { this.was = { s, ms: old }; return this.go(this.lower()); } this.hold = ms * 1.3; this.until = this.t + 25 * 2 ** Math.min(6, this.tries++); return this.go(s); }
      this.roof = Math.max(this.s.res, s.res * 0.92); this.roofTo = this.t + 40 * 2 ** this.cuts;
    }
    if (this.t > this.until) this.hold = 0;
    const slow = ms > Math.max(this.capped ? 38 : 20.5, this.hold); this.bad = slow ? this.bad + (ms > 28 ? 2 : 1) : 0; this.good = ms < 17.6 ? this.good + 1 : 0;
    if (this.bad > 1) { const s = this.plainer(ms > 28 ? 0.72 : 0.84); this.bad = 0; if (!s) return null; this.cuts++; this.was = { s: this.s, ms }; return this.go(s); }
    // Not slow, never quite in time: after some six seconds of that a little sharpness is offered for a steady picture, but no looks, and it comes back if it bought nothing
    this.near = ms > 17.6 && !slow && !this.capped && !this.hold ? this.near + 1 : 0; if (this.near > 4) { const s = this.s, res = s.res * 0.87; this.near = 0; if (res > (this.keep ? 0.8 : floor(s, this.d))) { this.cuts++; this.was = { s, ms }; return this.go({ ...s, res }); } }
    if (ms > 17.6) this.easy = 0; else if (this.cuts && ++this.easy > 14 * 3 ** this.spared) { this.easy = 0; this.spared++; this.cuts = Math.max(0, Math.min(this.cuts, 4) - 1); this.roofTo = Math.min(this.roofTo || 0, this.t + 60); }      // a quarter of a minute without one slow window: what was slow has passed, so a cut is forgotten, each time after three times as long
    if (this.good > 1 && this.cuts < 4) { const s = this.s, res = Math.min(clamp(s.res * 1.08, 0.6, this.top(s.rich)), this.t < this.roofTo ? this.roof : 9); this.good = 0; if (res > s.res + 0.03) return this.go({ ...s, res }); }
    return null;
  }
}
