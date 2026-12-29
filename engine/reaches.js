// A reach owns its contents so an endless run needs only a sliding window.
// Positions are shared by the room referee, ghost playback and the 3D scene.
export function reach(c,j,span,split=false){
 if(!c.items||c.v2||c.v3)return;
 const start=j*span;
 const put=(kind,t,offset,radius,length=2*radius)=>{
   const d=start+span*t;
   if(d>c.length-5)return;
   c.items.push({kind,d,x:c.center(d)+offset,radius,length});
 };
 const side=((j*13+c.seed)%7<3)?1:-1;
 if(split){
   put('island',.5,0,2.65,18);
   for(const t of [.31,.5,.69])put('coin',t,-6,1.65);
   put('boost',.5,6,1.95);
 }else{
   const g=c.gates.at(-1);
   const line=g?.d===start+span?g.x-c.center(g.d):side*2;
   if(j%5===1)put('boost',.57,line*.65,1.95);
   else if(j%2===0){
     for(const t of [.43,.61,.79])put('coin',t,line*t,1.65);
   }
   if(j>0&&j%3===2&&c.id!=='market'){
     const sign=line<0?1:-1;
     const off=c.width(start+.43*span)-3.65;
     put('rock',.43,sign*off,1.35+(j%4)*.21);
   }
 }
 if((c.tour&&['karst','highlands'].includes(c.river.region)&&j%5===1)||
    (!c.tour&&(c.id==='endless'||c.id==='monsoon')&&j%9===1)){
   put('falls',.68,side*(c.width(start+span*.68)-.3),2,13);
   if(c.items.at(-1)?.kind==='falls')c.items.at(-1).side=side;
 }
}
export function collectOrHit(c,p,oldD,oldX,collide){
 // Binary search is also bounded on long sightseeing stretches.
 const items=c.items;
 if(!items?.length)return;
 let lo=0,hi=items.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(items[mid].d<oldD-14)lo=mid+1;else hi=mid}
 for(let i=lo;i<items.length&&items[i].d<=p.d+14;i++){
   const o=items[i];
   if(o.kind==='falls'||o.submerged)continue;
   if(o.kind==='coin'||o.kind==='boost'){
     if(oldD>=o.d||p.d<o.d||p.wreck)continue;
     const x=oldX+(p.x-oldX)*(o.d-oldD)/(p.d-oldD);
     if(Math.abs(o.x-x)>o.radius)continue;
     if(c.tour)c.taken?.add(o.origin);
     p.pickup={x:o.x,d:o.d,kind:o.kind,time:p.time};
     if(o.kind==='coin'){p.coins++;p.points+=25}
     else {p.turbos++;p.boost=Math.max(p.boost,2.65);p.flash=.8;p.msg='BOOST!'}
     continue;
   }
   const island=o.kind==='island',z=(p.d-o.d)/(o.length*.5+1.75);
   if(Math.abs(z)>=1||p.wreck)continue;
   const center=island?c.center(p.d):o.x;
   const width=(o.radius+.87)*Math.sqrt(1-z*z);
   const delta=p.x-center;
   if(Math.abs(delta)>=width)continue;
   // Keep a contact on its original side, even when repairing on a sandbar.
   if(p.contactD!==o.d){
     p.contactD=o.d;p.contactSide=Math.sign(delta)||Math.sign(p.vel)||1;
     collide(p,'rock',p.contactSide,Math.min(1,.24+(p.v*.48+Math.abs(p.vel)*.6)/27));
   }
   p.x=center+p.contactSide*width;
   if(p.vel*p.contactSide<0)p.vel*=.25;
 }
}
