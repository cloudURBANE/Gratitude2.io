import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MeshoptDecoder as D} from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';
import {GUN,GUNS,magOf,FORGE} from '../shared/guns.js';
import {finishTier,FINISHES} from '../shared/weapon-finishes.js';
import {Game} from '../shared/sim.js';
const world=f=>{const b=readFileSync(new URL('../'+f,import.meta.url)),n=b.readUInt32LE();return {meta:JSON.parse(b.subarray(4,4+n)),body:b.subarray(4+n)};};
test('SCAR appends a stable network id and participates in box, ammo, forge and co-op snapshots',()=>{
 assert.equal(GUN.scar,16);const def=GUNS[GUN.scar];assert.ok(def.box>0&&def.auto);assert.equal(def.mag,30);assert.equal(magOf(GUN.scar,1),45);assert.ok(def.dmg*FORGE.dmg>def.dmg);
 const g=new Game(),p=g.addPlayer(1,'Rifle',0);g.give(p,GUN.scar);assert.ok(p.guns.some(q=>q.g===16));assert.ok(p.ammoT.length>16);assert.ok(JSON.stringify(g.snapshot(1)).includes('16'));
});
test('original finish milestones are deterministic and bounded',()=>{
 assert.equal(FINISHES.length,4);assert.equal(finishTier(0),0);assert.equal(finishTier(4),1);assert.equal(finishTier(8),2);assert.equal(finishTier(0,true),3);
});
test('SCAR has a real receiver, cycling bolt, detachable magazine and aligned optic on every map',()=>{
 for(const f of ['assets/world.bin','maps/frostbell/world.bin','maps/zenith/world.bin']){const {meta}=world(f),d=meta.guns.scar;assert.ok(d);for(const k of ['scar','scar_s','scar_m'])assert.ok(meta.mesh[k].i>=36);assert.equal(d.sight,.082);assert.ok(d.muzzle[2]<-.45);assert.ok(d.right[1]<0&&d.left[2]<0);}
});
test('gun sync retains baked light streams with valid offsets and decodable data',()=>{
 assert.match(readFileSync(new URL('../tools/guns.mjs',import.meta.url),'utf8'),/'L'/);
 const {meta,body}=world('maps/zenith/world.bin');let count=0;
 for(const [name,h]of Object.entries(meta.mesh))if(h.L){count++;const [at,n]=h.L;assert.ok(at+n<=body.length,name);if(!h.z)assert.doesNotThrow(()=>D.decodeVertexBuffer(new Uint8Array(h.n*4),h.n,4,body.subarray(at,at+n)),name);}
 assert.ok(count>3);
});
