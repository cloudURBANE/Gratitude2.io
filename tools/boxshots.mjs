// Pictures of the mystery box in the real game, stage by stage.   npm run build, then: node tools/boxshots.mjs OUT.png [frostbell] ["dx,dy,dz"] stage stage ...
// A stage is a mode and a time in seconds: idle:3 roll:0.3 hold:5 shut:0.2 gone:1.6. GUN is the winner's id, BOX the place, SIZE the size of one picture, COLS the width of the sheet. dx,dy,dz is the eye, seen from the box (z in front of it).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { brotliDecompressSync } from 'node:zlib';
import { GUN } from '../shared/guns.js';
const { chromium } = createRequire(import.meta.url)('playwright'), root = new URL('../', import.meta.url).pathname, [out, ...rest] = process.argv.slice(2), ice = rest[0] === 'frostbell' && !!rest.shift(), [W, H] = (process.env.SIZE || '640x400').split('x').map(Number), id = process.env.GUN || 'ar', win = GUN[id], box = +process.env.BOX || 0;
const TYPE = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream' };
const srv = createServer((q, r) => { let f = q.url.split('?')[0].slice(1); if (!f || f.endsWith('/')) f += 'index.html'; const p = (ice ? [root + 'dist/school/' + f, root + 'maps/' + f] : []).concat(root + 'public/' + f, root + 'static/' + f).find(existsSync); if (!p) { r.writeHead(404); return r.end(); } const b = readFileSync(p); r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || '' }); r.end(p.includes('dist/school') && /\.(js|bin)$/.test(p) ? brotliDecompressSync(b) : b); }).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await (await b.newContext({ viewport: { width: W, height: H }, screen: { width: 1440, height: 900 } })).newPage(); p.on('pageerror', e => { console.error('page:', (e.stack || e.message).slice(0, 900)); process.exitCode = 1; }); p.on('console', m => m.type() === 'error' && console.error(m.text().slice(0, 1500)));
  await p.addInitScript(g => { Element.prototype.requestFullscreen = undefined; localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: g, sound: false })); }, process.env.GFX || 'high'); await p.goto(`http://127.0.0.1:${srv.address().port}/${ice ? 'frostbell/' : ''}`); await p.waitForFunction(() => window.__game, null, { timeout: 90000, polling: 200 }); await p.addStyleTag({ content: '#play,#turn{opacity:0!important}' });
  // The clock stops: the page only moves when it is told to
  await p.evaluate(() => { const v = __game.view, f = v.frame.bind(v), y = v.sync.bind(v); __game.start(true, false, true); window.real = f; v.sync = m => { window.last = m || window.last; }; window.sync2 = y; v.frame = () => {}; }); await p.waitForFunction(() => window.last, null, { timeout: 60000, polling: 100 });
  const files = []; let eye = [0.9, 1.6, 2.5]; for (const s of rest) {
    if (s.includes(',')) { eye = s.split(',').map(Number); continue; } const [mode, at] = s.split(':'), f = `${out}.${files.length}.png`;
    const [url, info] = await p.evaluate(([mode, T, box, win, eye, open]) => { const v = __game.view, M = v.mbox, m = structuredClone(window.last), D = 1 / 30, go = (at, st, gun) => { m.m[0] = open; m.m[2] = at; m.m[3] = st; m.m[5] = gun; window.sync2(m); }; window.clock ||= 5; m.o = []; for (const e of [...v.enemies.keys()]) v.enemies.delete(e);
      const run = s => { for (; s > 1e-6; s -= D) { const d = Math.min(D, s); window.clock += d; M.frame(d, window.clock); v.fx.update(d); } }, bad = mode === 'gone' || mode === 'red'; go(box, 0, -1); v.fx.life.fill(0); M.place(M.at); M.a = M.w = 0; M.k = 0; M.beam = 1; M.snap = 0; v.snap = true;
      const b = M.b, c = Math.cos(b.rot), n = Math.sin(b.rot), L = [b.x + eye[0] * c + eye[2] * n, (b.f || 0) + eye[1], b.z - eye[0] * n + eye[2] * c]; v.cam.position.set(...L); v.cam.rotation.set(Math.atan2((eye[3] ?? 0.85) - eye[1], Math.hypot(eye[0], eye[2])), Math.atan2(L[0] - b.x, L[2] - b.z), 0); v.cam.fov = 62; v.cam.updateProjectionMatrix(); v.cam.updateMatrixWorld();
      run(mode === 'idle' ? T : 1.5); if (mode !== 'idle') { go(box, 1, bad ? -1 : win); run(mode === 'roll' || mode === 'red' ? T : 3.6); } if (mode === 'hold' || mode === 'shut') { go(box, 2, win); run(mode === 'hold' ? T : 3); } if (mode === 'shut') { go(box, 0, win); run(T); } if (mode === 'gone') { go(+(window.TO ?? box), 0, -1); run(T); }
      v.dirty = true; v.shade = 0; v.snap = true; window.real(1e-4, window.clock, null); const r = v.r.info.render; window.real(1e-4, window.clock, null); return [v.r.domElement.toDataURL('image/png'), [r.calls, r.triangles, M.mode, +M.T.toFixed(2)].join(' ')]; }, [mode, +at, box, win, eye, 4095]);
    if (process.env.INFO) console.log(s, info); writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); files.push(f);
  }
  execFileSync('python3', ['-I', '-c', 'import sys,os;from PIL import Image\nc=int(sys.argv[2]);f=[Image.open(p) for p in sys.argv[3:]];w,h=f[0].size;c=min(c,len(f));r=(len(f)+c-1)//c;s=Image.new("RGB",(w*c,h*r))\nfor i,m in enumerate(f): s.paste(m,(i%c*w,i//c*h))\ns.save(sys.argv[1])\n[os.remove(p) for p in sys.argv[3:]]', out, process.env.COLS || '3', ...files]); console.log(out);
} finally { await b.close(); srv.close(); }
