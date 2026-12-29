// Simulation is independent of the renderer. One tick is 1/120 second.
// Coordinates are metres down the channel and transverse metres east.
const {sin,cos,abs,min,max,tanh}=Math;
// Three cutbacks fit between gates. A smooth footprint gives the camera
// and steering assist a common tangent, including at the apex.
const cut=(d,m)=>13*Math.exp(-(((d-m)/10)**2));
export const courses=[
 {id:'village',name:'Village Sprint',length:900,seed:717,n:20,
  tag:'Tight bends',hint:'Cut between the gold flags. Release early to swing the stern through each bend.',
  center:d=>11*sin(d*.033)+7*tanh(2.2*sin(d*.059-.45))+3.2*sin(d*.086)+cut(d,158)+cut(d,657)-cut(d,746),
  width:d=>10.45+1.2*sin(.054*d)+.65*cos(.085*d)},
 {id:'market',name:'Floating Market',length:1050,seed:984,n:21,
  tag:'Moving boats',hint:'Watch the fruit boats crossing your line. Brush past one cleanly for a bonus.',
  center:d=>13*sin(d*.024)+6.5*sin(.048*d+.7),width:d=>15.7+1.3*cos(.048*d)},
 {id:'monsoon',name:'Monsoon Madness',length:1200,seed:722,n:24,
  tag:'Rain & currents',hint:'Read the cross-current arrow. Countersteer in the rain to keep your streak.',
  center:d=>12*sin(d*.036)+8*cos(.06*d)+2.4*sin(.094*d),width:d=>12.6+1.7*cos(.046*d)}
];
export const hulls=[
 {id:'swift',name:'Swift',desc:'Balanced handling',grip:3.7,turn:15},
 {id:'dart',name:'Dart',desc:'Long slides',grip:2.65,turn:17},
 {id:'barge',name:'Keel',desc:'Extra grip',grip:5.3,turn:14.5}
];
export const engines=['Stock','Tuned','Race'];
export function makeCourse(i){
 const c=courses[i], gates=Array.from({length:c.n},(_,j)=>{
   const d=(j+1)*c.length/c.n;
   return {d,x:c.center(d)+(j===c.n-1?0:(i===1?6:4.2)*sin(j*1.83+.26)),r:i===1?4.15:3.65};
 });
 const traffic=[];
 if(i===1)for(let j=0;j<c.n;j++){
   traffic.push({base:j*50+27,f:j*3.4,edge:0});
   for(let s of [-1,1])traffic.push({base:12+j*50+(s===1?12:0),f:j*7+s,edge:s});
 }
 return {...c,gates,traffic,slope:d=>(c.center(d+2)-c.center(d-2))/4};
}
export function vessel(c,t,time){
 const a=t.f+time*.38;
 const d=t.base+cos(a)*3;
 return {d,x:c.center(d)+(t.edge?t.edge*(c.width(d)-2.7)+.58*sin(a):8.5*sin(a)),yaw:t.edge?-.8*Math.atan(c.slope(d)):-.62*cos(a)};
}
export const step=1/120;
export function pilot(c,build){
 return {d:0,x:c.center(0),v:0,vel:0,steer:0,time:0,points:0,gate:0,chain:0,best:0,passed:0,drifts:0,hits:0,boost:0,lock:0,current:0,flash:0,msg:'',done:false,build:{...build},visited:new Set()};
}
export function simulate(c,p,input,dt=step){
 if(p.done)return;
 const h=hulls[p.build.hull],storm=c.id==='monsoon';
 p.time+=dt;p.boost=max(0,p.boost-dt);p.lock-=dt;p.flash-=dt;
 const say=m=>{p.msg=m;p.flash=1};
 p.steer+=(input-p.steer)*(1-Math.exp(-8*dt));
 p.vel+=(p.steer*h.turn-p.vel)*(1-Math.exp(-(h.grip-(storm?.42:0))*dt));
 p.v+=(22+p.build.engine*2.4+(p.boost>0?7:0)-3.4*abs(p.steer)-p.v)*dt*1.72;
 p.current=storm?4.3*sin(.052*p.d+1.1)+1.6*cos(.132*p.d):0;
 const next=min(c.length,p.d+p.v*dt);
 p.x+=(c.center(next)-c.center(p.d))*.77+(p.vel+p.current)*dt;
 p.d=next;
 const hit=(side,msg)=>{
   if(p.lock<=0){p.hits++;p.v*=.52;p.chain=0;p.boost=0;p.lock=.53;say(msg)}
   p.vel=side*6;
 };
 for(const t of c.traffic){
   if(abs(t.base-p.d)>10||p.visited.has(t))continue;
   const b=vessel(c,t,p.time),dx=p.x-b.x,dz=p.d-b.d;
   if(abs(dz)<4.55&&abs(dx)<2.08){
     p.visited.add(t);hit(dx>=0?1:-1,'Traffic hit');p.x=b.x+(dx>=0?2.1:-2.1);
   }else if(dz>=4.55){
     p.visited.add(t);if(!t.edge&&abs(dx)<4.5&&p.lock<=0){p.points+=75;say('Close pass   +75')}
   }
 }
 const edge=c.width(p.d)-1.35,offset=p.x-c.center(p.d);
 if(abs(offset)>edge){
   const s=Math.sign(offset);p.x=c.center(p.d)+s*edge;hit(-s,'Bank hit');
 }
 const g=c.gates[p.gate];
 if(g&&p.d>=g.d){
   if(abs(p.x-g.x)<g.r){
     const drift=abs(p.vel)>4;
     p.chain=min(5,p.chain+1);p.best=max(p.best,p.chain);p.passed++;
     const bonus=(drift?180:100)*p.chain;p.points+=bonus;
     if(drift)p.drifts++;
     if(p.chain>=3)p.boost=1.7;
     say((drift?'Drift':'Clean')+'  +'+bonus+(p.boost?'   BOOST':''));
   }else{p.chain=0;say('Missed gate')}
   p.gate++;
 }
 if(p.d>=c.length){
   p.done=true;p.bonus=max(0,Math.round((c.length/14-p.time)*15));p.points+=p.bonus;
 }
}
