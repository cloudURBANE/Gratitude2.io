// Keeps the whole game on the phone, so it opens and plays without a signal. The build fills in the version and the file list.
const BUILD = '__BUILD__', FILES = /*FILES*/{}, NAME = 'nvd-' + BUILD, MATCH = { ignoreVary: true };
const url = p => p + '?v=' + FILES[p], find = q => caches.match(q, MATCH).catch(() => {});      // storage can be refused or wiped at any time: then everything simply comes from the network

// Every file is asked for by its hash, so a half-finished deploy can never be saved as a mix of two versions, and whatever the page
// or the last version already fetched is not downloaded again. The page goes in last: a box that has it is complete.
async function fill() {
  const box = await caches.open(NAME), add = async p => { if (await box.match(url(p), MATCH)) return; const r = p !== '/' && await find(url(p)) || await fetch(url(p)); if (!r.ok) throw new Error(p + ' ' + r.status); await box.put(url(p), r); };
  try { await Promise.all(Object.keys(FILES).filter(p => p !== '/').map(add)); await add('/'); } catch (e) { if (e.name === 'QuotaExceededError') await caches.delete(NAME); throw e; }
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));

// The last complete version before this one stays too: a page that is still loading may be asking for its files.
self.addEventListener('activate', e => e.waitUntil((async () => {
  let spare = 0; for (const k of (await caches.keys()).filter(k => k.startsWith('nvd-') && k !== NAME).reverse()) if (spare || !await (await caches.open(k)).match('/', { ignoreSearch: true, ignoreVary: true })) await caches.delete(k); else spare = 1;
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const p = u.pathname === '/index.html' ? '/' : u.pathname; if (!(p in FILES)) return;      // rooms, who is inside and the film go straight to the network
  if (r.mode === 'navigate') e.respondWith(page(e, r, u.searchParams));
  else if (u.searchParams.has('v')) e.respondWith(find(p + '?v=' + u.searchParams.get('v')).then(q => q || fetch(r)));
  else e.respondWith(fetch(r).catch(async () => (await find(url(p))) || Response.error()));
});
// The newest page when the network answers quickly, or friends would play different versions. Otherwise the saved one.
// A newer page is told that an older game is at hand (hasSaved), and comes back with ?saved when the rest of it does not arrive.
async function page(e, r, q) {
  const saved = await find(url('/')); if (!saved) { e.waitUntil(fill().catch(() => {})); return fetch(r); }
  if (navigator.onLine === false || q.has('saved')) return saved;
  const fresh = async () => {
    const n = await fetch(r); if (!n.ok || (n.headers.get('ETag') || '').includes(FILES['/'])) return saved;
    const t = await n.text(); return t.includes('game.js?v=') ? new Response(t.replace('<head>', '<head><script>hasSaved=1</script>'), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : saved;      // a Wi-Fi login page is not the game
  };
  return Promise.race([fresh().catch(() => saved), new Promise(ok => setTimeout(ok, q.has('new') ? 9000 : 3000, saved))]);
}

// A friend or somebody from the family is playing. The words come from our own server (worker/friends.js)
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'Ninjas vs Mega Dragons', { body: m.body || 'Somebody is playing. Tap to join.', tag: m.tag || 'play', renotify: true, icon: '/icon-180.png', badge: '/icon-180.png', data: m.url || '/' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL(e.notification.data || '/', location.origin), to = u.origin === location.origin ? u.href : location.origin + '/';
  e.waitUntil((async () => { const c = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0]; if (!c) return self.clients.openWindow(to); c.postMessage({ go: to }); return c.focus(); })());
});
