/* Playing together. One phone (the host) runs the infected, the dragons and the rounds and tells the others twelve times a second; everyone moves
   themselves, and hits travel to the host. If the host leaves or its screen goes dark, the room picks another and the night goes on. */
"use strict";
const NVD = { get(k, d) { try { return JSON.parse(localStorage.getItem('nvd.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('nvd.' + k, JSON.stringify(v)); } catch (e) { } } };
const SCARF = ['#e23d3d', '#2f8fe8', '#3fbf57', '#f2b72b', '#a35bea', '#f07a2a', '#20c2bd', '#f06fae'], IST = ['rise', 'go', 'cling', 'crawl', 'air'], DST = ['away', 'flyby', 'orbit', 'dive', 'approach', 'land', 'perch', 'leave', 'toLake', 'drop', 'stand'];
const FAR = ['roar', 'hurtroar', 'inhale', 'bell', 'moan', 'click', 'snarl'], r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000, fin = (a, n) => Array.isArray(a) && a.length >= n && a.every(x => x === null || Array.isArray(x) || typeof x === 'string' || Number.isFinite(x)), vec = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
const roomOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), HERE = () => new URL('../', location.href);

class Net {
  constructor(g, room) { this.g = g; this.room = room; this.id = 0; this.host = 0; this.mates = new Map(); this.ev = []; this.hits = []; this.shots = 0; this.cuts = 0; this.t = 0; this.last = 0; this.tries = 0; this.ok = false; this.off = false; this.key = NVD.get('key') || (() => { const k = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); NVD.set('key', k); return k; })(); }
  get lead() { return this.host === this.id; }
  /* resolves once the room has answered, or false if it does not */
  open() {
    return new Promise(done => {
      const u = new URL('frost/ws', HERE()); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = new URLSearchParams({ room: this.room || 'DOJO', name: NVD.get('name', ''), color: NVD.get('color', 0), key: this.key }); let ws; try { ws = this.ws = new WebSocket(u); } catch (e) { return done(false); }
      const slow = setTimeout(() => { done(false); if (!this.ok) ws.close(); }, 6000); ws.onmessage = e => { if (ws !== this.ws) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m[0] === 'full') { this.full = true; clearTimeout(slow); return done(false); } if (m[0] === 'you') { clearTimeout(slow); this.ok = true; this.tries = 0; } try { this.on(m); } catch (x) { console.error('net', x); } if (m[0] === 'you') done(true); };
      ws.onclose = e => { clearTimeout(slow); done(false); if (ws !== this.ws || this.off) return; const was = this.ok; const lead = this.lead; this.ok = false; for (const m of this.mates.values()) m.drop(); this.mates.clear(); this.host = this.id; if (was && !lead) this.g.takeWorld(); if (e.code === 4000 || this.full) return this.g.alone('This room is open on another screen.'); if (was || this.tries) { if (was) this.g.tip('Connection lost. The night goes on while we try again.', 5); if (this.tries++ < 40) this.rt = setTimeout(() => this.open(), Math.min(8000, 800 * this.tries)); } };
    });
  }
  close() { this.off = true; clearTimeout(this.rt); for (const m of this.mates.values()) m.drop(); this.mates.clear(); if (this.ws) this.ws.close(1000); this.g.net = null; }
  send(m) { if (this.ok && this.ws.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(JSON.stringify(m)); }
  to(id, ...m) { this.send(['@', id, ...m]); }
  shot() { this.shots++; }
  /* ---- what comes in ---- */
  on(m) {
    const g = this.g; if (m[0] === 'you') { for (const q of this.mates.values()) q.drop(); this.mates.clear(); this.id = m[1]; for (const [id, n, c] of m[3]) if (id !== this.id) this.mates.set(id, new Mate(g, id, n, c)); const was = this.host; this.host = m[2]; this.fresh = !this.lead; if (was && !this.lead) g.yieldWorld(); return; }
    if (m[0] === 'in') { this.mates.get(m[1])?.drop(); this.mates.set(m[1], new Mate(g, m[1], m[2], m[3])); g.tip(m[2] + ' is here.', 4); g.snd('latch'); return; } if (m[0] === 'out') { const q = this.mates.get(m[1]); if (q) { g.tip(q.name + ' has left.', 4); q.drop(); this.mates.delete(m[1]); } return; }
    if (m[0] === 'host') { const was = this.lead; this.host = m[1]; if (this.lead && !was) g.takeWorld(); else if (was && !this.lead) g.yieldWorld(); return; }
    const [from, k, ...a] = m, q = this.mates.get(from); if (!q) return;
    if (k === 'p') { if (fin(a, 11)) q.hear(a); if (this.lead && Array.isArray(a[11])) for (const h of a[11].slice(0, 12)) this.hit(q, h); }
    else if (k === 's') { if (from === this.host && !this.lead) g.applyWorld(a); }
    else if (k === 'dmg') { if (from === this.host && Number.isFinite(a[0])) { g.damage(clamp(a[0], 0, 60), vec(a[1]) ? a[1] : null); if (vec(a[2])) g.pl.v = add(g.pl.v, a[2]); } }
    else if (k === 'cut') { if (from === this.host) g.snapWire(a[0]); }
    else if (k === 'k') { if (from === this.host) { const n = clamp(a[0] | 0, 0, 200); g.kills++; g.pl.alloy += n; g.pop('+' + n); g.snd('coin'); g.mark(true); } }
    else if (k === 'kn') { if (vec(a[0]) && vec(a[1])) g.ghostKunai(a[0], a[1]); }
    else if (k === 'bell') { if (this.lead) g.ring(); } else if (k === 'again') { if (this.lead && g.mode === 'over') g.start(g.round0 || 1); }
  }
  hit(q, h) {
    const g = this.g; if (h[0] === 'i') { const [, slot, d, at, hot, dir, small] = h, i = g.slot(slot); if (!i || !i.on || i.dead || !vec(at) || !vec(dir) || !Number.isFinite(d)) return; if (i.hurt(clamp(d, 0, 120), at, !!hot, dir, !!small)) this.to(q.id, 'k', (i.stalk ? 25 : 10) + (hot ? 5 : 0)); }
    else if (h[0] === 'd') { const [, big, d, b, at, hot, small] = h, D = big ? g.dread : g.sky; if (D.vis && vec(at) && Number.isFinite(d) && b >= 0 && b < D.rig.n) g.hurtDragon(D, clamp(d, 0, 120), b, at, !!hot, !!small); }
  }
  /* ---- what goes out ---- */
  step(dt) {
    this.t += dt; if (this.t < .066) return; this.t = 0; const g = this.g, p = g.pl, w = p.wire && p.wire.on ? p.wire.p.map(r2) : p.wire ? 1 : 0; this.send(['p', ...p.p.map(r2), r3(p.yaw), r3(p.pitch), (p.dead ? 1 : 0) | (p.show === 'gun' ? 2 : 0) | (p.lit ? 4 : 0) | (p.gr ? 0 : 8) | (TOUCH ? 16 : 0), this.shots, this.cuts, w, Math.round(p.hp), r2(p.sig), this.hits.splice(0, 12)]); if (this.hits.length > 24) this.hits.length = 0;
    if (this.lead && this.mates.size && (this.odd = !this.odd)) this.send(['s', ...g.packWorld()]);
  }
}

/* ---- a friend, as you see them ---- */
class Mate {
  constructor(g, id, name, color) {
    this.g = g; this.id = id; this.name = String(name).slice(0, 14); this.color = SCARF[color] || SCARF[0]; this.p = [4, 0, -11.5]; this.to = null; this.v = [0, 0, 0]; this.eye = [4, 1.6, -11.5]; this.yaw = this.pitch = this.ph = 0; this.fl = 2; this.dead = false; this.hp = 100; this.sig = 0; this.wire = null; this.shots = this.cuts = 0; this.cutT = 9; this.kick = 0; this.sp = 0; this.on = false; this.q = Q.id(); this.sc = 1;
    const G = g.gfx, M = g.mateMats(), scarf = G.uber('scarf' + id, { tint: [1, 3, 5].map(i => (parseInt(this.color.slice(i, i + 2), 16) / 255) ** 2.2 * .8), rough: .85, n: g.gfx.tex.weave_n, bump: .8, two: true }); this.rig = new Rig(g.infM.worker.m.bones); this.lit = new Lit(g.world); this.ud = { B: this.rig.B, amb: this.lit.amb, vis: this.lit.vis, wd: new Float32Array(24), fx: [0, 0, 0, 0] }; this.meshes = Object.values(G.build(g.infM.worker.m, M.body, ['deadeye', 'leather', 'worker_fit', 'worker_skin'])); G.cast(this.meshes, this.rig.n);
    this.gun = ['m/glock.fbm', 'm/glock_s.fbm', 'm/glock_m.fbm'].flatMap(f => Object.values(G.build(g.fbms[f], M.gun))); this.kat = Object.values(G.build(g.fbms['m/katana.fbm'], M.kat)); this.hot = G.build(g.fbms['m/katana.fbm'], M.hot, ['blade']).blade; const MB = BABYLON.MeshBuilder, S = G.scene;
    const n1 = MB.CreateTorus('sc', { diameter: .19, thickness: .085, tessellation: 22 }, S); n1.scaling.y = 1.25; n1.bakeCurrentTransformIntoVertices(); this.neck = n1; this.tail = []; for (let i = 0; i < 6; i++) { const b = MB.CreateBox('st', { width: .13 - i * .008, height: .135, depth: .014 }, S); this.tail.push({ m: b, p: [4, 1.4, -11.5], o: [4, 1.4, -11.5] }); } for (const m of [n1, ...this.tail.map(t => t.m)]) m.material = scarf; this.cl = [n1, ...this.tail.map(t => t.m)]; this.cable = g.wireM.clone('w' + id); this.cable.rotationQuaternion = new BABYLON.Quaternion();
    this.all = [...this.meshes, ...this.gun, ...this.kat, this.hot, ...this.cl, this.cable]; for (const m of this.all) { m.ud = this.ud; m.alwaysSelectAsActiveMesh = true; m.isPickable = false; m.setEnabled(false); } this.tag = document.createElement('div'); this.tag.className = 'mate'; const b = document.createElement('b'), i = document.createElement('i'); b.textContent = this.name; this.tag.style.setProperty('--c', this.color); this.bar = document.createElement('u'); i.append(this.bar); this.tag.append(b, i); $('mates').append(this.tag);
  }
  drop() { this.g.gfx.uncast(this.meshes); this.all.forEach(m => m.dispose()); this.tag.remove(); this.gone = true; }
  hear(a) {
    const g = this.g, to = [a[0], a[1], a[2]], n = performance.now(), d = this.to ? clamp((n - this.at) / 1000, .03, .5) : 0; if (d) this.v = mix3(this.v, mul(sub(to, this.to), 1 / d), .5); else this.p = to.slice(); if (dist(this.p, to) > 7) this.p = to.slice(); this.to = to; this.at = n; this.tyaw = a[3]; this.tpitch = a[4]; const was = this.dead; this.fl = a[5]; this.dead = !!(a[5] & 1); if (this.dead && !was) g.tip(this.name + ' is down. Stand close to lift them up.', 6);
    if (this.on) { const s = clamp(a[6] - this.shots, 0, 4); if (s && a[6] > this.shots) this.burst = (this.burst || 0) + s; if (a[7] > this.cuts) { this.cutT = 0; this.cutK = a[7] % 3; g.snd_.play('slash', this.eye, 1); } } this.shots = a[6]; this.cuts = a[7]; this.wire = Array.isArray(a[8]) && vec(a[8]) ? { on: true, p: a[8] } : null; this.hp = a[9]; this.sig = clamp(a[10]); this.on = true;
  }
  step(dt) {
    if (!this.on) return; const g = this.g, late = (performance.now() - this.at) / 1000, k = ek(12, dt), aim = add(this.to, this.v, Math.min(late, .15)); this.p = mix3(this.p, aim, k); let dy = this.tyaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * ek(14, dt); this.pitch += (this.tpitch - this.pitch) * ek(14, dt); this.eye = add(this.p, [0, this.dead ? .5 : EYE, 0]); if (late > .4) this.v = mul(this.v, .8);
    const R = this.rig, e = (n, x, y, z, s = 14) => R.ease(n, Q.e(x, y, z), ek(s, dt)), hs = Math.hypot(this.v[0], this.v[2]), air = !!(this.fl & 8), gun = !!(this.fl & 2), fwd = -(this.v[0] * Math.sin(this.yaw) + this.v[2] * Math.cos(this.yaw)), m = clamp(hs / 3.4) * (air ? 0 : 1), r = clamp((hs - 4.6) / 2.5), dir = fwd < -.5 ? -1 : 1; this.ph += dt * lerp(5.5, 11.5, clamp(hs / 7.4)) * clamp(hs / 1.2) * dir; const s = Math.sin(this.ph), c = Math.cos(this.ph); this.cutT += dt; this.kick = Math.max(0, this.kick - dt * 12);
    if (this.dead) { this.fall = 1; for (const [n, x, y, z] of [['hips', 1.45, 0, .1], ['spine', -.1, .1, 0], ['chest', -.1, .2, .1], ['neck', -.1, .4, .1], ['head', -.2, .4, .2], ['thighL', .1, 0, .2], ['thighR', -.5, 0, -.15], ['shinL', .2, 0, 0], ['shinR', .9, 0, 0], ['uarmL', -.9, 0, .5], ['uarmR', .3, 0, -.4], ['larmL', -.6, 0, 0], ['larmR', -.5, 0, 0]]) e(n, x, y, z, 6); R.off = [0, lerp(R.off[1], -.80, ek(6, dt)), 0]; }
    else {
      const L = (f, S, C, sd) => { const a = lerp(.50, .92, r); e('thigh' + f, air ? (sd > 0 ? -.95 : -.25) : -S * a * m - .16 - .35 * r * Math.max(0, C) * m, 0, sd * .05); e('shin' + f, air ? (sd > 0 ? 1.2 : .7) : .22 + Math.max(0, C) * lerp(.8, 1.5, r) * m, 0, 0); e('foot' + f, air ? .4 : -.08 - Math.max(0, -S) * .2 * m, 0, 0); }; L('L', s, c, 1); L('R', -s, -c, -1);
      e('hips', .08 + .14 * r, .1 * s * m, .04 * s * m); e('spine', .08 + .1 * r - this.pitch * .25, -.10 * s * m, 0); e('chest', .05 - this.pitch * .3, -.08 * s * m, 0); e('neck', -.05 - this.pitch * .15, 0, 0); e('head', -.12 - .15 * r - this.pitch * .2, 0, 0); e('jaw', 0, 0, 0);
      const t = this.cutT / .42; if (gun) { e('uarmR', POSE.g[0] - .06 * this.kick, POSE.g[1], POSE.g[2], 20); e('larmR', POSE.g[3] - .12 * this.kick, POSE.g[4], POSE.g[5], 20); e('handR', ...POSE.gh, 20); } else if (t < 1) { const w = Math.sin(t * Math.PI), sw = smooth(.1, .7, t); e('uarmR', lerp(-2.4, -.3, sw), lerp(-.5, .7, sw) * w, .5 - sw * .3, 30); e('larmR', -.4 - .7 * (1 - sw), 0, 0, 30); e('handR', -.2, 0, 0, 30); } else { e('uarmR', -.25 + s * .25 * m, 0, .25); e('larmR', -.75, 0, 0); e('handR', -.1, 0, 0); }
      if (this.wire) { e('uarmL', -2.2, 0, .2); e('larmL', -.1, 0, 0); } else { e('uarmL', -.05 - s * .5 * m * (.5 + r), 0, -.42); e('larmL', -.45 - .7 * r, 0, 0); } e('handL', .1, 0, 0); for (const h of 'LR') { e('fing' + h, h === 'R' ? 1.15 : .35, 0, 0); e('tip' + h, h === 'R' ? 1.2 : .5, 0, 0); } R.off = [0, -.04 - Math.abs(s) * .035 * m - (air ? 0 : .02), 0];
    }
    this.q = Q.ax(AX.y, this.yaw + Math.PI); this.draw(dt);
  }
  toW(m) { return add(this.p, Q.rot(this.q, m)); }
  draw(dt) {
    const R = this.rig, g = this.g; R.solve(); const M = (q, p) => BABYLON.Matrix.Compose(V3.One(), new BABYLON.Quaternion(...q), new V3(...p)), W = M(this.q, this.p); this.meshes.forEach(m => { m.setEnabled(true); m.freezeWorldMatrix(W); }); this.lit.step(add(this.p, [0, 1.1, 0]), dt);
    const i = R.ix.handR, hq = Q.mul(this.q, R.wq[i]), hp = this.toW(R.at(i, POSE.at)), gun = !!(this.fl & 2), lit = !!(this.fl & 4) && !gun, ct = this.cutT / .42, sw = ct < 1 ? smooth(.1, .75, ct) * (1 - smooth(.8, 1, ct)) : 0, wq = Q.mul(Q.ax(AX.y, this.yaw), gun ? Q.e(this.dead ? -1.2 : this.pitch + this.kick * .07, 0, 0) : Q.e(this.dead ? 0 : lerp(1.0, -.75, sw), lerp(.25, this.cutK === 1 ? -.7 : .7, sw), 0)), wp = add(hp, Q.rot(wq, gun ? [0, .045, -.03] : [0, 0, -.06])), WM = M(wq, wp); this.gun.forEach(m => { m.setEnabled(gun); if (gun) m.freezeWorldMatrix(WM); }); this.kat.forEach(m => { const v = !gun && !(lit && m.name === 'blade'); m.setEnabled(v); if (v) m.freezeWorldMatrix(WM); }); this.hot.setEnabled(lit); if (lit) this.hot.freezeWorldMatrix(WM);
    if (this.burst > 0) { this.bt = (this.bt || 0) - dt; if (this.bt <= 0) { this.bt = .055; this.burst = Math.min(this.burst, 6) - 1; this.kick = 1; const mz = add(wp, Q.rot(wq, [0, 0, -.13])), d = [-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)]; g.snd_.play('shot', mz); for (let k = 0; k < 4; k++) g.gfx.puffs.add(add(mz, d, .02 + k * .04), mul(d, 1), { life: .05, s: .05 - k * .009, c: [9, 5, 1.8], a: -1, spark: 1 }); if (!(g.flash > 0)) { g.flash = .8; g.muzzle = mz; } const h = g.gunRay(this.eye, d); g.impact(h, d, false); } }
    const nk = this.toW(R.at('neck', [0, 1.525, .018])), nq = Q.mul(this.q, Q.mul(R.wq[R.ix.neck], Q.ax(AX.x, .22))); this.neck.setEnabled(true); this.neck.freezeWorldMatrix(M(nq, nk)); const root = add(nk, Q.rot(nq, [.045, -.01, -.115])), h = Math.min(dt, .033), wd = [Math.sin(g.time * 1.7) * .9 + g.gfx.wind[3], 0, .5];
    let pr = root; this.tail.forEach((t, n) => { if (!this.ts || dist(t.p, root) > 2) { t.p = add(root, [0, -.12 * n, 0]); t.o = t.p.slice(); } const v = mul(sub(t.p, t.o), .93); t.o = t.p; t.p = add(add(add(t.p, v), [0, -7 * h * h, 0]), wd, (.5 + .6 * Math.sin(g.time * 7 + n)) * h * h); const back = sub(t.p, this.p), lb = Math.hypot(back[0], back[2]); if (lb < .2 && lb > .001) { t.p[0] += back[0] / lb * (.2 - lb); t.p[2] += back[2] / lb * (.2 - lb); } const d = sub(t.p, pr), l = len(d) || 1; t.p = add(pr, d, (n ? .125 : .05) / l); const y = norm(sub(pr, t.p)), x0 = Q.rot(nq, [1, 0, 0]), z = norm(cross(x0, y)), x = cross(y, z); t.m.setEnabled(true); t.m.freezeWorldMatrix(M(Q.basis(x, y, z), mix3(pr, t.p, .5))); pr = t.p; }); this.ts = true;
    const w = this.wire; this.cable.setEnabled(!!w); if (w) { const a = this.toW(R.at('handL')), d = sub(w.p, a), l = len(d); this.cable.position.set(...mix3(a, w.p, .5)); this.cable.rotationQuaternion.set(...Q.to([0, 1, 0], norm(d))); this.cable.scaling.y = l; }
    /* the name, held over their head */
    const c = g.gfx.cam, e = Q.rot(Q.inv(g.camQ || Q.id()), sub(add(this.p, [0, this.dead ? .9 : 2.02, 0]), g.camPos || g.pl.eye)), f = 1 / Math.tan(c.fov / 2), z = -e[2], T = this.tag.style; if (z < .4 || g.mode === 'menu') T.display = 'none'; else { T.display = ''; T.transform = `translate(${innerWidth / 2 + e[0] * f / z * innerHeight / 2}px,${innerHeight / 2 - e[1] * f / z * innerHeight / 2}px) translate(-50%,-100%)`; this.tag.classList.toggle('down', this.dead); this.bar.style.transform = `scaleX(${clamp(this.hp / 100)})`; }
  }
}
const POSE = { g: [-1.12, .30, .30, -.30, 0, 0], gh: [-.12, 0, 0], at: [-.489, 1.075, .262] };

/* ---- the game's side of it ---- */
const COOP = {
  running() { return this.mode === 'play' || (!!this.net && (this.mode === 'pause' || this.mode === 'shop')); },
  guest() { return !!this.net && this.net.ok && !this.net.lead; },
  mates() { return this.net ? [...this.net.mates.values()].filter(m => m.on) : []; },
  mateMats() { return this.mm = this.mm || (() => { const g = this.gfx, t = g.tex, w = (n, o) => g.uber('m' + n, o), body = {}; body.leather = w('l', { tint: [.02, .018, .016], rough: .45, metal: .6, skin: 26 }); body.deadeye = w('e', { tint: [.6, .62, .6], rough: .1, skin: 26 }); body.worker_fit = w('f', { n: t.worker_fit_n, r: t.worker_fit_r, d: t.worker_fit_d, tint: [.07, .075, .09], metal: .72, skin: 26, two: true, bump: 1.1 }); body.worker_skin = w('s', { n: t.weave_n, tint: [.016, .017, .021], metal: .72, rough: .9, skin: 26, bump: .8 }); const s = (n, c, r, m) => w(n, { tint: c, rough: r, metal: m }); return { body, gun: { gun: w('g', { d: t.glock_d, n: t.glock_n, r: t.glock_r, gun: true }), dot: s('d', [.1, .1, .1], .4, 0) }, kat: { blade: s('b', [.5, .5, .5], .22, 1), brass: s('br', [.42, .27, .11], .34, 1), ray: s('ra', [.32, .3, .26], .55, 0), tsuba: s('ts', [.07, .062, .056], .5, .9), wrap: s('wr', [.018, .018, .021], .85, 0) }, hot: { blade: w('h', { tint: [.4, .35, .3], metal: 1, rough: .4, emis: [3.2, .62, .07] }) } }; })(); },
  /* the infected live in numbered places, worker 0.. and warden 32.., so both phones mean the same one */
  slot(n) { if (!(n >= 0 && n < 64)) return null; const k = n < 32 ? 'worker' : 'warden', j = n % 32; if (j > 8) return null; let l = this.inf.filter(i => i.kind === k); while (l.length <= j) { this.addInf(k); l = this.inf.filter(i => i.kind === k); } return l[j]; },
  addInf(k) { const M = this.infM[k], n = this.inf.filter(i => i.kind === k).length, i = new Infected(this, M.m, M.mt, k); i.no = (k === 'warden' ? 32 : 0) + n; this.inf.push(i); },
  /* who a creature goes for: the nearest one standing, with some loyalty to the last choice */
  prey(i) { const p = this.pl, L = this.mates(); if (!L.length) return p; let b = null, bd = 1e9; for (const q of [p, ...L]) if (!q.dead && !q.gone) { const d = dist(q.p, i.p) * (i.pr === q ? .75 : 1); if (d < bd) { bd = d; b = q; } } return i.pr = b || p; },
  quarry(D) { const p = this.pl, L = this.mates().filter(m => !m.dead); if (!L.length) return p; if (p.dead) return L[0]; D.qt = (D.qt || 0) - 1; if (!D.qr || D.qr.gone || D.qr.dead || D.qt < 0) { D.qt = 420; D.qr = [p, ...L].sort((a, b) => (b.sig + rnd(.8)) - (a.sig + rnd(.8)))[0]; } return D.qr; },
  harm(q, d, from, kn) { if (q === this.pl) { this.damage(d, from); if (kn) this.pl.v = add(this.pl.v, kn); } else if (this.net) this.net.to(q.id, 'dmg', r2(d), from ? from.map(r2) : 0, kn ? kn.map(r2) : 0); },
  cutWire(q, why) { if (q === this.pl) this.snapWire(why); else if (this.net && q.wire) { q.wire = null; this.net.to(q.id, 'cut', why); } },
  tell(...e) { if (this.net && this.net.lead && this.net.mates.size && this.net.ev.length < 40) this.net.ev.push(e); },
  ghostKunai(p, v) { const k = this.kun.find(k => !k.on); if (!k) return; Object.assign(k, { on: true, ghost: true, p, v: mul(v, Math.min(1, 40 / (len(v) || 1))), t: 0, stuck: null, life: 7 }); k.m.setEnabled(true); },
  packWorld() {
    const N = this.net, I = this.inf.filter(i => i.on).map(i => { const h = [i.no, IST.indexOf(i.st), ...i.p.map(r2), Math.round(i.hp), (i.stalk ? 1 : 0) | (i.dead ? 2 : 0) | (i.atk ? 4 : 0) | (i.shat ? 8 : 0), r2(i.stag), r2(i.seed), r2(i.sc), i.fall]; return i.stalk ? [...h, ...i.n.map(r2), ...i.f.map(r2)] : [...h, r2(i.yaw), r2(i.run)]; });
    const D = this.drg.map(d => d.vis ? [DST.indexOf(d.state), r2(d.st), ...d.p.map(r2), ...d.q.map(r3), ...['flap', 'fold', 'cling', 'jaw', 'rear'].map(k => r2(d.pose[k])), Math.round(d.taken || 0), Math.round(d.hp), r2(d.lookK || 3), d.look ? d.look.map(r2) : 0, d.phase | 0] : 0);
    return [this.round, this.run || 1, this.toSpawn, r2(this.gap), r2(this.bellCd || 0), this.mode === 'over' ? 1 : 0, r2(this.dT || 0), this.ev, I, D, this.jet ? (this.jet.D.big ? 2 : 1) : 0, N.ev.splice(0, 40)];
  },
  applyWorld(a) {
    if (!fin(a, 12)) return; const [round, run, left, gap, bell, over, dT, ev, I, D, jet, E] = a, N = this.net; if (over && N.fresh) return; if (!over && run !== this.run) { this.run = run; this.begin(Math.max(1, round)); this.round = 0; } if (over) return; N.fresh = false;
    if (round !== this.round) { const first = !this.round; this.round = round; if (round) this.roundUp(first); } this.toSpawn = left; this.gap = gap; if (bell > (this.bellCd || 0) || !bell) this.bellCd = bell; this.dT = dT; this.ev = ev; const seen = new Set();
    for (const q of I) { if (!fin(q, 13)) continue; const i = this.slot(q[0]); if (!i) continue; seen.add(i); const st = !!(q[6] & 1), at = [q[2], q[3], q[4]]; if (!i.on || (i.dead && !(q[6] & 2)) || i.seed !== q[8]) { i.spawn(at, st, q[5]); i.seed = q[8]; i.sc = q[9]; i.fall = q[10]; if (!st && q[1] === 0) this.burst(at, 8); } i.net = at; i.st = IST[q[1]] || 'go'; i.hp = q[5]; if (q[6] & 2 && !i.dead) i.dead = 1e-3; i.atk = q[6] & 4 ? (i.atk || 1e-3) : 0; i.stag = Math.max(i.stag * .5, q[7]); if (st) { i.nn = [q[11], q[12], q[13]]; i.nf = [q[14], q[15], q[16]]; if (!vec(i.nn) || !vec(i.nf)) i.nn = i.nf = null; } else { i.tyaw = q[11]; i.run = q[12]; } }
    for (const i of this.inf) if (i.on && !seen.has(i)) i.free();
    this.drg.forEach((d, k) => { const q = D[k]; if (!q) { d.state = 'away'; if (d.vis) d.show(false); return; } if (!fin(q, 19)) return; const p = [q[2], q[3], q[4]]; if (!d.vis) { d.p = p; d.q = q.slice(5, 9); d.cinit = false; d.show(true); d.net = null; } const st = DST[q[0]]; if (st !== d.state) { if (st === 'dive') this.whTip = true; } d.state = st; d.st = q[1]; d.nv = d.net ? mix3(d.nv || [0, 0, 0], mul(sub(p, d.net), 1 / clamp((performance.now() - d.na) / 1000, .04, .5)), .4) : [0, 0, 0]; d.net = p; d.na = performance.now(); d.nq = q.slice(5, 9); d.pose = { flap: q[9], fold: q[10], cling: q[11], jaw: q[12], rear: q[13] }; d.taken = q[14]; d.hp = q[15]; d.lookK = q[16]; d.look = vec(q[17]) ? q[17] : null; d.phase = q[18]; });
    const J = jet ? this.drg[jet - 1] : null; if (J && !this.jet) this.jet = { D: J, t: 0, a: null }; if (!J) this.jet = null; if (Array.isArray(E)) for (const e of E) this.happen(e);
  },
  happen(e) {
    const [k, ...a] = e; if (k === 'n') { if (FAR.includes(a[0]) && vec(a[1])) this.snd_.play(a[0], a[1], clamp(a[2] || 1, .2, 3)); if (a[0] === 'bell') { this.shake = .5; this.tip('The bell pulls both dragons off you, for a while.', 5); } } else if (k === 'sh') { const i = this.slot(a[0]); if (i && i.on) { if (vec(a[1])) i.v = a[1]; this.shatter(i); i.free(); } }
    else if (k === 'slam') this.slam(this.dread); else if (k === 'shards') { if (vec(a[1])) this.dropShards(clamp(a[0] | 0, 0, 8), a[1]); } else if (k === 'won') { const D = a[0] ? this.dread : this.sky; this.wounds++; this.pl.alloy += 60; this.banner(a[1] ? this.name(D.kind) + ' breaks off' : this.name(D.kind) + ' is wounded', 'Cryo-alloy in the courtyard'); if (this.pl.wire && this.pl.wire.dr) this.letGo(); } else if (k === 'fly') this.tip(a[0] ? 'That one was not the same one.' : 'Something passes over the moon.', 4);
  },
  /* a guest's copy of the creatures: follow the host, animate locally */
  follow(dt) {
    for (const i of this.inf) if (i.on) i.puppet(dt); let wh = 0; const pl = this.pl; for (const D of this.drg) { if (!D.vis || !D.net) continue; const late = Math.min(.25, (performance.now() - D.na) / 1000), to = add(D.net, D.nv, late); D.v = D.nv; D.st += dt; D.p = dist(D.p, to) > 40 ? to : mix3(D.p, to, ek(8, dt)); D.q = Q.slerp(D.q, D.nq, ek(8, dt)); if (D.state === 'dive' && !D.phase) { wh = clamp(1 - (Math.hypot(D.p[0] - pl.p[0], D.p[2] - pl.p[2]) - 25) / 120); if (this.whTip && wh > .3) { this.whTip = false; this.tip('Whistling overhead. Get under stone.', 3); } } D.animate(dt); } this.wh = lerp(this.wh || 0, wh, ek(5, dt)); this.jetStep(dt); this.boss();
  },
  takeWorld() { for (const D of this.drg) { D.net = null; D.v = D.nv || [0, 0, 20]; if (len(D.v) < 1) D.v = [0, 4, 14]; if (D.vis && !['perch', 'stand'].includes(D.state)) this.leave(D, false); else if (D.vis) { D.st = 0; D.inh = 0; D.sl = 0; D.cyc = 0; } } this.jet = null; for (const i of this.inf) { i.net = null; i.v = [0, 0, 0]; } this.gap = Math.max(this.gap || 0, 2); this.net.fresh = false; if (this.mode === 'over') return; this.tip('You are holding the bell now.', 3); },
  yieldWorld() { this.net.fresh = true; this.jet = null; },
  /* down and up again */
  downed(dt) {
    const p = this.pl, L = this.mates(); if (!p.dead) { p.lift = 0; return; } const near = L.find(m => !m.dead && dist(m.p, p.p) < 2.3); p.lift = clamp((p.lift || 0) + (near ? dt / 3 : -dt / 2)); if (p.lift >= 1) return this.rise(near.name + ' pulled you up.');
    if (L.some(m => !m.dead)) { p.alone = 0; $('tip').textContent = near ? near.name + ' is lifting you up' : 'You are down. Hold on until a friend reaches you.'; $('tip').classList.add('on'); this.tipT = .5; } else if ((p.alone = (p.alone || 0) + dt) > 2.6 && this.mode !== 'over') this.finish();
  },
  rise(t) { const p = this.pl; p.dead = 0; p.lift = 0; p.hp = p.max * .6; p.core = Math.max(p.core, 60); p.inv = 2.5; p.v = [0, 0, 0]; this.snd('ignite'); this.tip(t, 3); },
  /* ---- from the title ---- */
  async joinIn(solo) {
    if (this.joining) return; this.snd_.start(); this.joining = true; const at = +document.querySelector('input[name=at]:checked').value, b = $('go'), was = b.textContent; if (TOUCH && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); let N = null; if (!solo) { b.textContent = 'Opening the gates'; N = this.net = new Net(this, roomOf($('room').value)); if (!await N.open()) { const full = N.full; N.off = true; N.close(); N = this.net = null; if (full) { b.textContent = was; this.joining = false; $('who').textContent = 'That room is full.'; return; } } b.textContent = was; } this.joining = false;
    this.start(at); if (N && !N.lead) { this.tip('Joining ' + [...N.mates.values()].map(m => m.name).join(', ') + '.', 4); } else if (!solo && !N) this.tip('No connection, so you are playing alone.', 5);
  },
  alone(t) { if (this.net) this.net.close(); this.tip(t, 5); },
  async peek() { const el = $('who'); if (this.mode !== 'menu' || document.hidden) return; try { const r = await fetch(new URL('frost/who?room=' + (roomOf($('room').value) || 'DOJO'), HERE()), { cache: 'no-store' }); if (!r.ok) return; const q = await r.json(), n = q.p.length; el.textContent = n ? `${q.p.join(', ').replace(/, ([^,]*)$/, ' and $1')} ${n > 1 ? 'are' : 'is'} inside${q.w > 0 ? ', round ' + q.w : ''}` : ''; } catch (e) { el.textContent = navigator.onLine ? '' : 'No internet. You can still play alone.'; } },
  menuNet() {
    const u = new URLSearchParams(location.search), nm = $('pname'), rm = $('room'); nm.value = NVD.get('name', ''); nm.oninput = () => NVD.set('name', nm.value.trim().slice(0, 14)); rm.value = roomOf(u.get('room')); const link = () => { const r = roomOf(rm.value), h = HERE(); h.search = r ? '?room=' + r : ''; $('back').href = h.href; }; rm.oninput = () => { rm.value = roomOf(rm.value); link(); }; rm.onchange = () => this.peek(); link(); $('solo').onclick = () => this.joinIn(true);
    $('invite').onclick = async () => { const r = roomOf(rm.value), h = new URL(location.href.split(/[?#]/)[0]); h.search = r ? '?room=' + r : ''; try { if (navigator.share) await navigator.share({ title: 'Ninjas vs Mega Dragons', text: 'Come fight dragons with me', url: h.href }); else { await navigator.clipboard.writeText(h.href); $('invite').textContent = 'Link copied'; setTimeout(() => { $('invite').textContent = 'Invite'; }, 1600); } } catch (e) { } }; this.peek(); setInterval(() => this.peek(), 12000);
  }
};
