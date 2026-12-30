// The list of friends and the notifications (worker/friends.js, worker/push.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Friends } from '../worker/friends.js';
import { seal, sign, newKeys, goodSub, un64, b64 } from '../worker/push.js';
import { realName } from '../shared/names.js';
const key = n => String(n).padStart(24, 'a'), MIN = 60000, SITE = 'https://game.example', S = crypto.subtle;
class Disk extends Map { async get(k) { return structuredClone(super.get(k)); } async put(k, v) { super.set(k, structuredClone(v)); } async delete(k) { return super.delete(k); } async list({ prefix }) { return new Map([...this].filter(([k]) => k.startsWith(prefix))); } }
const phone = n => ({ endpoint: 'https://web.push.apple.com/' + n, p256dh: b64(Uint8Array.from({ length: 65 }, (_, i) => i ? n : 4)), auth: b64(new Uint8Array(16)) });
async function make(disk = new Disk()) { const t = { now: 1e12, out: [], answer: 'sent' }; t.disk = disk; t.f = await new Friends(disk, { now: () => t.now, push: async (sub, text) => { t.out.push([+sub.endpoint.split('/').pop(), JSON.parse(text)]); return t.answer; } }).load(); t.in = (k, name, mine) => t.f.ask({ do: 'in', key: key(k), name, color: 1, mine }, SITE); t.bell = k => t.f.ask({ do: 'bell', key: key(k), sub: phone(k) }, SITE); t.plays = (k, more) => t.f.playing({ key: key(k), name: 'x', color: 0, site: SITE, ...more }); return t; }

test('a name is typed once: the phone is signed in, also after a restart', async () => {
  const t = await make(); assert.equal((await t.in(1, ' Kyle ')).name, 'Kyle'); const again = await make(t.disk); assert.equal((await again.in(1, 'Kyle')).name, 'Kyle'); assert.equal(again.f.people.size, 1); assert.equal(again.f.keys.pub, t.f.keys.pub, 'the signing keys are kept');
  for (const bad of ['', '  ', '...', 'Ninja', 'Ninja 42']) assert.equal((await t.in(2, bad)).status, 400); assert.equal(realName('<b>Zoë'), 'bZoë'); assert.equal((await t.f.ask({ do: 'in', key: 'short', name: 'Max' })).status, 400);
});
test('a name in use is asked about, and one tap brings the second phone in', async () => {
  const t = await make(); await t.in(1, 'Kyle'); assert.deepEqual(await t.in(2, 'KYLE'), { taken: 'Kyle' }); assert.equal(t.f.phones.size, 1); const r = await t.in(2, 'kyle', true); assert.equal(r.name, 'Kyle'); assert.equal(t.f.people.size, 1); assert.equal(t.f.phones.size, 2);
});
test('two children on one tablet: the name changes hands and nothing is left behind', async () => {
  const t = await make(); await t.in(1, 'Ann'); await t.bell(1); await t.in(1, 'Ben'); assert.deepEqual([...t.f.people.values()].map(p => p.name), ['Ben']); assert.ok(t.f.phones.get(key(1)).sub, 'the tablet still wants notifications'); assert.equal((await t.in(1, 'Ann')).name, 'Ann');
});
test('joining a match tells the others, once', async () => {
  const t = await make(); for (const [k, n] of [[1, 'Kyle'], [2, 'Mom'], [3, 'Sam'], [4, 'Quiet']]) await t.in(k, n); await t.in(5, 'Kyle', true); for (const k of [1, 2, 3, 5]) assert.equal((await t.bell(k)).bell, true); assert.equal(t.out.length, 4, 'each phone gets proof that it works'); t.out.length = 0;
  assert.equal(await t.plays(1, { map: 'zenith', room: 'DOJO', here: [key(1), key(3)] }), 1); const [[to, note]] = t.out; assert.equal(to, 2, 'not Kyle himself, not Sam who is already inside'); assert.deepEqual([note.title, note.body, note.url], ['Kyle is playing', 'Zenith City. Tap to join.', '/zenith/?bell=1']);
  t.out.length = 0; t.now += 5 * MIN; await t.f.left(key(1)); t.now += 10 * MIN; assert.equal(await t.plays(1), 0, 'a dropped signal is not news'); t.now += 200 * MIN; await t.f.left(key(1)); t.now += 20 * MIN; assert.equal(await t.plays(1), 0, 'nor is a new map after a long match');
  await t.f.left(key(1)); t.now += 31 * MIN; assert.equal(await t.plays(1, { room: 'PALS' }), 2, 'Mom and Sam, not his own second phone'); assert.equal(t.out[0][1].url, '/?room=PALS&bell=1'); assert.match(t.out[0][1].body, /the Bunker, room PALS/);
});
test('a phone that removed the game is forgotten, switching off is honored, and a join signs in who was missed', async () => {
  const t = await make(); await t.in(1, 'Kyle'); await t.in(2, 'Mom'); await t.bell(2); t.answer = 'gone'; assert.equal(await t.plays(1), 0); assert.equal(t.f.phones.get(key(2)).sub, undefined);
  t.answer = 'sent'; await t.bell(2); await t.f.ask({ do: 'bell', key: key(2), sub: null }); t.now += 60 * MIN; assert.equal(await t.plays(1), 0); await t.bell(2); assert.equal(await t.plays(7, { name: 'Late' }), 1); assert.ok(t.f.find('late')); assert.equal(await t.plays(8, { name: 'Kyle' }), 0, 'a name of somebody else is not taken over'); assert.equal(await t.plays(9, { name: 'Ninja 42' }), 0);
});
test('only real push services are ever called', () => {
  assert.ok(goodSub(phone(1))); for (const endpoint of ['http://web.push.apple.com/x', 'https://evil.com/x', 'https://push.apple.com.evil.com/x', 'https://web.push.apple.com:8443/x', 'https://a@fcm.googleapis.com/x', 'nonsense', null]) assert.equal(goodSub({ ...phone(1), endpoint }), false, String(endpoint)); assert.equal(goodSub({ ...phone(1), auth: 'AA' }), false);
});
test('messages are sealed exactly as the standard shows (RFC 8291, appendix A)', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', raw = un64(pub), jwk = { kty: 'EC', crv: 'P-256', x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)) }, E = { name: 'ECDH', namedCurve: 'P-256' };
  const own = { publicKey: await S.importKey('jwk', jwk, E, true, []), privateKey: await S.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, E, true, ['deriveBits']) };
  const out = await seal('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, own, un64('DGv6ra1nlYgDCS1FRnbzlw'));
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('and signed so that a push service can check them (RFC 8292)', async () => {
  const keys = await newKeys(), h = await sign(keys, 'https://web.push.apple.com/abc', SITE), [, a, b, c, k] = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h), claims = JSON.parse(new TextDecoder().decode(un64(b))); assert.equal(claims.aud, 'https://web.push.apple.com'); assert.equal(claims.sub, SITE); assert.ok(claims.exp * 1000 - Date.now() < 86400000);
  assert.ok(await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, await S.importKey('raw', un64(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), un64(c), new TextEncoder().encode(a + '.' + b)));
});
