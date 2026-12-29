import * as T from '../game/vendor/three.module.min.js';

const {PI,sin,cos,max,min}=Math;
// A raised five-point star on a milled rim, or an enamel speed pack.
// Bake the metal bands into indexed per-face colours once at the dock.
function stamp(pack){
 const points=[],indices=[],tints=[],col=new T.Color();
 function ring(shape,z,scale,color){
   const start=points.length/3;
   col.setHex(color);
   for(const [x,y] of shape){
     points.push(x*scale,y*scale,z);
     tints.push(col.r,col.g,col.b);
   }
   return start;
 }
 function band(shape,z1,r1,z2,r2,color){
   const a=ring(shape,z1,r1,color),b=ring(shape,z2,r2,color);
   for(let j=0;j<shape.length;j++){
     const k=(j+1)%shape.length;
     indices.push(a+j,a+k,b+j,b+j,a+k,b+k);
   }
 }
 const polygon=(n,step=1)=>Array.from({length:n},(_,j)=>{
   const a=j*2*PI/n,r=j%2?step:1;
   return [-sin(a)*r,cos(a)*r];
 });
 const body=pack?[[-.63,1],[-.84,.8],[-.84,-.58],[-.24,-1],[.24,-1],[.84,-.58],[.84,.8],[.63,1]]:polygon(24);
 const symbol=pack?[[-.51,-.06],[-.51,-.39],[0,-.09],[.51,-.39],[.51,-.06],[0,.26]]:polygon(10,.48);
 const bronze=pack?0x003d63:0xaa4600,edge=pack?0x44f5ff:0xffad10;
 const rim=pack?0xe5ffff:0xfff6a1,field=pack?0x006884:0xff9e04;
 band(body,-.13,1,.13,1,bronze);
 for(const sign of [-1,1]){
   // Reverse the negative face so highlights and back-face culling survive a turn.
   const outline=sign>0?body:[...body].reverse();
   band(outline,sign*.13,1,sign*.18,.94,edge);
   band(outline,sign*.18,.94,sign*.18,.84,rim);
   band(outline,sign*.18,.84,sign*.15,.78,bronze);
   band(outline,sign*.15,.78,sign*.15,.001,field);
   for(const dy of pack?[-.2,.28]:[0]){
     const mark=symbol.map(([x,y])=>[x,y+dy]);
     if(sign<0)mark.push(...mark.splice(1).reverse());
     const base=ring(mark,sign*.15,pack?1.09:.71,bronze);
     const top=ring(mark,sign*.215,pack?1:.65,rim);
     for(let j=0;j<mark.length;j++){
       const k=(j+1)%mark.length;
       indices.push(base+j,base+k,top+j,top+j,base+k,top+k);
     }
     if(pack){
       for(const i of [0,3])indices.push(top+i,top+i+1,top+i+2,top+i,top+i+2,top+(i?2:5));
     }else for(let i=1;i<9;i+=2)indices.push(top+i,top+i+1,top+(i+2)%10);
     if(!pack)indices.push(top+9,top,top+1,top+1,top+3,top+5,top+1,top+5,top+7,top+1,top+7,top+9);
   }
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
 mesh.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 mesh.setIndex(indices);mesh.computeVertexNormals();return mesh;
}

export function collectibles(scene){
 const root=new T.Group(),pose=new T.Object3D(),shade=new T.Color();
 root.name='River rewards';scene.add(root);
 function pool(geometry,material,n){
   const o=new T.InstancedMesh(geometry,material,n);
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;
   o.count=0;root.add(o);return o;
 }
 const minted=pack=>pool(stamp(pack),new T.MeshPhongMaterial({
   vertexColors:true,specular:pack?0xb0ffff:0xffec94,shininess:36,
   emissive:pack?0x003a4a:0x602600
 }),20);
 const coin=minted(false),turbo=minted(true);
 // One additive pass for the floating light, pool on the water and sparks.
 const lights=pool(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   forceSinglePass:true,
   vertexShader:`varying vec3 tint;varying vec2 xy;
    void main(){
      tint=instanceColor;xy=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec3 tint;varying vec2 xy;
    void main(){
      float a=max(0.,1.-dot(xy,xy));
      gl_FragColor=vec4(tint,a*a*a);
      #include <colorspace_fragment>
    }`
 }),128);
 lights.layers.set(1);
 lights.setColorAt(0,shade);lights.instanceColor.setUsage(T.DynamicDrawUsage);
 const pools=[coin,turbo,lights];
 const bursts=Array.from({length:4},()=>({time:-10}));
 let cursor=0,last=-1,owner,clock=0;
 function light(pack,x,y,z,r,h,angle,bright){
   pose.position.set(x,y,z);pose.rotation.set(angle,0,0);
   pose.scale.set(r,h,1);pose.updateMatrix();
   lights.setColorAt(lights.count,shade.setHex(pack?0x4bf9ff:0xffbd30).multiplyScalar(bright));
   lights.setMatrixAt(lights.count++,pose.matrix);
 }
 return (c,p,t,fx,view)=>{
   const items=c.items;
   root.visible=!!items?.length&&!view;
   if(!root.visible||owner!==c||clock>p.time+.2){
     owner=c;last=-1;
     for(const b of bursts)b.time=-10;
   }
   if(!root.visible)return;
   clock=p.time;
   for(const obj of pools)obj.count=0;
   let lo=0,hi=items.length;
   while(lo<hi){const mid=(lo+hi)>>>1;if(items[mid].d<=p.d)lo=mid+1;else hi=mid}
   for(let i=lo;i<items.length;i++){
     const o=items[i],gap=o.d-p.d;
     if(gap>88)break;
     const pack=o.kind==='boost';
     if(!pack&&o.kind!=='coin')continue;
     const mesh=pack?turbo:coin;
     if(mesh.count>=20)continue;
     const phase=t*3.4+o.d*.19;
     const y=(pack?1.27:1.11)+.105*sin(phase),z=-o.d;
     const size=(pack?.85:.625)*min(1,(88-gap)/15);
     pose.position.set(o.x,y,z);
     pose.rotation.set(-.15,-Math.atan(c.slope(o.d))+(pack?.19*sin(phase):phase*.69),pack?.04*cos(phase):0,'YXZ');
     pose.scale.setScalar(size);pose.updateMatrix();mesh.setMatrixAt(mesh.count++,pose.matrix);
     light(pack,o.x,y,z,size*2.38,size*2.38,0,.2+.06*cos(phase));
     light(pack,o.x,.075,z,size*1.45,size*2.48,-PI/2,.46);
   }
   const event=p.pickup;
   if(event&&event.time>last){
     last=event.time;
     if(fx.particles&&clock-last<.45){
       const b=bursts[cursor++%bursts.length];
       b.time=last;b.x=event.x;b.z=-event.d;b.pack=event.kind==='boost';
     }
   }
   for(const b of bursts){
     const u=(clock-b.time)/.45;
     if(u<0||u>=1)continue;
     const n=fx.rich?12:7;
     for(let j=0;j<n;j++){
       const a=j*2*PI/n,r=.35+u*(2.5+.6*sin(a*3)),s=(1-u)*.28;
       light(b.pack,b.x+r*cos(a),1.1+u*(3-2*u)+r*sin(a)*.6,b.z-u*4,s,s*1.7,0,2);
     }
   }
   for(const o of pools){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true}
   if(lights.visible)lights.instanceColor.needsUpdate=true;
 };
}
