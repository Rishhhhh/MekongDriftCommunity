import assert from 'node:assert/strict';
import {makeTrip,rivers} from '../engine/tour.js';
import {prepareRapids,rideHeight,updateRapids} from '../engine/rapids.js';
import {expedition} from '../engine/expedition.js';
import {pilot,simulate} from '../engine/course.js';
import {burnFuel} from '../engine/mooring.js';
let count=0,completed=0;
for(const r of rivers.filter(r=>['highlands','karst'].includes(r.region))){
 for(const sign of [1,-1]){
  const c=makeTrip(r,sign===1?0:1,sign);
  expedition(c);
  const race=prepareRapids(c);
  assert(race.drops.length>0);
  let end=0;
  for(const gate of race.drops){
    assert(gate.d>=end&&gate.d+gate.run<=c.length);
    assert.equal(rideHeight(c,gate.d),gate.base);
    end=gate.d+gate.run;
    assert.equal(rideHeight(c,end),gate.base-gate.height);
    const p={d:gate.d,x:gate.x,yaw:0,points:0,boost:0};
    updateRapids(c,p);updateRapids(c,p);
    assert.equal(p.points,150);assert(p.boost>2);
    p.d=end-1;updateRapids(c,p);assert.equal(race.splash,1);
    count++;
  }
  assert.equal(race.clears,race.drops.length);
  if(r.id==='islands'){
    prepareRapids(c);
    const b=pilot(c,{hull:0,engine:0});b.pace=2;
    while(!b.done&&b.time<450){
      const gate=c.rapids.drops[c.rapids.index];
      const target=gate&&gate.d-b.d<32?gate.x-c.center(gate.d):0;
      simulate(c,b,Math.max(-1,Math.min(1,(c.center(b.d)+target-b.x-b.vel*.24)*.32)));
      updateRapids(c,b);
      assert(Number.isFinite(c.rapids.pitch));
    }
    assert(b.done);assert.equal(c.rapids.index,c.rapids.drops.length);
    completed++;console.log(r.id,sign,c.rapids.clears,c.rapids.index,b.points);
  }
 }
}
const c=makeTrip(rivers[0],1,-1);
const p=pilot(c,{engine:0,hull:0});p.pace=2;c.fuel=1;
burnFuel(c,p,140);assert.equal(c.fuel,0);assert.equal(p.pace,0);
simulate(c,p,0);assert(p.d>0);
assert.equal(completed,2);
console.log('PASS gates both directions',count,'reserve speed');
