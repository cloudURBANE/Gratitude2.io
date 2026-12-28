// Saves the game on the phone and knows whether there is internet, so Play can fall back to solo.
let cut = !navigator.onLine, saved = false, tell = () => {};
export const offline = () => cut || !navigator.onLine, isSaved = () => saved;
export function heard(ok) { if (cut !== !ok) { cut = !ok; tell(); } }
export function keep(changed) {
  tell = changed; addEventListener('online', () => heard(true)); addEventListener('offline', () => heard(false));
  if (window.SOLO_ONLY || !navigator.serviceWorker) return;
  navigator.serviceWorker.ready.then(() => { saved = true; tell(); navigator.storage?.persist?.().catch(() => {}); }).catch(() => {});
  const go = (n = 0) => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => { console.warn('offline', e); if (n < 3) setTimeout(go, 15000, n + 1); }); setTimeout(go, 4000);      // not while the game is still loading, when an old phone has no memory to spare
}
