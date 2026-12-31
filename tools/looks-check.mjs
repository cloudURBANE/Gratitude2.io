// Starts the maps at the better graphics settings and fails if a shader does not compile or the picture is empty. smoke.mjs and layout-check.mjs play at the lowest setting and never see these shaders.
//   npm run build, then: node tools/looks-check.mjs      (needs Playwright)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../', import.meta.url).pathname;
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream', png: 'image/png' };
const srv = createServer((q, r) => { const f = q.url.split('?')[0].slice(1).replace(/^$|\/$/, '$&index.html'), p = [root + 'dist/school/' + f, root + 'maps/' + f, root + 'public/' + f, root + 'static/' + f].find(existsSync); if (!p) { r.writeHead(404); return r.end(); } const b = readFileSync(p); r.writeHead(200, { 'content-type': TYPE[p.split('.').pop()] || 'text/plain' }); r.end(p.includes('dist/school') && /\.(js|bin)$/.test(p) ? brotliDecompressSync(b) : b); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let fail = false;
// Read the finished WebGL frame directly. A compositor screenshot of a busy
// software-rendered page can stall waiting for another paint.
async function renderedFrame(page) {
  return page.evaluate(() => {
    // Keep the browser from queuing a second software-rendered frame while this
    // one is read back. This still runs the game's real scene and post effects.
    window.requestAnimationFrame = () => 0;
    const { view, arms } = __game;
    view.frame(1 / 60, performance.now() / 1000, arms);
    const copy = document.createElement('canvas');
    copy.width = innerWidth;
    copy.height = innerHeight;
    copy.getContext('2d').drawImage(view.r.domElement, 0, 0, copy.width, copy.height);
    return copy.toDataURL();
  });
}
try {
  // screen: a small one counts as an old phone, which gets no post.js
  for (const [map, gfx] of [['bunker', 'high'], ['frostbell', 'high'], ['zenith', 'high'], ['zenith', 'ultra']]) {
    const bad = [], p = await (await b.newContext({ viewport: { width: 320, height: 200 }, screen: { width: 1440, height: 900 } })).newPage(), once = s => { if (!bad.includes(s)) bad.push(s); };
    p.on('pageerror', e => once(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) once(m.text().split('\n').filter(l => /Shader Error|ERROR/.test(l)).slice(0, 4).join(' ') || m.text().slice(0, 200)); });
    try {
      await p.addInitScript(g => { Element.prototype.requestFullscreen = undefined; localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: g, sound: false })); }, gfx);
      await p.goto(`http://127.0.0.1:${srv.address().port}/${map === 'bunker' ? '' : map + '/'}`); await p.waitForFunction(() => window.__game, null, { timeout: 150000, polling: 200 });
      await p.evaluate(() => { __game.start(true, false, true); }); await p.waitForFunction(() => __game.latest && __game.arms, null, { timeout: 60000, polling: 200 }); await p.waitForTimeout(3000);
      // how much neighbouring blocks of the middle of the picture differ: an empty picture has one colour
      const shot = await renderedFrame(p), spread = await p.evaluate(async s => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = 24; c.height = 12; const x = c.getContext('2d'); x.drawImage(i, 40, 40, 200, 90, 0, 0, 24, 12); const d = x.getImageData(0, 0, 24, 12).data, v = []; for (let k = 0; k < d.length; k += 4) v.push(d[k] + d[k + 1] + d[k + 2]); const m = v.reduce((a, q) => a + q) / v.length; return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / v.length); }, shot);
      if (!(spread > 12)) once(`the picture is empty (spread ${spread.toFixed(1)})`); console.log(bad.length ? 'FAIL' : 'ok  ', map, gfx, `spread ${spread.toFixed(0)}`);
    } catch (e) { once('did not finish: ' + e.message.split('\n')[0]); console.log('FAIL', map, gfx); }
    for (const s of bad) console.log('     ', s); fail ||= bad.length > 0; await p.context().close();
  }
} finally { await b.close(); srv.close(); }
process.exit(fail ? 1 : 0);
