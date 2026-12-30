// Lays the controls out on every screen we care about, with the longest texts, both hands, and fails if anything overlaps, leaves the screen, is too small, hides under a thumb or leaves a crack between buttons.
// npm run build, then: node tools/layout-check.mjs [folder for screenshots]   (needs Playwright). MAP=frostbell checks the school map, which has the wire button too
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../', import.meta.url).pathname, out = process.argv[2];
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream' };
const srv = createServer((q, r) => { const f = q.url.split('?')[0].slice(1).replace(/^$|\/$/, '$&index.html'), p = [root + 'dist/school/' + f, root + 'maps/' + f, root + 'public/' + f, root + 'static/' + f].find(existsSync); if (!p) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || '' }); const b = readFileSync(p); r.end(p.includes('dist/school') && /\.(js|bin)$/.test(p) ? brotliDecompressSync(b) : b); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
// width, height, safe area [top, right, bottom, left]
const LAND = [0, 47, 21, 47], PORT = [47, 0, 34, 0], PAD = [24, 0, 20, 0];
const SIZES = [[568, 320], [568, 270], [667, 375], [667, 331], [844, 390, LAND], [844, 340, LAND], [932, 430, [0, 59, 21, 59]], [1024, 768], [1024, 698], [1133, 744, PAD], [1180, 820, PAD], [1366, 1024, PAD],
  [320, 568], [375, 667], [375, 560], [390, 844, PORT], [430, 932, PORT], [768, 1024], [820, 1180, PAD], [1024, 1366, PAD]];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
try {
  const p = await (await b.newContext({ viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => { bad++; console.log('page error', e.message); });
  p.on('console', m => {
    if (m.type() === 'error' && /shader|webgl/i.test(m.text())) { bad++; console.log(m.text()); }
  });
  await p.addInitScript(() => { Element.prototype.requestFullscreen = undefined; localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: 'low', sound: false })); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/${process.env.MAP ? process.env.MAP + '/' : ''}`); await p.waitForFunction(() => window.__game, null, { timeout: 150000, polling: 200 });
  await p.evaluate(() => { __game.start(true); }); await p.waitForFunction(() => __game.latest && __game.arms, null, { polling: 200 }); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    if (document.body.classList.contains('zenith')) {
      const { arms } = __game;
      const hands = [arms.R, arms.L, arms.C, arms.bh];
      const before = hands.map(m => m.material.id);
      for (const [name, gun] of Object.entries(arms.g)) {
        for (const part of [gun.body, gun.s, gun.m].filter(Boolean)) {
          const mat = part.material;
          if (!('WEAPON' in mat.defines) || !mat.uniforms.uForge) throw Error('Missing forge material on ' + name);
          const original = mat.uniforms.uForge.value.clone();
          mat.uniforms.uForge.value.set(.25,.9,1.6);
          hands.forEach(({material}, i) => {
            if (material.id !== before[i] || material.uniforms.uForge || 'WEAPON' in material.defines)
              throw Error(name + ' changed the material on hand ' + i);
          });
          mat.uniforms.uForge.value.copy(original);
        }
      }
    }
    window.requestAnimationFrame = () => 0; const $ = id => document.getElementById(id), T = (id, t) => { $(id).textContent = t; };
    window.fill = lefty => {
      Object.assign(__game.opt, { lefty, fire2: true }); $('turn').classList.remove('on'); T('round', '38'); T('left', document.body.classList.contains('zenith') ? 'Captain’s salute' : 'Next in 12'); $('pts').textContent = '128450'; T('gunname', 'Storm Caller +'); T('gunnext', 'Storm Caller'); T('ammo', '225'); T('mag', ' / 630'); $('ammoBox').classList.remove('solo');
      T('bossname', 'Mega Dragon, storm'); T('tip', 'Teachers tear the boards off. Stand at a window and hold the hand button.'); T('useText', 'Forge Storm Caller'); T('useNote', 'Double damage, bigger magazine'); T('useCost', '5000');
      $('board').innerHTML = '<div><b>128450</b><span>Wolfgang Amade</span></div>'.repeat(4); $('feed').innerHTML = '<div style="animation:none">Wolfgang Amade headshot Mega Dragon</div>'.repeat(4);
      for (const id of ['boss', 'tip', 'use', 'bladeB', 'perk0', 'perk1', 'perk2', 'perk3']) $(id).classList.add('on'); for (const e of document.querySelectorAll('#play *')) e.style.animation = e.style.transition = 'none'; __game.pads.layout();
    };
    window.crowd = on => { for (const e of [$('boss'), ...document.querySelectorAll('.pw')]) e.classList.toggle('on', on); $('tip').style.display = on ? 'none' : ''; $('hud').classList.toggle('crowd', on); $('hud').classList.toggle('tipping', !on); };      // tips wait until the boss bar and power-ups are gone
    window.check = safe => {
      const $ = id => document.getElementById(id);
      const { G, hit } = __game.pads, W = innerWidth, H = innerHeight, err = [], [st, sr, sb, sl] = safe, box = id => { const r = $(id).getBoundingClientRect(); return { id, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; };
      const round = ['fireB', 'aimB', 'jumpB', 'bladeB', 'fire2B', ...(document.getElementById('wireB') ? ['wireB'] : [])].map(id => ({ ...box(id), round: 1 })), pills = ['use', 'swapB', 'reloadB', 'gear'].map(box), read = ['map', 'round', 'left', 'cash', 'hp', 'perks', 'board', 'boss', 'powers', 'tip', 'feed'].map(box), all = [...round, ...pills, ...read].filter(q => q.w);
      const gap = (a, c) => { if (a.round && c.round) return Math.hypot(a.x - c.x, a.y - c.y) - a.w / 2 - c.w / 2; if (a.round || c.round) { const o = a.round ? a : c, q = a.round ? c : a; return Math.hypot(Math.max(q.l - o.x, 0, o.x - q.r), Math.max(q.t - o.y, 0, o.y - q.b)) - o.w / 2; } return Math.max(Math.max(a.l, c.l) - Math.min(a.r, c.r), Math.max(a.t, c.t) - Math.min(a.b, c.b)); };
      for (const q of all) if (q.l < sl - 0.5 || q.t < st - 0.5 || q.r > W - sr + 0.5 || q.b > H - sb + 0.5) err.push(`${q.id} is off the safe screen (${[q.l, q.t, q.r, q.b].map(Math.round)})`);
      all.forEach((a, i) => all.slice(i + 1).forEach(c => { if (a.id === 'swapB' && c.id === 'reloadB') return; const g = gap(a, c); if (g < (read.includes(a) && read.includes(c) ? -1 : 1)) err.push(`${a.id} and ${c.id} overlap by ${Math.round(-g)}`); }));
      const k = H < (W > H ? 330 : 600) ? 0.82 : 1; if (round[0].w < 84 * k) err.push('FIRE is only ' + Math.round(round[0].w)); for (const q of round) if (q.w < 56 * k) err.push(`${q.id} is only ${Math.round(q.w)}`); for (const q of pills) if (q.id !== 'gear' && q.h < 48 * k) err.push(`${q.id} is only ${Math.round(q.h)} high`);
      const thumb = { x: G.rest[0], y: G.rest[1], w: 84, round: 1 }, mid = { x: W / 2, y: H / 2, w: 28, round: 1 }; for (const q of all) { if (gap(q, thumb) < 0) err.push(`${q.id} sits under the walking thumb`); if (gap(q, mid) < 0) err.push(`${q.id} covers the crosshair`); }
      for (const a of round) for (const c of [...round, ...pills]) if (a !== c && c.id !== 'gear' && gap(a, c) < 24) for (let t = 0; t <= 1; t += 0.05) { const x = a.x + (Math.max(c.l, Math.min(c.r, a.x)) * !c.round + c.x * !!c.round - a.x) * t, y = a.y + ((c.round ? c.y : Math.max(c.t, Math.min(c.b, a.y))) - a.y) * t; if (!hit(x, y)) { err.push(`crack between ${a.id} and ${c.id}`); break; } }
      for (const q of round) if (hit(q.x, q.y) !== document.getElementById(q.id).dataset.b) err.push(`${q.id} does not answer in its middle`);
      for (const [t, n] of [['Forge Storm Caller', 'Double damage, bigger magazine'], ['Phoenix', 'Revive faster, extra self revive when solo'], ['Wind Step', 'Move faster, quicker into a run']]) { $('useText').textContent = t; $('useNote').textContent = n; const o = box('use'), q = $('use').firstElementChild.getBoundingClientRect(), z = $('useNote').getBoundingClientRect(); if (q.top < o.t - 0.5 || Math.max(q.bottom, z.bottom) > o.b + 0.5) err.push(`the note of ${t} spills out of its pill`); } $('useText').textContent = 'Forge Storm Caller'; $('useNote').textContent = 'Double damage, bigger magazine';
      if (document.body.classList.contains('zenith')) {
        for (const title of ['Max Ammo','Insta Kill','Hold the tower']) {
          $('bigtext').textContent = title;
          $('smalltext').textContent = 'Round 38';
          const banner = box('banner');
          if (banner.b > H / 2 - 14) err.push(title + ' reaches the reticle');
          for (const c of [round[0],round[1],box('reloadB')])
            if (gap(banner,c) < 0) err.push(title + ' overlaps ' + c.id);
        }
      }
      return err;
    };

  });
  for (const [width, height, safe = [0, 0, 0, 0]] of SIZES) {
    await p.setViewportSize({ width, height });
    for (const lefty of [false, true]) {
      const err = await p.evaluate(([safe, lefty]) => { ['--st', '--sr', '--sb', '--sl'].forEach((v, i) => document.documentElement.style.setProperty(v, safe[i] + 'px')); fill(lefty); crowd(false); const e = check(safe); crowd(true); return [...new Set([...e, ...check(safe)])]; }, [safe, lefty]);
      bad += err.length; console.log(`${err.length ? 'FAIL' : 'ok  '} ${width}x${height}${lefty ? ' left-handed' : ''}${err.map(e => '\n       ' + e).join('')}`); if (out) await p.screenshot({ path: `${out}/layout-${width}x${height}${lefty ? '-left' : ''}.png` });
    }
  }
} finally { await b.close(); srv.close(); }
console.log(bad ? `${bad} problems` : 'every layout is clean'); process.exit(bad ? 1 : 0);
