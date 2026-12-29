// An arcade variant, not surveyed elevation. The boat is always at local
// sea level. Everything else is translated by the same sampled river height.
const {min,max,abs}=Math;
export const canRide=c=>c.length>=200;

function shelf(drop,d){
 const u=max(0,min(1,(d-drop.d)/drop.run));
 return -drop.height*u*u*(3-2*u);
}
export function rideHeight(c,d){
 if(!c?.rapids)return 0;
 const drops=c.rapids.drops;
 let lo=0,hi=drops.length;
 while(lo<hi){
   const mid=(lo+hi)>>1;
   if(drops[mid].d<=d)lo=mid+1;else hi=mid;
 }
 if(!lo)return 0;
 const drop=drops[lo-1];
 return drop.base+shelf(drop,d);
}
export function prepareRapids(c){
 if(!canRide(c))return;
 const drops=[];
 let base=0;
 // Keep markets and landmark decks on level water wherever possible.
 for(let d=82;d<c.length-83;d+=196){
   const i=drops.length;
   const run=36+4*(i%3),height=[12,16,18,14][i%4];
   const crowded=x=>c.stops.some(s=>s.d>x-44&&s.d<x+run+44)||
     (c.sight&&c.sight.d>x-18&&c.sight.d<x+run+18);
   let lip=d;
   while(crowded(lip)&&lip<c.length-run-44)lip+=8;
   if(lip>=c.length-run-44){
     if(i)break;
     lip=d;
   }
   const side=(i&1)?-1:1;
   const x=c.center(lip)+side*min(5,c.width(lip)*.43);
   drops.push({d:lip,run,height,base,side,x,r:3.7});
   base-=height;
   d=lip;
 }
 c.rapids={drops,index:0,clears:0,side:drops[0].side,next:drops[0].d,pitch:0,splash:0};
 // Dedicated chute. No flat-plane traffic or collectibles intersect slopes.
 c.traffic=[];
 c.items=c.items.filter(o=>o.kind==='falls'&&!drops.some(g=>o.d>g.d-12&&o.d<g.d+g.run+12));
 return c.rapids;
}
export function updateRapids(c,p){
 const race=c.rapids;
 if(!race)return;
 const lip=race.drops[race.index];
 if(lip&&p.d>=lip.d){
   race.index++;
   const clean=!p.wreck&&abs(p.x-lip.x)<=lip.r;
   if(clean){race.clears++;p.points+=150}
   if(!p.wreck)p.boost=max(p.boost,clean?2.4:1.3);
 }
 const next=race.drops[race.index];
 race.side=next?.side||0;
 race.next=next?next.d-p.d:0;
 const drop=race.drops[race.index-1];
 if(!drop)return;
 const u=min(1,(p.d-drop.d)/drop.run);
 const slope=-6*drop.height*u*(1-u)/drop.run;
 race.pitch=Math.atan(slope*Math.cos(p.yaw));
 const gap=p.d-drop.d-drop.run;
 race.splash=p.wreck?0:max(0,1-abs(gap+1)/5);
}
