// Four waterline samples, separate from the authoritative planar simulation.
// Follow the same travelling waves and crossing wakes as the vertex shader.
const {sin,cos,min,max,exp,abs}=Math;
const limit=(v,m)=>min(m,max(-m,v));
export function height(d,x,t,storm){
 const u=(d+3)-68*Math.floor((d+3)/68)-34;
 return (.07*sin(.48*d+.13*x+2.17*t)+.04*sin(.88*d-.38*x+3.04*t))*(storm?1.85:1)
       +.19*exp(-u*u/69)*sin(.76*u+.27*x+2.5*t)*(storm?1.32:1);
}
export function suspension(){
 const s={slam:0,lift:0,pitch:0,roll:0,wet:0,chop:0};
 let prev=-1,d0,x0,z=0,v=0,w=0,r=0,h0=0,lastImpact=-1;
 return (p,c,dt,live)=>{
   const storm=c.id==='monsoon'||c.flood>.55,pace=min(1,p.v/24),time=p.time;
   if(!live||prev<0||time<prev-.18||time===0||p.wreck||abs(p.d-d0)>6){
     prev=live?time:-1;d0=p.d;x0=p.x;z=v=w=r=h0=0;
     s.lift=s.pitch=s.roll=s.wet=s.chop=s.slam=0;
     if(!p.wreck)lastImpact=-1;
     if(!p.wreck||!live)return s;
   }
   if(!dt)return s;
   const n=max(1,Math.ceil(dt*120)),h=dt/n,forward=cos(p.yaw),right=-sin(p.yaw);
   const inertia=[1,.88,1.19][p.build.hull]||1;
   for(let j=1;j<=n;j++){
     const f=j/n,d=d0+(p.d-d0)*f,x=x0+(p.x-x0)*f,t=prev+(time-prev)*f;
     const bow=height(d+1.35*forward,x+1.35*right,t,storm),aft=height(d-1.35*forward,x-1.35*right,t,storm);
     const port=height(d+.62*right,x-.62*forward,t,storm),star=height(d-.62*right,x+.62*forward,t,storm);
     const target=.27*(bow+aft)+.23*(port+star);
     const rate=limit((target-h0)/h,5);h0=target;
     const close=rate-v,immersion=target-z;
     // Planing hulls unload at the crest. Never pull the hull downward
     // faster than gravity until it comes back into contact with the river.
     const a=immersion<-.065?-9.81:max(-9.81,min(41,(237*immersion-16*v+4*rate)/inertia));
     v=limit(v+a*h,3.7);z=limit(z+v*h,.43);
     w+=h*(220*((bow-aft)/2.7-s.pitch)-17*w)/inertia;
     r+=h*(145*((star-port)/1.24-s.roll)-14*r)/inertia;
     s.pitch=limit(s.pitch+h*w,.19);s.roll=limit(s.roll+h*r,.12);
     const slap=immersion>-.04&&a>8?max(0,min(1,(close-.76)*.45))*pace:0;
     s.slam=max(s.slam*exp(-8*h),slap);
     s.chop+=(min(1,abs(v)*.39+abs(w)*.4+abs(rate)*.23)-s.chop)*(1-exp(-6*h));
     s.wet=max(s.wet*exp(-h*1.7),s.slam,.36*abs(p.steer)*pace);
   }
   if(p.impact&&p.impact.time!==lastImpact&&time-p.impact.time<.25){
     s.wet=1;s.slam=1;lastImpact=p.impact.time;
   }
   s.lift=z;prev=time;d0=p.d;x0=p.x;
   return s;
 };
}
