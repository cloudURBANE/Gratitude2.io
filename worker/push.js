// Web push without a library: a message sealed for one phone (RFC 8291) and signed as coming from this game (RFC 8292).
const text = new TextEncoder(), S = crypto.subtle, CURVE = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' };
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...p) => { const out = new Uint8Array(p.reduce((n, q) => n + q.length, 0)); let i = 0; for (const q of p) { out.set(q, i); i += q.length; } return out; };
const stretch = async (salt, key, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));

// The pair of keys that says "this is the game". Made once and kept: a phone only takes messages signed by the pair it signed up with.
export async function newKeys() { const k = await S.generateKey(SIGN, true, ['sign', 'verify']); return { pub: b64(await S.exportKey('raw', k.publicKey)), jwk: await S.exportKey('jwk', k.privateKey) }; }

export async function seal(message, sub, own, salt = crypto.getRandomValues(new Uint8Array(16))) {      // own, salt: only the test gives them
  own ||= await S.generateKey(CURVE, true, ['deriveBits']); const theirs = un64(sub.p256dh), mine = new Uint8Array(await S.exportKey('raw', own.publicKey));
  const shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', theirs, CURVE, false, []) }, own.privateKey, 256));
  const key = await stretch(un64(sub.auth), shared, join(text.encode('WebPush: info\0'), theirs, mine), 32), lock = await stretch(salt, key, text.encode('Content-Encoding: aes128gcm\0'), 16), iv = await stretch(salt, key, text.encode('Content-Encoding: nonce\0'), 12);
  const body = await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', lock, 'AES-GCM', false, ['encrypt']), join(text.encode(message), [2]));
  return join(salt, [0, 0, 16, 0, mine.length], mine, new Uint8Array(body));
}
export async function sign(keys, endpoint, site, now = Date.now()) {
  const part = o => b64(text.encode(JSON.stringify(o))), head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43200, sub: site });
  return `vapid t=${head}.${b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, await S.importKey('jwk', keys.jwk, SIGN, false, ['sign']), text.encode(head)))}, k=${keys.pub}`;
}

// Only the makers of phones and browsers: a made-up address must not turn this server into a way to call others.
const HOSTS = /^(([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
export function goodSub(s) {
  try { const u = new URL(s.endpoint), key = un64(s.p256dh), auth = un64(s.auth); return u.protocol === 'https:' && !u.port && !u.username && HOSTS.test(u.hostname) && s.endpoint.length < 1000 && key.length === 65 && key[0] === 4 && auth.length === 16; } catch { return false; }
}
// 'sent', 'gone' (the phone turned it off or removed the game) or 'failed'
export async function send(sub, message, { keys, site, topic, ttl = 1800 }) {
  const r = await fetch(sub.endpoint, { method: 'POST', headers: { Authorization: await sign(keys, sub.endpoint, site), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'high', ...topic && { Topic: topic } }, body: await seal(message, sub), signal: AbortSignal.timeout(10000) });
  if (r.ok) return 'sent'; if (r.status === 404 || r.status === 410) return 'gone';
  console.error('push', new URL(sub.endpoint).hostname, r.status, (await r.text().catch(() => '')).slice(0, 200)); return 'failed';
}
