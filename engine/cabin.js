import * as T from '../game/vendor/three.module.min.js';

const cloth={
 vn:[0x098c80,0xffbc52,0x992f21],
 kh:[0x923429,0xffc465,0x044552],
 la:[0x294082,0xff9674,0x9d2943],
 th:[0x923453,0xffc245,0x375452]
};
const pi=Math.PI, dark=0x472b29, wood=0xab612f, cane=0xe5ab61, cream=0xffdfab, brass=0xffb848;

export function cabin(scene){
  const root=new T.Group();
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const sky=new T.HemisphereLight(0xfff7de,0xde9282,1.7);
  const key=new T.DirectionalLight(0xffddae,2.05);
  key.position.set(6,7,2);
  const light=new T.PointLight(0xffac48,4,5);
  light.position.set(-.9,2.05,-.8);
  const water=backdrop(),ridge=horizon();
  root.add(sky,key,light,water,ridge);
  scene.add(root);
  scene.background=new T.Color(0xffcc96);
  const boat=new T.Group();
  root.add(boat);
  let cabinMesh,last,units,region;
  function update(c,p,t,active){
    root.visible=!!active;
    if(!active)return;
    water.material.uniforms.clock.value=t;
    const count=Math.min(4,Math.max(0,Math.trunc(c.cargo||0)));
    const country=c.river?.country||'vn';
    if(!cabinMesh||last!==c.houseColor||units!==count||country!==region){
      if(cabinMesh){cabinMesh.removeFromParent();cabinMesh.geometry.dispose()}
      last=c.houseColor;units=count;region=country;
      cabinMesh=new T.Mesh(interior(cloth[region]||cloth.vn,last??0x109984,count),material);
      boat.add(cabinMesh);
    }
    boat.rotation.z=.008*Math.sin(t*1.5);
    boat.position.y=.025*Math.sin(1.9*t);
  }
  function dispose(){
    root.removeFromParent();
    for(const mesh of [water,ridge]){mesh.geometry.dispose();mesh.material.dispose()}
    cabinMesh?.geometry.dispose();material.dispose();
  }
  return {update,dispose};
}
// Flatten the whole furnishing into one indexed draw. Tint the bottom of
// vertical surfaces with bounced timber light and shade the deck edges.
function interior([weave,thread,band],paint,count){
  const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,10,7);
  const tube=new T.CylinderGeometry(.5,.5,1,12),ring=new T.TorusGeometry(.43,.095,6,22);
  const pos=[],normal=[],colors=[],index=[];
  const o=new T.Object3D(),v=new T.Vector3(),n=new T.Matrix3(),rgb=new T.Color();
  function place(shape,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const a=shape.attributes,base=pos.length/3;
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);
    o.updateMatrix();n.getNormalMatrix(o.matrix);rgb.set(col);
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);
      pos.push(v.x,v.y,v.z);
      const k=.76+.24*a.uv.getY(i);
      colors.push(rgb.r*k,rgb.g*k,rgb.b*k);
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(n);
      normal.push(v.x,v.y,v.z);
    }
    for(const i of shape.index.array)index.push(base+i);
  }
  const box=(...args)=>place(cube,...args),pot=(...args)=>place(tube,...args);
  const ball=(...args)=>place(round,...args),loop=(...args)=>place(ring,...args);
  // Waterline, tie-ups, plank seams and hand-painted strakes.
  box(dark,0,-.23,0,6.36,.36,4.14);
  for(let i=0;i<21;i++)box([wood,0xc27c44,0xb77239][i%3],0,-.05,-2+.2*i,6.4,.1,.194);
  for(const s of [-1,1]){
    box(paint,0,-.24,s*2.08,6.43,.3,.09);
    box(cream,0,-.18,s*2.135,6.43,.035,.025);
    box(paint,s*3.15,-.23,0,.12,.3,4.15);
    loop(0x272c2c,s*2.62,-.17,2.18,.51,.51,.8);
    box(cane,s*2.62,-.03,2.17,.033,.27,.035);
  }
  // Sliding window with a view across the river, woven bamboo blind.
  for(let i=0;i<18;i++){
    const x=-2.975+i*.35;
    const h=Math.abs(x)<1.5?.91:2.62;
    box(i%2?0xbd7041:0xca854a,x,h/2,-2,.343,h,.09);
  }
  for(const x of [-3.08,-1.42,1.42,3.08])box(dark,x,1.34,-1.95,.12,2.68,.17);
  box(dark,0,2.66,-1.95,6.41,.15,.2);
  box(paint,0,2.77,-1.97,6.58,.1,.39);
  box(cane,0,.96,-1.89,3.12,.09,.32);
  box(dark,0,1.72,-1.99,.045,1.55,.07);
  for(let i=0;i<6;i++)box(cane,0,2.53-.055*i,-1.82,2.85,.046,.056);
  for(const s of [-1,1])box(dark,s*.89,2.42,-1.77,.031,.38,.03);
  // Settle, rolled blankets and a long window cushion.
  box(dark,-2.51,.21,-.07,1.17,.4,3.47);
  box(weave,-2.49,.47,-.07,1.23,.16,3.5);
  box(cream,-2.96,.86,-.07,.2,.75,3.34,0,0,.14);
  for(let i=-1;i<=1;i++){
    const z=i*.93;
    box(i?thread:band,-2.72,.84,z,.26,.59,.74,.04,0,.26);
    box(cream,-2.56,.82,z,.03,.28,.28,.785,0,.26);
  }
  pot(cream,-2.48,.72,1.42,.36,1.2,.36,0,0,pi/2);
  for(const x of [-2.82,-2.16])pot(band,x,.72,1.42,.375,.1,.375,0,0,pi/2);
  // Bordered mat and diamond work. The regional palette follows the journey.
  box(weave,-.38,.017,.18,2.55,.032,3.22);
  for(const s of [-1,1]){
    box(thread,-.38+s*1.14,.039,.18,.032,.008,3.09);
    box(band,-.38+s*1.05,.039,.18,.074,.008,3.09);
    for(let i=-5;i<=5;i++){
      const x=-.38+i*.194;
      box(cream,x,.039,.18+s*1.46,.115,.008,.115,0,.785);
      box(thread,x,.019,.18+s*1.66,.03,.019,.16);
    }
    box(band,-.38,.04,.18+s*1.27,1.99,.01,.074);
    box(thread,-.38,.052,.18+s*.94,.44,.014,.44,0,.785);
    box(band,-.38,.065,.18+s*.94,.27,.014,.27,0,.785);
  }
  // Breakfast table and fruit.
  for(let i=0;i<4;i++){
    const shade=new T.Color(weave).multiplyScalar(.77-i*.17);
    pot(shade,-.56+i*.03,.045+.003*i,.02,1.35-.16*i,.005,1.18-.16*i);
  }
  pot(dark,-.4,.22,.03,.65,.39,.65);
  pot(cane,-.4,.46,.03,1.48,.12,1.48);
  pot(weave,-.4,.54,.03,.94,.04,.94);
  pot(cream,-.52,.61,.03,.6,.11,.6);
  for(let i=0;i<6;i++){
    const a=i*1.047;
    ball(i%2?0xc1bf3e:0xff8418,-.52+.17*Math.cos(a),.74,.03+.17*Math.sin(a),.2,.216,.2);
  }
  for(const z of [-.21,.27]){
    pot(cream,.01,.61,z,.16,.18,.16);
    pot(dark,.01,.702,z,.129,.01,.129);
  }
  // Pantry and enamel storage tins.
  box(dark,2.23,.44,-1.56,1.65,.88,.76);
  box(cane,2.23,.912,-1.56,1.74,.09,.84);
  for(const x of [1.86,2.62]){
    box(paint,x,.44,-1.15,.72,.72,.05);
    ball(brass,x,.65,-1.08,.1,.1,.1);
  }
  box(dark,2.22,1.64,-1.77,1.6,.078,.37);
  for(let i=0;i<4;i++){
    const x=1.69+i*.35,h=.36+.1*(i%2);
    pot([band,cream,weave,thread][i],x,1.68+h/2,-1.73,.261,h,.261);
    pot(brass,x,1.68+h,-1.73,.282,.048,.282);
  }
  // Fishing rods, reel, and lifebuoy.
  loop(0xfa4e1d,-2.24,1.83,-1.8,1.07,1.07,1.1);
  for(let i=0;i<4;i++){
    const a=pi/2*i;
    box(cream,-2.24+.46*Math.cos(a),1.83+.46*Math.sin(a),-1.8,.23,.137,.204,0,0,a);
  }
  for(let i=0;i<2;i++){
    const x=.94+i*.25;
    pot(dark,x,1.2,-1.38,.041,2.38,.041,0,0,-.2);
    pot(cane,x-.183,.31,-1.38,.072,.49,.072,0,0,-.2);
    pot(brass,x-.17,.54,-1.32,.15,.145,.15,pi/2);
    box(cream,x+.23,1.88,-1.37,.013,.93,.015);
    ball(band,x+.23,1.39,-1.37,.09,.18,.09);
  }
  // Leafy pots, cloth lantern and the working cargo deck.
  for(const [x,y,z] of [[2.72,.96,-1.48],[-1.56,0,-1.44],[2.83,0,1.61]]){
    pot(0xd45f38,x,y+.19,z,.4,.38,.4);
    pot(cream,x,y+.33,z,.44,.057,.44);
    for(let i=-2;i<=2;i++)ball(i%2?0x36715a:0x86a640,x+.135*i,y+.61,z+.13*(i%2),.19,.74,.15,.3*i,0,-.49*i);
  }
  box(dark,-.89,2.57,-1.44,.046,.055,.98);
  ball(0xffae35,-.89,2.18,-.96,.52,.68,.52);
  for(const y of [1.86,2.51])pot(band,-.89,y,-.96,.26,.09,.26);
  box(band,-.89,1.72,-.96,.044,.24,.044);
  box(dark,2,.08,.34,1.73,.155,1.91);
  for(let i=0;i<6;i++)box(cane,2,.173,-.43+i*.31,1.71,.055,.26);
  for(let i=0;i<count;i++){
    const x=1.58+.83*(i%2),z=-.11+.89*Math.floor(i/2);
    box(wood,x,.55,z,.76,.69,.76);
    for(const s of [-1,1]){
      box(thread,x+s*.24,.56,z,.069,.7,.79);
      box(dark,x,.57,z+s*.25,.77,.7,.065);
    }
    box(cream,x,.93,z,.302,.015,.223);
    box(band,x,.942,z,.116,.012,.117,0,.785);
  }
  for(const geometry of [cube,round,tube,ring])geometry.dispose();
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  for(const [name,values] of [['position',pos],['normal',normal],['color',colors]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,3));
  return geo;
}

// The sun is reflected across a gently moving sheet of open water.
function backdrop(){
  const mesh=new T.Mesh(new T.PlaneGeometry(145,145),new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float clock;
      void main(){
        vec2 p=world.xz;
        float sway=sin(p.x*3.+p.y*1.81-clock*.38);
        p.y+=.081*sway+.032*sin(p.x*6.7-p.y*.89+clock*.24);
        float a=sin(p.x*1.69+p.y*13.+clock*1.56);
        float b=sin(p.x*.78+p.y*23.+a*1.7-clock*1.2);
        float c=sin(p.x*2.33+p.y*41.-b*1.45+clock*.63);
        float dist=length(p*vec2(.68,1.));
        vec3 river=mix(vec3(.013,.094,.105),vec3(.087,.27,.231),smoothstep(2.,9.,dist));
        float sun=1.-smoothstep(.2,4.,abs(p.x-p.y*.09+2.+a*.46));
        river+=vec3(.07,.126,.14)*smoothstep(.98,2.8,a+b+c);
        river+=sun*vec3(.95,.53,.16)*smoothstep(.5,2.1,a+c);
        river=mix(river,vec3(1.,.61,.305),smoothstep(7.,28.,dist));
        float shadow=smoothstep(-.4,.4,max(abs(p.x+.37)-3.76,abs(p.y)-2.52)+a*.07);
        gl_FragColor=vec4(river*(.33+.67*shadow),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  mesh.position.y=-.34;
  mesh.rotation.x=-pi/2;
  return mesh;
}

// The distant hills use view direction so they stay on the horizon while
// looking around the boat, even on very wide portrait lenses.
function horizon(){
  return new T.Mesh(new T.SphereGeometry(72,20,12),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 p=normalize(ray);
        float x=atan(p.x,-p.z);
        vec3 sky=mix(vec3(1.,.61,.305),vec3(.161,.52,.64),smoothstep(.02,.59,p.y));
        float sun=distance(vec2(x,p.y),vec2(-.68,.175));
        sky+=vec3(.92,.81,.39)*(.36*exp(-6.*sun)+1.-smoothstep(.052,.056,sun));
        float hills=.14+.046*sin(9.*x)+.023*sin(27.*x)+.015*sin(57.*x);
        float trees=.092+.031*sin(13.*x)+.012*sin(47.*x)+.004*sin(117.*x)+.005*sin(221.*x);
        sky=mix(vec3(.55,.38,.31),sky,smoothstep(hills-.007,hills+.007,p.y));
        sky=mix(vec3(.19,.29,.23),sky,smoothstep(trees-.004,trees+.004,p.y));
        sky=mix(vec3(1.,.61,.305),sky,smoothstep(-.04,.087,p.y));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}
