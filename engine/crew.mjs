// Ephemeral, unranked pairs. No accounts, payouts or persistent location history.
// The server receives local boat poses, never client-issued points.
import {randomBytes,randomInt} from 'node:crypto';
import {crossing} from './delta.js';
import {rivers,survey} from './tour.js';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Keep all survey work off the startup path for solo and ranked players.
const lengths=new Map();
function lengthOf(id){
 if(!lengths.has(id)){
   const river=rivers.find(r=>r.id===id);
   if(!river)return;
   lengths.set(id,survey(river).meters);
 }
 return lengths.get(id);
}
const fail=(status,error)=>({status,error});
const gapLimit=45,goal=250;
function position(data){
 const {d,x,yaw,roll,v}=data;
 if(![d,x,yaw,roll,v].every(Number.isFinite)||Math.abs(x)>40||
    Math.abs(yaw)>4||Math.abs(roll)>2||v<0||v>45)return;
 return {d,x,yaw,roll,v};
}
export function createCrews(now=()=>performance.now()){
 const pairs=new Map();
 // Keep only a short-lived receipt for the partner who missed the last poll.
 const receipts=new Map();
 function snapshot(pair,me,time){
   const other=pair.seats.find(s=>s!==me);
   const crossing=!!other&&other.river!==me.river;
   const gap=other?Math.abs(me.pose.d-other.pose.d):0;
   const near=!!other&&!crossing&&gap<=gapLimit&&time-other.seen<3000;
   if(other){
     // Credit only water both boats have covered while close together.
     // When separated, the first tick back in formation resets the baseline.
     const mark=Math.min(me.pose.d,other.pose.d);
     if(pair.near&&near)pair.progress=Math.min(goal,pair.progress+Math.max(0,mark-pair.mark));
     pair.mark=mark;
     pair.near=near;
   }
   if(pair.progress===goal){
     pair.finishAt??=time+330;
   }
   return {status:200,finishIn:pair.finishAt?Math.max(0,pair.finishAt-time):undefined,weatherTime:(time-pair.start)/1000,crossing,
     peer:crossing?null:other?.pose,near,progress:Math.floor(pair.progress),goal};
 }
 return data=>{
   const time=now();
   for(const [code,pair] of pairs){
     if(pair.seats.some(s=>time-s.seen>45000))pairs.delete(code);
   }
   if(!data||typeof data!=='object')return fail(400,'invalid');
   const {op,code,token,river,sign}=data;
   let pair=pairs.get(code);
   for(const [key,r] of receipts)if(time>=r.until)receipts.delete(key);
   if(op!=='host'&&!pair){
     const receipt=receipts.get(token);
     if(op==='sync'&&receipt&&receipt.code===code){
       return {status:200,ended:true,progress:goal,goal};
     }
     return fail(404,'ended');
   }
   if(op==='host'||op==='join'){
     const pose=position(data),length=lengthOf(river);
     if(!pose||!length||![1,-1].includes(sign)||pose.d<0||pose.d>length)return fail(400,'invalid');
     if(op==='host'){
       if(pairs.size>=24)return fail(429,'busy');
       let key;
       do{key=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')}while(pairs.has(key));
       pair={start:time,code:key,seats:[],river,sign,length,progress:0,near:false};
       pairs.set(key,pair);
     }else{
       if(pair.seats.length!==1)return fail(409,'full');
       if(pair.seats[0].river!==river||pair.sign!==sign||Math.abs(pose.d-pair.seats[0].pose.d)>gapLimit)return fail(409,'pier');
     }
     const me={river,length,token:randomBytes(24).toString('base64url'),seen:time,pose};
     pair.seats.push(me);
     return {...snapshot(pair,me,time),code:pair.code,token:me.token};
   }
   const me=pair.seats.find(s=>s.token===token);
   if(!me)return fail(403,'ended');
   if(op==='leave'){
     const peer=pair.seats.find(s=>s!==me);
     if(pair.progress===goal&&peer){
       if(receipts.size>=48)receipts.delete(receipts.keys().next().value);
       receipts.set(peer.token,{code,until:time+10000});
     }
     pairs.delete(code);
     return {status:200};
   }
   const pose=position(data);
   if(op!=='sync'||!pose||pose.d<0||sign!==pair.sign)return fail(400,'invalid');
   if(time-me.seen<80)return fail(429,'busy');
   if(me.river!==river){
     // Each boat changes leg independently. Never compare coordinates across maps.
     if(crossing(me.river,sign)?.next!==river||me.length-me.pose.d>150||
         pose.d>150||pose.d>lengthOf(river))return fail(409,'route');
     me.river=river;me.length=lengthOf(river);pair.near=false;
   }else if(pose.d<me.pose.d-.001||pose.d>me.length+.001)return fail(400,'invalid');
   if(time-me.seen>3000)pair.near=false;
   me.pose=pose;me.seen=time;
   return snapshot(pair,me,time);
 };
}
