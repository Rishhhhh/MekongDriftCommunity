// Fictional prices in game credits. One hold follows the pilot between maps.
const sources=['vn','kh','la','th'];
const costs=[6,9,12,8];
export const capacity=4;

export function market(save,c){
 const region=c.river.country||'vn';
 const index=sources.indexOf(region);
 const key=c.river.id+'/'+c.marketStop.name;
 const cargo=save.hold||[];
 const cost=costs[index];
 const lots=cargo.map(({origin,source,paid},i)=>{
   const distance=Math.abs(index-sources.indexOf(origin));
   // Regional buyers pay more for distant imports. Local resale breaks even at best.
   const value=source===key?paid:costs[sources.indexOf(origin)]+distance*5+
     (distance&&c.flood>.55?2:0)-cargo.slice(0,i).filter(a=>a.origin===origin).length;
   return {origin,value};
 });
 return {region,key,cost,lots,total:lots.reduce((s,item)=>s+item.value,0)};
}
export function deal(save,c,buy){
 if(!c.marketStop)return false;
 const {region,key,cost,lots,total}=market(save,c);
 if(buy){
   if(save.credits<cost||lots.length>=capacity)return false;
   save.hold??=[];
   save.hold.push({origin:region,source:key,paid:cost});
   save.credits-=cost;
 }else{
   if(!lots.length)return false;
   save.credits+=total;save.hold=[];
 }
 c.cargo=save.hold.length;
 return true;
}
