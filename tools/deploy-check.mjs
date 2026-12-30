// Runs before every deploy (npm run deploy). A deploy throws everybody out of their match and reloads their game, and a broken one reaches every phone at once, so:
//   1. nobody may be playing, on any map      2. the rules tests pass      3. every map is played through in a real browser
// Somebody is playing and it has to go out anyway: DEPLOY_NOW=1 npm run deploy. That skips the first point only.
import { spawn } from 'node:child_process';
const SITE = process.env.SITE || 'https://ninjas-vs-mega-dragons.dkyleaustin.workers.dev', root = new URL('../', import.meta.url).pathname;
if (!process.env.DEPLOY_NOW) {
  const seen = await Promise.all(['', '/frost', '/zen'].map(async m => { const r = await fetch(`${SITE}${m}/who`); if (!r.ok) throw new Error(`${m}/who answered ${r.status}`); return (await r.json()).p.length; })).catch(e => { console.error('Could not ask whether anybody is playing:', e.message, '\nLook yourself, then: DEPLOY_NOW=1 npm run deploy'); process.exit(1); });
  const n = seen.reduce((a, b) => a + b, 0); if (n) { console.error(`${n} playing right now (bunker ${seen[0]}, Frostbell ${seen[1]}, Zenith City ${seen[2]}). Wait until they are done, or: DEPLOY_NOW=1 npm run deploy`); process.exit(1); }
}
const run = (...a) => new Promise(done => { let out = ''; const p = spawn(process.execPath, a, { cwd: root }); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({ code, out })); });
const [t, s] = await Promise.all([run('--import', './test/define.mjs', '--test', 'test/*.test.mjs'), run('tools/smoke.mjs')]);
if (t.code) console.error(t.out.split('\n').filter(l => /^not ok|^\s+error:/.test(l)).join('\n')); if (s.code) console.error(s.out); if (t.code || s.code) { console.error('Not deployed.'); process.exit(1); }
console.log('Nobody is playing, the rules hold, and every map plays.');
