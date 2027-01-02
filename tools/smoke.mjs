// Plays every map in a real browser and fails if something a player would notice is broken. Rules tests never load the client; this does.
//   npm run build, then: node tools/smoke.mjs [bunker] [frostbell] [zenith]      (needs Playwright; about a minute, the maps run side by side)
// Checked: every gun and the katana make a sound, leave a hit mark and do damage; every enemy can be drawn, hit and killed; every event the rules can send is handled; no errors.
import { availableParallelism } from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../', import.meta.url).pathname, asked = process.argv.slice(2), maps = asked.length ? asked : ['bunker', 'frostbell', 'zenith'];
const TYPE = { mp3: 'audio/mpeg', html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream', png: 'image/png' }, files = new Map();
const read = p => { if (!files.has(p)) { const b = readFileSync(p); files.set(p, p.includes('dist/school') && /\.(js|bin)$/.test(p) ? brotliDecompressSync(b) : b); } return files.get(p); };
const srv = createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0].slice(1)); if (!f || f.endsWith('/')) f += 'index.html'; const p = [root + 'dist/school/' + f, root + 'maps/' + f, root + 'public/' + f, root + 'static/' + f].find(existsSync); if (!p) { r.writeHead(f === 'favicon.ico' ? 204 : 404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || '' }); r.end(read(p)); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
async function play(map) {
  const bad = [], p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(), once = s => { if (!bad.includes(s)) bad.push(s); };
  p.on('pageerror', e => once('error: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) once('error: ' + m.text().split('\n').slice(0, 3).join(' ')); });
  await p.addInitScript(quiet => {
    if (quiet) {
      window.audioContexts = [];
      window.AudioContext = class extends AudioContext {
        constructor(...args) { super(...args); window.audioContexts.push(this); }
      };
      Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });
    }
    Element.prototype.requestFullscreen = undefined; localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: 'low', sound: !quiet })); window.heard = 0;
    // Track actual decoded voice buffers separately from synthesized effects.
    const decoded = new WeakSet(), decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (...args) {
      const pending = decode.apply(this, args);
      pending?.then(buffer => decoded.add(buffer), () => {});
      return pending;
    };
    window.spoken = 0;
    for (const C of [AudioScheduledSourceNode, AudioBufferSourceNode]) { const s = C.prototype.start; C.prototype.start = function (...a) { window.heard++; if (C === AudioBufferSourceNode && decoded.has(this.buffer)) window.spoken++; return s.apply(this, a); }; }
  }, map === "zenith");
  await p.goto(`http://127.0.0.1:${srv.address().port}/${map === 'bunker' ? '' : map + '/'}`); await p.waitForFunction(() => window.__game, null, { timeout: 60000, polling: 100 }); await p.evaluate(() => __game.start(true, false, true)); await p.waitForFunction(() => __game.latest, null, { timeout: 60000, polling: 100 });
  if (map === 'zenith') {
    await p.evaluate(() => {
      const radar=document.getElementById('showRadar'),streak=document.getElementById('showStreak');
      const hidden=()=>getComputedStyle(document.getElementById('map')).display==='none';
      if(!hidden()||radar.checked||streak.checked)throw Error('Gateway HUD defaults');
      radar.click();
      if(hidden())throw Error('Minimap did not enable');
      radar.click();
      if(!hidden())throw Error('Minimap did not hide');
      if (audioContexts.length || navigator.audioSession.type !== 'auto') throw Error('Muted launch claimed audio');
      document.getElementById('sound').click();
    });
    await p.waitForFunction(() => audioContexts[0]?.state === 'running');
    await p.evaluate(() => {
      if (navigator.audioSession.type !== 'ambient') throw Error('Game requested exclusive sound');
      document.getElementById('sound').click();
    });
    await p.waitForFunction(() => audioContexts[0].state === 'suspended');
    await p.evaluate(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('touchend'));
      await new Promise(resolve => setTimeout(resolve, 100));
      if (audioContexts.length !== 1 || audioContexts[0].state !== 'suspended') throw Error('Mute lost on wake');
      document.getElementById('sound').click();
    });
    await p.waitForFunction(() => audioContexts[0].state === 'running');
  }
  bad.push(...await p.evaluate(async () => {
    const G = __game, q = G.net.game, me = G.me, P = q.players.get(1), bad = [], wait = ms => new Promise(r => setTimeout(r, ms));
    // SwiftShader can take seconds per frame on the city map. Keep a wall
    // timeout for hangs and a frame limit for stalled state in a running game.
    const until = async (predicate, ms) => {
      const start = performance.now();
      const minFrames = ms < 1000 ? 1 : 12;
      let frames = 0, request;
      const tick = () => { frames++; request = requestAnimationFrame(tick); };
      request = requestAnimationFrame(tick);
      try {
        while (!predicate() && performance.now() - start < 12000 &&
               (frames < minFrames || performance.now() - start < ms)) await wait(30);
        return predicate();
      } finally { cancelAnimationFrame(request); }
    };

    Object.assign(q, { timer: 1e6, phase: 'fight', wave: 3 }); let marks = 0; new MutationObserver(() => marks++).observe(document.getElementById('hit'), { attributes: true, attributeFilter: ['class'] });
    // one enemy that stays put in front of the gun, in the room everybody starts in
    const yaw = Math.PI / 2, only = k => { q.queue = []; q.enemies.length = 0; q.shots.length = 0; q.spawn(k); const e = q.enemies.at(-1); e.hp = e.max = 1e7; return e; }, hold = (e, distance = 2.6) => { Object.assign(me, { yaw, hp: 100 }); P.hp = 1e6; e.x = me.x - distance; e.z = me.z; e.y = me.y; e.mode = 'stun'; e.t = 9; e.cd = 9; const s = G.view.enemies.get(e.id)?.sph[1]; me.pitch = s ? Math.atan2(s[1] - me.y - 1.6, distance) : 0; };
    const keep = async (e, f, ms, distance) => { const iv = setInterval(() => hold(e, distance), 15); hold(e, distance); try { return await until(f, ms); } finally { clearInterval(iv); } };
    let e = only('teacher'); await keep(e, () => G.view.enemies.get(e.id)?.sph[1]?.[3] > 0, 4000);
    for (let g = 0; g < P.ammoT.length; g++) {
      P.guns = [{ g, up: 0 }]; P.ammoT[g] = 9; if (!await until(() => G.latest.pm.get(1)[18][0] >> 1 === g && G.gun.slots[0] === g, 1500)) {
        bad.push('gun ' + g + ' never equipped'); continue;
      }
      Object.assign(G.gun, { at: 0, swap: 0, reload: 0, next: 0, spin: 1, knife: false, blade: 0 }); G.gun.ammo[g] = { mag: 60, res: 90 }; await keep(e, () => false, 180);
      // Each weapon starts aimed at the target, free of the previous weapon's recoil and spread.
      Object.assign(G.rec, { p: 0, y: 0, gp: 0, gy: 0 }); G.gun.bloom = 0;
      const hp = e.hp, h0 = window.heard, m0 = marks, n0 = G.gun.shots, irons = q.irons.length; G.inp.held.fire = true; G.inp.press?.('fire'); if (!G.inp.held.auto) G.inp.pressed.fire = 1; const wide = g === 15 || g === 14;
      await keep(e, () => G.gun.shots > n0 && window.heard > h0 && (g === 15 ? q.irons.length > irons : e.hp < hp && (wide || marks > m0)), 4000); G.inp.held.fire = false; const lost = [];
      if (G.gun.shots === n0) lost.push('does not fire'); if (window.heard === h0) lost.push('is silent'); if (g === 15 ? q.irons.length <= irons : e.hp >= hp) lost.push('does no harm'); if (!wide && marks === m0) lost.push('leaves no hit mark'); if (lost.length) bad.push(`gun ${g} ${lost.join(', ')}`); q.irons.length = 0; G.view.wonders.clear();
    }
    { P.guns = [{ g: 0, up: 0 }]; await until(() => G.gun.slots.length === 1 && G.gun.slots[0] === 0, 1500); G.gun.swap = 0;
      // The blade smoke checks connection, damage and feedback. Put its target well inside its swing.
      me.vx = me.vz = 0;
      await keep(e, () => Math.hypot((G.view.enemies.get(e.id)?.x ?? Infinity) - me.x, (G.view.enemies.get(e.id)?.z ?? Infinity) - me.z) < 2, 2500, 1.55);
      const hp = e.hp, h0 = window.heard, m0 = marks;
      G.inp.pressed.blade = true;
      // A swing advances on rendered frames, which can be slow in software WebGL.
      await keep(e, () => G.gun.bladeHit && e.hp < hp && marks > m0, 12000, 1.55);
      if (!G.gun.bladeHit) bad.push('the katana never reaches its strike frame');
      if (e.hp >= hp) bad.push('the katana does no harm');
      if (window.heard === h0) bad.push('the katana is silent');
      if (marks === m0) bad.push('the katana leaves no hit mark');
    }
    for (const k of ['teacher', 'sub', 'principal', 'bot', 'fire', 'ice', 'storm', 'earth', 'mega', 'frost']) {
      e = only(k);
      const id = e.id;
      if (!await until(() => G.view.enemies.get(id)?.P, 2500)) { bad.push(k + ' is never drawn'); continue; }
      q.wound(e, P, 1e9, 1, 0);
      if (!await until(() => !G.view.enemies.has(id), 2500)) bad.push(k + ' does not go when it is killed');
    }
    // every event the rules send, once, with plausible numbers
    const x = me.x, y = me.y, z = me.z; for (const v of [['P', 9001, 0, x, y + 2, z, 1, 1, 0], ['P', 9002, 3, x, y + 2, z, 1, 1, 0], ['X', 9001, 0, x, y, z], ['X', 9002, 3, x, y, z], ['E', x, y, z], ['L', x, y, z, x + 2, y, z], ['Z', x, y, z, 2, 1], ['B', x, y, z], ['R', x, y, z, 9], ['FS', x, y, z], ['D', 1, 5, x, z, 'ice'], ['D', 1, 5, x, z, 'fire'], ['N', 1], ['U', 1, 0], ['V', 1, 1], ['W', 1, 0], ['W', 5, 2], ['W', 10, 1], ['W', 11, 3], ['C'], ['10'], ['A', 1, 0, x, y, z], ['A', 1, 4, x, y, z], ['Q', 1], ['M', 1, 0], ['F', 1, 0], ['S', 1, 0], ['O!', 0, 1], ['W-', 0, 4], ['W+', 0, 5, 1], ['T', 1, 1, 0], ['T', 2, 1, 0], ['T', 3, 1, 0], ['T', 0, 1, 0], ['?', 1, 'poor'], ['$', 1, 50, 'hit'], ...[0, 1, 2, 3, 4].map(i => ['G', 1, i, x, y, z])]) q.events.push(v);
    await wait(700);
    if (q.watch) {
      const spoken = window.spoken;
      q.watch.stage = 1;
      q.ev('watch', 1, q.watch.elapsed);
      const captioned = () => document.getElementById('smalltext').textContent.includes('boiler room breaker');
      if (!await until(() => window.spoken > spoken && captioned(), 5000)) bad.push('Watchman recording or matching caption missing');
      if (window.spoken > spoken + 1) bad.push('duplicate Watchman line from event and snapshot');
    }
    return bad;
  }));
  await p.close(); return bad;
}
// Three software WebGL clients sharing two cores can stall past the removal deadline.
const concurrency = availableParallelism() <= 2 ? 1 : 3;
let fail = false;
try {
  for (let i = 0; i < maps.length; i += concurrency) {
    await Promise.all(maps.slice(i, i + concurrency).map(async m => {
      const bad = await play(m).catch(e => ['did not finish: ' + e.message.split('\n')[0]]);
      console.log(bad.length ? 'FAIL' : 'ok  ', m);
      for (const s of bad) console.log('     ', s);
      fail ||= bad.length > 0;
    }));
  }
} finally { await b.close(); srv.close(); }
process.exit(fail ? 1 : 0);
