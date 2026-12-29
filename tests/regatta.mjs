import assert from 'node:assert/strict';
import {rivers,makeTrip} from '../engine/tour.js';
import {expedition,slalom} from '../engine/expedition.js';
import {lineUp,trade,standing,championship,award,raceStep,racePlace} from '../engine/regatta.js';
import {trail} from '../engine/delta.js';
import {simulate,pilot} from '../engine/course.js';
const save={credits:0};
for(const [i,id] of trail.entries()){
 const r=rivers.find(r=>r.id===id),c=makeTrip(r,1,-1);
 expedition(c);c.slalom=slalom(c,i+1);c.crews=lineUp(c);
 const b=pilot(c,{engine:0,hull:0});b.pace=2;b.v=5;
 while(!b.done&&b.time<600){
   const gate=c.slalom.gates[c.slalom.index];
   const target=gate&&gate.d-b.d<23?gate.x-c.center(gate.d):0;
   simulate(c,b,Math.max(-1,Math.min(1,(c.center(b.d)+target-b.x-b.vel*.24)*.32)));
   raceStep(c,b);
 }
 assert(b.done);
 console.log(id,b.time.toFixed(1),racePlace(c,b),c.crews.map(a=>[a.boat.d.toFixed(),a.boat.hits,a.boat.time.toFixed(1)]));
 assert(c.crews.every(a=>a.boat.d>0&&a.route.taken!==c.taken));
 assert(trade(save,c,r.stops[0]));assert(!trade(save,c,r.stops[0]));
 assert.equal(standing(save,r).points,1);
 const winner={d:c.length,done:true,time:1};
 assert(!award(save,c,winner,false));assert(award(save,c,winner,true));assert(!award(save,c,winner,true));
}
for(const region of ['vn','kh','la','th'])assert(championship(save,region).champion);
assert.equal(save.credits,460);
