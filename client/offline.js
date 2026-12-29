// Saves the game on the phone and knows whether there is internet, so Play can fall back to solo.
let cut = !navigator.onLine, saved = false, tell = () => {};
export const offline = () => cut || !navigator.onLine, isSaved = () => saved;
export function heard(ok, own) { if (cut !== !ok || own) { cut = !ok; tell(ok && own); } }      // own: the phone itself says so
export function keep(changed) {
  tell = changed; addEventListener('online', () => { heard(true, true); go(); }); addEventListener('offline', () => heard(false, true));
  let busy = false, n = 0; const sw = !__SCHOOL__ && !window.SOLO_ONLY && navigator.serviceWorker, again = () => { busy = false; if (n++ < 4) setTimeout(go, 15000); };
  // The worker is only installed once every file is in. If the line drops half-way it is thrown away, so ask again.
  const go = () => {
    if (!sw || busy || saved) return; busy = true;
    sw.register('sw.js', { updateViaCache: 'none' }).then(r => { const w = r.installing; if (w) w.onstatechange = () => { if (w.state === 'redundant') again(); }; }).catch(again);
    sw.ready.then(async () => { if (saved || !await caches.match('/', { ignoreSearch: true, ignoreVary: true })) return; saved = true; tell(); navigator.storage?.persist?.().catch(() => {}); }).catch(() => {});
  }; setTimeout(go, 4000);      // not while the game is still loading, when an old phone has no memory to spare
}
// Does the server answer? Only its own words count: a Wi-Fi login page says 200 to everything.
let missed = 0;      // one lost request (a phone just unlocked, a lift) is not the end of the internet
export async function peek(room) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000);
  try { const q = await fetch((__SCHOOL__ ? '/frost/' : '') + 'who?room=' + room, { cache: 'no-store', signal: stop.signal }); const w = q.ok ? await q.json() : null; missed = 0; heard(w ? true : [400, 429, 503].includes(q.status)); return w; } catch { if (!document.hidden && (missed++ || !navigator.onLine)) heard(false); return null; } finally { clearTimeout(t); }
}
