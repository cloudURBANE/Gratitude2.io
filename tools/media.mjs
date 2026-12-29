// Uploads the files the Worker reads from storage: static/ and maps/. Run after a build. --local fills the store of `wrangler dev` instead.
// Keys are content hashes: a file that is already there is skipped, and the version that is live keeps its own files during a deploy.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url).pathname, where = process.argv.includes('--local') ? '--local' : '--remote', kv = (...a) => execFileSync(process.execPath, [root + 'node_modules/wrangler/bin/wrangler.js', 'kv', ...a, '--binding', 'MEDIA', where], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const files = Object.values(JSON.parse(readFileSync(root + 'dist/media.json', 'utf8'))), out = kv('key', 'list'), have = new Set(JSON.parse(out.slice(out.indexOf('['))).map(k => k.name));
const todo = files.filter((f, i) => !have.has(f.key) && files.findIndex(g => g.key === f.key) === i); console.log(`${files.length} stored files, ${todo.length} to upload`);
for (let i = 0, tmp = root + 'dist/upload.json'; i < todo.length;) {      // a few at a time: one request may hold 100 MB
  const part = []; for (let size = 0; i < todo.length && (!part.length || size + readFileSync(root + todo[i].from).length < 15e6); i++) { const b = readFileSync(root + todo[i].from); size += b.length; part.push({ key: todo[i].key, value: b.toString('base64'), base64: true }); }
  writeFileSync(tmp, JSON.stringify(part)); try { kv('bulk', 'put', tmp); } finally { rmSync(tmp, { force: true }); } console.log(`${i} of ${todo.length} uploaded`);
}
