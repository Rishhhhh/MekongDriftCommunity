import * as T from '../game/vendor/three.module.min.js';

// One shared draw for dockhands on the two nearest occupied porches.
// Coordinates are local to the deck so feet stay on the timber at bends.
export function dockhands(root,style){
 const geometry=new T.SphereGeometry(1,8,6);
 const material=new T.MeshLambertMaterial();
 const mesh=new T.InstancedMesh(geometry,material,96);
 mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.layers.set(1);
 root.add(mesh);
 const obj=new T.Object3D(),paint=new T.Color();
 let n=0,cheer=false;
 function person(site,time,traveller){
   const {x,y,z,side,angle}=site;
   const phase=time*2.5+z;
   const gait=traveller?Math.sin(phase*2)*Math.cos(phase*.45):0;
   const offset=traveller?1.48*Math.sin(phase*.45):-1.84;
   const bob=.025*Math.abs(gait),shirt=traveller?0xf6deb1:style.shade;
   function part(c,u,h,w,a,b,d,rx=0,rz=0){
     const dx=side*u,dz=offset+w;
     obj.position.set(x+dx*Math.cos(angle)+dz*Math.sin(angle),y+h,z-dx*Math.sin(angle)+dz*Math.cos(angle));
     obj.rotation.set(rx,angle,side*rz,'YXZ');obj.scale.set(a,b,d);obj.updateMatrix();
     mesh.setMatrixAt(n,obj.matrix);mesh.setColorAt(n++,paint.setHex(c));
   }
   for(const leg of [-1,1]){
     part(0x253444,0,.41,leg*(.1+gait*.11),.095,.43,.1,-leg*gait*.32);
     part(0x392c23,-.04,.055,leg*(.1+gait*.23),.15,.055,.09);
   }
   part(shirt,0,1.04+bob,0,.17,.375,.235);
   part(0xb67249,-.03,1.51+bob,0,.143,.18,.142);
   part(0x272324,-.01,1.62+bob,0,.15,.1,.15);
   if(!traveller){
     part(0xdfb673,-.03,1.68,0,.32,.043,.32);
     part(0xd9a462,-.03,1.73,0,.215,.11,.215);
   }
   for(const arm of [-1,1]){
     const wave=!traveller&&arm===1;
     const lift=wave?(cheer?.42:.12)*Math.sin(phase*(cheer?3:1)):0;
     part(shirt,-.088,wave?1.31:1.085,arm*.242,.086,.197,.08,0,wave?1.2:-.46);
     part(0xb67249,-.235+lift*.5,wave?1.57:.86,arm*.248,.066,.198,.069,0,wave?lift*3:-.6);
   }
   for(const side of [-1,1])part(0x302123,-.158,1.54+bob,.055*side,.014,.014,.015);
   part(0xffdb82,0,.83+bob,0,.178,.046,.216);
   if(traveller)part(0xb8803d,-.34,.91,0,.18,.14,.25);
 }
 return {
   update(reaches,d,t,until){
     cheer=until>t;
     n=0;
     for(const reach of reaches)for(const site of reach.people){
       if(n>=38||-site.z<d-6||-site.z>d+43)continue;
       person(site,t,false);person(site,t,true);
     }
     mesh.visible=n>0;mesh.count=n;
     if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
     return n>0;
   },
   dispose(){root.remove(mesh);mesh.dispose();material.dispose();geometry.dispose()}
 };
}
