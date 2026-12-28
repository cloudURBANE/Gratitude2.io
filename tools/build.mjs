// client/ -> public/. `--single` also writes dist/solo.html, one self-contained file for offline solo play.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname;
mkdirSync(root + 'public', { recursive: true });
const out = await build({ entryPoints: [root + 'client/main.js'], bundle: true, minify: true, format: 'esm', target: ['safari15'], write: false, legalComments: 'none' });
const js = out.outputFiles[0].text, css = readFileSync(root + 'client/style.css', 'utf8'), html = readFileSync(root + 'client/index.html', 'utf8').replace('/*CSS*/', () => css);
writeFileSync(root + 'public/game.js', js);
writeFileSync(root + 'public/index.html', html.replace('<script>/*PRE*/</script>\n', ''));
console.log(`game.js ${(js.length / 1024).toFixed(0)} KB`);
if (process.argv.includes('--single')) {
  mkdirSync(root + 'dist', { recursive: true });
  const one = html.replace('/*PRE*/', 'window.SOLO_ONLY=true').replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>/g, '').replace(/<meta property="og:image"[^>]*>/, '')
    .replace('</title>', '</title>\n<meta name="claude:search" content="Ninjas vs Mega Dragons, solo version of a first person shooter for phones. Pick a ninja name and color, then fight waves of elemental dragons and giant snakes in a low-poly desert canyon with an assault rifle and a sniper rifle. Touch sticks or mouse and keyboard.">')
    .replace('<script type="module" src="game.js"></script>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>`);
  writeFileSync(root + 'dist/solo.html', one);
}
