/* The G19 with a switch: what you start with. The blade is the second weapon; swapping draws it. */
"use strict";
const GLOCK = { mag: 33, gap: .055, dmg: 9.5, reload: 1.45, head: 2.1, range: 90 };
const PARTS = [['head', .17], ['neck', .13], ['chest', .27], ['spine', .22], ['hips', .23], ['thighL', .15], ['thighR', .15], ['shinL', .13], ['shinR', .13], ['uarmL', .11], ['uarmR', .11]];
const GUNKIT = {
  gunFiles: ['m/glock.fbm', 'm/glock_s.fbm', 'm/glock_m.fbm', 'm/armP.fbm'],
  gunBuild(F, vm, vb, tx) {
    this.vmat.gunm = vm('gunm', { d: tx.glock_d, n: tx.glock_n, r: tx.glock_r, gun: true, bump: 1 }); this.vmat.dot = vm('dot', { tint: [.1, .1, .1], rough: .4, emis: [.05, .42, .2] }); const one = f => vb(f, { gun: this.vmat.gunm, dot: this.vmat.dot }); this.gG = one('m/glock.fbm'); this.gS = one('m/glock_s.fbm'); this.gM = one('m/glock_m.fbm'); this.gH = vb('m/armP.fbm');
    const S = this.gfx.scene, mat = this.gfx.uber('casing', { tint: [.62, .42, .17], metal: 1, rough: .27 }); this.brass = []; this.bri = 0; for (let i = 0; i < 14; i++) { const m = BABYLON.MeshBuilder.CreateCylinder('case', { height: .0191, diameterTop: .0098, diameterBottom: .0098, tessellation: 10 }, S); m.material = mat; m.ud = this.vlit; m.alwaysSelectAsActiveMesh = true; m.isPickable = false; m.rotationQuaternion = new BABYLON.Quaternion(); m.setEnabled(false); this.brass.push({ m, l: 0 }); }
  },
  /* ---- handling ---- */
  hold(w) { const p = this.pl; if (p.dead || p.sel === w) return; p.sel = w; p.swapT = .36; p.rl = 0; p.atk = null; if (w === 'gun') { if (p.lit) { p.lit = false; this.snd('quench'); } } else this.snd('draw'); this.snd('swap'); this.hudWeapon(); },
  swap() { this.hold(this.pl.sel === 'gun' ? 'blade' : 'gun'); },
  attack() { if (this.pl.sel === 'gun') this.keys.hold = true; else this.strike(); },
  reload() { const p = this.pl; if (p.dead || p.sel !== 'gun' || p.rl > 0 || p.swapT > 0 || p.mag >= GLOCK.mag) return; p.rl = 1e-4; p.empty = p.mag < 1; p.rs = 0; },
  gunStep(dt) {
    const p = this.pl; p.swapT = Math.max(0, p.swapT - dt); if (p.swapT < .18) p.show = p.sel; p.cyc = Math.max(0, p.cyc - dt); p.gk = Math.max(0, p.gk - dt * 11); p.gx = lerp(p.gx, 0, ek(12, dt)); p.gy = lerp(p.gy, 0, ek(8, dt));
    if (p.rise > 0 && !(this.keys.hold && p.mag)) { const r = p.rise * ek(7, dt); p.rise -= r; p.pitch = clamp(p.pitch - r * .6, -1.5, 1.5); } this.flash = Math.max(0, (this.flash || 0) - dt / .045);
    if (p.rl > 0) { p.rl += dt / GLOCK.reload; const at = [.14, .62, .86]; if (p.rs < 1 && p.rl > at[0]) { p.rs = 1; this.snd('mag0'); } if (p.rs < 2 && p.rl > at[1]) { p.rs = 2; this.snd('mag1'); p.mag = GLOCK.mag; } if (p.rs < 3 && p.rl > at[2]) { p.rs = 3; if (p.empty) { this.snd('mag2'); p.empty = false; } } if (p.rl >= 1) p.rl = 0; }
    if (this.keys.hold && p.sel === 'gun' && !p.dead && !p.swapT && !p.rl) { if (p.mag < 1) this.reload(); else { let n = 0; p.wait -= dt; while (p.wait <= 0 && p.mag > 0 && n++ < 2) { p.wait += GLOCK.gap * rnd(.94, 1.06); this.shoot(); } } } else p.wait = Math.max(0, p.wait - dt);
    const f = this.flash; this.gfx.light(2, this.muzzle || p.eye, f > 0 ? [5.5 * f, 3.3 * f, 1.35 * f].map(x => x * (this.calm ? .35 : 1)) : [0, 0, 0], 11);
    for (const c of this.brass) if (c.l > 0) { c.l -= dt; c.v[1] -= 9.8 * dt; c.p = add(c.p, c.v, dt); const h = c.v[1] < 0 && this.world.near(c.p, .02); if (h) { const d = dot(c.v, h.n); if (d < 0) { if (d < -1) this.snd('case', c.p); c.v = mul(add(c.v, h.n, -1.45 * d), .5); c.w *= .4; } c.p = add(h.p, h.n, .021); } c.r += c.w * dt; c.m.position.set(...c.p); c.m.rotationQuaternion.set(...Q.ax(c.a, c.r)); if (c.l <= 0) c.m.setEnabled(false); }
  },
  /* the nearest thing in front of the barrel: stone, a body, or a dragon */
  gunRay(o, d) {
    const w = this.world.ray(o, d, GLOCK.range); let b = w ? { t: w.t, p: w.p, n: w.n, k: w.b && w.b.k } : { t: GLOCK.range };
    for (const i of this.inf) { if (!i.on || i.dead) continue; const c = sub(i.p, o), m = dot(c, d); if (m < -2 || m > b.t + 2 || dot(c, c) - m * m > 6) continue; for (const [n, r] of PARTS) { const s = sub(i.toW(i.rig.mid(i.rig.ix[n])), o), t = dot(s, d), e = dot(s, s) - t * t, R = r * i.sc; if (t < 0 || e > R * R) continue; const q = t - Math.sqrt(R * R - e); if (q < b.t) b = { t: q, p: add(o, d, q), i, head: n === 'head' }; } }
    for (const D of this.drg) { const x = D.rayHit(o, d, b.t); if (x) b = { t: x.t, p: x.p, D, bone: x.i }; } return b;
  },
  shoot() {
    const p = this.pl, g = this.gfx; p.mag--; p.cyc = .05; p.gk = Math.min(1.25, p.gk + .55); p.gx += rnd(-.5, .5); p.gy += rnd(.2, .6); p.hot9 = Math.min(1, (p.hot9 || 0) + .1); const up = rnd(.0035, .0062) * (this.port ? .8 : 1); p.pitch = clamp(p.pitch + up, -1.5, 1.5); p.rise = Math.min(.12, p.rise + up); p.yaw += rnd(-.0034, .0034); p.sig = Math.min(1, p.sig + .012); this.shake = Math.max(this.shake, .15); this.flash = rnd(.7, 1); this.snd('shot'); if (this.net) this.net.shot();
    const sp = .0045 + .013 * Math.min(1, p.rise * 14) + (p.gr ? 0 : .008), a = this.aim(), x = norm(cross(a, [0, 1, 0])), y = cross(x, a), s = Math.sqrt(Math.random()) * sp, th = rnd(6.28), d = norm(add(add(a, x, Math.cos(th) * s), y, Math.sin(th) * s)), m = this.muzzle || add(p.eye, d, .5), h = this.gunRay(p.eye, d);
    /* burning gas past the muzzle, then a thread of smoke */
    const q = this.barrel || d; for (let i = 0; i < 5; i++) { const k = i / 4; g.puffs.add(add(add(m, q, .012 + k * .085 * rnd(.7, 1.2)), [rnd(-.006, .006), rnd(-.006, .006), rnd(-.006, .006)]), add(mul(q, 1.4), p.v), { life: rnd(.028, .05), s: rnd(.018, .03) * (1 - k * .6), c: k < .4 ? [9, 6.2, 3] : [7, 2.6, .55], a: -.8, spark: 1 }); }
    for (let i = 0; i < 3; i++) g.puffs.add(m, add(mul(q, rnd(6, 17)), [rnd(-2.4, 2.4), rnd(-1.5, 2.4), rnd(-2.4, 2.4)]), { life: rnd(.05, .13), s: rnd(.0014, .003), c: [8, 3.2, .7], a: -1, spark: 1, grav: 5 }); if (p.mag % 3 === 0) g.puffs.add(add(m, q, .1), add(mul(q, 1.2), [rnd(-.1, .1), .35, rnd(-.1, .1)]), { life: rnd(.5, .9), s: .03, grow: .3, c: [.10, .11, .125], a: .16, drag: 2 });
    if (p.mag % 2) { const l = Math.min(h.t, 70), v = 230; if (l > 3) g.puffs.add(add(m, d, 1), mul(d, v), { life: l / v, s: .011, c: [6, 3.4, 1.2], a: -1, spark: 1 }); }
    const c = this.brass[this.bri = (this.bri + 1) % this.brass.length]; if (this.port_) { const R = Q.rot(this.camQ, [1, 0, 0]), U = Q.rot(this.camQ, [0, 1, 0]); Object.assign(c, { l: 2.4, p: this.port_.slice(), v: add(add(add(p.v, R, rnd(1.5, 2.5)), U, rnd(1.3, 2.3)), d, rnd(-.7, .1)), a: norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), r: rnd(6), w: rnd(20, 45) }); c.m.setEnabled(true); }
    this.impact(h, d, true);
  },
  impact(h, d, mine) {
    const g = this.gfx; if (!h.p) return; if (h.i) { for (let k = 0; k < 6; k++) g.puffs.add(h.p, add(mul(d, rnd(-1.5, 2.5)), [rnd(-1.1, 1.1), rnd(-.2, 1.6), rnd(-1.1, 1.1)]), { life: rnd(.25, .6), s: rnd(.004, .013), c: [.09, .010, .009], a: 1, spark: 1, grav: 9 }); if (Math.random() < .5) g.puffs.add(h.p, mul(d, -.5), { life: .35, s: .05, grow: .5, c: [.075, .02, .02], a: .3, drag: 2 }); if (mine) { const kd = h.i.hurt(GLOCK.dmg * (h.head ? GLOCK.head : 1), h.p, false, mul(norm([d[0], .05, d[2]]), .16), true); this.mark(kd); if (this.frameN % 3 === 0) this.snd('thud', h.p); if (kd) this.kill(h.i, false); } return; }
    if (h.D) { if (mine) this.hurtDragon(h.D, GLOCK.dmg * .72, h.bone, h.p, false, true); return; }
    const st = h.n[1] > .6 && h.k !== 'bell'; if (mine && h.k === 'bell') { if (!(this.bellCd > 0)) this.ring(); this.snd('clang', h.p); } for (let k = 0; k < (st ? 5 : 3); k++) g.puffs.add(add(h.p, h.n, .02), add(mul(h.n, rnd(.6, 2.4)), [rnd(-.7, .7), rnd(0, 1.2), rnd(-.7, .7)]), { life: rnd(.35, .8), s: rnd(.03, .07), grow: rnd(.3, .7), c: st ? [.15, .19, .25] : [.085, .09, .10], a: .42, drag: 2.5, grav: 2 }); if (!st) for (let k = 0; k < 4; k++) g.puffs.add(h.p, add(mul(h.n, rnd(1, 5)), [rnd(-2.2, 2.2), rnd(-1, 2.6), rnd(-2.2, 2.2)]), { life: rnd(.08, .3), s: rnd(.0016, .0035), c: [6, 2.8, .8], a: -1, spark: 1, grav: 9 }); if (Math.random() < .4) this.snd('chip', h.p);
  },
  /* ---- what you see of it ---- */
  viewGun(dt, on, put) {
    const p = this.pl, vis = on && p.show === 'gun', port = this.port ? .55 : 1, b = p.bob, S = clamp(Math.hypot(p.v[0], p.v[2]) / 5) * (p.gr ? 1 : .2), sw = p.sw, br = Math.sin(this.time * 1.4), low = smooth(0, 1, 1 - Math.abs(p.swapT - .18) / .18), rl = p.rl, tl = rl ? smooth(0, .12, rl) * (1 - smooth(.82, 1, rl)) : 0; p.gr_ = lerp(p.gr_ || 0, this.keys.hold || rl || p.swapT ? 0 : p.run, ek(9, dt)); const R = p.gr_;
    let P = [.118 * port, -.118, -.395], E = [.015, .045, -.015]; P = mix3(P, [.13 * port, -.19, -.33], R); E = mix3(E, [-.45, .62, .12], R); P = mix3(P, [.075 * port, -.03, -.43], tl); E = mix3(E, [.30, .30, -.38], tl);
    P = add(P, [Math.sin(b) * .008 * S - sw[0] * .0005 + p.gx * .0012, -Math.abs(Math.cos(b)) * .009 * S + br * .0022 + sw[1] * .0005 - p.land * .05 - clamp(p.v[1] * .003, -.04, .03) - low * .24 + p.gk * .004, p.gk * .021]); E = add(E, [sw[1] * .0018 + p.gk * .048 + p.gy * .010 - low * .9 + br * .002, -sw[0] * .0024 + p.gx * .008, sw[0] * .0013 + Math.sin(b) * .014 * S + p.gx * .012]); const q = Q.e(...E), r = put(this.gG, P, q, vis); put(this.gH, P, q, vis);
    const back = p.empty || (p.mag < 1 && !rl) ? .019 : Math.sin(clamp(p.cyc / .05) * Math.PI) * .021 + (rl > .84 && rl < .9 && p.rs < 3 ? .019 : 0); put(this.gS, add(P, Q.rot(q, [0, 0, back])), q, vis); let mo = 0; if (rl) mo = rl < .4 ? smooth(.12, .3, rl) * .3 : (1 - smooth(.44, .62, rl)) * .3; put(this.gM, add(P, Q.rot(q, [0, -mo * .93, mo * .37])), q, vis && !(rl > .32 && rl < .42));
    if (vis) { this.muzzle = add(r.t, Q.rot(r.x, [0, 0, -.118])); this.barrel = Q.rot(r.x, [0, 0, -1]); this.port_ = add(r.t, Q.rot(r.x, [.016, .006, -.03])); } p.hand2 = rl && vis ? add(P, Q.rot(q, [0, -.12 - mo * .93, .055 + mo * .37])) : null; return { r, vis };
  },
  hudWeapon() { const p = this.pl, G = p.sel === 'gun'; $('wpn').textContent = G ? 'Glock 19' : 'Katana'; $('ammon').hidden = !G; $('heatr').hidden = G; $('bs').textContent = G ? 'Fire' : 'Strike'; $('bh').textContent = G ? 'Reload' : 'Heat'; $('bx').textContent = G ? 'Katana' : 'Glock'; }
};
