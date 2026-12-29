import assert from 'node:assert/strict';
import {wakeTrail} from './wake.js';
function path(fps){
 const t=wakeTrail();
 for(let n=0;n<=fps*2;n++){
  const d=n*18/fps;
  assert.equal(t.sample(Math.abs(d-18),d,true),Math.floor(d));
 }
 for(let k=0;k<25;k++)assert.ok(Math.abs(t.x[k]-Math.abs(18-k))<.0001);
 return t;
}
const t=path(30);
assert.deepEqual(t.x,path(60).x);
for(const [x,d,on] of [[8,0,true],[8,42,true],[-4,43,true],[5,44,false],[0,45,true]]){
 t.sample(x,d,on);assert.ok(t.x.every(n=>Number.isFinite(n)&&n===x));
}
t.reset();t.sample(1,46,true);assert.ok(t.x.every(n=>n===1));
console.log('PASS distance sampling, corner, 30/60 Hz, rewind, jumps, pause and course reset');
