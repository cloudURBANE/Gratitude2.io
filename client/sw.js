// Keeps the whole game on the phone, so it opens and plays without a signal. The build fills in the version and the file list.
const BUILD = '__BUILD__', FILES = /*FILES*/{}, NAME = 'nvd-' + BUILD, MATCH = { ignoreVary: true };
const url = p => p + '?v=' + FILES[p], mine = async p => (await (await caches.open(NAME)).match(url(p), MATCH)) || caches.match(url(p), MATCH);

// All files or none. Each is asked for by its hash, so a half-finished deploy can never be saved as a mix of two versions,
// and whatever the page or the last version already fetched is not downloaded again.
self.addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(NAME);
  await Promise.all(Object.keys(FILES).map(async p => {
    if (await box.match(url(p), MATCH)) return; const old = p !== '/' && await caches.match(url(p), MATCH);
    const r = old || await fetch(url(p)); if (!r.ok) throw new Error(p + ' ' + r.status); await box.put(url(p), r);
  }));
  await self.skipWaiting();
})().catch(async e => { if (e?.name === 'QuotaExceededError') await caches.delete(NAME); throw e; })));      // a full phone gets its space back

// The version before this one stays too: a page that is still loading may be asking for its files.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('nvd-') && k !== NAME); for (const k of old.slice(0, -1)) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/index.html' ? '/' : u.pathname; if (!(p in FILES)) return;      // rooms, who is inside and the film go straight to the network
  if (r.mode === 'navigate') e.respondWith(page(r));
  else if (u.searchParams.has('v')) e.respondWith(caches.match(p + '?v=' + u.searchParams.get('v'), MATCH).then(q => q || fetch(r)));
  else e.respondWith(fetch(r).catch(async () => (await mine(p)) || Response.error()));
});
// The newest page when the network answers quickly, or friends would play different versions. Otherwise the saved one.
async function page(r) {
  const saved = await mine('/'), net = fetch(r); if (!saved) return net; net.catch(() => {});
  if (navigator.onLine === false) return saved;
  const late = new Promise(ok => setTimeout(ok, 3000)); try { const q = await Promise.race([net, late]); if (q?.ok) return q; } catch {} return saved;
}
