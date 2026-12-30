// Who plays this game. A name is a person; a phone signs in by typing the name once and is known by its key from then on. No passwords: this is for family and friends.
// When somebody joins a match, everyone else who asked for it gets a notification.
import { cleanName, realName } from '../shared/names.js';
import { newKeys, send, goodSub } from './push.js';
const MIN = 60000, HOUR = 60 * MIN, AWAY = 30 * MIN;      // AWAY: gone this long, coming back is news again. A dropped signal or a change of map is not
const MOST = 300, PHONES = 8, OLD = 90 * 24 * HOUR;       // people in all, phones each
const MAPS = { '': 'the Bunker', frostbell: 'Frostbell', zenith: 'Zenith City' }, low = n => n.normalize('NFKC').toLowerCase();
const goodKey = k => typeof k === 'string' && /^[0-9a-f]{24}$/.test(k);

export class Friends {
  constructor(store, { now = Date.now, push = send } = {}) { Object.assign(this, { store, now, push, people: new Map(), phones: new Map(), spent: {} }); }
  // people: id -> { name, color, made, seen, told }. phones: key -> { p: whose, sub, seen }. Kept in memory, written through to disk.
  async load() {
    for (const [k, v] of await this.store.list({ prefix: 'p:' })) this.people.set(k.slice(2), v); for (const [k, v] of await this.store.list({ prefix: 'd:' })) this.phones.set(k.slice(2), v);
    this.keys = await this.store.get('keys'); if (!this.keys) await this.store.put('keys', this.keys = await newKeys()); return this;
  }
  allow(what, n, per) { const t = this.now(), s = this.spent[what]; if (!s || t - s.at > per) this.spent[what] = { at: t, n: 0 }; return ++this.spent[what].n <= n; }
  save(kind, id) { const v = (kind === 'p:' ? this.people : this.phones).get(id); return v ? this.store.put(kind + id, v) : this.store.delete(kind + id); }
  find(name) { const n = low(name); for (const [id, p] of this.people) if (low(p.name) === n) return id; }
  phonesOf(id) { return [...this.phones].filter(([, d]) => d.p === id); }
  async drop(key) { const d = this.phones.get(key); if (!d) return; this.phones.delete(key); await this.save('d:', key); if (!this.phonesOf(d.p).length) { this.people.delete(d.p); await this.save('p:', d.p); } }      // a name nobody uses any more is free again

  async ask(m, site) {
    if (!goodKey(m.key)) return { status: 400 }; if (!this.allow('ask', 300, MIN)) return { status: 429 };
    if (m.do === 'in') return this.signIn(m); if (m.do === 'bell') return this.bell(m, site); if (m.do === 'out') { await this.drop(m.key); return { ok: true }; } return { status: 400 };
  }
  async signIn({ key, name: said, color, mine }) {
    const name = realName(said), t = this.now(); if (!name) return { status: 400 }; color = Number.isInteger(color) && color >= 0 && color < 8 ? color : 0;
    let id = this.find(name); const d = this.phones.get(key);
    if (id && d?.p !== id && mine !== true) return { taken: this.people.get(id).name };      // somebody else, or the same person on another phone: ask
    if (!id) {
      if (!this.allow('new', 40, HOUR)) return { status: 429 };
      if (this.people.size >= MOST) { const old = [...this.people].filter(([i, p]) => t - Math.max(p.seen, p.made) > OLD && !this.phonesOf(i).some(([, d]) => d.sub)).sort((a, b) => a[1].seen - b[1].seen)[0]; if (!old) return { status: 507 }; for (const [k] of this.phonesOf(old[0])) await this.drop(k); }
      id = crypto.randomUUID().replace(/-/g, ''); this.people.set(id, { name, color, made: t, seen: 0, told: 0 });
    }
    const p = this.people.get(id); if (d?.p === id) Object.assign(p, { name, color });      // on a new phone they get the scarf they already wear
    await this.save('p:', id);
    if (d && d.p !== id) { const { sub } = d; await this.drop(key); this.phones.set(key, { p: id, sub, seen: t }); } else this.phones.set(key, { ...d, p: id, seen: t }); await this.save('d:', key);
    for (const [k] of this.phonesOf(id).filter(([k]) => k !== key).sort((a, b) => b[1].seen - a[1].seen).slice(PHONES - 1)) await this.drop(k);
    return { name: p.name, color: p.color, bell: !!this.phones.get(key).sub, push: this.keys.pub };
  }
  async bell({ key, sub }, site) {
    const d = this.phones.get(key); if (!d) return { status: 404 };
    if (!sub) { delete d.sub; await this.save('d:', key); return { bell: false }; }
    sub = { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth }; if (!goodSub(sub)) return { status: 400 };
    const fresh = d.sub?.endpoint !== sub.endpoint; for (const [k, o] of this.phones) if (k !== key && o.sub?.endpoint === sub.endpoint) { delete o.sub; await this.save('d:', k); }
    d.sub = sub; await this.save('d:', key); if (!fresh) return { bell: true };
    if (!this.allow('hello', 40, HOUR)) return { bell: true };      // the first one proves at once that it works
    const r = await this.tell(key, { title: 'Notifications are on', body: 'You will hear when friends or family are playing.', url: '/', tag: 'hello' }, site); return { bell: r !== 'gone', sent: r === 'sent' };
  }
  async tell(key, note, site) {
    const d = this.phones.get(key); if (!d?.sub) return 'gone'; const { endpoint } = d.sub; let r = 'failed'; try { r = await this.push(d.sub, JSON.stringify(note), { keys: this.keys, site, topic: note.tag }); } catch (e) { console.error('push', e?.message); }
    if (r === 'gone' && d.sub?.endpoint === endpoint) { delete d.sub; await this.save('d:', key); } return r;
  }

  // A player has joined a match. here: the phones already in that match, who can see for themselves
  async playing({ key, name, color, map = '', room = '', here = [], site }) {
    if (!goodKey(key)) return 0; if (!this.phones.has(key)) { const r = await this.signIn({ key, name, color }); if (!r.name) return 0; }      // signing in did not get through earlier
    const id = this.phones.get(key).p, p = this.people.get(id), t = this.now(), news = t - Math.max(p.seen, p.told) > AWAY; p.seen = t; if (news) p.told = t; await this.save('p:', id);
    if (!news || !this.allow('news', 60, HOUR)) return 0;
    const code = room && room !== 'DOJO' ? room : '', q = new URLSearchParams({ ...code && { room: code }, bell: 1 }), note = { title: `${p.name} is playing`, body: `${MAPS[map] ?? 'Online'}${code ? ', room ' + code : ''}. Tap to join.`, url: `/${map ? map + '/' : ''}?${q}`, tag: id };
    const inside = new Set(here), out = [...this.phones].filter(([k, d]) => d.sub && d.p !== id && !inside.has(k)).slice(0, 45);      // one call may reach out 50 times
    return (await Promise.all(out.map(([k]) => this.tell(k, note, site)))).filter(r => r === 'sent').length;
  }
  async left(key) { const d = this.phones.get(key), p = d && this.people.get(d.p); if (p) { p.seen = this.now(); await this.save('p:', d.p); } }
}
