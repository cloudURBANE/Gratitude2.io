// Does the game open and play when the server is gone, stuck, lying or half updated? Real pages against a small stand-in for the Worker that can misbehave.
// npm run build, then: node tools/offline-check.mjs [part of a case name] [--shots folder]     (needs Playwright, takes about a minute)
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Game, TICK } from '../shared/sim.js';
const root = new URL('../', import.meta.url).pathname, req = createRequire(import.meta.url), { chromium, devices } = req('playwright'), { WebSocketServer } = req('ws'), at = process.argv.indexOf('--shots'), shots = at > 0 && process.argv[at + 1], only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '';
const hash = b => createHash('sha1').update(b).digest('hex').slice(0, 16), nap = ms => new Promise(r => setTimeout(r, ms)), TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', webp: 'image/webp', png: 'image/png', bin: 'application/octet-stream', webmanifest: 'application/manifest+json' };
const BUILD = readFileSync(root + 'dist/site.js', 'utf8').match(/BUILD = '(\w+)'/)[1], base = Object.fromEntries(readdirSync(root + 'public').filter(f => TYPE[f.split('.').pop()]).map(f => ['/' + (f === 'index.html' ? '' : f), readFileSync(root + 'public/' + f)]));
// The same game under another build number, with every hash that follows from it
function version(n) {
  const f = { ...base }, build = n ? hash('build' + n) : BUILD, js = String(base['/game.js']).replaceAll(BUILD, build), a = hash(base['/game.js']), b = hash(js), page = String(base['/']).replace(a, b); f['/game.js'] = Buffer.from(js); f['/'] = Buffer.from(page);
  f['/sw.js'] = Buffer.from(String(base['/sw.js']).replace(a, b).replace(hash(base['/']), hash(page)).replace(/BUILD = '\w+'/, `BUILD = '${n ? build : String(base['/sw.js']).match(/BUILD = '(\w+)'/)[1]}'`)); return { build, js: b, f, tag: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, hash(v)])) };
}
const V = [version(0), version(1), version(2)];
async function server() {
  const S = { v: V[0], mode: 'ok', bad: () => false, bps: 0, hits: [], socks: new Set() }, held = new Set(), srv = createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), p = u.pathname, want = u.searchParams.get('v'), send = (c, h, b) => { r.writeHead(c, h); r.end(b); }; S.hits.push(q.url);
    if (S.mode === 'hang') return held.add(r); if (S.mode === '500') return send(500, {}, 'oops'); if (S.mode === 'portal') return send(200, { 'content-type': 'text/html' }, '<html><body>Welcome to Hotel Wi-Fi'); if (S.mode === 'redirect') return send(302, { location: '/login' }, '');
    if (S.bad(p)) return send(500, {}, 'oops'); if (p === '/who') return send(200, { 'content-type': 'application/json' }, '{"p":["Hana"],"w":3,"max":8}');
    const b = S.v.f[p], tag = S.v.tag[p]; if (!b) return send(404, {}, ''); if (want && want !== tag) return send(409, { 'cache-control': 'no-store' }, 'Different version');
    const h = { 'content-type': TYPE[p === '/' ? 'html' : p.split('.').pop()], 'cache-control': want ? 'public, max-age=31536000, immutable' : 'no-cache', etag: `W/"${tag}"`, 'content-length': b.length }; if ((q.headers['if-none-match'] || '').includes(tag)) return send(304, h);
    if (S.cutAt) { r.writeHead(200, h); r.write(b.subarray(0, S.cutAt)); await nap(30); return r.destroy(); }
    if (S.bps && want) { r.writeHead(200, h); for (let i = 0; i < b.length && !r.destroyed; i += S.bps / 10) { r.write(b.subarray(i, i + S.bps / 10)); await nap(100); } return r.end(); }
    send(200, h, b);
  });
  const wss = new WebSocketServer({ noServer: true }); srv.on('upgrade', (q, s, h) => { S.hits.push(q.url); if (S.mode === 'hang') return held.add(s); if (S.mode !== 'ok') return s.destroy(); wss.handleUpgrade(q, s, h, ws => {
    const g = new Game(); g.addPlayer(1, 'Me', 0, null, false); S.socks.add(ws); const say = m => ws.send(JSON.stringify(m)); say({ t: 'hi', id: 1, build: S.v.build }); say(g.roster()); const t = setInterval(() => { g.step(TICK); say(g.snapshot(Date.now())); }, 50); ws.on('close', () => { clearInterval(t); S.socks.delete(ws); }); ws.on('error', () => {}); }); });
  const all = new Set(); srv.on('connection', s => { all.add(s); s.on('close', () => all.delete(s)); }); const drop = () => { for (const s of all) s.destroy(); held.clear(); };
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  return Object.assign(S, { url: `http://localhost:${port}/`, set(m) { S.mode = m; drop(); }, stop: () => new Promise(r => { srv.close(r); drop(); }), start: () => new Promise(r => srv.listen(port, '127.0.0.1', r)) });
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), { defaultBrowserType, ...phone } = devices['iPhone 13 landscape'];
const text = (p, id) => p.evaluate(id => document.getElementById(id).textContent, id), shown = p => p.evaluate(() => [...document.scripts].map(s => s.src.split('v=')[1]).find(Boolean)), menu = (p, ms = 60000) => p.waitForFunction(() => document.body.classList.contains('inmenu'), null, { timeout: ms, polling: 100 });
const says = (p, id, re, ms = 30000) => p.waitForFunction(([id, re]) => new RegExp(re).test(document.getElementById(id).textContent), [id, re.source], { timeout: ms, polling: 100 }), boxes = p => p.evaluate(() => caches.keys().then(k => k.length)), saved = async (p, v) => {      // asked again and again from here: a waiting function that is itself async counts as true at once
    for (const end = Date.now() + 60000; ; await nap(300)) { if (await p.evaluate(async t => { const r = await navigator.serviceWorker.getRegistration(); return !!await caches.match('/game.js?v=' + t) && r?.active?.state === 'activated' && !r.installing && !!navigator.serviceWorker.controller; }, v.js)) return; assert(Date.now() < end, 'never saved'); }
  };
async function phoneOn(S, first = true) {
  const ctx = await browser.newContext(phone), errs = []; ctx.on('page', p => p.on('pageerror', e => errs.push(e.message))); await ctx.addInitScript(() => { if (location.protocol === 'about:') return; Element.prototype.requestFullscreen = undefined; if (!localStorage.getItem('nvd.opt')) localStorage.setItem('nvd.opt', JSON.stringify({ preset: 'standard', gfx: 'low', sound: false })); });
  const open = async (path = '', ms) => { const p = await ctx.newPage(), t = Date.now(); await p.goto(S.url + path, { waitUntil: 'commit' }); await menu(p, ms); p.took = Date.now() - t; return p; }; const o = { ctx, errs, open }; if (first) { const p = await open(); await saved(p, S.v); await p.close(); } return o;
}
const solo = p => p.waitForFunction(() => __game.net?.solo && __game.latest, null, { timeout: 40000, polling: 100 }), online = p => p.waitForFunction(() => __game.net && !__game.net.solo && __game.latest, null, { timeout: 40000, polling: 100 }), shot = (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png` });
const keep3 = p => p.evaluate(() => { const g = __game.net.game; localStorage.setItem('nvd.solo', JSON.stringify({ game: { ...g.save(), wave: 3 }, kit: null })); });

const CASES = {
  async 'no server: menu, play, killed app, continue, back online'(S, F, log) {
    await S.stop(); let p = await F.open('?room=PALS'); log('menu', p.took, 'ms'); assert(p.took < 5000); await says(p, 'who', /No internet/); await shot(p, 'menu-no-server');
    await F.ctx.setOffline(true); await says(p, 'goNote', /Solo, no internet/); await p.click('#go'); await solo(p); await says(p, 'feed', /Playing solo/); await p.waitForFunction(() => __game.latest.e.length > 0, null, { timeout: 40000 }); await keep3(p); await p.close();
    p = await F.open(); await says(p, 'goNote', /Continue solo/); await p.click('#go'); await solo(p); assert.equal(await p.evaluate(() => __game.net.game.wave), 3);
    await S.start(); await F.ctx.setOffline(false); await says(p, 'bigtext', /Internet is back/); await shot(p, 'internet-back'); await p.evaluate(() => __game.leave()); await says(p, 'who', /Hana is inside/); await p.click('#go'); await online(p); await p.close();
  },
  async 'update: next open is new, then offline too; old boxes go; rollback'(S, F, log) {
    for (const v of [V[1], V[2], V[0], V[1]]) { S.v = v; const p = await F.open(); assert.equal(await shown(p), v.js); await saved(p, v); assert(await boxes(p) <= 2, 'boxes ' + await boxes(p)); await p.close(); } await S.stop(); const p = await F.open(); assert.equal(await shown(p), V[1].js); log('boxes', await boxes(p)); await p.close(); await S.start();
  },
  async 'half an update: the old game stays whole'(S, F, log) {
    S.v = V[1]; S.bad = p => p === '/game.js'; let p = await F.open('?room=PALS'); log('menu', p.took, 'ms'); assert.equal(await shown(p), V[0].js); assert.equal(new URL(p.url()).search, '?room=PALS'); await p.close(); await S.stop(); p = await F.open(); assert.equal(await shown(p), V[0].js); await p.close();
    await S.start(); S.bad = () => false; p = await F.open(); assert.equal(await shown(p), V[1].js); await saved(p, V[1]); await p.close();
  },
  async 'an update that trickles in gives way to the saved game'(S, F, log) { S.v = V[1]; S.bps = 6000; const p = await F.open(); log('menu', p.took, 'ms'); assert.equal(await shown(p), V[0].js); assert(p.took < 16000); await p.close(); },
  async 'bad networks: stuck, errors, login pages, cut lines'(S, F, log) {
    for (const m of ['hang', '500', 'portal', 'redirect']) { S.set(m); const p = await F.open(); log(m, p.took, 'ms'); assert(p.took < 12000, m); assert.equal(await shown(p), V[0].js); if (m !== 'hang') await says(p, 'who', /No internet/); if (m === 'portal') { const n = S.hits.length; await nap(1500); assert(S.hits.length - n < 5, 'asks in a loop'); } await p.close(); }
    S.set('ok'); S.v = V[1]; S.cutAt = 900; const p = await F.open(); log('cut', p.took, 'ms'); assert.equal(await shown(p), V[0].js); await p.close(); S.cutAt = 0;
  },
  async 'play with a stuck server: a way out'(S, F, log) { const p = await F.open(); await says(p, 'who', /Hana/); S.set('hang'); await p.click('#go'); await p.waitForSelector('#alone', { state: 'visible', timeout: 15000 }); await shot(p, 'connecting'); await p.click('#alone'); await solo(p); await p.close(); },
  async 'line lost in an online match: back in, or solo without touching the saved match'(S, F, log) {
    const p = await F.open(); await p.evaluate(() => __game.start(true)); await solo(p); await keep3(p); await p.evaluate(() => __game.leave()); await p.evaluate(() => __game.start(false)); await online(p);
    S.set('off'); await p.waitForSelector('#lost.on', { timeout: 15000 }); S.set('ok'); await p.waitForFunction(() => !document.getElementById('lost').classList.contains('on') && __game.latest, null, { timeout: 15000 }); assert(!await p.evaluate(() => __game.net.solo));
    await F.ctx.setOffline(true); S.set('off'); await p.waitForSelector('#alone', { state: 'visible', timeout: 20000 }); assert.match(await text(p, 'alone'), /Continue solo, round 4/); await shot(p, 'lost'); await p.click('#alone'); await solo(p); assert.equal(await p.evaluate(() => __game.net.game.wave), 3); await p.close();
  },
  async 'server updated under a running page: one reload, no loop'(S, F, log) {
    const p = await F.open(); S.v = V[1]; await p.evaluate(() => __game.start(false)); await p.waitForFunction(t => [...document.scripts].some(s => s.src.includes(t)) && window.__game?.latest && !__game.net.solo, V[1].js, { timeout: 40000, polling: 200 }); assert(!/new=/.test(p.url())); await p.close();
    // and when the new files never come, the old game plays on instead of reloading for ever
    await S.stop(); await S.start(); S.v = V[2]; S.bad = f => f === '/game.js' || f === '/sw.js'; const q = await F.open(); let loads = 0; q.on('domcontentloaded', () => { loads++; if (process.env.V) console.log(Date.now() % 1e5, q.url()); }); q.on('console', m => process.env.V && console.log(Date.now() % 1e5, m.text())); await q.evaluate(() => __game.start(false)).catch(() => {}); await nap(9000); await online(q); log('reloads', loads); assert(loads <= 3); await q.close();
  },
  async 'storage: refused, wiped, first visit cut half-way'(S, F, log) {
    let p = await F.open(); await p.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await p.close(); p = await F.open(); await saved(p, V[0]); log('wiped: saved again'); await p.close(); await S.stop(); p = await F.open(); await p.close(); await S.start();
    const G = await phoneOn(S, false); await G.ctx.addInitScript(() => { if (location.protocol === 'about:') return; Object.defineProperty(window, 'caches', { get() { throw new DOMException('no', 'SecurityError'); } }); navigator.serviceWorker.register = () => Promise.reject(new Error('no')); }); p = await G.open(); await p.click('#go'); await online(p); log('refused: plays online'); await G.ctx.close();
    const H = await phoneOn(S, false); S.bad = f => f === '/icon-180.png'; p = await H.open(); await nap(2500); assert.doesNotMatch(await text(p, 'who'), /Saved/); S.bad = () => false; await p.evaluate(() => dispatchEvent(new Event('online'))); await saved(p, V[0]); log('cut half-way: finished later'); assert.deepEqual([...G.errs, ...H.errs], []); await H.ctx.close();
  },
};
const todo = Object.entries(CASES).filter(([n]) => n.includes(only)), t0 = Date.now(); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let c; (c = todo.shift());) { const [n, run] = c, L = [], t = Date.now(), S = await server(); let F; try { F = await phoneOn(S); await run(S, F, (...a) => L.push(a.join(' '))); assert.deepEqual(F.errs, []); console.log(`ok   ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)  ${L.join(', ')}`); } catch (e) { bad++; console.log(`FAIL ${n}  ${L.join(', ')}\n     ${String(e.stack).split('\n').slice(0, 6).join('\n     ')}\n     ${F?.errs}`); for (const p of F?.ctx.pages() || []) console.log('     ' + p.url(), await p.evaluate(() => [document.body.className, window.hasSaved, window.__game?.net?.solo, window.__game?.net?.tries, !!window.__game?.latest, sessionStorage.getItem('nvd.back'), sessionStorage.getItem('nvd.built'), document.getElementById('msg').textContent].join(' | ')).catch(e => e.message)); if (shots && F) for (const p of F.ctx.pages()) await p.screenshot({ path: `${shots}/FAIL-${n.slice(0, 12)}.png` }).catch(() => {}); } await F?.ctx.close().catch(() => {}); S.stop().catch(() => {}); } }));
await browser.close(); console.log(bad ? bad + ' failed' : 'OK', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); process.exit(bad ? 1 : 0);
