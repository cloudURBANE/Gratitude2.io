// Shoots the app icon and link-preview card with the game's own renderer.
// Run `npm run dev` first, then: node tools/art.mjs  (needs Playwright)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../static/', import.meta.url).pathname, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function shoot(w, h, file, type, scene, title, scale = 1) {
  const p = await (await b.newContext({ viewport: { width: w * scale, height: h * scale } })).newPage(); await p.addInitScript("window.requestAnimationFrame=()=>0");
  await p.goto(process.argv[2] || 'http://127.0.0.1:8787/'); await p.waitForFunction('window.__game', null, { polling: 200 });
  await p.evaluate(({ scene, title }) => {
    const { view } = __game, cam = view.cam; view.quality('high'); view.res = 1; view.resize(); view.snap = 1; view.clear(); document.querySelectorAll('body>*:not(canvas)').forEach(e => { e.style.display = 'none'; });
    if (title) { const h1 = document.getElementById('title'); document.body.append(h1); h1.style.cssText += 'display:block;position:absolute;left:54px;bottom:46px;width:620px;height:248px;top:auto;transform:none;transition:none;'; }
    new Function('view', 'cam', scene)(view, cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const r = view.r.render; for (let i = 0; i < 30; i++) { view.r.render = i < 28 ? () => {} : r; view.dirty = true; view.shade = 0; view.frame(0.03, 3 + i * 0.03, null); }
  }, { scene, title });
  writeFileSync(out + file, await p.screenshot(type === 'jpeg' ? { type, quality: 84 } : { type })); await p.context().close();
}
const icon = "const e=view.enemy(9,3,0,1.2,-1.5,3.45);e.st=4;e.el=0;cam.position.set(1.3,1.75,5.2);cam.fov=24;cam.updateProjectionMatrix();cam.lookAt(.35,2.35,1);";
const card = "const e=view.enemy(9,7,-13,8.5,-11,4.05);e.st=0;e.el=0;[[1,-3.1,-1.9,.75,1],[0,-4.6,-3.1,.85,4],[2,-2.0,-3.2,.7,3]].forEach(([c,x,z,w,g],i)=>{const n=view.ninja(80+i,'',c);n.tag.visible=false;Object.assign(n,{x,y:0,z,yaw:w,pitch:.32,gunId:g,fl:0})});cam.position.set(-1.2,1.35,1.4);cam.fov=56;cam.updateProjectionMatrix();cam.lookAt(-6.2,4.15,-6);";
await Promise.all([shoot(512, 512, 'icon-512.png', 'png', icon), shoot(180, 180, 'icon-180.png', 'png', icon), shoot(1200, 630, 'card.jpg', 'jpeg', card, true)]);
await b.close();
