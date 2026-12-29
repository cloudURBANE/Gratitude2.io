// Pictures of the Elder Ice Dragon in the real game, to judge the work by.   npm run build, then: node tools/portrait.mjs [folder] [scale]   (needs Playwright)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../', import.meta.url).pathname, out = process.argv[2] || root + 'dist/portrait', scale = Number(process.argv[3] || 1); mkdirSync(out, { recursive: true });
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream' };
const srv = createServer((q, r) => { const f = q.url.split('?')[0].slice(1) || 'index.html', p = [root + 'public/' + f, root + 'static/' + f].find(existsSync); if (!p) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || '' }); r.end(readFileSync(p)); }).listen(0, '127.0.0.1');
await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// camera, what it looks at, lens, and the dragon's state (1: about to breathe)
const VIEWS = { flank: [[-17, 24, -1], [-0.5, 22, 2], 56, 0], front: [[-12, 18.5, -14], [1, 22.6, 0], 54, 0], face: [[-8.5, 23.4, -9.5], [-1.4, 23.2, -4.6], 44, 0], above: [[13, 31, 16], [0, 22, 2], 54, 0] };
try {
  const p = await (await b.newContext({ viewport: { width: 360, height: 225 }, deviceScaleFactor: scale })).newPage(); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
  await p.addInitScript(() => localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: 'high', sound: false }))); await p.goto(`http://127.0.0.1:${srv.address().port}/?room=ICE`); await p.waitForFunction(() => window.__game, null, { timeout: 60000, polling: 200 }); await p.addStyleTag({ content: '#play,#turn{opacity:0!important}' });
  await p.evaluate(() => { const v = __game.view, f = v.frame.bind(v); v.frame = (dt, t, arms) => { const L = window.look; if (L) { arms = null; for (const e of v.enemies.values()) if (e.k === 'frost') Object.assign(e, { x: 0, y: 22, z: 3, yaw: 0.25, st: L[3] }); else e.y = -50; v.cam.position.set(...L[0]); v.cam.lookAt(...L[1]); v.cam.fov = L[2]; v.cam.updateProjectionMatrix(); v.cam.updateMatrixWorld(); } f(dt, t, arms); }; __game.start(true, false, true); setInterval(() => { const q = __game.net.game.players.get(1); if (q) q.hp = 1e6; }, 100); });
  await p.waitForFunction(() => [...__game.view.enemies.values()].some(e => e.k === 'frost'), null, { timeout: 60000, polling: 200 });
  await p.setViewportSize({ width: 1440, height: 900 });
  for (const k in VIEWS) { await p.evaluate(v => { window.look = v; }, VIEWS[k]); await p.waitForTimeout(scale > 1 ? 3000 : 1300); await p.screenshot({ path: `${out}/${k}.png`, timeout: 60000 }); console.log(`${out}/${k}.png`); }
} finally { await b.close(); srv.close(); }
