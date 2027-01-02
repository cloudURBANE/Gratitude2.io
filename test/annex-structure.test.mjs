import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {structure} from '../shared/annex.js';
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
test('winter roof remains an opaque finish while winter walls remain glazing',()=>{
 const parts=shell();for(const s of structure.filter(s=>s.finish==='winter'&&s.kind===4))assert.ok(parts.some(p=>p[0]===(s.x+s.X)/2&&p[1]===(s.y+s.Y)/2&&p[2]===(s.z+s.Z)/2&&p[7]===25));
});
test('interior shader keeps continuous city sky and contact shade by physical deck',()=>{
 const s=readFileSync(new URL('../client/venues.js',import.meta.url),'utf8');
 assert.ok(!s.includes('floor(pane.x*33.)'));assert.ok(s.includes('skyC(ray,3.)'));assert.ok(s.includes('floor((w.y-.025)/4.)'));assert.ok(s.includes('light*=max(ao,.24)'));
});
test('stairs have a screened drop above every red parapet, including the reverse landing',()=>{
 const sides=structure.filter(s=>s.finish==='red'&&s.x>=59.8&&s.X<=68.14);
 assert.equal(sides.length,6);
 for(const s of sides)assert.ok(structure.some(t=>t.finish==='rail'&&t.x===s.x&&t.z===s.z&&t.X===s.X&&t.Z===s.Z&&t.y===s.Y&&t.Y-(s.Y-1.06)>2.78));
});
