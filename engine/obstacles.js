import * as T from '../game/vendor/three.module.min.js';
import {stoneGeometry} from './stone.js';

// One repeating, mip-filtered two-channel tile for mineral veins and broken foam.
function weather(){
 const n=128,p=new Uint8Array(n*n*2);
 let s=452631;
 function rnd(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s>>>24}
 for(let j=0;j<n*n;j++)p[j*2+1]=rnd();
 for(let edge=4;edge<=n;edge*=2){
   const tile=Uint8Array.from({length:edge*edge},rnd);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const x=i*edge/n,y=j*edge/n,a=x|0,b=y|0,c=(a+1)%edge,d=(b+1)%edge;
     const top=tile[b*edge+a]*(1-x+a)+tile[b*edge+c]*(x-a);
     const low=tile[d*edge+a]*(1-x+a)+tile[d*edge+c]*(x-a);
     p[2*(j*n+i)]+=Math.round((top*(1-y+b)+low*(y-b))/6);
   }
 }
 const tex=new T.DataTexture(p,n,n,T.RGFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
 return tex;
}
function gneiss(tile){
 const m=new T.MeshPhongMaterial({shininess:22,specular:0x594f3f});
 m.onBeforeCompile=shader=>{
   shader.uniforms.strata={value:tile};
   shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    stone=(instanceMatrix*vec4(position,1.)).xyz;
   `);
   shader.fragmentShader='uniform sampler2D strata; varying vec3 stone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uv=stone.xz+stone.y*vec2(.62,-.84);
    vec2 chips=texture2D(strata,uv*.48).rg;
    vec2 sediment=texture2D(strata,uv*vec2(.12,.32)+chips.r*.11).rg;
    float high=smoothstep(.08,.34,stone.y+chips.r*.36-.21);
    float vein=.5+.5*sin(22.*(stone.y+.17*stone.x+.28*stone.z+.54*sediment.r));
    float pits=.47*chips.g+sediment.g*.35+vein*.18;
    float flecks=smoothstep(.57,.72,sediment.r+.10*(chips.g-.4));
    float seam=(1.-smoothstep(.012,.068,abs(vein-.32)))*(1.-smoothstep(.2,1.5,fwidth(vein)));
    diffuseColor.rgb*=mix(vec3(.27,.36,.42),vec3(1.08,.95,.87),high);
    diffuseColor.rgb*=mix(vec3(.62,.76,.79),vec3(1.6,1.5,1.21),pits);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.18,.035),flecks*.85*high);
    diffuseColor.rgb*=mix(.49,1.25,smoothstep(.30,.64,sediment.r+.31*(chips.r-.5)));
    diffuseColor.rgb+=.045*seam*high;
   `).replace('#include <specularmap_fragment>',`
    #include <specularmap_fragment>
    specularStrength*=mix(1.2,.08,high);
   `);
 };
 return m;
}

// Arching river grass, each blade a folded ribbon with a dark shaded root.
function sedge(){
 const v=[],color=[],index=[];
 for(let i=0;i<22;i++){
   const a=i*2.39996,x=Math.cos(a),z=Math.sin(a),o=(i%7)/7;
   const length=.61+.23*Math.cos(i*13.7),w=.056+.054*o;
   const start=v.length/3;
   for(let j=0;j<=4;j++){
     const t=j/4,r=.12*o+t*(.32+o*.83),h=(t+(1.08-1.8*o)*t*t)*length+.17*Math.sin(t*3);
     const shade=.32+.8*t;
     for(let k=0;k<2;k++){
       const width=w*(k-.5)*(1-.98*t*t);
       v.push(r*x+z*width,h+width*.49,r*z-x*width);
       color.push(shade*(.55+.43*t),shade,shade*.83);
     }
     if(j>0){
       const b=start+2*j;
       index.push(b-2,b-1,b,b,b-1,b+1);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}

function wash(tile,clock){
 const geo=new T.PlaneGeometry(2,2,9,9).rotateX(-Math.PI*.5);
 const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
 m.onBeforeCompile=shader=>{
   shader.uniforms.tide=clock;shader.uniforms.eddies={value:tile};
   shader.vertexShader='uniform vec3 tide; varying vec2 local,world;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    local=position.xz;
    world=(instanceMatrix*vec4(position,1.)).xz;
    float d=-world.y,x=world.x,t=tide.x,u=mod(d+3.,68.)-34.;
    transformed.y+= (.07*sin(.48*d+.13*x+2.17*t)+.04*sin(.88*d-.38*x+3.04*t))*(1.+.85*tide.y)+.19*exp(-u*u/69.)*sin(.76*u+.27*x+2.5*t)*(1.+.32*tide.y);
   `);
   shader.fragmentShader='uniform vec3 tide; uniform sampler2D eddies; varying vec2 local,world;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 curl=texture2D(eddies,world*.43+vec2(0.,tide.x*.26*tide.z)).rg;
    float r=length(local)+.28*(curl.r-.5);
    float froth=smoothstep(.53,.615,r)*(1.-smoothstep(.63,.95,r))*smoothstep(.29,.73,curl.g+.38*(curl.r-.5));
    diffuseColor.rgb=mix(vec3(.014,.035,.02),vec3(.94,.98,.85),froth);
    diffuseColor.a=.58*max(froth,1.-smoothstep(.46,.71,r));
   `);
 };
 return [geo,m];
}

export function obstacles(scene){
 const tile=weather(),dummy=new T.Object3D(),tint=new T.Color();
 const clock={value:new T.Vector3()};
 function batch(g,m,max){
   const mesh=new T.InstancedMesh(g,m,max);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.count=0;mesh.frustumCulled=false; // culled by distance on the river below
   scene.add(mesh);return mesh;
 }
 const rocks=batch(stoneGeometry(),gneiss(tile),64);
 const reeds=batch(sedge(),new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),54);
 const foam=batch(...wash(tile,clock),30),all=[rocks,reeds,foam];
 foam.layers.set(1);
 function put(mesh,x,y,d,w,h,l,angle,col){
   if(mesh.count===mesh.instanceMatrix.count)return;
   dummy.position.set(x,y,-d);dummy.rotation.y=angle;
   dummy.scale.set(w,h,l);dummy.updateMatrix();
   mesh.setMatrixAt(mesh.count,dummy.matrix);
   if(col)mesh.setColorAt(mesh.count,tint.setHex(col));
   mesh.count++;
 }
 let prev=null,last=-999,preset;
 return (c,p,time,fx,view)=>{
   const items=c.items;
   if(view||!items?.length){rocks.visible=reeds.visible=foam.visible=false;prev=null;return}
   clock.value.set(p.time,c.id==='monsoon'?1:0,c.sign||1);
   // The rocks are stationary. Only update instance buffers when the visible
   // reach changes. Use a bounded window even on multi-hour tours.
   if(prev===items&&Math.abs(p.d-last)<6&&preset===fx)return;
   prev=items;last=p.d;preset=fx;
   rocks.count=reeds.count=foam.count=0;
   let i=0,hi=items.length;
   while(i<hi){const mid=(i+hi)>>>1;if(items[mid].d<p.d-30)i=mid+1;else hi=mid}
   const far=p.d+(fx.rich?145:106);
   for(;i<items.length&&items[i].d<far;i++){
     const o=items[i],d=o.d,x=o.x,r=o.radius,near=d-p.d<56;
     if(o.kind==='rock'){
       put(rocks,x,0,d,r,r*.85,r,d,0x848186);
       if(near){
         put(rocks,x+r*.51,-.04,d-r*.27,r*.51,r*.37,r*.68,d*.377,0x827973);
         put(rocks,x-r*.59,-.04,d+r*.25,r*.47,r*.33,r*.44,d*.453,0xaaa08a);
         put(foam,x,.045,d,r*1.59,1,r*1.77,.07);
       }
     }else if(o.kind==='island'){
       if(o.submerged){
         put(foam,c.center(d),.045,d,3.4,1,9,0);
         continue;
       }
       const n=4;
       for(let j=-n;j<=n;j++){
         const u=j/(n+1),z=d+u*o.length*.5,mid=c.center(z);
         const radius=r*Math.sqrt(1-u*u),h=radius*(.41+.12*Math.sin(d+j*13));
         put(rocks,mid,.025,z,radius,h,2.47,j*.19,j%2?0xa99369:0x918157);
         if(near&&j%2===0)put(foam,mid,.037,z,radius*1.69,1,3.83,0);
         if(near||j%2===0){
           put(reeds,mid,h*.66,z,1.44,1.1+.7*Math.cos(j),1.56,d+j,0x8ca53e);
           if(near&&fx.rich)put(reeds,mid+radius*.67*(j%2?1:-1),h*.36,z,.86,.91,1.16,d-j,0xa4ae44);
         }
       }
     }
   }
   for(let j=0;j<all.length;j++){
     const mesh=all[j];mesh.visible=mesh.count>0;
     if(mesh.visible){
       mesh.instanceMatrix.needsUpdate=true;
       if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
     }
   }
 };
}
