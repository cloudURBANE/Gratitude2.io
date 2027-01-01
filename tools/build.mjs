// client/ -> public/, then public/ -> dist/site.js, which the Worker imports, as raw bytes, so a deploy is one upload and a request costs almost no CPU.
// Every file is asked for by its hash (?v=), so phones keep it for good and can never mix two versions. `--single` also writes dist/solo.html, one self-contained file for offline solo play.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, statSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants as Z } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fillIn } from '../client/title.js';
import { MAPS, plugin, defines, bundle } from './maps.mjs';
import { existsSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname, brotli = raw => brotliCompressSync(raw, { params: { [Z.BROTLI_PARAM_QUALITY]: 11, [Z.BROTLI_PARAM_LGWIN]: 22, [Z.BROTLI_PARAM_SIZE_HINT]: raw.length } });
mkdirSync(root + 'public', { recursive: true });
const hash = (...b) => { const h = createHash('sha1'); for (const q of b) h.update(q); return h.digest('hex').slice(0, 16); };
const tree = d => readdirSync(root + d).sort().map(f => readFileSync(root + d + '/' + f)), TAGS = Object.fromEntries(readdirSync(root + 'assets').map(f => [f, hash(readFileSync(root + 'assets/' + f))]));
const IDS = Object.keys(MAPS).filter(id => existsSync(root + 'maps/' + id + '/world.bin')), TAG = Object.fromEntries(IDS.map(id => [id, Object.fromEntries(readdirSync(root + 'maps/' + id).filter(f => /\.(bin|webp|jpg|png)$/.test(f)).map(f => [f, hash(readFileSync(`${root}maps/${id}/${f}`))]))]));
// The desert's close-up sheet, from storage like the maps
const FINE = Object.fromEntries(readdirSync(root + 'maps/bunker').map(f => [f, hash(readFileSync(root + 'maps/bunker/' + f))]));
const FILM = { film: hash(readFileSync(root + 'static/film/intro.mp4')), poster: hash(readFileSync(root + 'static/film/poster.jpg')) };      // the Worker turns away any other number, so these must be the real ones
const voiceDir = root + 'static/watch-audio/';
const WATCH_CLIPS = existsSync(voiceDir) ? Object.fromEntries(readdirSync(voiceDir).sort().filter(f => /^[a-z]+\.mp3$/.test(f)).map(f => [f.slice(0, -4), hash(readFileSync(voiceDir + f))])) : {};
const BUILD = hash(...tree('client'), ...tree('shared'), JSON.stringify([TAGS, FINE, FILM, WATCH_CLIPS, ...Object.values(TAG)]));
// One game, several maps: the desert bunker at / and the others of tools/maps.mjs at their own address, each with its own file in place of shared/world.js
const client = async id => { const made = await build({ entryPoints: [root + 'client/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari15'], write: false, legalComments: 'none', plugins: id ? [plugin(id)] : [], define: { ...defines(id), __TAGS__: JSON.stringify(id ? TAG[id] : TAGS), __FINE__: JSON.stringify(FINE), __BUILD__: JSON.stringify(BUILD), __FILM__: JSON.stringify(FILM), __WATCH_CLIPS__: JSON.stringify(id === 'zenith' ? WATCH_CLIPS : {}) } }); if (made.warnings.length) throw new Error('fix these first: ' + made.warnings.map(w => `${w.text} (${w.location?.file}:${w.location?.line})`).join('; ')); return made.outputFiles[0].text; };      // a warning here is a name that does not exist, and a crash on a phone
// Zenith City's result screen also counts who was helped up
const paged = (id, h) => id === 'zenith' ? h.replace('<span>Headshots</span>', '<span>Headshots</span><span>Revives</span>') : h;
const WIRE = '    <button data-b="wire" id="wireB" aria-label="Wire"><svg viewBox="0 0 24 24"><path d="M15.500 1.500 22.500 8.500 18.700 8.900 15.100 5.300Z"/><path class="line" d="m17 7-3.200 3.200c-3 3-6.800 1.800-8.300 4.300-1.400 2.300.6 4.800 3 4.300 2.700-.6 3.200-4 .9-5.300"/></svg></button>\n';
// QUICK=zenith: only that map's page, for looking at it with tools/tour.mjs; nothing that could be deployed
if (process.env.QUICK) { const id = process.env.QUICK, dir = `${root}dist/school/${id}`, br = b => brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 1 } }), css = ['menu', 'play'].map(f => readFileSync(`${root}client/${f}.css`, 'utf8')).join('\n'); mkdirSync(dir, { recursive: true }); writeFileSync(dir + '/index.html', paged(id, fillIn(readFileSync(root + 'client/index.html', 'utf8')).replace('/*CSS*/', () => css).replace('<body>', `<body class="${id}">`).replace(/ *<!--WIRE-->\n/, () => id === 'frostbell' ? WIRE : ''))); writeFileSync(dir + '/game.js', br(Buffer.from(await client(id)))); writeFileSync(dir + '/world.bin', br(readFileSync(`${root}maps/${id}/world.bin`))); process.exit(); }
const js = await client(''), JS = Object.fromEntries(await Promise.all(IDS.map(async id => [id, await client(id)]))), css = ['menu', 'play'].map(f => readFileSync(`${root}client/${f}.css`, 'utf8')).join('\n'), html = fillIn(readFileSync(root + 'client/index.html', 'utf8')).replace('/*CSS*/', () => css);
const links = (list, pad, up) => list.map(([k, name], i) => `${pad}<a id="map${i}" class="chalky maplink" href="${up}${k ? k + '/' : ''}"><span>Map: ${name}</span></a>`).join('\n');
const page = html.replace(/ *<!--WIRE-->\n/, '').replace(/( *)<a id="map0"[^]*?<!--\/MAPS-->/, (_, p) => links(IDS.map(k => [k, MAPS[k].label]), p, ''));
writeFileSync(root + 'public/game.js', js);
writeFileSync(root + 'public/index.html', page.replace('<script>/*PRE*/</script>\n', '').replace('src="game.js"', `src="game.js?v=${hash(js)}"`));
for (const f of readdirSync(root + 'assets')) copyFileSync(root + 'assets/' + f, root + 'public/' + f);
copyFileSync(root + 'static/icon-180.png', root + 'public/icon-180.png'); for (const f of ['icon-512.png', 'card.jpg']) rmSync(root + 'public/' + f, { force: true });
// The service worker that saves the game for offline play. It asks for every file by hash, the page included.
const PAGE = readFileSync(root + 'public/index.html'), KEEP = { '/': hash(PAGE), '/game.js': hash(js), ...Object.fromEntries(Object.entries(TAGS).map(([f, t]) => ['/' + f, t])), ...Object.fromEntries(['manifest.webmanifest', 'icon-180.png'].map(f => ['/' + f, hash(readFileSync(root + 'public/' + f))])) };
writeFileSync(root + 'public/sw.js', readFileSync(root + 'client/sw.js', 'utf8').replace('__BUILD__', hash(JSON.stringify(KEEP))).replace('/*FILES*/{}', () => JSON.stringify(KEEP)));
// The other maps: page, script and models are served from storage, and their rules go into the Worker
rmSync(root + 'dist/school', { recursive: true, force: true }); const LINK = /( *)<a id="map0"[^]*?<!--\/MAPS-->/;
if (!LINK.test(html)) throw new Error('index.html has changed: the links between the maps are gone');
for (const id of Object.keys(MAPS)) await bundle('shared/sim.js', `${root}dist/${id}-sim.js`, id);
for (const id of IDS) {
  const dir = `${root}dist/school/${id}`; mkdirSync(dir, { recursive: true });
  const others = [['', 'Bunker'], ...IDS.map(k => [k, MAPS[k].label])].filter(([k]) => k !== id), page2 = html.replace(LINK, (_, p) => links(others, p, '/')).replace(/ *<!--WIRE-->\n/, () => id === 'frostbell' ? WIRE : '').replace('<script>/*PRE*/</script>\n', '').replace('src="game.js"', `src="game.js?v=${hash(JS[id])}"`).replace('<title>Ninjas vs Mega Dragons</title>', `<title>Ninjas vs Mega Dragons: ${MAPS[id].label}</title>`).replace('href="manifest.webmanifest"', 'href="/manifest.webmanifest"').replaceAll('href="icon-180.png"', 'href="/icon-180.png"').replace('<body>', `<body class="${id}">`);
  writeFileSync(dir + '/index.html', paged(id, page2)); writeFileSync(dir + '/game.js', brotli(Buffer.from(JS[id]))); writeFileSync(dir + '/world.bin', brotli(readFileSync(`${root}maps/${id}/world.bin`)));
}
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', bin: 'application/octet-stream', mp4: 'video/mp4', mp3: 'audio/mpeg' };
// Big things nobody needs at once (the intro film, the large icon, the link card) live in a key-value store, not in the Worker. tools/media.mjs uploads them under their hash.
const MEDIA = Object.fromEntries([['static/', f => f !== 'icon-180.png'], ['maps/', f => !f.endsWith('.bin')], ['dist/school/', () => true]].flatMap(([dir, ok]) => readdirSync(root + dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => (e.parentPath + '/' + e.name).slice((root + dir).length)).filter(f => ok(f) && TYPES[f.split('.').pop()]).sort().map(f => {
  const ext = f.split('.').pop(), body = readFileSync(root + dir + f), tag = hash(body); if (body.length > 25 * 1048576) throw new Error(`${dir}${f} is over the 25 MB one stored file may have`);
  return ['/' + f, { type: TYPES[ext], tag: f.endsWith('world.bin') ? TAG[f.split('/')[0]]['world.bin'] : f.endsWith('game.js') ? hash(JS[f.split('/')[0]]) : tag, key: `${tag}.${ext}`, br: /^dist.*\.(js|bin)$/.test(dir + f) || undefined, from: dir + f }];
})));
mkdirSync(root + 'dist/f', { recursive: true });
let imports = '', table = '', zip = 0, i = 0;
for (const f of readdirSync(root + 'public')) {
  const ext = f.split('.').pop(); if (!TYPES[ext]) continue;
  const raw = readFileSync(root + 'public/' + f), br = !/png|jpg|webp/.test(ext);
  const body = br ? brotli(raw) : raw; writeFileSync(`${root}dist/f/${f}.bin`, body); zip += gzipSync(body, { level: 9 }).length;
  imports += `import f${i} from './f/${f}.bin';\n`; table += `  ${JSON.stringify('/' + (f === 'index.html' ? '' : f))}: { type: ${JSON.stringify(TYPES[ext])}, br: ${br}, tag: '${hash(raw)}', body: f${i++} },\n`;
}
for (const f of readdirSync(root + 'dist/f')) if (!table.includes(JSON.stringify('/' + (f === 'index.html.bin' ? '' : f.slice(0, -4))) + ':')) rmSync(root + 'dist/f/' + f);
writeFileSync(root + 'dist/site.js', `${imports}export const BUILD = '${BUILD}';\nexport const MEDIA = ${JSON.stringify(MEDIA, (k, v) => k === 'from' ? undefined : v)};\nexport default {\n${table}};\n`);
console.log(`packed site ${(zip / 1024).toFixed(0)} KB of the 3072 KB a free Worker may hold`);
console.log(`game.js ${(js.length / 1024).toFixed(0)} KB`); for (const id of IDS) console.log(`${id}, from storage: ${(Object.entries(MEDIA).filter(([k]) => k.startsWith(`/${id}/`)).reduce((n, [, m]) => n + statSync(root + m.from).size, 0) / 1024).toFixed(0)} KB`);
if (process.argv.includes('--single')) {
  const one = page.replace('/*PRE*/', () => 'window.SOLO_ONLY=true;' + (process.argv.includes('--ice') ? 'window.ROOM="ICE";' : '') + 'window.ASSETS=' + JSON.stringify(Object.fromEntries(readdirSync(root + 'assets').map(f => [f, readFileSync(root + 'assets/' + f).toString('base64')])))).replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>/g, '').replace(/<meta property="og:image"[^>]*>/, '')
    .replace('</title>', '</title>\n<meta name="claude:search" content="Ninjas vs Mega Dragons, solo version of a first person shooter for phones. Pick a ninja name and color, then fight rounds of skeleton teachers and elemental dragons from a boarded-up desert bunker: earn points, open gates, buy ten guns, spin the mystery box, forge upgrades and man the tower turret. Touch sticks or mouse and keyboard.">')
    .replace('<script type="module" src="game.js" onerror="bootFail()"></script>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
  writeFileSync(root + 'dist/solo.html', one);
}
writeFileSync(root + 'dist/media.json', JSON.stringify(MEDIA));      // for tools/media.mjs
