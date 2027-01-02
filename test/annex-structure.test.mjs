import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {structure,fittings} from '../shared/annex.js';
import {furnish} from '../client/annex.js';
function shell(){const parts=[];furnish({put:(...a)=>parts.push(a),print(){},done(){return parts;},drum:{}},'shell');return parts;}
test('stair slabs keep their tread without receiving a wall kickboard',()=>{
 const parts=shell(),stairs=structure.filter(s=>s.finish==='stair'); assert.equal(stairs.length,48);
 for(const s of stairs){const cx=(s.x+s.X)/2,cz=(s.z+s.Z)/2;
 assert.ok(parts.some(p=>p[0]===cx&&p[2]===cz&&Math.abs(p[1]-s.Y-.004)<1e-8&&p[3]===.31));
 assert.ok(!parts.some(p=>p[0]===cx&&p[2]===cz&&p[4]===.19&&Math.abs(p[3]-(s.X-s.x+.035))<1e-8));}
});
test('stair entrance and full height landings have no transverse floating lintel',()=>{
 for(const z of [-6,4])assert.ok(!structure.some(s=>s.kind===0&&s.x===59.8&&s.z===z));
 for(const dir of [-1,1]){const stairs=structure.filter(s=>s.finish==='stair'&&s.z===(dir===1?4:-6));
 assert.ok(Math.abs(Math.max(...stairs.map(s=>s.Y))-(dir===1?4.04:-.12666666666666665))<1e-6);}
});
test('parapet collision and drawn top rail share a substantial guard height',()=>{
 const parts=shell();for(const s of structure.filter(s=>s.finish==='rail')){
 assert.ok(s.Y-s.y>=1.4);assert.ok(parts.some(p=>Math.abs(p[1]-(s.Y-.04))<1e-8&&p[4]===.065));}
});
test('open terrace has no sky panel or roof, only a body boundary and steel cap',()=>{
 const parts=shell();
 assert.ok(structure.some(s=>s.kind===3&&s.finish==='boundary'&&s.z< -68));
 assert.ok(!structure.some(s=>s.kind===4&&s.x< -12&&s.z< -63));
 assert.ok(!parts.some(([x,y,z,w,h])=>x< -12&&z< -68&&w>10&&h>1));
});
test('local history landing and garage stairwell keep clear',()=>{
 assert.ok(!fittings.some(s=>s.y>4&&s.z>4&&s.x>=68&&s.x-s.w/2<71));
 const parts=[];
 furnish({put:(...a)=>parts.push(a),print(){},done(){},drum:{}},'basement');
 assert.ok(!parts.some(([x,y,z,w,h,d])=>x>60&&x<68&&z+d/2> -6&&z-d/2< -3&&y> -1));
});
test('interior shader keeps continuous city sky and contact shade by physical deck',()=>{
 const s=readFileSync(new URL('../client/venues.js',import.meta.url),'utf8');
 assert.ok(!s.includes('floor(pane.x*33.)'));assert.ok(!s.includes('id==31. && w.z< -62.9'));assert.ok(s.includes('floor((w.y-.025)/4.)'));assert.ok(s.includes('light*=max(ao,.24)'));
});
test('stairs have a screened drop above every red parapet, including the reverse landing',()=>{
 const sides=structure.filter(s=>s.finish==='red'&&s.x>=59.8&&s.X<=68.14);
 assert.equal(sides.length,6);
 for(const s of sides)assert.ok(structure.some(t=>t.finish==='rail'&&t.x===s.x&&t.z===s.z&&t.X===s.X&&t.Z===s.Z&&t.y===s.Y&&t.Y-(s.Y-1.06)>2.78));
});
