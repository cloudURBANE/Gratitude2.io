import { finishTier } from '../shared/weapon-finishes.js';
import { contactRadius } from './tower-effects.js';
import { marker } from './tower-ui.js';
// Puts the world on screen: static scenery, moving bodies, props that change, effects, and the frame itself.
import * as THREE from 'three';
import { device, guess, sharpness, judge, floor, Governor } from './tier.js';
import { A, U, load, fine, lightAt, setLow, setRich, RICH, veil, mesh, material, geo, depthOf, fixed, skyMesh, Shadow, LOW, bounds } from './gfx.js';
import { Zoo, Batch } from './creatures.js';
import { Particles, Beams, GroundRing, Stains, Wonders, lit, canvas, SOFT, SMOKE, SPARK, SPECK } from './fx.js';
import { Scenery } from './scenery.js';
import { PowerUps } from './powerups.js';
import { Frost } from './frost.js';
import { MysteryBox } from './box.js';
import { Post } from './post.js';
import { store, gun, me } from './state.js';
import { NINJA, ELEMENT } from './palette.js';
import { GUNS } from '../shared/guns.js';
import { SHOTS } from '../shared/sim.js';
import { DOORS, WINDOWS, WALLBUYS, BOXES, TURRET_AT, FORGE_AT, terrain, ground, raycast, solids, clamp, lerp, outside, EYE } from '../shared/world.js';
const SHOT_KEYS = Object.keys(SHOTS), SHOT_COL = { fire: [1, 0.45, 0.1], ice: [0.45, 0.85, 1], rock: [0.62, 0.46, 0.3], chalk: [0.95, 0.93, 0.85] }, R = Math.random, rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], O = new THREE.Object3D(), M4 = new THREE.Matrix4(), DUST = __SCHOOL__ ? [0.5, 0.52, 0.56] : [0.62, 0.45, 0.3], STONE = __SCHOOL__ ? [0.4, 0.4, 0.41] : [0.5, 0.43, 0.36], CHALK = [0.86, 0.83, 0.74];
const STATIC = ['bunker2', 'bunker', 'court', 'court2', 'canyon', 'canyon2', 'cliff', 'cliff2', 'cliff3', 'cliff4', 'edge', 'ground'], BY = i => 1.12 + i * 0.275, MID = __ZENITH__ ? [3, 10, 0] : __SCHOOL__ ? [0, 0, -6] : [8, 2, 0], IN = __ZENITH__ ? 0.2 : __SCHOOL__ ? 0.46 : 0.29;      // the middle of the map; how far boards sit from the middle of the wall
export class View {
  constructor(el, safe = false) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: el, antialias: !safe, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.setClearColor(0x6b5138);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 2, 0.1, __ZENITH__ ? 7000 : 340); this.cam.rotation.order = 'YXZ'; this.gunScene = new THREE.Scene(); this.gunCam = new THREE.PerspectiveCamera(50, 2, 0.01, 4); this.scene.matrixWorldAutoUpdate = true;
    this.dev = device(); this.dev.zenith=__ZENITH__; this.guess = guess(this.dev); this.gov = new Governor(this.dev); this.sharp();
    // A strong device that had to step down once gets a second try
    this.past = store.get('gfxq'); if (!(this.past?.at > Date.now() - 12096e5) || !this.past.falls) this.past = null; this.learned = this.past && (this.guess !== 'rich' || this.past.falls > 1) ? this.past : null; this.res = safe ? Math.min(1, this.first) : this.first; this.ms = 16; this.mode = 'auto'; this.enemies = new Map(); this.ninjas = new Map(); this.shots = new Map(); this.drops = []; this.box = { at: 0 }; this.boxAt = BOXES[0]; this.falls = []; this.open = this.mask = 0; this.shade = 0; this.near = 0;
  }
  sharp() { const s = sharpness(this.dev, RICH); this.maxDpr = s.most; this.first = s.first; }
  // rich: the top tier. The plainest lighting and the top tier never go together
  tier(rich, low = false) { setRich(rich && !low); setLow(low); for (const q of this.veils) q.visible = !LOW; this.sharp(); if (RICH && this.warmed) this.fine(); }
  async load(cb, slim) { const px = Math.min(screen.width, screen.height) * Math.min(window.devicePixelRatio || 1, 2); await load(cb, slim || px < 700 ? 256 : px < 800 && this.guess !== 'rich' ? 384 : 512, t => this.r.initTexture(t)); for (const t of [U.uVol, U.uDir, U.uSky, U.uMask]) { if (!t.value) continue; this.r.initTexture(t.value); window.beat?.(); await new Promise(r => setTimeout(r)); } this.world(slim); this.resize(); }
  world(slim) {
    const s = this.scene, m = n => { const q = fixed(mesh(n, n === 'ground' ? { GROUND: '' } : {})); s.add(q); return q; }; const parts = __SCHOOL__ ? A.meta.chunks.map(c => 's_' + c).filter(n => A.mesh[n]) : STATIC; U.uSkyRot.value = __SCHOOL__ ? A.meta.skyRot : 0.9826; s.add(skyMesh()); this.stat = Object.fromEntries(parts.map(n => [n, m(n)])); /* not the far city: horizon.js moves parts of it and cuts its spruces out with a shader of its own */ this.veils = parts.filter(n => !this.stat[n].material.transparent && !/_(glass|panes|far)$/.test(n)).map(n => { const q = veil(n, this.stat[n].geometry); this.stat[n].add(q); return q; });
    const compact = slim || (__ZENITH__ && this.dev.coarse); this.sun = new Shadow(compact ? 1024 : 2048, 41, 1, 130); this.dyn = new Shadow(compact ? 512 : 1024, 13, 1, 70); U.uSh.value = this.sun.rt.depthTexture; U.uShD.value = this.dyn.rt.depthTexture;
    for (const n of __SCHOOL__ ? parts.filter(n => !/_(glass|panes|car|stage|far|city|z[0-8])$/.test(n) || !__ZENITH__ && n !== 's_glass') : [...STATIC.slice(1, -1), 'cloth']) this.sun.scene.add(fixed(new THREE.Mesh(geo(n), depthOf(n)))); for (const q of this.sun.scene.children) q.frustumCulled = false;
    this.doors = __SCHOOL__ ? DOORS.map((d, i) => { const parts = [], cast = []; for (const [k, side] of [['a', -1], ['b', 1]]) { const n = `s_door${i}${k}`; if (!A.mesh[n]) continue; const q = mesh(n), c = new THREE.Mesh(geo(n), depthOf(n)); q.side = side; for (const o of [q, c]) o.position.set(d.x + (d.axis === 'x' ? side * d.w : 0), d.f, d.z + (d.axis === 'x' ? 0 : side * d.w)); this.sun.scene.add(c); s.add(q); parts.push(q); cast.push(c); } return { parts, cast, t: 0, y: 0, d }; }) : DOORS.map(d => { const q = mesh('door'); q.position.set(d.x, 0, d.z); q.rotation.y = d.axis === 'x' ? 0 : Math.PI / 2; const c = new THREE.Mesh(geo('door'), depthOf('door')); c.position.copy(q.position); c.rotation.copy(q.rotation); this.sun.scene.add(c); s.add(q); return { q, c, t: 0, y: 0, d }; });
    const nb = WINDOWS.length * 5 + 12; this.planks = new THREE.InstancedMesh(geo('board'), material('board'), nb); this.planks.frustumCulled = false; s.add(this.planks); this.plankC = new THREE.InstancedMesh(geo('board'), depthOf('board'), nb); this.plankC.instanceMatrix = this.planks.instanceMatrix; this.plankC.frustumCulled = false; this.sun.scene.add(this.plankC); this.wins = WINDOWS.map(() => ({ n: 5, t: [1, 1, 1, 1, 1] }));
    for (const w of WALLBUYS) { const g = this.gunModel(w.gun); g.rotation.set(0, w.rot + Math.PI / 2, 0); g.position.set(w.x + Math.sin(w.rot) * (w.venue ? .071 : __ZENITH__ && w.gun!=='garand' ? .235 : .09), w.y + 0.02, w.z + Math.cos(w.rot) * (w.venue ? .071 : __ZENITH__ && w.gun!=='garand' ? .235 : .09)); g.scale.setScalar(__ZENITH__ && w.gun==='garand' ? 1 : 1.3); g.updateMatrix(); const c = bounds(g).applyMatrix4(g.matrix).getCenter(new THREE.Vector3()); g.position.x += (w.x - c.x) * Math.abs(Math.cos(w.rot)); g.position.z += (w.z - c.z) * Math.abs(Math.sin(w.rot)); s.add(g); g.traverse(q => { q.updateMatrix(); q.matrixAutoUpdate = false; });
      const d = GUNS.find(q => q.id === w.gun), sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: this.chalk(d.name, d.price), transparent: true, depthWrite: false })); sign.position.set(w.x + Math.sin(w.rot) * 0.02, w.y + 0.52, w.z + Math.cos(w.rot) * 0.02); sign.rotation.y = w.rot; s.add(fixed(sign)); }
    this.mbox = new MysteryBox(this);
    const tm = mesh('mount'); tm.position.set(TURRET_AT.x, TURRET_AT.y, TURRET_AT.z); tm.rotation.y = TURRET_AT.yaw || 0; s.add(fixed(tm)); const tg = this.tur = new THREE.Group(); tg.rotation.order = 'YXZ'; tg.rotation.y = TURRET_AT.yaw || 0; tg.position.set(TURRET_AT.x, TURRET_AT.y + 1.12, TURRET_AT.z); const mm = this.turM = this.gunModel('minigun'); mm.scale.setScalar(1.5); mm.position.set(0, __ZENITH__ ? 0.03 : 0.12, 0.28);      /* low enough to rest on its post */ tg.add(mm); s.add(tg); this.turYaw = null; this.turSpin = 0;
    this.balls = Array.from({ length: 14 }, () => { const q = this.ball({ value: new THREE.Vector3() }); s.add(q); return q; });
    this.post = new Post(this.r); this.hit = 0; this.roomy = Math.min(screen.width, screen.height) >= 390 && !!(this.r.extensions.has('EXT_color_buffer_float') || this.r.extensions.has('EXT_color_buffer_half_float'));      // older phones have too little memory for a second picture
    this.contact = new Stains(s, 110, 1); this.marks = new Stains(s, 160, 2); this.fx = new Particles(520); s.add(this.fx.obj); this.beams = new Beams(80); s.add(this.beams.obj); this.zones = Array.from({ length: 10 }, () => new GroundRing(s, [0.42, 0.1, 0.95], true)); this.waves = Array.from({ length: 3 }, () => new GroundRing(s, [0.5, 0.1, 0.08])); this.zoo = new Zoo(s, this.dyn.scene); this.zoo.onPile = e => { this.pile(e); this.zoo.onHeap?.(e); }; this.wonders = new Wonders(this); this.power = new PowerUps(this); this.frost = new Frost(this, Batch); this.dirty = true;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.label('', '#fff'), transparent: true, depthTest: false })); tag.visible = false; s.add(tag);      // so warm() meets the shader of the name tags
    this.embers = A.meta.lamps.map(l => l.p); this.layout(); this.air = new Scenery(this);
  }
  ball(c) { const q = new THREE.Mesh(this.sphere ||= new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ uniforms: { c, uT: U.uT }, vertexShader: 'varying vec3 n,p; void main(){ p=position; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n,p; uniform vec3 c; uniform float uT; void main(){ float f=max(n.z,0.),w=.5+.5*sin(p.x*6.+uT*5.+sin(p.y*7.-uT*4.)*2.+sin(p.z*5.+uT*3.)); gl_FragColor=vec4(c*c*(.25+w*.5)+c*pow(1.-f,2.)*.9+vec3(.8)*pow(w*f,4.),1.); }' })); q.visible = false; return q; }
  gunModel(id, up, far) { const g = new THREE.Group(), D = A.meta.guns[id], mesh = n => new THREE.Mesh(geo(n), id==='scar'?material(n,{CAMO:''},{uFinish:(g.finish ||= {value:0})}):((this.skins ||= {})[n] ||= material(n))); if (far && A.mesh[id + '_l']) { g.add(mesh(id + '_l')); return g; } g.add(mesh(id)); if (A.mesh[id + '_s']) { const q = g.spin = mesh(id + '_s'); if (id === 'magnum') q.position.y = D.spinAt[1]; g.add(q); } if (A.mesh[id + '_m']) g.add(mesh(id + '_m')); void up; return g; }
  chalk(name, price) { const [c, x] = canvas(512, 256); x.fillStyle = 'rgba(236,228,210,.8)'; x.textAlign = 'center'; x.font = '700 74px "Chalkduster","Bradley Hand","Marker Felt",cursive'; x.fillText(name, 256, 120); x.font = '700 58px "Chalkduster","Bradley Hand","Marker Felt",cursive'; x.fillText(price, 256, 196); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { x.globalAlpha = R() * 0.5; x.fillRect(R() * 512, R() * 256, 1 + R() * 5, 1 + R() * 2); } return new THREE.CanvasTexture(c); }
  label(text, col, px = 40) { const [c, x] = canvas(256, 128); x.font = `800 ${px}px "Avenir Next Condensed",AvenirNextCondensed-Heavy,"Arial Narrow",sans-serif`; x.textAlign = 'center'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = 'rgba(12,8,6,.85)'; x.strokeText(text, 128, 78); x.fillStyle = col; x.fillText(text, 128, 78); return new THREE.CanvasTexture(c); }
  get rich() { return RICH; }
  get low() { return LOW; }
  // auto: what was learned here before, else the guess, which warm() then measures. ultra, high and low are the player's word and stay; only the sharpness still follows how fast the device is
  quality(q) {
    this.mode = q; if (!this.scene.children.length) return; const L = q === 'auto' ? this.learned : null; this.tier(q === 'ultra' || q === 'auto' && (L ? !!L.rich : this.guess === 'rich'), q === 'low' || !!L?.low); this.locked = q === 'low';
    this.res = q === 'low' ? Math.min(this.maxDpr, 1) : q === 'high' || q === 'ultra' ? Math.min(this.maxDpr, this.first * 1.2) : L ? clamp(L.res, 0.6, this.maxDpr) : this.first; this.resize(); this.steer();
  }
  // Times the real picture on this very device, behind the loading screen: for most of a second, so that the chip wakes up, and counts the quicker ones
  measure() {
    const r = this.r, gl = r.getContext(), px = new Uint8Array(4), T = [], c = this.cam, was = [c.position.clone(), c.rotation.clone()], [x, y, z, yaw] = __ZENITH__ ? [2, 1.6, -19, 90] : __SCHOOL__ ? [0, 1.7, 4, 0] : [8, 1.7, 2, 0]; c.position.set(x, y, z); c.rotation.set(0, -yaw * Math.PI / 180, 0); c.updateMatrixWorld(); U.uEye.value.copy(c.position); const p = this.post, full = this.roomy && !LOW;
    for (let i = 0, end = performance.now() + 700; i < 40 && (i < 11 || performance.now() < end); i++) { const t = performance.now(); r.setRenderTarget(null); r.clear(); if (full) p.draw(r, this.scene, c, 0, 0, 0); else r.render(this.scene, c); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t; if (i > 3) T.push(ms); if (ms > 120 && i > 1) { T.push(ms); break; } }
    c.position.copy(was[0]); c.rotation.copy(was[1]); c.updateMatrixWorld(); return T.sort((a, b) => a - b)[T.length >> 2];
  }
  // What this phone settled on, so the next match starts smooth instead of stuttering its way down again (forgotten after two weeks)
  remember() {
    if (this.locked || this.mode !== 'auto' || this.gov.trial || this.gov.was || this.gov.capped) return; const start = RICH === (this.guess === 'rich') && !LOW && this.res >= this.first * 0.8, was = this.past?.falls || 0;
    if (start && was > 1 && this.learned) return; store.set('gfxq', start ? null : { low: LOW, rich: RICH, res: Math.round(this.res * 100) / 100, falls: was + 1, at: Date.now() });
  }
  resize() { const w = window.innerWidth, h = window.innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.res); this.r.setSize(w, h, false); this.r.getDrawingBufferSize(U.uRes.value); this.cam.aspect = this.gunCam.aspect = w / h; this.gunCam.fov = w > h ? 50 : 66; this.gunCam.updateProjectionMatrix(); }
  // Hands every frame's time to the Governor (tier.js) and draws what it asks for
  adapt(dt) {
    if (dt < 0.2) this.ms += (dt * 1000 - this.ms) * 0.05; if (this.locked) return; if (this.busy) this.gov.rest(1.5); const s = this.gov.feed(dt); if (!s) return;
    if (s.rich !== RICH || s.low !== LOW) this.tier(s.rich, s.low); this.res = Math.min(s.res, this.maxDpr); this.resize();
  }
  steer() { this.gov.set({ rich: RICH, low: LOW, res: this.res }, this.mode !== 'auto'); this.gov.rest(3); }
  // Light in the air, shade in corners and glow: whenever the picture is not already being thinned out
  get plush() { return !LOW && this.res >= (RICH ? floor({ rich: true }, this.dev) : Math.min(this.maxDpr, 1.7)) - 0.01; }
  // Draws every object once into a few pixels behind the loading screen, so shaders, textures and buffers reach the graphics chip now and not in the first fight.
  // Finer surfaces for strong devices, once the game is up (gfx.js)
  async fine() { this.busy = true; try { await fine(t => this.r.initTexture(t)); } finally { this.busy = false; } }
  async warm() { await this.choose(); this.steer(); }
  async choose() {
    await this.ready(); if (this.mode !== 'auto' || this.learned) { this.warmed = true; return; }
    const was = RICH ? 'rich' : 'full', ms = this.measure(), now = judge(RICH, ms); this.timed = ms; if (now !== was) { this.tier(now === 'rich', now === 'plain'); this.res = now === 'plain' ? Math.min(this.maxDpr, 1) : this.first; this.resize(); await this.ready(); if (now === 'rich' && judge(true, this.measure()) !== 'rich') { this.tier(false); this.res = this.first; this.resize(); await this.ready(); } }
    this.warmed = true; this.resize();
  }
  async ready() {
    const r = this.r, back = [], set = (o, k, v) => { if (o[k] !== v) { const was = o[k]; back.push(() => { o[k] = was; }); o[k] = v; } };
    for (const s of [this.scene, this.gunScene, this.sun.scene, this.dyn.scene]) s.traverse(q => { set(q, 'visible', true); set(q, 'frustumCulled', false); if (q.isInstancedMesh && !q.count) set(q, 'count', 1); if (q.geometry?.isInstancedBufferGeometry && !q.geometry.instanceCount) set(q.geometry, 'instanceCount', 1); });
    const late = new Promise(f => setTimeout(f, 8000)), beat = setInterval(() => window.beat?.(), 1000); if (r.extensions.has('KHR_parallel_shader_compile')) for (const [s, c] of [[this.scene, this.cam], [this.gunScene, this.gunCam]]) await Promise.race([r.compileAsync(s, c).catch(() => {}), late]); clearInterval(beat);
    this.sun.draw(r, ...MID, U.uShM.value); this.dyn.draw(r, 0, 0.5, 0, U.uShDM.value); r.setViewport(0, 0, 4, 4); r.clear(); r.render(this.scene, this.cam); r.render(this.gunScene, this.gunCam); while (back.length) back.pop()(); if (this.roomy && !LOW) { for (const m of [this.post.shade, this.post.air, this.post.pick, this.post.soft, this.post.mix]) { this.post.q.material = m; r.compile(this.post.scene, this.post.cam); } } this.resize();
  }
  // The plainer shaders, built one by one while the menu is up: dropping to them in the thick of a fight must not freeze the game.
  spare(t) {
    if (this.spares === undefined) { const seen = new Set(); this.spares = []; this.spareT = t + 3; if (this.mode !== 'auto' || LOW) return; for (const s of [this.scene, this.gunScene]) s.traverse(q => { const m = q.material; if (!m?.defines || !m.uniforms?.uFit || !m.colorWrite) return; const k = JSON.stringify(m.defines) + !!q.isInstancedMesh; if (!seen.has(k)) { seen.add(k); this.spares.push([q, true]); if (m.defines.CLOSE !== undefined) this.spares.push([q, false]); } }); }
    if (!this.spares.length || t < this.spareT || LOW || this.mode !== 'auto') return; this.spareT = t + 0.6; const [q, low] = this.spares.pop(), m = q.material, { CLOSE: _, ...plain } = m.defines, u = new THREE.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: low ? { ...plain, LOW: '' } : plain, uniforms: m.uniforms }), o = q.isInstancedMesh ? new THREE.InstancedMesh(q.geometry, u, 1) : new THREE.Mesh(q.geometry, u), s = new THREE.Scene(); if (q.isInstancedMesh) o.instanceMatrix = q.instanceMatrix; o.frustumCulled = false; s.add(o); (this.kept ||= []).push(u); this.r.setViewport(0, 0, 2, 2); this.r.render(s, this.cam); this.r.setViewport(0, 0, this.w, this.h);
  }

  /* ----- the parts of the map that change ----- */
  sync(m) {
    if (!m) { this.open = this.mask = 0; this.wins.forEach(w => { w.n = 5; w.t.fill(1); }); this.drops = []; this.power.sync([], null); this.st = 0; this.mbox.sync(this.boxAt, 0, -1); this.turOn = 0; this.doors.forEach(d => { d.t = 0; d.y = 0; }); this.dirty = true; this.layout(); return; }
    const q = m.m; if (q[0] !== this.open) { this.open = q[0]; this.dirty = true; } this.mask = solids(q[0], q[2]); this.wins.forEach((w, i) => { const n = +q[1][i]; if (n !== w.n) { this.wood = true; w.n = n; for (let k = 0; k < 5; k++) w.t[k] = k < n ? Math.max(w.t[k], 0.01) : 0; this.dirty = true; } }); this.box.at = q[2]; this.boxAt = BOXES[q[2]]; this.st = q[3]; this.mbox.sync(this.boxAt, q[3], q[5]); this.turOn = q[6]; this.drops = m.o; this.power.sync(m.o, m);
  }
  plank(i, k, t, out) { const w = WINDOWS[i], r = Math.sin(i * 7.3 + k * 12.9), e = 1 - Math.pow(1 - t, 3), sx = -w.nz, sz = w.nx; O.position.set(w.x + w.nx * (IN + (k % 2) * 0.05) + w.nx * (1 - e) * 0.9 + sx * r * 0.06, BY(k) + (1 - e) * -0.5, w.z + w.nz * (IN + (k % 2) * 0.05) + w.nz * (1 - e) * 0.9 + sz * r * 0.06); O.rotation.set(0, Math.atan2(w.nx, w.nz), r * 0.1 + (1 - e) * 0.8); O.rotation.order = 'YXZ'; O.scale.set(1, 1.05, 1); void out; O.updateMatrix(); return O.matrix; }
  layout(dt = 0) {
    if (dt && !this.wood && !this.falls.length) return; let n = 0, move = this.falls.length > 0; this.wins.forEach((w, i) => { for (let k = 0; k < 5; k++) if (w.t[k] > 0) { if (w.t[k] < 1) { w.t[k] = Math.min(1, w.t[k] + dt * 4.5); move = true; } this.planks.setMatrixAt(n++, this.plank(i, k, w.t[k])); } });
    this.falls = this.falls.filter(f => { f.t += dt; f.v[1] -= 13 * dt; for (let i = 0; i < 3; i++) { f.p[i] += f.v[i] * dt; f.r[i] += f.w[i] * dt; } if (f.p[1] < 0.06) { f.p[1] = 0.06; f.v = [0, 0, 0]; f.w = [0, 0, 0]; f.r[0] = lerp(f.r[0], Math.PI / 2, 0.3); } O.position.set(f.p[0], f.p[1] - Math.max(0, f.t - 3) * 0.1, f.p[2]); O.rotation.set(...f.r); O.scale.set(1, 1, 1); O.updateMatrix(); this.planks.setMatrixAt(n++, O.matrix); return f.t < 4; }); this.wood = move;
    this.planks.count = this.plankC.count = n; this.planks.instanceMatrix.needsUpdate = true; this.planks.visible = this.plankC.visible = n > 0;
  }
  board(i, n, added) { this.wood = true; const w = WINDOWS[i]; if (added) { const k = n - 1; if (k >= 0) this.wins[i].t[k] = 0.01; this.dustAt(w.x + w.nx * 0.4, BY(Math.max(0, k)), w.z + w.nz * 0.4, 4, 0.5); return; } this.wins[i].t[n] = 0; const s = R() < 0.5 ? -1 : 1; if (this.falls.length < 12) this.falls.push({ p: [w.x + w.nx * 0.45, BY(n), w.z + w.nz * 0.45], v: [w.nx * (2 + R() * 1.5) + w.nz * s, 1.5 + R() * 1.5, w.nz * (2 + R() * 1.5) + w.nx * s], r: [0, Math.atan2(w.nx, w.nz), 0.1], w: [R() * 7 - 3.5, R() * 4 - 2, R() * 8 - 4], t: 0 }); this.dustAt(w.x + w.nx * 0.4, BY(n), w.z + w.nz * 0.4, 7, 0.8); for (let k = 0; k < 7; k++) this.fx.add(w.x, BY(n), w.z, w.nx * R() * 4 + R() * 2 - 1, R() * 2.5, w.nz * R() * 4 + R() * 2 - 1, lit([0.32, 0.2, 0.12], w.x + w.nx, BY(n), w.z + w.nz), 0.06, 0.8, { glow: 0, grav: 9, kind: SPECK }); }
  puffDoor(i) { const d = this.doors[i]; d.t = 0.001; for (let k = 0; k < 16; k++) this.dustAt(d.d.x + (d.d.axis === 'x' ? R() * 3 - 1.5 : 0), (d.d.f || 0) + R() * 2, d.d.z + (d.d.axis === 'x' ? 0 : R() * 3 - 1.5), 1, 1.1); }
  turretAim(yaw, pitch, spin) { this.turYaw = yaw; if (yaw !== null) { this.tur.rotation.set(clamp(pitch, -0.9, 0.9), yaw, 0); this.turSpin = spin; } }

  /* ----- bodies ----- */
  enemy(id, ti, x, y, z, yaw) { const e = this.zoo.spawn(id, ti, x, y, z, yaw); this.enemies.set(id, e); return e; }
  gone(e) { if (e.doom === undefined) this.enemies.delete(e.id); }
  kill(id, crit, gun, from) { const e = this.enemies.get(id); if (!e || this.power.doom(e)) return; this.enemies.delete(id); const big = gun === 101 || (GUNS[gun] && /shotgun|crossbow|minigun|sniper|magnum/.test(GUNS[gun].id)); const hurl = this.wonders.throws(gun, e); this.zoo.kill(e, hurl || from || this.cam.position, big, crit, hurl); const h = e.sph[0]; if (h) this.shed(e, h[0], h[1], h[2], 0, 0, crit ? 3 : 2); if (e.k === 'bot') this.fx.add(e.x, e.y + 0.35, e.z, 0, 0, 0, [1, 0.35, 0.15], 1.6, 0.12, { grow: 1 }); }
  // the clothes land: chalk dust everywhere
  pile(e) { const b = e.k === 'principal' ? 1.6 : e.k === 'bot' ? 0.5 : 1, p = e.P[0]; this.dustAt(p[0], e.y + 0.1, p[2], 5 * b + 1 | 0, 1.1 * b, CHALK); }
  // What comes off when something is hit: bone chips and chalk, sparks and gears, or embers. k is 1 for a graze, 2 for a head shot or a kill, 3 for both
  shed(e, x, y, z, dx, dz, k) {
    const f = this.fx, c = e.dragon ? rgb(ELEMENT[Math.max(0, e.el)]) : null, at = (n, v, up, col, size, life, o) => { for (let i = 0; i < n; i++) f.add(x, y, z, dx * (1 + R() * 3) + (R() - 0.5) * v, up * (0.3 + R()), dz * (1 + R() * 3) + (R() - 0.5) * v, col, size * (0.6 + R() * 0.7), life, o); };
    if (c) { at(4 * k, 5, 2.5, c, 0.13, 0.55, { grav: 6, kind: SPARK }); at(2 * k, 2, 1.2, c.map(v => v * 0.8 + 0.1), 0.07, 1.2, { grav: -1.2, drag: 2 }); at(1, 0.6, 0.6, c.map(v => v * 0.35), 0.35 * k, 0.4, { grow: 0.7, kind: SMOKE }); }
    else if (e.k === 'bot') { at(5 * k, 6, 3, [1, 0.72, 0.28], 0.11, 0.4, { grav: 11, kind: SPARK }); at(1, 0.6, 0.7, lit([0.3, 0.28, 0.26], x, y, z), 0.2 * k, 0.6, { glow: 0, alpha: 0.5, grow: 0.6, kind: SMOKE }); if (R() < 0.35 * k) this.zoo.gears.toss(x, y, z, dx + (R() - 0.5) * 3, 1.5 + R() * 2, dz + (R() - 0.5) * 3, e.y, 0.7); }
    else { const w = lit(CHALK, x, y, z); at(3 * k, 3, 2.2, lit([1, 0.95, 0.82], x, y, z), 0.055, 0.55, { glow: 0, grav: 10, kind: SPECK }); at(k, 0.9, 0.6, w, 0.2 + 0.09 * k, 0.5, { glow: 0, alpha: 0.7, grow: 0.7, kind: SMOKE }); if (!__ZENITH__ && R() < 0.3 * k) this.zoo.bones.toss(x, y, z, dx + (R() - 0.5) * 3, 1.5 + R() * 2, dz + (R() - 0.5) * 3, e.y, 0.35); }
  }
  clear() { this.power.clear(); this.wonders.clear(); this.frost.clear(); this.enemies.clear(); this.shots.clear(); this.zoo.clear(); for (const id of [...this.ninjas.keys()]) this.dropNinja(id); for (const q of [...this.zones, ...this.waves]) { q.on = false; q.mesh.visible = false; } this.marks.m.count = 0; this.marks.i = 0; this.falls = []; }
  ninja(id, name, ci) { const g = new THREE.Group(), n = { id, name, ci, g, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fl: 0, down: false, gunId: 0, turret: false, shots: null, fired: 0, guns: {}, on: true }; n.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.label(name, '#' + NINJA[ci].toString(16).padStart(6, '0')), depthTest: false, transparent: true })); n.tag.renderOrder = 9; g.add(n.tag);
    if (__ZENITH__ && id>0) {
      n.tag.material.depthTest=true;
      n.edge=document.createElement('i');
      n.edge.className='allyEdge';
      n.edge.setAttribute('aria-label',name);
      n.edge.hidden=true; document.getElementById('hud').append(n.edge);
      n.pulse=new GroundRing(g,[.62,.79,.68],false);
    }
    this.scene.add(g); this.ninjas.set(id, n); return n; }
  dropNinja(id) { const n = this.ninjas.get(id); if (!n) return; n.edge?.remove();
    if(n.pulse){ n.pulse.mesh.geometry.dispose(); n.pulse.mesh.material.dispose(); }
    this.scene.remove(n.g); n.tag.material.map.dispose(); n.tag.material.dispose(); this.ninjas.delete(id); }

  /* ----- effects from game events ----- */
  dustAt(x, y, z, n, s = 1, alb = DUST) { const c = lit(alb, x, y, z); for (let i = 0; i < n; i++) this.fx.add(x + (R() - 0.5) * s * 0.5, y + R() * 0.2 * s, z + (R() - 0.5) * s * 0.5, (R() - 0.5) * 2 * s, R() * 1.1 * s, (R() - 0.5) * 2 * s, c, 0.4 * s, 0.7 + R() * 0.7, { glow: 0, alpha: 0.4, grow: 1.1 * s, kind: SMOKE, drag: 2 }); }
  cloud(x, y, z, s) { const c = lit(DUST, x, y + 1, z); for (let i = 0; i < 18; i++) { const a = R() * 6.283, v = (3 + R() * 5) * s; this.fx.add(x, y + 0.3, z, Math.cos(a) * v, R() * 2.4 * s, Math.sin(a) * v, c, 1.1 * s, 0.9 + R() * 0.8, { glow: 0, alpha: 0.5, grow: 2.6 * s, kind: SMOKE, drag: 2.6 }); } }
  puff(x, y, z, n) { this.dustAt(x, y, z, n, 0.7); }
  smoke(x, y, z) { this.fx.add(x, y, z, (R() - 0.5) * 0.3, 0.5, (R() - 0.5) * 0.3, lit([0.7, 0.68, 0.66], x, y, z), 0.07, 0.55, { glow: 0, alpha: 0.13, grow: 0.42, kind: SMOKE }); }
  glow(x, y, z) { this.fx.add(x, y, z, 0, 0, 0, [1, 0.7, 0.35], 0.75, 0.06, {}); }
  shot(id, ki, x, y, z, vx, vy, vz) { this.shots.set(id, { k: SHOT_KEYS[ki], x, y, z, vx, vy, vz, t: 5 }); }
  boom(ki, x, y, z) { const k = SHOT_KEYS[ki]; if (k === 'chalk') { this.dustAt(x, y, z, 9, 1.3, CHALK); this.fx.burst(x, y, z, 10, 5, lit([0.3, 0.5, 0.75], x, y, z), 0.09, 0.7, { glow: 0, grav: 11, kind: SPECK }); this.fx.burst(x, y, z, 5, 4, lit([0.75, 0.55, 0.2], x, y, z), 0.09, 0.7, { glow: 0, grav: 11, kind: SPECK }); return; } const c = SHOT_COL[k], big = SHOTS[k].r > 2; this.fx.burst(x, y, z, big ? 16 : 9, big ? 10 : 5, c, big ? 0.24 : 0.14, 0.6, { grav: k === 'rock' ? 12 : 6, kind: k === 'rock' ? SPECK : SPARK, glow: k === 'rock' ? 0 : 1 }); this.fx.burst(x, y, z, big ? 9 : 4, big ? 3 : 1.5, c, big ? 1.4 : 0.6, 0.45, { grow: big ? 1.4 : 0.6, kind: SMOKE, glow: k === 'fire' || k === 'ice' ? 1 : 0, alpha: 0.8 }); if (big) { this.fx.add(x, y, z, 0, 0, 0, [1, 0.8, 0.5], 4, 0.16, { grow: 4 }); this.cloud(x, y - 0.3, z, 0.6); this.marks.mark(x, ground(x, z, y + 0.4), z, [0, 1, 0], 3.4, 0.9, 1); } }
  explode(x, y, z) { const f = this.fx; f.add(x, y, z, 0, 0, 0, [1, 0.85, 0.6], 6, 0.14, { grow: 3 }); f.burst(x, y, z, 12, 4, [1, 0.5, 0.15], 1.1, 0.42, { grow: 1.3, kind: SMOKE, drag: 3 }); f.burst(x, y, z, 20, 13, [1, 0.72, 0.3], 0.16, 0.7, { grav: 12, kind: SPARK }); f.burst(x, y + 0.3, z, 8, 2, lit([0.14, 0.12, 0.11], x, y + 1, z), 1.3, 1.5, { glow: 0, grow: 2, alpha: 0.6, kind: SMOKE, drag: 1.5, grav: -0.8 }); this.cloud(x, y - 0.3, z, 0.6); this.marks.mark(x, ground(x, z, y + 0.5), z, [0, 1, 0], 4, 1, 1); this.light(x, y + 0.6, z, 9); }
  light(x, y, z, k) { U.uFlash.value.set(x, y, z, Math.max(U.uFlash.value.w, k)); }
  gust(...a) { this.wonders.gust(...a); }
  arc(ax, ay, az, bx, by, bz, w) { let p = [ax, ay, az]; const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(4, Math.min(14, d / 1.2 | 0)), j = Math.min(0.55, d * 0.05); for (let i = 1; i <= n; i++) { const u = i / n, q = [ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u].map(v => (i === n ? v : v + (R() - 0.5) * j * 2)); this.beams.add(...p, ...q, 0.05 * w, [0.75, 0.9, 1], 0.2); this.beams.add(...p, ...q, 0.13 * w, [0.1, 0.28, 0.85], 0.28); p = q; } this.fx.burst(bx, by, bz, 7, 5, [0.5, 0.8, 1], 0.1, 0.3, { kind: SPARK, grav: 6 }); this.fx.add(bx, by, bz, 0, 0, 0, [0.4, 0.65, 1], 1.5, 0.14); }
  zone(x, y, z, r, t) { const q = this.zones.find(o => !o.on) || this.zones[0]; Object.assign(q, { on: true, t, max: t, x, y, z, r }); }
  bolt(x, y, z) { let px = x + 3, py = y + 34, pz = z - 2; for (let i = 1; i <= 9; i++) { const u = i / 9, nx = i === 9 ? x : x + (1 - u) * 3 + (R() - 0.5) * 3, ny = y + 34 * (1 - u), nz = i === 9 ? z : z + (R() - 0.5) * 3; this.beams.add(px, py, pz, nx, ny, nz, 0.14, [1, 0.97, 0.9], 0.3); this.beams.add(px, py, pz, nx, ny, nz, 0.9, [0.3, 0.3, 0.85], 0.24); px = nx; py = ny; pz = nz; } this.fx.add(x, y + 0.5, z, 0, 0, 0, [0.8, 0.85, 1], 6, 0.16); this.fx.burst(x, y + 0.2, z, 16, 9, [0.9, 0.9, 1], 0.14, 0.5, { grav: 9, kind: SPARK }); this.dustAt(x, y, z, 6, 1.2); this.marks.mark(x, y, z, [0, 1, 0], 2.4, 1, 1); this.light(x, y + 1, z, 12); }
  forgeShock(x, y, z, radius) {
    // A low fan of hot scale, distinct from the dragon's damaging ring.
    const n = LOW ? 8 : 20, phase = R() * 6.283;
    for (let i = 0; i < n; i++) {
      const a = phase + i * 6.283 / n, v = radius * (1.8 + R() * .9);
      this.fx.add(x, y + .22, z, Math.cos(a) * v, 1 + R() * 2, Math.sin(a) * v,
        i % 3 ? [1, .47, .12] : [1, .84, .53], .13, .44, { kind: SPARK, grav: 12, drag: .8 });
    }
    this.dustAt(x, y + .08, z, 6, 1.1);
    this.light(x, y + .55, z, 4);
  }
  slam(x, y, z, r) { const q = this.waves.find(o => !o.on) || this.waves[0]; Object.assign(q, { on: true, x, y, z, r: 1, max: r }); this.cloud(x, y, z, 1.5); }
  tracer(ax, ay, az, bx, by, bz, st = 0) { const d = Math.hypot(bx - ax, by - ay, bz - az); if (st === 1) { this.beams.add(ax, ay, az, bx, by, bz, 0.03, [0.5, 0.46, 0.42], 0.35); this.beams.add(ax, ay, az, bx, by, bz, 0.05, [1, 0.8, 0.5], clamp(d / 700, 0.03, 0.1), 0.5); } else this.beams.add(ax, ay, az, bx, by, bz, 0.026, st === 2 ? [0.3, 0.9, 1.4] : [1.3, 0.85, 0.4], clamp(d / 420, 0.03, 0.14), 0.35); }
  dart(ax, ay, az, bx, by, bz) { const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.min(26, d * 1.2 | 0); this.beams.add(ax, ay, az, bx, by, bz, 0.05, [1.3, 0.55, 0.15], d / 62, 0.12); const c = lit([0.6, 0.56, 0.52], ax, ay, az); for (let i = 1; i < n; i++) { const u = i / n; this.fx.add(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, R() - 0.5, R() * 0.4, R() - 0.5, c, 0.08, 0.4 + u * 0.5, { glow: 0, alpha: 0.2, grow: 0.3, kind: SMOKE }); } }
  normal(x, y, z, d) { const o = [x - d.x * 0.6, y - d.y * 0.6, z - d.z * 0.6], a = Math.abs(d.y) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [d.y * a[2] - d.z * a[1], d.z * a[0] - d.x * a[2], d.x * a[1] - d.y * a[0]], h = (s, t) => { const v = new THREE.Vector3(d.x + u[0] * s, d.y + u[1] * s + a[1] * t, d.z + u[2] * s + a[0] * 0 + (a[0] ? t : 0)).normalize(), q = raycast(...o, v.x, v.y, v.z, 3, this.mask); return q < 3 ? v.multiplyScalar(q) : null; }, p = h(0, 0), q = h(0.05, 0), r = h(0, 0.05); if (!p || !q || !r) return null; q.sub(p); r.sub(p); q.cross(r).normalize(); if (q.x * d.x + q.y * d.y + q.z * d.z > 0) q.negate(); return [q.x, q.y, q.z]; }
  impact(x, y, z, d) { if (__ZENITH__ && y<.85) this.pinImpact?.(x,z); const n = this.normal(x, y, z, d) || [-d.x, -d.y, -d.z], f = n[1] > 0.7, px = x + n[0] * 0.04, py = y + n[1] * 0.04, pz = z + n[2] * 0.04, c = lit(f ? DUST : STONE, px + n[0] * 0.5, py, pz + n[2] * 0.5); this.marks.mark(x, y, z, n, 0.12 + R() * 0.07, 1, 1); for (let i = 0; i < 4; i++) this.fx.add(px, py, pz, n[0] * (0.5 + R() * 2.4) + (R() - 0.5) * 0.7, n[1] * (0.5 + R() * 2.4) + R() * 0.8, n[2] * (0.5 + R() * 2.4) + (R() - 0.5) * 0.7, c, 0.14, 0.5 + R() * 0.6, { glow: 0, alpha: 0.5, grow: 0.65, kind: SMOKE, drag: 4 }); for (let i = 0; i < 4; i++) this.fx.add(px, py, pz, n[0] * R() * 4 + (R() - 0.5) * 3, n[1] * R() * 4 + R() * 2, n[2] * R() * 4 + (R() - 0.5) * 3, c.map(v => v * 0.8), 0.035, 0.5, { glow: 0, grav: 10, kind: SPECK }); if (!f) this.fx.burst(px, py, pz, 3, 5, [1, 0.75, 0.35], 0.09, 0.16, { grav: 9, kind: SPARK }); }
  blood(x, y, z, d, e, crit) { this.shed(e, x, y, z, d.x, d.z, crit ? 2 : 1);
    if(!__ZENITH__ || !crit || e.dragon || e.rig==='bot')return;
    const behind=raycast(x,y,z,d.x,d.y,d.z,2.1,this.mask);
    if(behind<=.02||behind>=2.1)return;
    const a=x+d.x*behind,b=y+d.y*behind,c=z+d.z*behind;
    const normal=this.normal(a,b,c,d);
    if(normal)this.marks.mark(a,b,c,normal,.27+R()*.14,.81,2);
  }

  /* ----- one frame ----- */
  ally(n,eye,d,t) {
    const pos=n.tag.position, dir=(this.allyDir ||= new THREE.Vector3()).copy(pos).sub(eye);
    const distance=dir.length(); dir.normalize();
    const blocked=raycast(eye.x,eye.y,eye.z,dir.x,dir.y,dir.z,distance,this.mask)<distance-.15;
    const point=(this.allyPoint ||= new THREE.Vector3()).copy(pos).applyMatrix4(this.cam.matrixWorldInverse);
    const behind=point.z>=0;
    point.z=Math.min(-.01,-Math.abs(point.z)); point.applyMatrix4(this.cam.projectionMatrix);
    const mark=marker(d,blocked,behind?-point.x:point.x,behind?-point.y:point.y,behind);
    n.tag.visible=!mark.edge; n.tag.scale.set(2.4*mark.size,1.2*mark.size,1);
    n.tag.material.opacity=mark.opacity;
    n.edge.hidden=!mark.edge;
    if(mark.edge) Object.assign(n.edge.style,{left:50+mark.x*50+'%',top:50-mark.y*50+'%',opacity:mark.opacity,
      transform:'translate(-50%,-50%) rotate('+Math.atan2(-mark.y,mark.x)+'rad)'});
    n.pulse.mesh.visible=n.down;
    if(n.down){n.pulse.mask=this.mask;n.pulse.set(n.x,n.y,n.z,.83,.91,.035);n.pulse.mesh.material.opacity=.55+.2*Math.sin(t*4);}
  }
  frame(dt, t, arms) {
    const cam = this.cam, eye = cam.position; U.uT.value = t % 1000; U.uEye.value.copy(eye); if (!arms) U.uFlash.value.w *= Math.exp(-30 * dt);
    // eyes adjust between the dark bunker and the desert
    const l = lightAt(eye.x, eye.y, eye.z), lum = (l[0] + l[1] + l[2]) / 3, want = __SCHOOL__ ? clamp(0.5 / (0.1 + lum), 0.4, 2.7) * (outside(eye.x, eye.z, eye.y - EYE) ? 0.66 : 1) : clamp(0.74 / (0.14 + lum), 0.85, Math.abs(eye.x) < 8 && eye.z > 8 && eye.z < 20 && eye.y < 3.3 ? 2.9 : 1.45); U.uExp.value += (want - U.uExp.value) * (this.snap ? 1 : 1 - Math.exp(-2.6 * dt));
    const team = this.team ||= NINJA.map(rgb); for (const n of this.ninjas.values()) { n.on = n.g.visible; if(n.edge && !n.on) n.edge.hidden=true; n.gunName = GUNS[n.turret ? 4 : n.gunId].id; n.sprint = !!(n.fl & 2); }
    const live = eye, burn = this.zoo.frame(dt, t, this.enemies, this.ninjas, live, team, A.meta.guns, e => { this.cloud(e.x, e.y - 0.4, e.z, 1.1 * e.size); this.onThud?.(e); }); for (const [p, s, c] of burn) if (R() < 0.7) this.fx.add(p[0] + (R() - 0.5) * s, p[1] + R() * 0.4, p[2] + (R() - 0.5) * s, 0, 0.8 + R(), 0, c, 0.07 * s + 0.04, 0.8, { grav: -1, kind: SPECK });
    for (const n of this.ninjas.values()) { if (!n.on || !n.P) continue; const id = n.gunName; for (const k in n.guns) n.guns[k].visible = false; const g = n.guns[id] ||= (() => { const q = this.gunModel(id, 0, true); q.matrixAutoUpdate = false; n.g.add(q); return q; })(); if(g.finish)g.finish.value=finishTier(me.watch?.stage,n.forged); g.visible = !n.turret && !(n.down && 0); g.matrix.copy(n.gunM); g.matrixWorldNeedsUpdate = true; const d = Math.hypot(eye.x - n.x, eye.y - n.y - 2, eye.z - n.z), k = Math.max(0.4, d * 0.055); n.tag.position.set(n.x, n.y + (n.down ? 1.1 : 2.02) + k * 0.1, n.z); n.tag.scale.set(k * 2.4, k * 1.2, 1); if(n.edge) this.ally(n,eye,d,t); }
    // contact shadows
    const S = this.contact; let i = 0; const blob = (p, r, k) => { if (i >= S.n) return; const g = ground(p[0], p[2], p[1] + 0.2), h = p[1] - g; if (h > 5) return;
      if (__ZENITH__) {
        r = contactRadius(p, g, r, this.mask, raycast);
        if (!r) return;
      }
      S.set(i++, p[0], g + 0.015, p[2], 0, 1, 0, r * (2.2 + h * 0.3), k * (1 - h / 5), 0); }; for (const e of [...this.enemies.values(), ...this.zoo.dead]) { const P = e.P; if (!P || e.dead > 2.4) continue; if (e.dragon) blob([e.x, e.y, e.z], 1.8 * e.size, 0.7); else if (e.rig === 'bot') blob(P[0], 0.3, 0.9); else { const b = e.k === 'principal' ? 1.5 : 1; blob(P[0], 0.42 * b, 0.75); if (!e.dead && e.d < 400) { blob(P[17], 0.17 * b, 0.8); blob(P[21], 0.17 * b, 0.8); } } } for (const n of this.ninjas.values()) if (n.on && n.P) { blob(n.P[15] || n.P[0], 0.24, 0.8); blob(n.P[18] || n.P[0], 0.24, 0.8); blob([n.x, n.y, n.z], 0.4, 0.55); } S.m.count = i; S.touch();
    this.world2(dt, t, arms); this.air.frame(dt, t); this.fx.mat.uniforms.uH.value = this.h * this.res / (2 * Math.tan(cam.fov * Math.PI / 360)); this.fx.update(dt); this.beams.update(dt, eye);
    // draw
    const r = this.r; r.info.reset(); this.shade -= dt; if (this.dirty && this.shade <= 0) { this.dirty = false; this.shade = LOW ? 0.8 : 0.25; this.doors.forEach((d, i) => { const shut = d.t === 0 && !(this.open >> i & 1); for (const c of d.cast || [d.c]) c.visible = shut; }); this.sun.draw(r, ...MID, U.uShM.value); }
    if (!LOW) { const f = 7, y = this.yaw ?? cam.rotation.y; this.dyn.draw(r, eye.x - Math.sin(y) * f, __SCHOOL__ ? eye.y - 1.1 : 0.5, eye.z - Math.cos(y) * f, U.uShDM.value); }
    this.hit *= Math.exp(-5 * dt); r.clear(); if (this.air.fine && this.roomy) this.post.draw(r, this.scene, cam, t, this.hit, arms ? gun.ads : 0); else { this.post.free(); r.render(this.scene, cam); } if (arms) { r.clearDepth(); r.render(this.gunScene, this.gunCam); } if (!this.post.rt) this.air.after(r);
  }
  // Heavy leaves burst open, swing past the stop and settle. The rubble in the breach is blown down into the yard.
  swing(dt) { this.doors.forEach((d, i) => { const op = this.open >> i & 1; if (__ZENITH__ && d.d.k) return this.shift(d, op, dt); if (op && !d.t) d.t = 0.001; if (!op) d.t = 0; if (d.t) d.t += dt; const t = d.t, wreck = !__ZENITH__ && i === DOORS.length - 1, u = clamp(t / 0.55, 0, 1), a = t ? (1 - (1 - u) ** 2) * 1.72 - Math.exp(-4 * Math.max(0, t - 0.55)) * Math.sin(Math.max(0, t - 0.55) * 11) * 0.09 : 0; d.gone = wreck && t > 1.6; for (const q of d.parts) { if (wreck) { q.position.y = d.d.f - Math.min(1, t / 1.5) ** 2 * 3.6; q.rotation.z = -Math.min(1, t / 1.5) * 0.3; } else q.rotation.y = a * q.side * (d.d.axis === 'x' ? 1 : -1) * (d.d.out || 1); } }); }
  // Doors that go up (roll) or aside (slide), at the pace of a motor. They also shut again.
  shift(d, op, dt) { const roll = d.d.k === 'roll'; d.t = clamp(d.t + (op ? dt : -dt) / (roll ? 2.2 : 0.8), 0, 1); const u = d.t * d.t * (3 - 2 * d.t); for (const q of d.parts) { if (roll) q.position.y = d.d.f + u * 2.75; else q.position[d.d.axis] = d.d[d.d.axis] + q.side * d.d.w * (1 + u * 0.94); } }
  world2(dt, t, arms) {
    this.layout(dt); if (__SCHOOL__) this.swing(dt); else this.doors.forEach((d, i) => { const op = this.open >> i & 1 || (this.gap && !i); if (op && !d.t) d.t = 0.001; if (!op) d.t = 0; if (d.t) d.t += this.gap && !i ? 9 : dt; const u = clamp(d.t / 1.1, 0, 1); d.q.visible = u < 1; d.q.position.y = -u * u * 3; d.q.rotation.x = Math.sin(u * 18) * 0.02 * (1 - u); });
    this.mbox.frame(dt, t);
    this.turM.visible = true; if (this.turYaw === null) { const o = [...this.ninjas.values()].find(n => n.turret); if (o) this.tur.rotation.set(o.pitch, o.yaw, 0); else this.tur.rotation.set(this.turOn ? 0.05 : -0.45, this.tur.rotation.y, 0); this.turSpin = o ? 1 : 0; } if (this.turM.spin) this.turM.spin.rotation.z += this.turSpin * dt * 34;
    this.power.frame(dt, t); this.frost.frame(dt, t); this.wonders.frame(dt, t);
    let bi = 0; for (const [id, s] of this.shots) { s.t -= dt; if (s.t <= 0) { this.shots.delete(id); continue; } s.vy -= SHOTS[s.k].g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const c = SHOT_COL[s.k], z = SHOTS[s.k].s; if (s.k === 'chalk') { this.zoo.globes.add(s.x, s.y, s.z, (5 - s.t) * 11); const d = lit(CHALK, s.x, s.y, s.z); for (let k = 0; k < 2; k++) this.fx.add(s.x + (R() - 0.5) * 0.25, s.y + (R() - 0.5) * 0.25, s.z + (R() - 0.5) * 0.25, (R() - 0.5) * 0.7, (R() - 0.5) * 0.5, (R() - 0.5) * 0.7, d, 0.16, 0.8, { glow: 0, grow: 0.5, alpha: 0.5, kind: SMOKE, drag: 1.5 }); continue; } const q = this.balls[bi++]; if (q) { q.visible = true; q.position.set(s.x, s.y, s.z); q.scale.setScalar(z * 0.72); q.material.uniforms.c.value.set(...(s.k === 'rock' ? [0.3, 0.22, 0.15] : c)); } const g = s.k !== 'rock'; this.fx.add(s.x, s.y, s.z, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8 + 0.4, (R() - 0.5) * 0.8, g ? c.map(v => v * 0.7) : lit(DUST, s.x, s.y, s.z), z * 2.2, 0.42, { glow: g ? 1 : 0, grow: z, alpha: g ? 1 : 0.5, kind: SMOKE }); if (g) this.fx.add(s.x, s.y, s.z, 0, 0, 0, c.map(v => v * 0.6), z * 5.5, 0.05, {}); } for (; bi < this.balls.length; bi++) this.balls[bi].visible = false;
    for (const e of this.enemies.values()) if (e.dragon && e.P && e.u.jaw > 0.55 && R() < 0.8) { const c = rgb(ELEMENT[Math.max(0, e.el)]), p = e.P.head; this.fx.add(p[0], p[1] - 0.1, p[2], (R() - 0.5) * 2, R() - 0.5, (R() - 0.5) * 2, c.map(v => v * 0.5), 0.28 * e.size, 0.3, { kind: SMOKE }); } else if (e.st === 5 && R() < 0.5) this.dustAt(e.x + (R() - 0.5) * 0.7, e.y, e.z + (R() - 0.5) * 0.7, 1, e.k === 'bot' ? 0.6 : 0.9); else if (e.u?.aim > 0.2 && R() < 0.6) { const h = e.P[14], a = R() * 6.283; this.fx.add(h[0] + Math.cos(a) * 0.3, h[1] + 0.2 + (R() - 0.5) * 0.3, h[2] + Math.sin(a) * 0.3, -Math.sin(a) * 1.2, 0.3, Math.cos(a) * 1.2, lit(CHALK, h[0], h[1], h[2]), 0.1, 0.5, { glow: 0, grow: 0.2, alpha: 0.6, kind: SMOKE }); }
    for (const q of this.zones) { if (!q.on) continue; q.t -= dt; q.mesh.visible = true; const u = 1 - q.t / q.max; q.mask=this.mask; q.set(q.x, q.y, q.z, Math.max(0.01, q.r * (1 - u) * 0.95), q.r, 0.14); q.mesh.material.opacity = 0.55 + 0.45 * Math.sin(t * 34); if (q.t <= 0) { q.on = false; q.mesh.visible = false; } }
    for (const q of this.waves) { if (!q.on) continue; q.r += 12 * dt; q.mask=this.mask; q.mesh.visible = true; q.set(q.x, __SCHOOL__ ? q.y : null, q.z, Math.max(0.1, q.r - 1.6), q.r, 0.35); q.mesh.material.opacity = 1.4 * (1 - q.r / q.max) + 0.2; for (let k = 0; k < 2; k++) { const a = R() * 6.283, x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r; this.dustAt(x, (__SCHOOL__ ? q.y : terrain(x, z)) + 0.1, z, 1, 1.2); } if (q.r >= q.max) { q.on = false; q.mesh.visible = false; } }
    // little life: lantern embers, forge sparks, dust hanging in the air
    if (R() < dt * 9) { const p = this.embers[R() * this.embers.length | 0]; if (Math.hypot(p[0] - this.cam.position.x, p[1] - this.cam.position.y, p[2] - this.cam.position.z) < 22) this.fx.add(p[0] + (R() - 0.5) * 0.3, p[1] + 0.1, p[2] + (R() - 0.5) * 0.3, (R() - 0.5) * 0.4, 0.5 + R() * 0.6, (R() - 0.5) * 0.4, [1, 0.5, 0.15], 0.035, 1.6, { kind: SPECK }); } if (R() < dt * 14) { const f = FORGE_AT; if (Math.hypot(f.x - this.cam.position.x, f.z - this.cam.position.z) < 26) this.fx.add(f.x + (R() - 0.5) * 0.7, (f.f || 0) + (__SCHOOL__ ? 1.15 : 0.7), __SCHOOL__ ? f.z + (R() - 0.5) * 0.7 : f.z - 0.4 - R(), (R() - 0.5) * 0.7, 1 + R() * 1.4, __SCHOOL__ ? 0 : -R(), __SCHOOL__ ? [0.3, 0.6, 1] : [1, 0.45, 0.1], 0.05, 1.2, { kind: SPECK, grav: -0.4 }); } if (R() < dt * 16) { const c = this.cam.position, a = R() * 6.283, d = 1.5 + R() * 8; this.fx.add(c.x + Math.cos(a) * d, c.y - 1 + R() * 2, c.z + Math.sin(a) * d, 0.12, 0.02, 0.07, lit([0.9, 0.75, 0.6], c.x, c.y, c.z).map(v => v * 0.5), 0.014, 3, {}); } void arms; void SOFT; void M4;
  }
}
