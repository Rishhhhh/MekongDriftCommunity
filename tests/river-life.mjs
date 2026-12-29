import assert from 'node:assert/strict';
import {rivers,makeTrip} from '../engine/tour.js';
import {offer,settle} from '../engine/delta.js';
import {card,unpack,weather,rescueStep,rescuePoint,cupResult,fishResult} from '../engine/life.js';
import {burnFuel} from '../engine/mooring.js';
for(const river of rivers){
 for(const sign of [1,-1]){
   const f=sign===1?0:1;
   const c=makeTrip(river,f,sign),save={credits:0};
   c.job=offer(river,f,sign,'rescue','en');
   c.rescue=rescuePoint(c);
   const {d,x}=c.rescue;
   rescueStep(c,{d,x:x-8});assert(!c.rescue.picked);
   rescueStep(c,{d,x});assert(c.rescue.picked);
   assert.equal(settle(save,c.job,{}),65);
   assert.equal(settle(save,{...c.job,complete:false},{}),0);
   c.job=offer(river,f,sign,'rescue','en');c.rescue=rescuePoint(c);
   rescueStep(c,{d:d+14,x});assert(c.rescue.missed);
   assert.equal(settle({credits:0},c.job,{}),0);
   c.reserve=true;c.fuel=1;burnFuel(c,{pace:2},50);assert.equal(c.fuel,40);assert(!c.reserve);
 }
 for(const [i] of river.stops.entries())assert.equal(unpack(card(river.id,i,1,'rescue'),rivers).port,i);
}
for(const bad of ['hau.99.0.rescue','draft.0.0.lights','hau.0.1.x','hau.0.4.lights'])assert.equal(unpack(bad,rivers),undefined);
const c={items:[{kind:'island',d:500},{kind:'island',d:1000}]};
weather(c,{time:38,d:441});assert.equal(c.flood,1);assert(c.items[0].submerged);
weather(c,{time:76,d:950});assert.equal(c.flood,0);assert(c.items[0].submerged);assert(!c.items[1].submerged);
const save={credits:0};
for(const r of ['vn','kh','la','th']){
 for(const rare of [true,false])fishResult(save,r,rare,900);
 for(const value of [1000,1699,1700,1980])cupResult(save,r,value);
 assert.equal(save.anglers[r],1980);
}
assert.equal(save.credits,160);assert.equal(Object.keys(save.album).length,8);
console.log(rivers.length,'rivers both ways, rescue, fuel, village links, flood window, cups PASS');
