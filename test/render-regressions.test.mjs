import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sharpness } from '../client/tier.js';

const source = file => readFileSync(new URL(`../client/${file}`, import.meta.url), 'utf8');

test('Zenith hit and kill effects do not burst hats or bones, while robot gears remain', () => {
  const horde = source('horde.js'), creatures = source('creatures.js');
  assert.ok(source("view.js").includes("if (!__ZENITH__ && R() < 0.3 * k) this.zoo.bones.toss"));
  assert.match(horde, /!__ZENITH__ && e\.head && !u\.pop/);
  assert.match(creatures, /if \(bot \|\| !__ZENITH__\) for \(let i = .*bag\.toss/);
});

test('mobile Ultra caps DPR and uses the compact shadow maps', () => {
  for (const d of [
    { w: 402, h: 874, dpr: 3, coarse: true, zenith: true },
    { w: 970, h: 1408, dpr: 2, coarse: true, zenith: true },
  ]) assert.ok(sharpness(d, true).most <= 2);
  const view = source('view.js');
  assert.match(view, /const compact = slim \|\| \(__ZENITH__ && this\.dev\.coarse\); this\.sun = new Shadow\(compact \? 1024 : 2048/);
  assert.match(view, /this\.dyn = new Shadow\(compact \? 512 : 1024/);
});

test('Garand reload moves the weapon back from the near plane during its hand work', () => {
  const arms = source('arms.js');
  assert.match(arms, /J\[2\] = lean \* -0\.075 \+ smack \* 0\.012/);
});

test('frost shards fit between pillars and beneath the floor above',async()=>{
  const {iceScale}=await import('../client/tower-effects.js');
  const scale=(gap,headroom)=>iceScale(0,0,0,1,7,(_x,_y,_z,x,y,z,r,mask)=>{
    assert.equal(mask,7);
    return y?headroom:Math.min(r,x>0?gap/x:r);
  });
  assert.equal(scale(3,3),1);
  assert.ok(scale(.4,3)*1.5<.4);
  assert.ok(scale(3,1)*2.1<1);
});
