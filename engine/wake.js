// World-space wake centre at whole metres astern. No physics state is written.
// A moving head and 24 distance samples make this independent of frame rate.
export function wakeTrail(){
 const x=new Float32Array(25);
 let head=0,px=0,pd=0,valid=false;
 function reset(){valid=false}
 function sample(next,d,active){
  const metre=Math.floor(d);
  if(!active||!valid||d<pd-1.5||d-pd>10||Math.abs(next-px)>7){
   x.fill(next);head=metre;
  }else if(metre>head){
   const count=metre-head;
   x.copyWithin(count,0,x.length-count);
   for(let i=0;i<count;i++)x[i]=px+(next-px)*(metre-i-pd)/(d-pd);
   head=metre;
  }
  valid=active;pd=d;px=next;
  return head;
 }
 return {x,sample,reset};
}
