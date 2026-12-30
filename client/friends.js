// Who is playing on this phone. The name is typed once: from then on the phone is signed in, and it can be told when friends or family play.
// Nothing here may ever stand in the way of a match: without an answer from the server the name counts on this phone, and is handed in later.
import { store } from './state.js';
import { offline } from './offline.js';
import { realName } from '../shared/names.js';
const SOLO = !!window.SOLO_ONLY, sw = !SOLO && navigator.serviceWorker, un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const playerKey = () => { let k = store.get('key'); if (!k) { k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); store.set('key', k); } return k; };
async function ask(m) {
  if (SOLO) return null; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
  try { const r = await fetch('/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: playerKey(), ...m }), signal: stop.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(t); }
}

/* ================= the name ================= */
export const myName = () => realName(store.get('me', ''));      // '' until somebody has said who they are
export { realName };
// 'in': known by the server. 'taken': somebody has that name, is it you? 'later': no answer, the name holds on this phone. ok(): the screen it was asked on is still there
export async function signIn(name, color, mine) {
  const a = await ask({ do: 'in', name, color, mine: !!mine }); if (a?.taken) return { is: 'taken', name: a.taken };
  store.set('me', a?.name || name); store.set('name', a?.name || name); store.set('due', !a?.name); if (a?.push) store.set('push', a.push); if (a?.name) sync(a.bell); return { is: a?.name ? 'in' : 'later', color: a?.color };
}
// Every time the game opens: hand in a name the server has not heard yet, and keep the notifications of this phone alive
export async function check(color) { const name = myName(); return name && !offline() ? signIn(name, color) : null; }

/* ================= notifications ================= */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
// 'none': this phone cannot. 'install': an iPhone only allows it for a game on the Home Screen. 'blocked': switched off in the phone's settings
export function bell() {
  if (SOLO) return 'none'; if (IOS && !installed()) return 'install'; if (!sw || !window.PushManager || !window.Notification) return 'none';
  if (Notification.permission === 'denied') return 'blocked'; return Notification.permission === 'granted' && store.get('bell') ? 'on' : 'off';
}
const pack = s => { const j = s.toJSON(); return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; };
async function subscribe() {
  const push = store.get('push'); if (!push) return null; const key = un64(push); await sw.register('/sw.js', { updateViaCache: 'none' });
  const r = await Promise.race([sw.ready, new Promise((_, no) => setTimeout(no, 60000, new Error('slow')))]); let s = await r.pushManager.getSubscription(); const has = s?.options?.applicationServerKey && new Uint8Array(s.options.applicationServerKey);
  if (has && (has.length !== key.length || has.some((v, i) => v !== key[i]))) { await s.unsubscribe(); s = null; } return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}
// Call it inside a tap: a phone only asks its owner then
export async function ringOn(color) {
  try {
    if (await Notification.requestPermission() !== 'granted') return bell(); if (!store.get('push')) await signIn(myName(), color);
    const s = await subscribe(), a = s && await ask({ do: 'bell', sub: pack(s) }); store.set('bell', !!a?.bell); return a?.bell ? 'on' : 'failed';
  } catch (e) { console.error('bell', e); return 'failed'; }
}
export async function ringOff() { store.set('bell', false); await ask({ do: 'bell', sub: null }); try { const r = await sw.getRegistration('/'); await (await r?.pushManager.getSubscription())?.unsubscribe(); } catch {} return bell(); }
async function sync(known) {
  if (bell() !== 'on') { if (known) ask({ do: 'bell', sub: null }); return; }
  try { const s = await subscribe(), p = s && pack(s); if (p && (!known || store.get('sub') !== p.endpoint)) { const a = await ask({ do: 'bell', sub: p }); if (a?.bell) store.set('sub', p.endpoint); } } catch (e) { console.error('bell', e); }
}
// A notification was tapped while the game is open: go there, unless a match is on
export function onTap(go) { if (sw) sw.addEventListener('message', e => { if (typeof e.data?.go === 'string') go(e.data.go); }), sw.startMessages?.(); }
