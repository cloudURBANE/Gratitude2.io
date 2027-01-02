// Zenith City: every room on every level can be reached when its doors are open and not before, the rides carry people and nothing else, and rounds can be played out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { bundle } from '../tools/maps.mjs';
const dir = mkdtempSync(tmpdir() + '/zenith-'); await bundle('shared/all.js', dir + '/sim.mjs', 'zenith'); const G = await import(dir + '/sim.mjs');
const W = G.world, { Game, TICK, KINDS } = G.sim, { PADS, PERCHES, clearance } = G.sky, ALL = (1 << W.DOORS.length) - 1, UP = [W.FLOOR14, W.ROOF];
const near = (o, f = o.f || 0) => { for (let r = 0; r < 3; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const n = W.cellOf(o.x + i, o.z + j, f + 0.3); if (n >= 0 && Math.abs(W.paths().walk[n] - f) < 0.5 && (o.zone === undefined || W.zoneOf(...W.cellPos(n), f) === o.zone)) return { x: W.cellPos(n)[0], z: W.cellPos(n)[1], y: W.paths().walk[n] }; } return null; };
const reach = (from, to, open) => { const f = W.flow(W.newField(), [to], W.solids(open, -1)); return f[W.cellOf(from.x, from.z, from.y)] < 1e8; };
const PLACES = [...W.WALLBUYS, ...W.SHRINES, ...W.BOXES, { ...W.FORGE_AT, zone: W.BOWERY }, { x: W.TURRET_AT.x, z: W.TURRET_AT.z + 3, f: 0, zone: W.STREET }, ...W.BURROWS.map(b => ({ zone: b[0], x: b[1], z: b[2], f: b[3] })), ...W.WINDOWS.map(w => ({ zone: w.zone, x: w.inn[0], z: w.inn[1], f: w.f }))];
// Below the tower one walks; the top is only reached by the lift, so there everything is measured from the lift's door
const HUB = { x: -1.5, y: W.HIGH, z: 0.5 }, home = z => UP.includes(z) ? HUB : W.SPAWN;

test('everything you can use or meet is in the room it says, and can be walked to and back once the doors are open', () => {
  for (const p of PLACES) { const q = near(p); assert.ok(q, `no floor at ${JSON.stringify(p)}`); assert.equal(W.zoneOf(q.x, q.z, q.y), p.zone, JSON.stringify(p)); assert.ok(reach(home(p.zone), q, ALL), `cannot get to ${JSON.stringify(p)}`); assert.ok(reach(q, home(p.zone), ALL), `cannot get back from ${JSON.stringify(p)}`); }
});
test('shut doors really shut: a room opens only by way of open doors, for feet as well as on paper', () => {
  for (let open = 0; open < 4096; open += 29) for (const p of PLACES) if (!UP.includes(p.zone)) { const q = near(p); assert.ok(q, JSON.stringify(p)); assert.equal(reach(W.SPAWN, q, open), W.zoneOpen(p.zone, open), `${open.toString(2)} zone ${p.zone} ${JSON.stringify(p)}`); }
  assert.ok(!W.zoneOpen(W.FLOOR14, 0xfff) && W.zoneOpen(W.FLOOR14, 1 << W.SWITCH) && !reach(W.SPAWN, HUB, ALL), 'only the lift goes up');
});
test('every door joins the two rooms it names', () => { for (const d of W.DOORS) if (d.gate === undefined && !d.sw) { const s = [-1, 1].map(k => near({ x: d.x + (d.axis === 'z' ? k * 1.6 : 0), z: d.z + (d.axis === 'x' ? k * 1.6 : 0) }, d.f)); assert.ok(s[0] && s[1], d.name); const z = s.map(q => W.zoneOf(q.x, q.z, q.y)); assert.ok(z.some(q => d.zones.includes(q)), `${d.name} ${z}`); } });
test('dragons have room: pads and perches are clear and under open sky', () => {
  for (const z of [W.STREET, W.LOT]) assert.ok(PADS.filter(p => p.zone === z).length >= 3, `${PADS.filter(p => p.zone === z).length} pads in ${z}`); for (const p of [...PADS, ...PERCHES]) assert.ok(W.outside(p.x, p.z, p.y) && W.zoneOf(p.x, p.z, p.y) === p.zone); for (const p of PERCHES) assert.ok(W.walkable(p.x, p.z, p.y)); assert.ok(clearance(0, 0, 5) > 38 && clearance(-10, -20, 4) < 20);
});
test('nobody walks through the street turret, and it stops no shot', () => {
  const T = W.TURRET_AT, open = W.solids(ALL & ~W.GATES, 0); for (let a = 0; a < 6.28; a += 0.1) {
    const b = { x: T.x + Math.cos(a) * 2, y: T.y, z: T.z + Math.sin(a) * 2 }; for (let k = 0; k < 60; k++) { b.x -= Math.cos(a) * 0.05; b.z -= Math.sin(a) * 0.05; W.pushOut(b, open); assert.ok(Math.hypot(b.x - T.x, b.z - T.z) > 1, 'the eye is inside the gun'); }
    // the gunner stands behind it and shoots across it, at the dead close by as well
    const s = [Math.cos(a), Math.sin(a)], eye = [T.x - s[0] * 0.95, T.y + W.EYE, T.z - s[1] * 0.95]; for (const down of [0, 0.3, 0.6]) { const c = Math.sqrt(1 - down * down), far = down ? W.EYE / down - 0.1 : 1.8; assert.ok(W.raycast(...eye, s[0] * c, -down, s[1] * c, Math.min(far, 1.8), open) >= Math.min(far, 1.8) - 1e-6, 'the turret catches its own shot'); }
  }
  for (const [x, z] of [[T.x - 3, T.z], [T.x + 3, T.z], [T.x, T.z + 3]]) assert.ok(reach(W.SPAWN, near({ x, z, f: 0 }), ALL), 'the way round it is shut');
});
test('the tower\'s soft shadow follows the light the city was baked with', async () => {
  const { readFileSync } = await import('node:fs'), { readWorld } = await import('../tools/bake/world.mjs'), sun = readWorld(new URL('../maps/zenith/world.bin', import.meta.url).pathname).meta.sun, l = Math.hypot(sun[0], sun[2]), src = readFileSync(new URL('../client/gfx.js', import.meta.url), 'utf8'), m = src.match(/HV=vec2\((-?[\d.]+),(-?[\d.]+)\), HU=vec2\((-?[\d.]+),(-?[\d.]+)\)/), rise = +src.match(/wp\.y\+away\*([\d.]+)-44/)[1];
  assert.ok(m, 'the tower cuts a hard edge across Lake Hall'); const [vx, vz, ux, uz] = m.slice(1).map(Number); assert.ok(Math.hypot(vx - sun[0] / l, vz - sun[2] / l) < 0.01 && Math.abs(rise - sun[1] / l) < 0.01, 'the light has moved'); assert.ok(Math.abs(vx * ux + vz * uz) < 0.001);
});
test('the baked light is stored without loss, and read the way it was written', async () => {      // ordinary WebP left pink and green clouds on every wall
  const { readFileSync } = await import('node:fs'), at = f => new URL('../' + f, import.meta.url); assert.equal(readFileSync(at('maps/zenith/lightmap.webp')).subarray(12, 16).toString(), 'VP8L');
  assert.match(readFileSync(at('tools/zenith.mjs'), 'utf8'), /np\.sqrt\(5\.\),0,1\)\*\*\(2\/3\)/); assert.match(readFileSync(at('client/gfx.js'), 'utf8'), /lm=texture\(uLm,vLm\)\.rgb; lm\*=lm\*lm\*5\.;/);
});
test('nobody can stand in a wall or leave the city', () => {
  const inside = (x,z) => (x > -31 && x < 43 && z > -30 && z < 33) ||
    (x > -28 && x < 19 && z > -69 && z <= -30) ||
    (x >= 43 && x < 51.2 && z > -12 && z < -1) ||
    (x >= 51.2 && x < 96 && z > -7.6 && z < 9.6);
  const r = W.rng(9), mask = W.solids(ALL & ~W.GATES, 0), P = W.paths(); for (let i = 0; i < 5000; i++) { const n = r() * P.count | 0, b = { y: P.walk[n] }; if (P.doorOf[n] >= 0 && W.GATES >> P.doorOf[n] & 1) continue; /* the floor of a lift that is not there */ [b.x, b.z] = W.cellPos(n); const y0 = b.y, a = r() * 6.28; for (let k = 0; k < 160; k++) { b.x += Math.cos(a) * 0.19; b.z += Math.sin(a) * 0.19; W.pushOut(b, mask); b.y = Math.max(W.ground(b.x, b.z, b.y, mask), b.y - 0.4); } assert.ok(inside(b.x,b.z) && b.y > -8.7, `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.z.toFixed(1)}`); if (y0 > 30) assert.ok(b.y > 30, `fell from the tower at ${b.x.toFixed(1)} ${b.z.toFixed(1)}`); }
});
function play(seed, wave, open, spot, secs) {
  const g = new Game(W.rng(seed)), p = g.addPlayer(1, 'A', 0); g.wave = wave - 1; g.open = open; g.timer = 0.1; const trace = { dragons: 0, near: 0, g };
  for (let t = 0; t < secs; t += TICK) { Object.assign(p, { x: spot.x, y: spot.y, z: spot.z, hp: 100, down: 0, seen: g.time }); g.step(TICK); for (const e of g.enemies) { assert.ok(Number.isFinite(e.x + e.y + e.z)); if (KINDS.indexOf(e.k) >= 4) { trace.dragons++; assert.ok(e.y > -4, 'dragon under the ground'); continue; } assert.ok(e.y > -8.7 && e.y < 40.5, `${e.k} at height ${e.y}`); if (Math.hypot(e.x - p.x, e.z - p.z) < 2 && Math.abs(e.y - p.y) < 2) trace.near++; } if (g.time % 3 < TICK) for (const e of [...g.enemies]) if (Math.hypot(e.x - p.x, e.z - p.z) < 3 && Math.abs(e.y - p.y) < 2) g.kill(e, p, 0, 0); }
  return trace;
}
const HERE = { pumpHouse: [22,-23,W.DEEP], bowling: [10, -42, .04], library: [57, 6, .04], lobby: [1, -4, 0], community: [-14, 2, 0], salon: [15, 2, 0], garage: [12, 2, W.LOW], boiler: [-14, 0, W.LOW], tunnel: [4.5, 0, W.DEEP], bowery: [-5, 24, W.DEEP], street: [0, -18, 0], avenue: [30, -4, 0], lot: [-8, 20, W.LOW], 'the fourteenth floor': [-6, 0, W.HIGH], roof: [-14, -3, W.TOP] };
for (const [name, [x, z, y]] of Object.entries(HERE)) test(`the dead reach you in the ${name}`, () => { const q = near({ x, z, f: y }); assert.ok(q, 'a place to stand'); const t = play(3, 6, ALL & ~W.GATES, q, 75); assert.ok(t.near > 20, `only ${t.near} close`); });
test('dragons come over the street and the lot, and a boss lands', () => { for (const s of [{ x: 0, y: 0, z: -18 }, { x: -8, y: W.LOW, z: 20 }]) { const t = play(5, 10, ALL & ~W.GATES, s, 60); assert.ok(t.dragons > 200); } });
const rider = (open, at, pts = 1000) => { const g = new Game(W.rng(4)), p = g.addPlayer(1, 'A', 0); g.wave = 1; g.timer = 1e3; g.open = open; Object.assign(p, at, { pts }); return { g, p, run: s => { for (let t = 0; t < s; t += TICK) { g.queue.length = 0; p.seen = g.time; g.step(TICK); } } }; };
test('the elevator: dead without power, 250 points, shut while it moves, and it takes whoever stands in it', () => {
  const q = W.RIDES[0], { g, p, run } = rider(1, { x: q.x, y: 0, z: q.z }); run(0.2); g.message(1, ['u', 'ride', 0]); run(0.2); assert.equal(p.pts, 1000); assert.equal(g.rides[0].t, 0);
  g.open |= 1 << W.SWITCH; run(0.2); const [low, high] = [0, 1].map(e => 1 << W.DOORS.findIndex(d => d.gate === 0 && d.end === e)); assert.ok(g.open & low && !(g.open & high)); g.message(1, ['u', 'ride', 0]); run(1); assert.equal(p.pts, 750); assert.ok(!(g.open & (low | high)), 'both doors shut on the way');
  g.spawn('teacher', [q.x, q.z]); const e = g.enemies.at(-1); Object.assign(e, { x: q.x + 0.4, z: q.z, y: 0, st: 0 }); run(q.time / 2 + 0.1); assert.ok(Math.abs(e.y - W.HIGH) < 0.6, `the dead in the car go along, not to ${e.y}`);
  run(q.time / 2); assert.equal(g.rides[0].end, 1); assert.ok(g.open & high && !(g.open & low));
});
test('the work lift: goes from the roof to the street once the roof is open, and comes back when called for nothing', () => {
  const q = W.RIDES[1], { g, p, run } = rider(1 << W.SWITCH | 1 << q.on, { x: q.x, y: W.TOP, z: q.z }); run(0.2); g.message(1, ['u', 'ride', 1]); run(q.time + 1); assert.equal(g.rides[1].end, 1); assert.equal(p.pts, 750);
  Object.assign(p, { x: q.call[1][0], z: q.call[1][1], y: 0 }); g.rides[1].end = 0; run(0.2); g.message(1, ['u', 'ride', 1]); run(q.time + 1); assert.equal(g.rides[1].end, 1); assert.equal(p.pts, 750);
});

test('a continuous two-player run clears both boss waves and starts round 21', () => {
  const g = new Game(W.rng(42)), a = g.addPlayer(1, 'A', 0), b = g.addPlayer(2, 'B', 0);
  g.open = ALL & ~W.GATES;
  const bosses = new Set();
  // Script the kills so this exercises spawning, movement and round transitions independently of aim.
  for (let t = 0; t < 1800 && g.wave < 21; t += TICK) {
    for (const [p, x] of [[a, -3], [b, 3]]) Object.assign(p, { x, y: 0, z: -17, hp: 100, down: 0, seen: g.time });
    g.step(TICK);
    for (const e of [...g.enemies]) {
      assert.ok(Number.isFinite(e.x + e.y + e.z));
      if (e.k === 'mega' || e.k === 'frost') bosses.add(e.k);
      if (t % 7 < TICK) g.kill(e, e.id % 2 ? a : b, 0, 0);
    }
  }
  assert.deepEqual(bosses, new Set(['frost', 'mega']));
  assert.equal(g.wave, 21);
});
test('Gateway cladding packs with finite bounds and leaves the work lift and apartment windows open', async () => {
  const { Mesh, pack } = await import('../tools/bake/lib.mjs'), { facade } = await import('../tools/zenith/facade.mjs');
  const m = new Mesh(), win = new Mesh(); facade(m, win); assert.ok(win.t.length > 600);
  const h = pack({ tower: m }).head.tower;
  assert.ok(h.i > 0 && [...h.c, h.r, h.s, h.us].every(Number.isFinite));
  const { Box3, Vector3, Triangle } = await import('three');
  const openings = [
    [22, W.TOP + .5, W.RIDES[1].z, .3, .9, 2.3],
    ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4, 5].flatMap(i => { const x = s * (2.65 + 3.35 * i), wide = d => (i % 2 === 0) === d ? 1.95 : .9; return [[x, W.HIGH + 1.55, s < 0 ? -11.7 : -8.5, wide(s < 0), 1.55, .3], ...(i ? [[x, W.HIGH + 1.55, s < 0 ? 8.5 : 11.7, wide(s > 0), 1.55, .3]] : [])]; })),
    [-22, W.HIGH + 1.55, 0, .3, 1.55, 1.45],
  ].map(([x, y, z, w, h, d]) => new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(w, h, d)));
  const p = m.v.map(v => new Vector3(...v.p));
  for (let i = 0; i < m.t.length; i += 3) {
    const t = new Triangle(p[m.t[i]], p[m.t[i + 1]], p[m.t[i + 2]]);
    assert.ok(!openings.some(o => o.intersectsTriangle(t)), 'cladding across an opening at ' + t.a.toArray());
  }
});

test('packed Zenith keeps the detailed streets, window layer and harbor bridge', async () => {
  const { readWorld, unpack } = await import('../tools/bake/world.mjs');
  const world = readWorld(new URL('../maps/zenith/world.bin', import.meta.url));
  for (const k of ['s_win', 's_street', 's_lot', 's_far']) assert.ok(world.meta.mesh[k]?.i > 0, k);
  const far = unpack(world, 's_far');
  // The old snow quad spanned the whole lounge. Its corners were outside
  // the room, so check triangle extents, not just individual positions.
  for(let i=0;i<far.t.length;i+=3){
    if(far.v[far.t[i]].layer!==19)continue;
    const p=far.t.slice(i,i+3).map(j=>far.v[j].p);
    if(p.every(([x,y,z])=>y>.04&&y<.8&&z> -69&&z< -30))
      assert.ok(p.every(([x])=>x<=-28)||p.every(([x])=>x>=19),'snow crosses Incline floor');
  }
  for (const x of [5,119]) assert.ok(far.v.some(v => Math.abs(v.p[0]-x)<7 && v.p[1]>49 && Math.abs(v.p[2]-522)<8));
});

test('packed city characters keep their animation rigs and distant meshes', async () => {
  const { readWorld } = await import('../tools/bake/world.mjs');
  const { meta } = readWorld(new URL('../maps/zenith/world.bin', import.meta.url));
  for (const name of ['teacher', 'teacher2', 'principal', 'sub', 'ninja']) {
    const h = meta.mesh[name];
    assert.ok(h.B && h.W && h.i > 0);
    assert.ok([...h.c, h.r, h.s, h.us].every(Number.isFinite));
    assert.equal(meta.rigs[name].length, name === 'ninja' ? 15 : 24);
    if (name !== 'ninja') assert.ok(h.f > 0 && h.f < h.i);
  }
});

import { stations, stationAt, goal } from '../shared/watch.js';
function watchParty() {
  const g=new Game(W.rng(52)), a=g.addPlayer(1,'A',0), b=g.addPlayer(2,'B',1);
  g.wave=3; g.timer=1000;
  const at=(p,i)=>{
    const [x,y,z]=stations[i];
    Object.assign(p,{x,y,z});
    W.pushOut(p,g.mask);
    assert.equal(stationAt(p,g.watch),i);
    g.message(p.id,['u','watch',i]);
  };
  const run=n=>{
    for(let i=0;i<Math.round(n/TICK);i++){
      for(const p of [a,b]) Object.assign(p,{safe:5,seen:g.time});
      g.step(TICK);
    }
  };
  return {g,a,b,at,run};
}
test('Last Watch checks proximity, connects split players and awards one ammo drop on a nuke',()=>{
  const {g,a,b,at,run}=watchParty();
  g.message(1,['u','watch',0]); assert.equal(g.watch.stage,0);
  assert.deepEqual(g.events.filter(v=>v[0]==='watch'),[]);
  at(a,0);
  assert.deepEqual(g.events.filter(v=>v[0]==='watch'),[['watch',1,0]]);
  at(a,1);
  g.open |= 0x13f;
  at(b,2); at(b,3);
  assert.equal(g.watch.stage,3);
  at(a,8); assert.equal(a.y,0);
  Object.assign(a,{x:-1.5,z:2.75}); g.message(1,['u','ride',0]); assert.equal(g.rides[0].t,0);
  run(3.9); assert.ok(g.enemies.some(e=>e.k==='bot'));
  assert.ok(!g.queue.includes('bot'));
  g.drop(a.x,a.z,'nuke',false,.5); run(TICK);
  assert.equal(g.watch.stage,4);
  assert.equal(g.drops.filter(d=>G.guns.POWER[d.k].id==='ammo').length,1);
});
test('Last Watch shares a single clock, preserves time off the beacon and requires an outward crossing',()=>{
  const {g,a,b,at,run}=watchParty();
  g.open=ALL; g.watch.stage=4;
  at(a,4); at(b,5); run(6); assert.equal(g.watch.stage,6);
  run(.4); assert.equal(g.watch.stage,7); assert.ok(g.queue.length>=50);
  for(const p of [a,b]) Object.assign(p,{x:10.6,y:39.2,z:4.6});
  run(10); assert.ok(Math.abs(g.watch.hold-10)<.01);
  a.x=b.x=15; run(4); assert.ok(Math.abs(g.watch.hold-10)<.01);
  b.x=11; run(50.2); assert.equal(g.watch.stage,8);
  run(8); at(a,9); assert.ok(g.rides[0].t); run(7); assert.equal(a.y,-4);
  Object.assign(b,{x:12,y:-4,z:11.2});
  run(.5); assert.equal(g.watch.stage,9); run(8.1);
  a.z=11.2; run(.15); assert.equal(g.snapshot(0).watch.stage,11); assert.equal(g.phase,'over');
});
for(const manual of [false,true]) test('Overwatch via '+(manual?'shutter':'timeout')+' lasts until match reset',()=>{
  const {g,a,at,run}=watchParty();
  g.open=ALL; Object.assign(g.watch,{stage:9,timer:1});
  if(manual) at(a,6); else run(1.2);
  assert.equal(g.watch.stage,10); assert.equal(g.open>>6&1,1); assert.equal(g.watch.extractionOpen,false); assert.equal(g.watch.multiplier,1.5);
  assert.equal(g.events.filter(v=>v[0]==='G' && v[2]===0).length,2);
  const h=new Game(); assert.ok(h.restore(g.save())); assert.equal(h.watch.stage,10);
  h.reset(5); assert.equal(h.watch.stage,0);
});

test('The tower stays dormant until the valves open and ordinary kills also finish lockdown',()=>{
  const {g,a}=watchParty();
  g.wave=4; g.startWave();
  assert.ok(!g.queue.includes('bot'));
  g.watch.stage=3;
  const bot=g.spawn('bot',{x:2,y:0,z:0});
  g.kill(bot,a,0,0);
  assert.equal(g.watch.stage,4);
  assert.equal(g.drops.length,1);
  assert.equal(g.drops[0].k,0);
  g.wave=14; g.startWave();
  assert.ok(g.queue.every(k=>k==='bot'));
});
test('A downed or absent teammate cannot keep the light on',()=>{
  const {g,a,b,run}=watchParty();
  g.open=ALL; Object.assign(g.watch,{stage:7,hold:38});
  Object.assign(a,{x:10.6,y:39.2,z:4.6,down:7});
  run(1); assert.equal(g.watch.hold,38);
  g.removePlayer(a.id); g.step(TICK); assert.equal(g.watch.hold,38);
  Object.assign(b,{x:10.6,y:39.2,z:4.6}); g.step(TICK);
  assert.ok(g.watch.hold>38);
});

test('the baker looks from the city\'s own standing places: nothing it loads first brings another map\'s walls along', async () => {
  // The rules keep one list of solids, so whatever imports shared/world.js adds the bunker to it. tools/zenith.mjs did, through the altar's
  // maker, lost three places in four and threw away walls and ceilings that players then saw through.
  const { readFileSync } = await import('node:fs'), { execFileSync } = await import('node:child_process');
  const url = f => new URL(f, new URL('../tools/', import.meta.url)).href, first = [...readFileSync(new URL(url('zenith.mjs')), 'utf8').matchAll(/^import [^'\n]*'(\.[^']+)'/gm)].map(m => url(m[1]));
  const count = list => execFileSync(process.execPath, ['--input-type=module', '-e', `for (const m of ${JSON.stringify(list)}) await import(m); console.log((await import(${JSON.stringify(url('../shared/zenith.js'))})).paths().count)`]).toString();
  assert.ok(first.length > 2); assert.equal(count(first), count([]));
});

test('nothing is sold through the wall of a room still shut', () => {
  for (const [kind, list] of [['wall', W.WALLBUYS], ['perk', W.SHRINES]]) list.forEach((o, i) => { for (const open of [0, ALL]) {
    const g = new Game(W.rng(3)), p = g.addPlayer(1, 'a', 0); g.open = open; p.pts = 1e5; Object.assign(p, { x: o.x, y: o.f, z: o.z }); if(o.venue)Object.assign(p,{x:o.x+Math.sin(o.rot),z:o.z+Math.cos(o.rot),yaw:o.rot});
    g.use(p, kind, i, 1);
    assert.equal(p.pts < 1e5, W.zoneOpen(o.zone, open), kind + i + ' ' + open); if (open) assert.ok(p.pts < 1e5, 'not for sale at all: ' + kind + i); } });
});

test('the detailed sedan, pickup and both SUVs survive packing', async () => {
  const { readWorld, unpack } = await import('../tools/bake/world.mjs');
  const w = readWorld(new URL('../maps/zenith/world.bin', import.meta.url));
  // The old placeholders had about 1k vertices per bay. Allow simplification
  // of the new 17k-vertex cars without silently reverting to those boxes.
  for (const [name, floor, bays] of [
    ['s_street', 0, [[16, -23], [-16, -14.9]]],
    ['s_lot', W.LOW, [[-13, 26], [28.4, 22]]],
  ]) {
    const mesh = unpack(w, name);
    for (const [x, z] of bays) {
      const corners = mesh.v.filter(({p:[a,b,c]}) => Math.abs(a-x)<3 && Math.abs(c-z)<1.5 && b>floor+.15 && b<floor+2.3);
      assert.ok(corners.length > 5000, name + ' vehicle at ' + [x,z]);
    }
  }
});

test('The result waits for every active player to choose Ready before restarting',()=>{
  const g=new Game(W.rng(77));
  g.addPlayer(1,'Alex',0); g.addPlayer(2,'Bill',1);
  g.phase='over'; g.wave=9; const run=g.run;
  const tick=(n,here=[1,2,3])=>{for(let i=0;i<n;i++){for(const id of here) if(g.players.has(id)) g.players.get(id).seen=g.time; g.step(.1);}};
  tick(600); assert.equal(g.phase,'over'); assert.equal(g.timer,0);
  g.message(1,['again']); tick(20); assert.equal(g.snapshot(0).tm,0); assert.equal(g.phase,'over');
  g.message(2,['again']); tick(1); assert.ok(g.timer<=5);
  tick(48); assert.equal(g.phase,'over'); tick(3);
  assert.equal(g.phase,'wait'); assert.equal(g.wave,0); assert.notEqual(g.run,run);
  assert.deepEqual(g.snapshot(0).stats[1],[0,false]);
  // A disconnected player no longer counts; a new player joining this result has already chosen to play.
  g.phase='over'; tick(80,[2]); assert.equal(g.phase,'over'); g.message(2,['again']); tick(51,[2]); assert.equal(g.phase,'wait');
  g.phase='over'; g.addPlayer(3,'Chris',2); tick(102,[3]); assert.equal(g.phase,'wait');
});

test('The radio in 1411 is for everyone: it stays on, tells the rest what is next and never skips a step',()=>{
  const {g,a,b,at,run}=watchParty();
  assert.deepEqual(goal(g.watch,0),[0]);
  at(a,0); assert.deepEqual(goal(g.watch,0),[11]); assert.deepEqual(goal(g.watch,36.2),[1]);
  at(a,1); assert.equal(g.watch.stage,2);
  run(3.1); g.events.length=0; at(b,1); assert.equal(g.watch.stage,2);
  assert.deepEqual(g.events.filter(v=>v[0]==='radio'),[['radio',b.id,0,Math.round(g.watch.radioAt*100)/100,2,2]]);
  assert.deepEqual(goal(g.watch,36.2),[13]); assert.deepEqual(goal(g.watch,-8.4),[2,3]);
  g.watch.stage=5; at(b,1); assert.equal(g.watch.stage,5);
});

test('Tower solo remains on the result and Play again starts a fresh watch',()=>{
  const g=new Game(W.rng(1)); g.solo=true; g.addPlayer(1,'Al',0);
  g.phase='over'; g.watch.stage=11; g.wave=4; g.step(30);
  assert.equal(g.watch.stage,11); g.message(1,['again']); assert.equal(g.watch.stage,0);
  assert.equal(g.phase,'wait');
});

test('A completed rescue credits one revive to the helper, not the patient or a self revive',()=>{
  const g=new Game(W.rng(5)), a=g.addPlayer(1,'Al',0), b=g.addPlayer(2,'Sam',1);
  a.down=12;
  for(let i=0;i<33;i++) g.step(.1);
  assert.equal(a.down,0); assert.deepEqual(g.snapshot(0).stats,{1:[0,false],2:[1,false]});
  g.raise(b,1);assert.equal(a.revives,0);
});

test('A dragon keeps clear of the machine room and resumes flight outside the ramp',()=>{
  const {protectFlight}=W.RIDES[0].watch;
  for (const size of [1,2.3,2.5]) {
    const e={x:0,z:3,y:38,vy:-3,vx:0,vz:0};
    protectFlight(e,size,.05);assert.ok(e.y>45+size && e.vy>=0);
    e.x=36; e.z=17;
    for(let i=0;i<25;i++) protectFlight(e,size,.05);
    assert.ok(e.vx<0 && e.vz<0 && e.vy>0);
  }
});

test('the salon and gym mirrors are recognised by the shader that shows the room in them', () => {
  const lobby = readFileSync(new URL('../tools/zenith/lobby.py', import.meta.url), 'utf8'), gfx = readFileSync(new URL('../client/gfx.js', import.meta.url), 'utf8');
  const [, r, b] = gfx.match(/bool mirror_=.*?vTint\.r<([\d.]+)&&vTint\.b>([\d.]+)&&/).map(Number);
  const glass = [...lobby.matchAll(/paint\(([\d.]+), ([\d.]+), ([\d.]+)\);(?: at\([^;]*?\)| g)\.b\([^;]*'glassdark', skip='k'\)/g)].map(m => [m[1] * .16, m[2] * .19, m[3] * .24]).filter(t => t[2] > .3);
  assert.ok(glass.length >= 2, `${glass.length} mirrors found`);
  for (const t of glass) assert.ok(t[0] < r - .005 && t[2] > b + .005, `mirror glass ${t} falls outside r<${r}, b>${b}`);
});

// Extraction is a quest permission; buying the ordinary garage door cannot skip the roof.
test('ordinary garage never closes on STAY and seal requires the completed outward push',()=>{
 const {g,a,b,at,run}=watchParty(); g.open=ALL;
 Object.assign(a,{x:12,y:-4,z:8}); run(.1); a.z=11.2; run(.1);
 assert.equal(g.watch.seal,false); assert.equal(g.watch.extractionOpen,false);
 Object.assign(g.watch,{stage:9,timer:20,extractionOpen:true,garageHold:8});
 Object.assign(a,{x:12,y:-4,z:8}); run(.1); a.z=9; run(.1);
 assert.equal(g.watch.seal,false,'crossing the ordinary garage door does not extract');
 a.z=11.2; run(.1);
 assert.equal(g.watch.seal,true); assert.equal(g.watch.stage,11);
 assert.equal(a.gatewaySeal,true); assert.equal(b.gatewaySeal,true); g.reset(5);
 assert.equal(a.guns[0].up,1); assert.equal(b.guns[0].up,1);
 const h=new Game(); assert.equal(h.addPlayer(1,'Seal',0,undefined,false,true).guns[0].up,1);
});
test('STAY rewards every live teammate and grants a persistent round multiplier',()=>{
 const {g,a,b,at}=watchParty(); g.open=ALL; g.watch.stage=9;
 at(a,6); assert.ok(a.guns.every(g=>g.up)); assert.ok(b.guns.every(g=>g.up));
 assert.equal(a.perks&6,6); assert.equal(b.perks&6,6);
 const before=b.pts; g.earn(b,100); assert.equal(b.pts-before,150);
});
test('mailbox never supplies power and radio broadcasts share an authoritative clip clock',()=>{
 const {g,a,b,at,run}=watchParty(); at(a,0); assert.equal(g.open>>12&1,0);
 run(.2); at(a,1); const radio=g.events.find(e=>e[0]==='radio');
 assert.equal(radio[3],Math.round(g.watch.elapsed*100)/100);
 assert.equal(g.snapshot(0).watch.radioSeq,1);
});

test('Emergency Fire Stairs unlock exactly for Boiler Room lockdown and both exits remain usable',()=>{
 const {g,a,b,at}=watchParty();
 for(const stage of [0,1,2,4,7,8,9,10]) { g.watch.stage=stage; Object.assign(a,{x:3,y:0,z:0}); assert.notEqual(stationAt(a,g.watch),7); }
 g.watch.stage=3; at(a,7); assert.equal(a.y,36.2); at(b,7); assert.equal(b.y,36.2); at(a,8); at(b,8); assert.equal(a.y,0); assert.equal(b.y,0);
});

test('radio replay cannot spam the room and older saves receive a finite sequence',()=>{
 const {g,a,b,at,run}=watchParty(); g.watch.stage=1; delete g.watch.radioSeq;
 at(a,1); assert.equal(g.watch.radioSeq,1); g.events.length=0; at(b,1);
 assert.equal(g.events.filter(e=>e[0]==='radio').length,0); run(3.1); at(b,1);
 assert.equal(g.watch.radioSeq,2);
});

test('garage push rejects early crossing and arms only after eight shared seconds',()=>{
 const {g,a,b,run}=watchParty(); g.open=ALL; g.watch.stage=8;
 Object.assign(a,{x:12,y:-4,z:8}); run(.1); assert.equal(g.watch.stage,9);
 assert.equal(g.watch.extractionOpen,false); assert.ok(g.queue.includes('teacher'));
 a.z=11.2; run(.2); assert.equal(g.watch.stage,9);
 run(7); assert.equal(g.watch.extractionOpen,false); run(1); assert.equal(g.watch.extractionOpen,true);
 assert.equal(g.watch.stage,9); a.z=9; run(.1); a.z=11.2; run(.1); assert.equal(g.watch.stage,11);
});

test('Zenith precision streaks reward the third timely headshot kill independently for each ninja', () => {
  const { g, a, b } = watchParty();
  const kill = (p, head) => g.kill({ k: 'teacher', x: 0, y: 0, z: 0 }, p, head, 0);
  g.dropsLeft = 0;
  kill(a, 1);
  kill(b, 1);
  kill(a, 1);
  g.time += 12;
  kill(a, 1);
  kill(a, 0);
  kill(a, 1);
  kill(a, 1);
  assert.equal(g.events.filter(e => e[0] === 'precision').length, 0);
  const points = a.pts;
  kill(a, 1);
  assert.equal(a.pts - points, 250);
  assert.deepEqual(g.events.filter(e => e[0] === 'precision'), [['precision', a.id, 150]]);
  assert.equal(a.precision, 0);
});

test('The garage SCAR-L rack charges the buyer only, then offers ammunition at the correct tier', () => {
  const i = W.WALLBUYS.findIndex(w => w.gun === 'scar'), rack = W.WALLBUYS[i];
  assert.equal(rack.zone, W.GARAGE);
  const game = new Game(W.rng(1411)), buyer = game.addPlayer(1, 'one', 0), partner = game.addPlayer(2, 'two', 1);
  const scar = G.guns.GUN.scar, price = G.guns.GUNS[scar].price;
  game.open = ALL;
  Object.assign(buyer, { x: rack.x, y: rack.f, z: rack.z + 1.4, pts: price - 1 });
  game.use(buyer, 'wall', i, 0);
  assert.ok(!buyer.guns.some(g => g.g === scar));
  buyer.pts = price + 5000;
  game.use(buyer, 'wall', i, 0);
  const gun = buyer.guns.find(g => g.g === scar);
  assert.ok(gun);
  assert.equal(buyer.pts, 5000);
  assert.ok(!partner.guns.some(g => g.g === scar));
  game.use(buyer, 'wall', i, 0);
  assert.equal(buyer.pts, 5000 - Math.round(price / 2));
  gun.up = 1;
  game.use(buyer, 'wall', i, 0);
  assert.equal(buyer.pts, 2500 - Math.round(price / 2));
  assert.equal(buyer.guns.filter(g => g.g === scar).length, 1);
});

test('Forge Shock follows the finishing weapon and only knocks down exposed nearby attackers', () => {
  const { g, a } = watchParty();
  g.dropsLeft = 0;
  const scar = G.guns.GUN.scar;
  a.guns.push({ g: scar, up: 1 });
  const body = (x, extra = {}) => ({ k: 'teacher', x, y: 0, z: -3, mode: 'hunt', hp: 25, ...extra });
  const near = body(-5), far = body(-1), dragon = body(-5, { k: 'mega' });
  const upstairs = body(-5, { y: 36.2 }), rising = body(-5, { mode: 'rise' }), behind = body(-8);
  g.enemies.push(near, far, dragon, upstairs, rising, behind);
  const streak = gun => { for (let i = 0; i < 3; i++) g.kill(body(-6), a, 1, gun); };
  streak(G.guns.GUN.pistol);
  assert.equal(near.mode, 'hunt');
  streak(scar);
  assert.equal(near.mode, 'fell');
  assert.ok(near.kx > 0 && near.t === 1.25);
  assert.equal(near.hp, 25);
  assert.deepEqual([far, dragon, upstairs, rising, behind].map(e => e.mode), ['hunt','hunt','hunt','rise','hunt']);
  assert.deepEqual(g.events.filter(e => e[0] === 'forgeShock'), [['forgeShock', a.id, -6, 0, -3, 3.6, 1]]);
  g.open |= 1;
  streak(scar);
  assert.equal(behind.mode, 'fell');
  assert.ok(behind.kx < 0);
});

const venuesOpen = W.DOORS.reduce((mask,d,i)=>d.venue?mask|1<<i:mask,4);
test('Venue doors charge one teammate once and independently open two-way routes',()=>{
  const street={x:1.5,y:0,z:-18.5};
  for(const [i,d] of W.DOORS.entries()) if(d.venue){
    const {g,a,b}=watchParty();g.open=4;
    const lib=d.axis==='z',inside=lib?{x:53,z:-3.2,y:.04}:{x:-10,z:-33,y:.04};
    const at={x:d.x-(lib?1.6:0),z:d.z+(lib?0:1.6),y:.04};
    Object.assign(a,at,{pts:d.cost-1});Object.assign(b,at,{pts:d.cost});
    const buy=p=>g.message(p.id,['u','door',i]);
    buy(a);assert.equal(g.open,4);assert.ok(!reach(street,inside,g.open));
    assert.ok(reach(street,at,g.open));
    a.pts++;buy(a);buy(b);
    assert.equal(a.pts,0);assert.equal(b.pts,d.cost);
    assert.equal(g.open,4|1<<i);
    assert.ok(reach(street,inside,g.open)&&reach(inside,street,g.open));
    assert.ok(!g.zoneOpen(lib?W.INCLINE:W.LIBRARY));
  }
});

test('Both Superior Street interiors share street access, cover and a return route', () => {
  const start = {x:1.5,z:-18.5,y:0};
  const street = W.flow(W.newField(), [start], W.solids(venuesOpen,-1));
  for(let n=0;n<W.paths().count;n++){
    const [x,z]=W.cellPos(n);
    if (z < -29.5 || x > 42.5) assert.ok(street[n]<1e8, 'Stranded venue tile '+x+','+z);
  }
  for (const [x,z] of [[-10,-32],[14,-48],[52,8],[57.5,6]]) {
    const end = {x,z,y:.04};
    assert.equal(W.allowed(x,z,0),false);
    assert.equal(W.allowed(x,z,venuesOpen),true);
    assert.equal(W.outside(x,z,.04),false);
    assert.ok(reach(start,end,venuesOpen) && reach(end,start,venuesOpen), x+','+z);
    assert.ok(W.ceiling(x,z,1.6) < 5);
    assert.equal(W.ground(x,z,.1),.04);
  }
  assert.ok(W.raycast(54,1,-1.5,0,0,1,3) < 1);
  assert.ok(W.raycast(-10,1,-28,0,0,-1,5) < 5);
  assert.equal(W.raycast(-10,1,-28,0,0,-1,5,venuesOpen),5);
  assert.ok(W.raycast(49,1,-3.2,1,0,0,5) < 5);
  assert.equal(W.raycast(49,1,-3.2,1,0,0,5,venuesOpen),5);
});

test('Walk through the library crossing, turn by the sign and return to the street',()=>{
  const p={x:39,y:0,z:-10},mask=W.solids(venuesOpen,-1);
  const walk=(x,z)=>{
    const dx=(x-p.x)/120,dz=(z-p.z)/120;
    for(let i=0;i<120;i++){
      p.x+=dx;p.z+=dz;W.pushOut(p,mask);p.y=W.ground(p.x,p.z,p.y,mask);
      assert.ok(W.allowed(p.x,p.z,venuesOpen,p.y)&&Math.abs(p.y)<.1);
    }
    assert.ok(Math.hypot(p.x-x,p.z-z)<.01,JSON.stringify(p));
  };
  walk(43.7,-10);walk(43.7,-3.2);walk(54,-3.2);
  walk(43.7,-3.2);walk(43.7,-10);walk(39,-10);
});

test('Library flights connect both ways without teleporting',()=>{
  for(const [z,end] of [[-4.5,-3.96],[5.5,4.04]]){
    const p={x:59.4,y:.04,z},mask=W.solids(venuesOpen,-1);
    for(const step of [.06,-.06]){
      for(let i=0;i<160;i++){p.x+=step;W.pushOut(p,mask);p.y=W.ground(p.x,p.z,p.y,mask);}
      assert.ok(Math.abs(p.y-(step>0?end:.04))<.001);
    }
  }
});

test('Superior Street party shares breaker, forge, paused balcony and patio holds',async()=>{
  const {stops}=await import('../shared/city-watch.js');
  const {g,a,b,run}=watchParty();
  const use=(p,i,away=false)=>{
    const q=stops[i];
    Object.assign(p,{x:q.x+Math.sin(q.rot),z:q.z+Math.cos(q.rot),y:q.f,yaw:q.rot+(away?Math.PI:0)});
    W.pushOut(p,g.mask);
    g.message(p.id,['u','city',i,p.guns[0].g]);
  };
  use(a,0);assert.ok(!g.watch.libraryOn);
  g.open=venuesOpen;use(a,0,true);use(b,3);assert.ok(!g.watch.libraryOn&&!g.watch.inclineOn);
  use(a,0);assert.ok(g.watch.libraryOn);use(b,1);assert.equal(b.guns[0].up,1);
  run(.3);assert.equal(g.watch.cityHold,0);
  Object.assign(a,{x:69,z:0,y:4.04});run(.3);assert.ok(g.watch.cityHold>0);
  g.watch.cityHold=19.9;run(.2);assert.equal(g.watch.city,3);
  use(b,3);assert.ok(g.watch.inclineOn);use(a,4);assert.equal(g.watch.city,5);
  run(.3);assert.equal(g.watch.cityHold,0);
  Object.assign(b,{x:-19,z:-66,y:.04});run(.2);assert.ok(g.watch.cityHold>0);
  g.watch.cityHold=29.9;run(.15);assert.equal(g.phase,'over');assert.ok(g.watch.cityDone&&!g.watch.seal);
});

test('Venue pickups clear the pin deck, cooler bank and upper glass',()=>{
  const {g}=watchParty();g.open=venuesOpen;
  for(const [x,z,y] of [[16,-42,.04],[-26,-55,.04],[96,3,4.04],[76,1,-3.96]]){
    g.drop(x,z,'ammo',false,y+.6);
    const b=g.drops.at(-1);
    assert.ok(b.x<=95.35&&b.x>=-23.25&&(z!==-42||b.x<15));
    assert.ok(Math.abs(b.y-y)<.01,JSON.stringify(b));
    assert.ok(W.walkable(b.x,b.z,b.y));
  }
});

test('Venue wall weapons reject a turned back and a different floor',()=>{
  const {g,a}=watchParty();g.open=venuesOpen;a.pts=1e5;
  for(const [i,w] of W.WALLBUYS.entries())if(w.venue){
    Object.assign(a,{x:w.x+Math.sin(w.rot),z:w.z+Math.cos(w.rot),yaw:w.rot+Math.PI,y:w.f});
    g.use(a,'wall',i,0);
    a.y+=4;a.yaw=w.rot;g.use(a,'wall',i,0);
    assert.equal(a.pts,1e5);
  }
});

test('Undertow connects both steam mains and shares a single pausable transmission',async()=>{
  const {relays}=await import('../shared/undertow.js');
  const {g,a,b,run}=watchParty();
  const use=(p,i,turn=0)=>{
    const q=relays[i];
    Object.assign(p,{x:q.x,z:q.z+Math.cos(q.rot),yaw:q.rot+turn,y:q.f});
    g.message(p.id,['u','relay',i]);
  };
  use(a,0);assert.ok(!g.watch.relay);
  g.open=ALL;
  for(const z of [-4.95,4.95])for(let x=17;x<24;x+=.2){
    const p={x,z,y:W.DEEP};W.pushOut(p,g.mask);
    assert.ok(Math.hypot(x-p.x,z-p.z)<.001);
    assert.ok(Math.abs(W.ground(x,z,W.DEEP,g.mask)-W.DEEP)<.01);
  }
  use(b,1);use(a,0,Math.PI);assert.ok(!g.watch.relay);
  use(a,0);use(b,1);use(a,2);assert.equal(g.watch.relay,3);
  run(.3);assert.ok(g.watch.transmit>0);
  a.z=-16;const t=g.watch.transmit;run(.3);assert.equal(g.watch.transmit,t);
  Object.assign(b,{x:22,z:-23});g.watch.transmit=17.9;
  const pts=b.pts;run(.3);use(a,2);run(.1);
  assert.equal(g.watch.relay,4);assert.equal(b.pts,pts+1250);assert.ok(g.double>29);
  assert.equal(g.watch.stage,0);assert.equal(g.save().watch.relay,4);
});

test('Superior vestibule glass returns guide the capsule past the two jamb pockets',()=>{
  for(const sign of [-1,1]){
    const mask=W.solids(4,-1),p={x:1,y:0,z:-7.39};
    for(let i=0;i<50;i++){p.x+=sign*.04;W.pushOut(p,mask);}
    assert.ok(Math.abs(p.x-1)<1.20,'cannot slip behind glass return');
    for(let i=0;i<60;i++){p.z-=.05;W.pushOut(p,mask);}
    assert.ok(p.z< -10,'slides clear of jamb');
  }
  const p={x:1,y:0,z:-6};
  for(let i=0;i<70;i++){p.z-=.05; W.pushOut(p,0);}
  assert.ok(p.z> -8,'closed door still blocks');
});

test('coincident walkers separate even before steering catches up',()=>{
  const g=new Game(),e={x:1,y:0,z:-5.5,k:'teacher',id:51,yaw:0,speed:0,top:3,seed:1};
  const q={...e,id:52};
  g.enemies=[e,q];
  g.advance(e,0,0,0,1/30);
  assert.ok(Math.hypot(e.x-q.x,e.z-q.z)>.025);
  const p={...q,id:53,y:4};
  g.enemies=[q,p]; g.advance(q,0,0,0,1/30);
  assert.equal(q.x,1); assert.equal(q.z,-5.5);
});

test('Gateway forge heats once, survives a slot change and only charges on completion',()=>{
  const {g,p,run}=rider(ALL,{x:W.FORGE_AT.x,z:W.FORGE_AT.z-1,y:W.DEEP},10000);
  const weapon=p.guns[0],start=p.pts;
  const buy=()=>g.message(1,['u','forge',0,weapon.g]);
  buy();run(1);buy();
  assert.equal(weapon.up,0);assert.equal(p.pts,start);
  assert.ok(g.snapshot(0).forge?.[1]>0);
  p.guns.unshift({g:14,up:0});run(2.2);
  assert.equal(weapon.up,1);assert.equal(p.guns[0].up,0);
  assert.equal(p.pts,start-5000);
  assert.equal(g.events.filter(e=>e[0]==='F').length,1);
});

test('elemental dragon waves alternate with recovery rounds and never overlap a boss or robots',()=>{
 for(let w=1;w<=60;w++){
   const wave=W.roundOf(w,3);
   assert.equal(!!wave.dragons,w>=7&&w%5===2);
   if(wave.dragons)assert.ok(!wave.bots&&!wave.mega&&!wave.elder);
 }
});

test('patio shots pass through open air but hit the metal railing',()=>{
  for(const x of [-22,-18]){
    assert.equal(W.raycast(x,1.65,-65,0,0,-1,12,venuesOpen),12);
    assert.ok(W.raycast(x,1.28,-65,0,0,-1,12,venuesOpen)<4);
  }
});

test('west apron has pavement below the sightline past the yellow post',()=>{
  assert.ok(Math.abs(W.raycast(-24,-2.4,6,0,-1,0,8,venuesOpen)-1.6)<.001);
  assert.equal(W.allowed(-24,6,venuesOpen,-4),false);
});
test('the garage stair opens straight through the library divider',()=>{
  assert.equal(W.raycast(59.85,1.6,-4.5,-1,0,0,4,venuesOpen),4);
});
