// Does a real notification arrive? A stand-in phone registers with Mozilla's push service, signs in to the game, and waits while another player joins a match.
// node tools/push-check.mjs [https://address-of-the-game]   (default: the local server on 8787). It signs both players out again at the end. Real friends who are signed in may hear about the test player.
import { ProxyAgent, WebSocket as WS, fetch as get } from 'undici';
import { randomBytes, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const base = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, ''), proxy = process.env.HTTPS_PROXY, dispatcher = proxy ? new ProxyAgent(proxy) : undefined, far = base.startsWith('https') ? dispatcher : undefined, S = crypto.subtle, T = new TextEncoder();
const b64 = b => Buffer.from(b).toString('base64url'), un64 = s => new Uint8Array(Buffer.from(s, 'base64url')), key = () => randomBytes(12).toString('hex'), A = key(), B = key(), tag = randomBytes(2).toString('hex');
const ask = async m => { const r = await get(base + '/friends', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify(m), dispatcher: far }); assert.equal(r.status, 200, await r.clone().text()); return r.json(); };
const wide = async (salt, k, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await S.importKey('raw', k, 'HKDF', false, ['deriveBits']), n * 8));
const pair = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), mine = new Uint8Array(await S.exportKey('raw', pair.publicKey)), auth = randomBytes(16);
async function open(data) {      // what a browser does with a sealed message
  const d = un64(data), salt = d.slice(0, 16), n = d[20], theirs = d.slice(21, 21 + n), shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, pair.privateKey, 256));
  const k = await wide(auth, shared, Buffer.concat([T.encode('WebPush: info\0'), mine, theirs]), 32), cek = await wide(salt, k, T.encode('Content-Encoding: aes128gcm\0'), 16), iv = await wide(salt, k, T.encode('Content-Encoding: nonce\0'), 12);
  const out = new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), d.slice(21 + n))); return JSON.parse(new TextDecoder().decode(out.slice(0, out.lastIndexOf(2))));
}
const heard = [], waits = [], end = setTimeout(() => { console.log('nothing arrived in time'); process.exit(1); }, 50000), next = () => heard.length ? Promise.resolve(heard.shift()) : new Promise(r => waits.push(r)), said = m => { const w = waits.shift(); w ? w(m) : heard.push(m); };
const ws = new WS('wss://push.services.mozilla.com/', { dispatcher }); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = e => no(e.error || new Error('no connection to Mozilla')); });
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.messageType === 'notification') ws.send(JSON.stringify({ messageType: 'ack', updates: [{ channelID: m.channelID, version: m.version, code: 100 }] })); said(m); }; const say = m => ws.send(JSON.stringify(m));
let bad = 0; try {
  const me = await ask({ do: 'in', key: B, name: 'Check ' + tag, color: 1 }); say({ messageType: 'hello', uaid: '', use_webpush: true, broadcasts: {} }); assert.equal((await next()).status, 200); say({ messageType: 'register', channelID: randomUUID(), key: me.push }); const r = await next(); assert.equal(r.status, 200, JSON.stringify(r)); console.log('phone registered at', new URL(r.pushEndpoint).host);
  let t = Date.now(); console.log('switched on:', JSON.stringify(await ask({ do: 'bell', key: B, sub: { endpoint: r.pushEndpoint, p256dh: b64(mine), auth: b64(auth) } }))); console.log('  arrived:', JSON.stringify(await open((await next()).data)), Date.now() - t + ' ms');
  await ask({ do: 'in', key: A, name: 'Tester ' + tag, color: 2 }); t = Date.now(); const g = new WS(`${base.replace('http', 'ws')}/zen/ws?room=T${tag}&name=Tester&color=2&key=${A}`, { dispatcher: far }); const note = await open((await next()).data); g.close(); console.log('another player joined'); console.log('  arrived:', JSON.stringify(note), Date.now() - t + ' ms'); assert.equal(note.title, `Tester ${tag} is playing`); assert.equal(note.url, `/zenith/?room=T${tag.toUpperCase()}&bell=1`);
} catch (e) { bad = 1; console.log('FAILED', e.message, e.cause?.message || ''); }
await new Promise(r => setTimeout(r, 500)); for (const k of [A, B]) await ask({ do: 'out', key: k }).catch(() => {}); clearTimeout(end); console.log(bad ? 'NOT OK' : 'OK'); process.exit(bad);
