import {rideHeight} from './rapids.js';
import * as T from '../game/vendor/three.module.min.js';
import {stoneGeometry} from './stone.js';

// The closest two falls are 280 m apart, farther than the 125 m fog cutoff.
// Reposition a single three-batch pool only when the next reach arrives.
export function waterfalls(scene){
 const group=new T.Group(),stamp=new T.Object3D(),shade=new T.Color();
 group.name='Side cascade';group.visible=false;scene.add(group);
 const rocks=new T.InstancedMesh(stoneGeometry(),new T.MeshLambertMaterial(),24);
 // A damp sediment band follows the base of the stone. Fine streaks
 // break up the broad faces, fading when the cliff is far away.
 rocks.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 crag;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     crag=(instanceMatrix*vec4(position,1.)).xyz;
   `);
   shader.fragmentShader='varying vec3 crag;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float vein=crag.y+.25*crag.z-.18*crag.x+.23*sin(2.1*crag.x+.94*crag.z);
     float band=sin(vein*8.+sin(4.*vein))*.16+sin(3.8*vein)*.14;
     float fleck=sin(27.*vein+sin(15.*crag.y))*sin(crag.z*32.+crag.x*22.);
     diffuseColor.rgb*=.79+band+.28*fleck*(1.-smoothstep(.07,.32,fwidth(vein)));
     diffuseColor.rgb*=.52+.52*smoothstep(.16,.81,crag.y+.3*band);
   `);
 };
 const time={value:0},rain={value:0};
 const flow=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   uniforms:{time,rain},
   vertexShader:`
    varying vec2 stream;
    void main(){
      stream=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 stream;
    uniform float time,rain;
    float hash(vec2 p){
     vec3 a=fract(p.xyx*vec3(.113,.173,.101));
     a+=dot(a,a.yzx+19.7);return fract(a.x*(a.y+a.z));
    }
    float field(vec2 p){
     vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
     return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
    }
    void main(){
     float x=stream.x,y=stream.y;
     float a=abs(x),t=time*.81;
     float opacity,white;
     if(y<=1.){
       // A parabola parameterised by travel time stretches the descending
       // threads of water with gravity, without accelerating the crest.
       float phase=y-t;
       float n=field(vec2(x*12.,phase*7.));
       float line=field(vec2(x*58.+n,phase*14.));
       float body=field(vec2(x*5.+.4*n,y+t*.35));
       white=clamp(.55*n+.53*line+.3*y*y+.21*body,0.,1.);
       opacity=smoothstep(.04,.35,body+.37*line-.13*y)*(1.-smoothstep(.67,.98,a-.13*n));
     }else{
       float r=y-1.;
       float n=field(vec2(x*12.+1.4*r,(r-t)*8.));
       float curl=length(vec2(x*.78,r+.14*n))-.15*n;
       float arc=.5+.5*sin(curl*37.-time*6.+n);
       white=.47+.4*n+.23*arc;
       opacity=(1.-smoothstep(.17,1.02,curl))*(.27+.54*arc+.3*n);
     }
     vec3 water=mix(vec3(.04,.25,.26),vec3(.94,1.,.93),white*white);
     water*=mix(vec3(1.,.97,.81),vec3(.65,.82,1.),rain);
     gl_FragColor=vec4(water,opacity*(1.-smoothstep(30.,120.-rain*53.,gl_FragCoord.z/gl_FragCoord.w)));
     #include <colorspace_fragment>
    }`
 });
 const rows=14,cols=18,xyz=new Float32Array((rows+1)*(cols+1)*3),uv=[],idx=[];
 const curtain=new T.BufferGeometry(),pos=new T.BufferAttribute(xyz,3);
 for(let row=0;row<=rows;row++)for(let i=0;i<=cols;i++){
   uv.push(2*i/cols-1,row<=10?row/10:1+(row-10)/4);
   const a=row*(cols+1)+i,b=a+cols+1;
   if(i<cols&&row<rows)idx.push(a,b,a+1,b,a+1,b+1);
 }
 curtain.setAttribute('position',pos);curtain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));curtain.setIndex(idx);
 const sheet=new T.Mesh(curtain,flow);
 const source=new T.BufferGeometry(),seeds=new Float32Array(3*118);
 let seed=4723;
 for(let i=0;i<seeds.length;i++)seeds[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 source.setAttribute('position',new T.BufferAttribute(seeds,3));
 const sign={value:1},mist=new T.Points(source,new T.ShaderMaterial({
   uniforms:{time,signDir:sign},transparent:true,depthWrite:false,
   vertexShader:`uniform float time,signDir;
     varying float alpha;
     void main(){
       float age=fract(position.y+time*(.73+position.x));
       float u=position.z*2.-1.;
       vec3 p=vec3(-signDir*(.06+age*(.27+position.x)*2.),.25+age*(1.-age)*(1.+4.*position.y),u*(3.+age));
       vec4 pt=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*pt;
       gl_PointSize=clamp((64.+position.x*136.)/max(1.,-pt.z),1.,26.);
       alpha=(1.-age)*(.85-.4*abs(u))*(1.-smoothstep(19.,62.,-pt.z));
     }`,
   fragmentShader:`varying float alpha;
    void main(){
      vec2 q=gl_PointCoord-.5;
      gl_FragColor=vec4(.83,.94,.97,alpha*(1.-smoothstep(.025,.25,dot(q,q))));
      #include <colorspace_fragment>
    }`
 }));
 for(const obj of [rocks,sheet,mist]){obj.frustumCulled=false;group.add(obj)}
 let item;
 function shape(c,o){
   item=o;sign.value=o.side;
   const side=o.side;
   const bank=z=>c.center(o.d-z)+side*(c.width(o.d-z)-.3)-o.x;
   group.position.set(o.x,0,-o.d);mist.position.x=-1.84*side;
   const h=c.tour&&c.river.region==='karst'?10:7.6;
   let count=0;
   function stone(x,y,z,w,b,l,col){
     stamp.position.set(bank(z)+x*side,y,z);
     stamp.rotation.set(.08*Math.sin(count),count*.31,.14*Math.cos(count));
     stamp.scale.set(w,b,l);stamp.updateMatrix();
     rocks.setMatrixAt(count,stamp.matrix);rocks.setColorAt(count++,shade.setHex(col));
   }
   for(let i=-3;i<=3;i++){
     const m=1-.044*i*i;
     stone(3.45,h*.33,i*2.05,3.45,h*.68*m,2.6, i%2?0x484d37:0x554d38);
     stone(3.1,h*.79*m,i*1.88,2.53,h*.22*m,2.2,0x526329);
     if(i)stone(.42,.24,i*2.17,1.36,1.04+.82*Math.sin(i*4.1),1.35,0x363c32);
   }
   rocks.count=count;rocks.instanceMatrix.needsUpdate=rocks.instanceColor.needsUpdate=true;
   for(let row=0;row<=rows;row++)for(let i=0;i<=cols;i++){
     const u=i*2/cols-1,v=Math.min(row/10,1),lip=Math.max(0,(row-10)/4);
     const z=u*(3.2+.47*v+1.34*lip);
     const x=bank(z)+side*(1.85-3.75*v-4.2*lip+.14*Math.cos(i*13));
     const y=.15+h*(1-v*v)*(1-.2*u*u)+.1*Math.sin(i*5.6)+.18*Math.sin(lip*4.);
     pos.setXYZ(row*(cols+1)+i,x,y,z);
   }
   pos.needsUpdate=true;
 }
 return (c,p,t,fx,view)=>{
   group.visible=false;if(view||!c.items)return;
   for(let j=c.near||0;j<c.items.length;j++){
     const o=c.items[j];
     if(o.d>p.d+126)break;
     if(o.kind!=='falls'||o.d<p.d-17)continue;
     if(item!==o)shape(c,o);
     group.position.y=rideHeight(c,o.d)-rideHeight(c,p.d);
     group.visible=true;time.value=t;rain.value=+(c.id==='monsoon');
     mist.visible=fx.particles&&o.d-p.d<62;
     return;
   }
 };
}
