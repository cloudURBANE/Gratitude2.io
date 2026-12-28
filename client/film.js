// The intro film. playFilm() always settles ('ended' | 'skipped' | 'failed'), never throws and leaves nothing behind.
// While it runs <body> has the class "film": the 3D scene must not be drawn then, old phones cannot decode and render at once.
import { opt } from './state.js';
const URL_ = 'film/intro.mp4?v=1', POSTER = 'film/poster.jpg?v=1', STALL = 3000, RATIO = 16 / 9, KEEP = 0.68;      // KEEP: how much of the width a tall screen must still show
let got = null;                                                // the download under way: { blob, part, stop, done }
const thrifty = () => { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) || matchMedia('(prefers-reduced-motion: reduce)').matches; };

// Fetch early (menu idle, say) and the film starts the moment it is asked for. Safe to call often.
export function preloadFilm() {
  if (got || thrifty() || window.SOLO_ONLY) return got;
  const c = new AbortController(), g = got = { blob: null, part: 0, moved: performance.now(), dead: false, stop: () => { g.dead = true; if (!g.blob) c.abort(); } };
  g.done = (async () => {
    const r = await fetch(URL_, { signal: c.signal }); if (!r.ok || !/^video\//.test(r.headers.get('content-type') || '')) throw 0;
    const size = +r.headers.get('content-length') || 4e6, bits = []; let n = 0;
    if (r.body && r.body.getReader) for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); n += value.length; g.part = Math.min(1, n / size); g.moved = performance.now(); }
    else bits.push(await r.arrayBuffer());
    g.part = 1; return g.blob = new Blob(bits, { type: 'video/mp4' });
  })().catch(() => { g.dead = true; if (got === g) got = null; return null; }); return g;
}
export function dropFilm() { if (got) got.stop(); got = null; }

// Call it inside a tap: that tap is what lets the phone play sound.
export function playFilm(host, { skipAfter = 2 } = {}) {
  if (thrifty() || window.SOLO_ONLY || !host) { dropFilm(); return Promise.resolve('failed'); }
  return new Promise(resolve => {
    const v = document.createElement('video'), box = document.createElement('div'), bar = document.createElement('i'), hint = document.createElement('button'), body = document.body, t0 = performance.now(); let url = '', over = false, going = false, last = -1, moved = t0, shown = 0, tick = 0, muted = !opt.sound;
    box.style.cssText = `position:fixed;top:0;right:0;bottom:0;left:0;z-index:90;overflow:hidden;background:#05060a url("${POSTER}") center/cover no-repeat;touch-action:manipulation;transition:opacity .35s;cursor:pointer`;
    v.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block;opacity:0;object-fit:cover;background:#05060a;pointer-events:none';
    bar.style.cssText = 'position:absolute;left:30%;bottom:9%;width:40%;height:4px;border-radius:2px;background:#efe3cb;transform:scaleX(0);transform-origin:0 50%;transition:transform .2s;opacity:0';
    hint.style.cssText = 'position:absolute;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));min-height:44px;padding:0 18px;border:0;border-radius:22px;background:rgba(5,6,10,.62);color:#efe3cb;font:700 16px/1 system-ui,sans-serif;opacity:0;transition:opacity .4s';
    hint.type = 'button'; hint.textContent = 'Tap to skip';
    for (const [k, a] of [['playsinline', ''], ['webkit-playsinline', ''], ['disablepictureinpicture', ''], ['disableremoteplayback', ''], ['preload', 'auto']]) v.setAttribute(k, a); v.playsInline = true; v.muted = muted; v.controls = false;
    const fit = () => { const W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, w = Math.min(Math.max(W, H * RATIO), W / KEEP); v.style.width = Math.ceil(w) + 'px'; v.style.height = Math.ceil(w / RATIO) + 'px'; };
    const end = how => {
      if (over) return; over = true; clearInterval(tick); removeEventListener('resize', fit); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', wake); v.onplaying = v.onended = v.onerror = null;
      try { v.pause(); } catch {}
      const free = () => { v.removeAttribute('src'); try { v.load(); } catch {} v.remove(); if (url) URL.revokeObjectURL(url); url = ''; dropFilm(); box.remove(); body.classList.remove('film'); resolve(how); };
      if (how === 'failed') return free(); box.style.opacity = '0'; setTimeout(free, 360);
    };
    const skippable = () => performance.now() - t0 > skipAfter * 1000;
    const skip = e => { e.preventDefault(); e.stopPropagation(); if (skippable()) end('skipped'); };
    const key = e => { if (/^(Escape|Enter| )$/.test(e.key)) skip(e); };
    const wake = () => { moved = performance.now(); if (!document.hidden && going) start(); };
    const start = () => { const p = v.play(); if (p) p.catch(e => { if (over || document.hidden) return; if (e && e.name === 'NotAllowedError' && !v.muted) { v.muted = true; start(); } else if (e && e.name !== 'AbortError') end('failed'); }); };
    const play = src => { if (over || going) return; going = true; moved = performance.now(); v.src = src; start(); };
    v.onplaying = () => { v.style.opacity = '1'; bar.style.opacity = '0'; box.style.backgroundImage = 'none'; }; v.onended = () => end('ended'); v.onerror = () => { if (going) end('failed'); };
    box.append(v, bar, hint); host.append(box); body.classList.add('film'); fit(); addEventListener('resize', fit); addEventListener('keydown', key); document.addEventListener('visibilitychange', wake); box.addEventListener('click', skip);

    const g = preloadFilm(); if (!g) return end('failed');
    if (g.blob) play(url = URL.createObjectURL(g.blob));
    else {
      try { v.load(); } catch {}                               // spends the tap on this element, so it may start with sound once the file is here
      fetch(URL_, { headers: { Range: 'bytes=0-1' } }).then(r => { const ok = r.status === 206; if (r.body && r.body.cancel) r.body.cancel(); if (ok && !over && !going && !g.blob && g.part < .5) { g.stop(); got = null; play(URL_); } }).catch(() => {});      // streaming works only where the host answers byte ranges
      g.done.then(b => { if (over || going) return; if (b) play(url = URL.createObjectURL(b)); else end('failed'); });
    }
    tick = setInterval(() => {
      const n = performance.now(); if (document.hidden) { moved = n; return; }
      if (!shown && skippable()) { shown = 1; hint.style.opacity = '1'; }
      if (!going) { bar.style.opacity = '.8'; bar.style.transform = `scaleX(${g.part})`; const el = (n - t0) / 1000; if (n - Math.max(t0, g.moved) > STALL || (el > 3 && el / Math.max(g.part, .001) > 12)) end('failed'); return; }      // too slow to be worth waiting for
      if (v.currentTime !== last) { last = v.currentTime; moved = n; } else if (n - moved > STALL) end('failed');
    }, 200);
  });
}
