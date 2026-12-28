// Shoots the app icon and link-preview card with the game's own models.
// Run `npm run dev` first, then: node tools/art.mjs  (needs Playwright)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/', import.meta.url).pathname, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function shoot(w, h, file, type, scene, title) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  await p.goto(process.argv[2] || 'http://127.0.0.1:8787/'); await p.waitForFunction('window.__game');
  await p.evaluate(({ scene, title }) => {
    const { view } = __game, step = view.frame.bind(view); view.adapt = () => {}; view.res = 1; view.resize();
    for (const e of [...view.enemies.values()]) view.gone(e);
    document.querySelectorAll('body>*:not(canvas)').forEach(e => e.style.display = 'none'); if (title) { const h1 = document.getElementById('title'); document.body.append(h1); h1.style.cssText += 'display:block;position:absolute;left:54px;bottom:46px;font-size:112px;--me:#d93a25'; }
    const go = new Function('view', 'return ' + scene)(view), cam = view.cam; let t = 2; view.frame = () => {}; const loop = () => { go(cam, t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); step(0.016, t += 0.016, false); if (t < 2.7) requestAnimationFrame(loop); else window.done = 1; }; loop();
  }, { scene: scene.toString(), title });
  await p.waitForFunction('window.done'); writeFileSync(out + file, await p.screenshot(type === 'jpeg' ? { type, quality: 86 } : { type })); await p.context().close();
}
const icon = `(()=>{const e=view.enemy(-9,6,0,14,-6,3.5);e.st=1;e.el=0;return (c)=>{e.x=0;e.y=14;e.z=-6;c.fov=40;c.position.set(0.5,15.8,14.5);c.lookAt(3.9,16.4,2);}})()`;
const card = `(()=>{const e=view.enemy(-9,6,0,14,-6,3.3);e.st=1;e.el=0;const n=[0,1,2].map(i=>{const q=view.ninja(80+i,'',i);q.tag.visible=false;return q});return (c)=>{e.x=9;e.y=11.5;e.z=-17;n.forEach((q,i)=>{q.x=4.2+i*1.5;q.z=14.5+(i%2)*.8;q.y=0;view.poseNinja(q,.05-.25*(i-1),.35,i===1?4:0,false,.016,c)});c.fov=48;c.position.set(2.6,1.5,20.5);c.lookAt(3.4,6.1,0);}})()`;
await Promise.all([shoot(512, 512, 'icon-512.png', 'png', icon), shoot(180, 180, 'icon-180.png', 'png', icon), shoot(1200, 630, 'card.jpg', 'jpeg', card, true)]);
await b.close();
