// client/ -> public/, then public/ -> dist/site.js, which the Worker imports, as raw bytes, so a deploy is one upload and a request costs almost no CPU.
// Every file is asked for by its hash (?v=), so phones keep it for good and can never mix two versions. `--single` also writes dist/solo.html, one self-contained file for offline solo play.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants as Z } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fillIn } from '../client/title.js';
const root = new URL('../', import.meta.url).pathname;
mkdirSync(root + 'public', { recursive: true });
const hash = (...b) => { const h = createHash('sha1'); for (const q of b) h.update(q); return h.digest('hex').slice(0, 16); };
const tree = d => readdirSync(root + d).sort().map(f => readFileSync(root + d + '/' + f)), TAGS = Object.fromEntries(readdirSync(root + 'assets').map(f => [f, hash(readFileSync(root + 'assets/' + f))]));
const BUILD = hash(...tree('client'), ...tree('shared'), JSON.stringify(TAGS));
const out = await build({ entryPoints: [root + 'client/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari15'], write: false, legalComments: 'none', define: { __TAGS__: JSON.stringify(TAGS), __BUILD__: JSON.stringify(BUILD) } });
const js = out.outputFiles[0].text, css = ['menu', 'play'].map(f => readFileSync(`${root}client/${f}.css`, 'utf8')).join('\n'), html = fillIn(readFileSync(root + 'client/index.html', 'utf8')).replace('/*CSS*/', () => css);
writeFileSync(root + 'public/game.js', js);
writeFileSync(root + 'public/index.html', html.replace('<script>/*PRE*/</script>\n', '').replace('src="game.js"', `src="game.js?v=${hash(js)}"`));
for (const f of readdirSync(root + 'assets')) copyFileSync(root + 'assets/' + f, root + 'public/' + f);
copyFileSync(root + 'static/icon-180.png', root + 'public/icon-180.png'); for (const f of ['icon-512.png', 'card.jpg']) rmSync(root + 'public/' + f, { force: true });
// The service worker that saves the game for offline play. It asks for every file by hash, the page included.
const PAGE = readFileSync(root + 'public/index.html'), KEEP = { '/': hash(PAGE), '/game.js': hash(js), ...Object.fromEntries(Object.entries(TAGS).map(([f, t]) => ['/' + f, t])), ...Object.fromEntries(['manifest.webmanifest', 'icon-180.png'].map(f => ['/' + f, hash(readFileSync(root + 'public/' + f))])) };
writeFileSync(root + 'public/sw.js', readFileSync(root + 'client/sw.js', 'utf8').replace('__BUILD__', hash(JSON.stringify(KEEP))).replace('/*FILES*/{}', () => JSON.stringify(KEEP)));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', bin: 'application/octet-stream', mp4: 'video/mp4' };
// Big things nobody needs at once (the intro film, the large icon, the link card) live in a key-value store, not in the Worker. tools/media.mjs uploads them under their hash.
const KV_TYPES = { ...TYPES, html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', fbm: 'application/octet-stream', bin: 'application/octet-stream' };      // maps/ is served from storage too
const MEDIA = Object.fromEntries([['static/', f => f !== 'icon-180.png'], ['maps/', () => true]].flatMap(([dir, ok]) => readdirSync(root + dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => (e.parentPath + '/' + e.name).slice((root + dir).length)).filter(f => ok(f) && KV_TYPES[f.split('.').pop()]).sort().map(f => {
  const ext = f.split('.').pop(), body = readFileSync(root + dir + f), tag = hash(body); if (body.length > 25 * 1048576) throw new Error(`${dir}${f} is over the 25 MB one stored file may have`);
  return ['/' + f, { type: KV_TYPES[ext], tag, key: `${tag}.${ext}`, from: dir + f }];
})));
mkdirSync(root + 'dist/f', { recursive: true });
let imports = '', table = '', zip = 0, i = 0;
for (const f of readdirSync(root + 'public')) {
  const ext = f.split('.').pop(); if (!TYPES[ext]) continue;
  const raw = readFileSync(root + 'public/' + f), br = !/png|jpg|webp/.test(ext);
  const body = br ? brotliCompressSync(raw, { params: { [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_LGWIN]: 22, [Z.BROTLI_PARAM_SIZE_HINT]: raw.length } }) : raw; writeFileSync(`${root}dist/f/${f}.bin`, body); zip += gzipSync(body, { level: 9 }).length;
  imports += `import f${i} from './f/${f}.bin';\n`; table += `  ${JSON.stringify('/' + (f === 'index.html' ? '' : f))}: { type: ${JSON.stringify(TYPES[ext])}, br: ${br}, tag: '${hash(raw)}', body: f${i++} },\n`;
}
for (const f of readdirSync(root + 'dist/f')) if (!table.includes(JSON.stringify('/' + (f === 'index.html.bin' ? '' : f.slice(0, -4))) + ':')) rmSync(root + 'dist/f/' + f);
writeFileSync(root + 'dist/site.js', `${imports}export const BUILD = '${BUILD}';\nexport const MEDIA = ${JSON.stringify(MEDIA, (k, v) => k === 'from' ? undefined : v)};\nexport default {\n${table}};\n`);
console.log(`packed site ${(zip / 1024).toFixed(0)} KB of the 3072 KB a free Worker may hold`);
console.log(`game.js ${(js.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--single')) {
  const one = html.replace('/*PRE*/', () => 'window.SOLO_ONLY=true;' + (process.argv.includes('--ice') ? 'window.ROOM="ICE";' : '') + 'window.ASSETS=' + JSON.stringify(Object.fromEntries(readdirSync(root + 'assets').map(f => [f, readFileSync(root + 'assets/' + f).toString('base64')])))).replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>/g, '').replace(/<meta property="og:image"[^>]*>/, '')
    .replace('</title>', '</title>\n<meta name="claude:search" content="Ninjas vs Mega Dragons, solo version of a first person shooter for phones. Pick a ninja name and color, then fight rounds of skeleton teachers and elemental dragons from a boarded-up desert bunker: earn points, open gates, buy ten guns, spin the mystery box, forge upgrades and man the tower turret. Touch sticks or mouse and keyboard.">')
    .replace('<script type="module" src="game.js" onerror="bootFail()"></script>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
  writeFileSync(root + 'dist/solo.html', one);
}
writeFileSync(root + 'dist/media.json', JSON.stringify(MEDIA));      // for tools/media.mjs
