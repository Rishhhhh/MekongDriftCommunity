// Reuse the bank renderer's timber and masonry batches. No network assets.
export function monument(c,{add,box,log,crown,wire}){
 const d=c.sight.d,m=c.center(d),z=-d,w=c.width(d)+2;
 const beam=(color,x,y,dz,a,b,h,roll=0)=>add(box,color,m+x,y,z+dz,a,b,h,roll);
 const pole=(x,y,dz,r,h,color=0xe6d4ac)=>add(log,color,m+x,y,z+dz,r,h,r);
 const gold=0xf6ba45,ivory=0xffefdb,teak=0x87482a;
 switch(c.river.id){
 case 'hau':
   for(let i=-10;i<=10;i++){
     const u=i/10,y=6.6-1.4*u*u;
     beam(ivory,u*w,y,0,w*.106,.4,2.6,-.14*u);
     for(const a of [-1,1]){
       beam(0xc23269,u*w,y+.87,a*1.22,w*.11,.11,.14,-.14*u);
       pole(u*w,y+.43,a*1.22,.053,.88);
     }
   }
   for(const a of [-1,1]){
     const x=a*w*.62;
     pole(x,3,0,.55,6.2);
     for(let j=-3;j<=3;j++){
       const angle=j*.39;
       add(crown,j%2?0xff93ba:0xeb467e,m+x+2*Math.sin(angle),7.1+1.8*Math.cos(angle),z,.77,2.35,.75,-angle);
     }
     pole(x,7.1,1.12,.44,1.2,gold);
   }
   break;
 case 'bassac':{
   const x=w+6;
   beam(ivory,x,2,0,12,4,24);
   for(let i=-5;i<=5;i++)pole(x-5,5.5,i*2,.23,4,ivory);
   for(let k=0;k<4;k++){
     for(const a of [-1,1]){
       beam(k%2?0x21765a:0xb83f26,x+a*(3.7-k*.74),8+k*1.55,0,8.4-k*1.58,.52,25-k*4,-a*.4);
       beam(gold,x+a*(7.4-k*1.48),6.6+k*1.85,0,.34,.42,25.2-k*4);
     }
   }
   for(let j=0;j<10;j++)pole(x,14+j*.83,0,1.65-j*.16,.94,gold);
   break;
 }
 case 'cham':
   for(let i=-18;i<=18;i++)pole(w*i/18,5.5,0,.12,2.7,0xd7a66e);
   for(const a of [-1,1]){
     beam(teak,0,5.45,a,2*w,.44,.18);
     beam(0xeac883,0,6.78,a,2*w,.12,.12);
     for(let j=-9;j<=9;j++)pole(w*j/9,6.1,a,.065,1.35);
     pole(a*(w-1),2.8,0,.5,5.6,teak);
   }
   beam(0xe0b46e,0,5.7,0,2*w,.18,2);
   break;
 case 'treng':
   for(let k=-5;k<=5;k++)for(const a of [-1,1]){
     const x=a*(w-2.4+Math.cos(k)),h=6+2*Math.sin(k);
     pole(x,h/2,k*2,.33,h,teak);
     for(let i=-1;i<=1;i++)add(crown,i?0x43794b:0x96a842,m+x+i,h+i*.58,z+k*2,2,2.4,2);
   }
   break;
 case 'islands':
   beam(0xd0cdc2,0,8,0,2*w+12,.92,5);
   for(const a of [-1,1]){
     const x=a*w*.72;
     pole(x,4,0,.86,8);
     for(const b of [-1,1]){
       beam(ivory,x,13,b*2.2,.57,10,.57);
       beam(0xaf4533,0,8.6,b*2.2,2*w+12,.18,.18);
       for(let i=1;i<=7;i++)wire(m+x,18-i*.45,z+b*2.2,m+x*(1-i/7),8.5,z+b*2.2);
     }
     beam(ivory,x,17.1,0,.64,.74,5);
   }
   break;
 case 'mun':
   for(let k=0;k<4;k++)beam(0xb66439,-w-3,1+k*.83,0,10-k,1,21-2*k);
   for(const a of [-1,1])for(const b of [-1,1])pole(-w-2+a*2,5.5,b*3,.2,4,teak);
   for(let i=0;i<3;i++)for(const a of [-1,1])beam(i===1?gold:0x973922,-w-2+a*(2-i*.56),8+i,0,4.5-i,.38,9-i*1.5,-a*.5);
   pole(-w-2,11,0,.16,3,gold);
 }
}
