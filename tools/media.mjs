// Uploads the files of static/ that the Worker reads from storage. Run after a build. --local fills the store of `wrangler dev` instead.
// Keys are content hashes: a file that is already there is skipped, and the version that is live keeps its own files during a deploy.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url).pathname, where = process.argv.includes('--local') ? '--local' : '--remote', kv = (...a) => execFileSync(process.execPath, [root + 'node_modules/wrangler/bin/wrangler.js', 'kv', 'key', ...a, '--binding', 'MEDIA', where], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const list = JSON.parse(readFileSync(root + 'dist/site.js', 'utf8').match(/^export const MEDIA = (.*);$/m)[1]), out = kv('list'), have = new Set(JSON.parse(out.slice(out.indexOf('['))).map(k => k.name));
for (const [path, f] of Object.entries(list)) { if (!have.has(f.key)) kv('put', f.key, '--path', root + 'static' + path); console.log(path, have.has(f.key) ? 'already there' : 'uploaded'); }
