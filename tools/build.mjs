// client/ -> public/, then public/ -> dist/site.js, which the Worker imports, so a deploy is one upload. `--single` also writes dist/solo.html, one self-contained file for offline solo play.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url).pathname;
mkdirSync(root + 'public', { recursive: true });
const out = await build({ entryPoints: [root + 'client/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari15'], write: false, legalComments: 'none' });
const js = out.outputFiles[0].text, css = readFileSync(root + 'client/style.css', 'utf8'), html = readFileSync(root + 'client/index.html', 'utf8').replace('/*CSS*/', () => css);
writeFileSync(root + 'public/game.js', js);
writeFileSync(root + 'public/index.html', html.replace('<script>/*PRE*/</script>\n', ''));
for (const f of readdirSync(root + 'assets')) copyFileSync(root + 'assets/' + f, root + 'public/' + f);
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', bin: 'application/octet-stream' };
const site = {};
for (const f of readdirSync(root + 'public')) {
  const ext = f.split('.').pop(); if (!TYPES[ext]) continue;
  const raw = readFileSync(root + 'public/' + f), gz = !/png|jpg|webp/.test(ext);
  site['/' + (f === 'index.html' ? '' : f)] = { type: TYPES[ext], gz, tag: createHash('sha1').update(raw).digest('hex').slice(0, 16), body: (gz ? gzipSync(raw, { level: 9 }) : raw).toString('base64') };
}
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/site.js', 'export default ' + JSON.stringify(site));
const zip = gzipSync(readFileSync(root + 'dist/site.js'), { level: 9 }).length; console.log(`packed site ${(zip / 1024).toFixed(0)} KB of the 3072 KB a free Worker may hold`);
console.log(`game.js ${(js.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--single')) {
  mkdirSync(root + 'dist', { recursive: true });
  const one = html.replace('/*PRE*/', () => 'window.SOLO_ONLY=true;window.ASSETS=' + JSON.stringify(Object.fromEntries(readdirSync(root + 'assets').map(f => [f, readFileSync(root + 'assets/' + f).toString('base64')])))).replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>/g, '').replace(/<meta property="og:image"[^>]*>/, '')
    .replace('</title>', '</title>\n<meta name="claude:search" content="Ninjas vs Mega Dragons, solo version of a first person shooter for phones. Pick a ninja name and color, then fight rounds of snakes and elemental dragons from a boarded-up desert bunker: earn points, open gates, buy ten guns, spin the mystery box, forge upgrades and man the tower turret. Touch sticks or mouse and keyboard.">')
    .replace('<script type="module" src="game.js"></script>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
  writeFileSync(root + 'dist/solo.html', one);
}
