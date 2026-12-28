// Does the game open and play with no server at all? Starts the Worker, loads the page once, stops the Worker, and plays.
// node tools/offline-check.mjs [screenshot folder]     needs a build and Playwright
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url).pathname, { chromium, devices } = createRequire(import.meta.url)('playwright'), PORT = 8795, URL0 = `http://localhost:${PORT}/`, shots = process.argv[2];
const up = async () => { try { return (await fetch(URL0)).ok; } catch { return false; } }, wait = async (f, ms, what) => { const t = Date.now(); while (!await f()) { if (Date.now() - t > ms) throw new Error('timed out: ' + what); await new Promise(r => setTimeout(r, 250)); } };
const serve = async () => { const p = spawn(process.execPath, [root + 'node_modules/wrangler/bin/wrangler.js', 'dev', '--port', PORT], { cwd: root, detached: true, stdio: 'ignore' }); await wait(up, 90000, 'server'); return p; }, stop = async p => { process.kill(-p.pid, 'SIGTERM'); await wait(async () => !await up(), 15000, 'server stop'); };
let server = await serve(); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), { defaultBrowserType, ...phone } = devices['iPhone 13 landscape'];
try {
  const ctx = await browser.newContext(phone), page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e))); const ready = () => page.waitForFunction(() => document.body.classList.contains('inmenu'), null, { timeout: 120000 }), text = id => page.textContent('#' + id);
  await page.goto(URL0); await ready(); await page.waitForFunction(() => navigator.serviceWorker.controller && /Saved/.test(document.getElementById('who').textContent), null, { timeout: 60000 }); console.log('saved after one visit:', await text('who'));
  if (shots) await page.screenshot({ path: shots + '/1-saved.png' });
  await stop(server); server = null;
  // the server is gone but the phone still thinks it has a network
  let t = Date.now(); await page.reload(); await ready(); console.log(`no server: menu after ${Date.now() - t} ms`); await page.waitForFunction(() => /No internet/.test(document.getElementById('who').textContent), null, { timeout: 15000 });
  // airplane mode, a room link, a cold start
  await ctx.setOffline(true); await page.close(); const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(String(e))); t = Date.now(); await p2.goto(URL0 + '?room=FRIENDS'); await p2.waitForFunction(() => document.body.classList.contains('inmenu'), null, { timeout: 120000 }); console.log(`airplane mode: menu after ${Date.now() - t} ms, "${await p2.textContent('#who')}" "${await p2.textContent('#goNote')}"`);
  if (shots) await p2.screenshot({ path: shots + '/2-offline-menu.png' });
  await p2.click('#go'); await p2.waitForFunction(() => __game.net?.solo && __game.latest?.w >= 1 && __game.latest.e.length > 0, null, { timeout: 90000 }); const T = await p2.evaluate(() => __game.net.game.time); await p2.waitForFunction(T => __game.net.game.time > T + 3, T, { timeout: 60000 });
  console.log('playing offline:', await p2.evaluate(() => `round ${__game.latest.w}, ${__game.latest.e.length} enemies, ${__game.latest.ph}`)); if (shots) await p2.screenshot({ path: shots + '/3-offline-play.png' });
  // finish round one, then the app is killed: the match must still be there
  await p2.evaluate(() => { const g = __game.net.game; __game.net.keep({ game: { ...g.save(), wave: 3 }, kit: null }); }); await p2.close(); const p3 = await ctx.newPage(); p3.on('pageerror', e => errs.push(String(e))); await p3.goto(URL0); await p3.waitForFunction(() => document.body.classList.contains('inmenu'), null, { timeout: 120000 }); assert.match(await p3.textContent('#goNote'), /Continue solo/); await p3.click('#go'); await p3.waitForFunction(() => __game.net?.solo && __game.net.game.wave >= 3, null, { timeout: 60000 }); console.log('saved solo match continues offline'); await p3.close();
  // back online: the room works again
  server = await serve(); await ctx.setOffline(false); const p4 = await ctx.newPage(); p4.on('pageerror', e => errs.push(String(e))); await p4.goto(URL0 + '?room=T' + Date.now() % 1e6); await p4.waitForFunction(() => document.body.classList.contains('inmenu'), null, { timeout: 120000 }); await p4.click('#go'); await p4.waitForFunction(() => __game.net && !__game.net.solo && __game.latest?.p.length, null, { timeout: 60000 }); console.log('online play works through the saved copy');
  assert.deepEqual(errs, []); console.log('OK');
} finally { await browser.close(); if (server) await stop(server); }
