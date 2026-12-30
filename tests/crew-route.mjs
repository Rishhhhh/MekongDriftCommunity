// Two simulated pilots using the actual crew service, with no browser, ports or real-time wait.
import assert from 'node:assert/strict';
import {createCrews} from '../engine/crew.mjs';
import {trail} from '../engine/delta.js';
import {rivers,survey} from '../engine/tour.js';

const route=['hau','bassac','cham','treng','islands','mun'];
assert.deepEqual(trail,route);
const sections=route.map(id=>rivers.find(r=>r.id===id));
assert.deepEqual([...new Set(sections.map(r=>r.country||'vn'))],['vn','kh','la','th']);
const metres=new Map(sections.map(r=>[r.id,survey(r).meters]));

function voyage(sign){
 const legs=sign===-1?route:[...route].reverse();
 let now=234500;
 const service=createCrews(()=>now);
 const pose=(river,d,x)=>({river,sign,d,x,yaw:0,roll:0,v:16});
 const start=metres.get(legs[0])-80;
 const host=service({op:'host',...pose(legs[0],start,-2)});
 assert.equal(host.status,200);
 const code=host.code;
 const other=pose(legs[0],start-4,2);
 assert.equal(service({op:'join',code,...other,sign:-sign}).status,409);
 now+=5300; // A late arrival should immediately see the host's weather.
 const join=service({op:'join',code,...other});
 assert.equal(join.status,200);
 const send=(token,position)=>service({op:'sync',code,token,...position});
 const clock=join.weatherTime;
 assert(Number.isFinite(clock),'Need a shared weather clock in seconds');
 assert(Math.abs(clock-host.weatherTime-5.3)<.002,'A late join must keep the host clock');
 const joinedAt=now;
 let score=0,transfers=0,leg=0,d=start;
 function check(together){
   const river=legs[leg];
   const leader=pose(river,d,-2);
   const follower=together?pose(river,d-4,2):pose(legs[leg-1],metres.get(legs[leg-1])-4,2);
   now+=250;
   const a=send(host.token,leader);
   const b=send(join.token,follower);
   for(const reply of [a,b]){
     assert.equal(reply.status,200,river+' sync');
     assert(Math.abs(reply.weatherTime-clock-(now-joinedAt)/1000)<.002,'Clock jumped at '+river);
     const split=!together||(leg>0&&d===4&&reply===a);
     assert.equal(reply.crossing,split);
     assert(reply.progress>=score&&reply.progress<=250,'Progress reset or exceeded cap');
     score=reply.progress;
     if(split){
       assert.equal(reply.peer,null,'Other river must not leak a boat into this one');
       assert.equal(reply.near,false);
     }
   }
   if(together){
     assert.equal(b.near,true);
     assert.equal(b.peer.d,leader.d);
     assert.equal(b.peer.x,leader.x);
     if(a.peer)assert.equal(a.peer.x,follower.x);
   }
 }
 check(true);
 for(;leg<legs.length;leg++){
   const river=legs[leg],end=metres.get(river);
   if(leg>0){
     d=0;
     const before=score;
     check(false);
     assert.equal(score,before,'No bonus for transferring');
     transfers++;
   }
   // 16 metres per second. Only the first leg starts near a crossing.
   while(d<end-4){
     d+=4;
     check(true);
     if(leg===1&&d===300)assert.equal(score,250,'Both pilots should finish after regrouping');
   }
   if(leg===0){
     assert(score>=64&&score<=80,'Initial shared metres');
     now+=250;
     assert(service({op:'sync',code,token:host.token,...pose(legs[2],0,-2)}).status>=400,'Skipped section accepted');
     now+=250;
     assert(send(host.token,{...pose(legs[1],0,-2),sign:-sign}).status>=400,'Reverse crossing accepted');
     now+=250;
     assert.equal(send(host.token,pose(legs[1],200,-2)).status,409,'Landing too far into next river');
   }
 }
 assert.equal(transfers,5);
 assert.equal(score,250);
 assert.equal(service({op:'leave',code,token:host.token}).status,200);
 assert.equal(send(join.token,pose(legs.at(-1),d,2)).ended,true);

 // A captain can send the code at the old pier and meet their partner after crossing.
 const captain=service({op:'host',...pose(legs[0],metres.get(legs[0])-4,0)});
 now+=250;
 const arrive=service({op:'sync',code:captain.code,token:captain.token,...pose(legs[1],0,0)});
 assert.equal(arrive.status,200);
 assert.equal(service({op:'join',code:captain.code,...pose(legs[0],0,2)}).status,409);
 const meetup=service({op:'join',code:captain.code,...pose(legs[1],0,2)});
 assert.equal(meetup.status,200);
 assert.equal(meetup.weatherTime,arrive.weatherTime);
 assert.equal(meetup.near,true);
 assert.equal(service({op:'leave',code:captain.code,token:meetup.token}).status,200);

 const stale=service({op:'host',...pose(legs[0],0,0)});
 now+=46000;
 assert.equal(service({op:'join',code:stale.code,...pose(legs[0],0,2)}).status,404);
 console.log('PASS',legs.join(' → '),transfers,'staggered transfers, clock, scoring, cleanup');
}
voyage(-1);
voyage(1);

// A finish recorded on the final caller's tick must survive immediate departure.
for(const quit of [true,false]){
 let now=0;
 const api=createCrews(()=>now);
 const pose={river:'hau',sign:1,x:0,d:0,yaw:0,roll:0,v:14};
 const {code,token}=api({...pose,op:'host'});
 const guest=api({...pose,op:'join',code});
 const sync=(token,d)=>api({...pose,op:'sync',code,token,d});
 for(let d=10;d<=250;d+=10){
   now+=600;sync(token,d);now+=85;
   const r=sync(guest.token,d);
   if(d===250)assert.equal(r.finishIn,330);
 }
 if(quit)api({op:'leave',code,token:guest.token});
 now+=110;
 const final=sync(token,251);
 assert.equal(final.progress,250);
 if(quit){
   assert(final.ended);
   assert.equal(sync('unknown',251).status,404);
   now+=11000;assert.equal(sync(token,251).status,404);
 }else assert.equal(final.finishIn,220);
}
