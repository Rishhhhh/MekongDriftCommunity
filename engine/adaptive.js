// One sample per second of uninterrupted driving. Keep the HUD at CSS resolution.
export function governor(){
 let low=0,high=0,mirrors=false,cool=0;
 return (fps,ratio,active)=>{
   if(!active){low=high=0;return}
   low=fps<55?low+1:0;
   high=fps>=59?high+1:0;
   if(low>=2)mirrors=true;
   if(high>=12)mirrors=false;
   let cap;
   if(cool>0)cool--;
   else if(low>=3 && ratio>.82){
     cap=Math.max(.82,ratio*(fps<46?.78:.88));low=0;cool=2;
   }else if(high>=8 && ratio<1.65){
     cap=Math.min(1.65,ratio+.1);cool=5;
   }
   return {mirrors,cap};
 };
}
