// One sample per second of uninterrupted driving. Keep the HUD at CSS resolution.
export function governor(){
 let low=0,high=0,mirrors=false,cool=0;
 return (fps,ratio,active,touch=false)=>{
   if(!active){low=high=0;return}
   low=fps<(touch?58:55)?low+1:0;
   high=fps>=59?high+1:0;
   if(low>=2||touch)mirrors=true;
   if(high>=12&&!touch)mirrors=false;
   let cap;
   if(cool>0)cool--;
   else if(low>=(touch?2:3) && ratio>.82){
     cap=Math.max(.82,ratio*(fps<46?.78:.88));low=0;cool=2;
   }else if(high>=(touch?20:8) && ratio<(touch?1.12:1.65)){
     cap=Math.min(touch?1.12:1.65,ratio+.1);cool=5;if(touch)high=0;
   }
   return {mirrors,cap};
 };
}
