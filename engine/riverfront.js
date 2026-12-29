import * as T from '../game/vendor/three.module.min.js';

// One indexed colour mesh per floating building, including the fittings.
// Reuse the same pair of pontoons as successive ports enter view.
const brass=0xffb842, linen=0xffedbd, ink=0x293331, lacquer=0xc44429;
function craft(kind,style,village,tint,material){
  const vertices=[],normals=[],colors=[],indices=[];
  const cube=new T.BoxGeometry(),round=new T.SphereGeometry(.5,8,5);
  const pipe=new T.CylinderGeometry(.5,.5,1,10),ring=new T.TorusGeometry(.39,.11,5,14);
  const pose=new T.Object3D(),v=new T.Vector3(),normal=new T.Matrix3(),paint=new T.Color();
  function part(shape,color,x,y,z,w,h,l,rx=0,ry=0,rz=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,l);
    pose.rotation.set(rx,ry,rz);pose.updateMatrix();normal.getNormalMatrix(pose.matrix);
    const base=vertices.length/3,{position,normal:n}=shape.attributes;
    paint.set(color);
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(pose.matrix);vertices.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal);normals.push(v.x,v.y,v.z);
      colors.push(paint.r,paint.g,paint.b);
    }
    for(const index of shape.index.array)indices.push(base+index);
  }
  const box=(...args)=>part(cube,...args);
  const home=kind==='home',food=kind==='food',wood=style.timber;
  const trim=[0x309d73,0xe84c32,0x2485ba][village];
  const roof=home?tint:food?trim:style.roof;
  const half=home?3.7:2.85,depth=home?2.08:1.28;
  const eave=home?2.94:2.56;
  // Rounded flotation drums, laid decking, contrast waterline and tyre fenders.
  for(const s of [-1,1]){
    part(pipe,ink,0,.02,s*(depth-.37),.68,half*2-.2,.68,0,0,Math.PI/2);
    box(roof,0,.27,s*depth,half*2,.34,.14);
    box(linen,0,.32,s*(depth+.08),half*2,.055,.026);
    part(ring,ink,s*(half-.75),.22,depth+.1,.66,.66,.66);
  }
  for(let i=0;i<12;i++)box(i%2?0xad7043:wood,0,.42,depth*((i+.5)/6-1),half*2,.15,depth/6-.008);
  for(const s of [-1,1])for(const f of [-1,1]){
    const x=s*(half-.46),z=f*(depth-.43);
    box(wood,x,(eave+.43)/2,z,.11,eave-.43,.11);
    box(brass,x,eave-.24,z,.14,.11,.14);
  }
  // A pitched metal roof with a brass ridge and rolled edges.
  const pitch=home?style.pitch:.18,span=depth+.14;
  for(const s of [-1,1]){
    const y=eave+span*Math.tan(pitch)*.5;
    box(roof,0,y,s*span*.5,half*2+.36,.12,span/Math.cos(pitch),s*pitch);
    box(home?brass:linen,0,eave,s*span,2*half+.42,.13,.12);
    for(let i=-5;i<=5;i++)box(food&&i%2?linen:roof,i*half/5,y+.063,s*span*.5,food&&i%2?.5:.06,.04,span/Math.cos(pitch),s*pitch);
  }
  part(pipe,brass,0,eave+span*Math.tan(pitch),0,.17,2*half+.5,.17,0,0,Math.PI/2);
  if(home){
    box(wood,0,1.68,-.48,6.35,2.39,2.42);
    box(ink,0,1.48,.75,1.1,2,.06);
    box(roof,.39,1.48,.8,.34,1.94,.045);
    for(const s of [-1,1]){
      const x=s*1.8;
      box(ink,x,1.78,.76,1.8,1.4,.08);
      for(let i=-1;i<=1;i++)for(const y of [1.48,2.07])box(0xffbc5c,x+i*.54,y,.81,.495,.54,.045);
      for(let j=0;j<6;j++)box(roof,x+s*1.13,1.28+j*.19,.81,.42,.156,.09,.15);
      box(linen,x,1.05,.84,1.98,.085,.21);
      for(let j=0;j<7;j++)box(wood,s*(.94+.35*j),.8,1.72,.05,.69,.06);
      box(roof,s*2.03,1.17,1.72,2.42,.09,.1);
    }
    part(ring,lacquer,-2,1.1,1.84,.84,.84,.84);
    for(const s of [-1,1])box(linen,-2+s*.33,1.1,1.85,.18,.114,.2);
    box(wood,0,2.72,0,6.4,.38,3.28);
  }else if(food){
    box(wood,0,.83,-.54,4.9,.7,.63);
    box(linen,0,1.21,-.54,5,.09,.74);
    for(const x of [-1.57,1.57]){
      part(pipe,ink,x,.84,.53,.11,.69,.11);
      part(pipe,wood,x,1.19,.53,.94,.08,.94);
      part(round,linen,x,1.29,.53,.33,.19,.33);
      for(const s of [-1,1])part(pipe,trim,x+s*.67,.71,.53,.38,.46,.38);
    }
    for(let j=-2;j<=2;j++)part(pipe,ink,.45*j,1.36,-.46,.33,.22,.33);
  }else{
    box(lacquer,-1.54,1.17,0,.89,1.4,.75);
    box(linen,-1.54,1.64,.39,.78,.35,.05);
    box(ink,-1.54,1.64,.43,.6,.21,.05);
    part(ring,ink,-.94,1.02,.39,.76,1.09,.76);
    for(let i=0;i<3;i++){
      const x=.55+i*.72;
      part(pipe,i===1?trim:0x405967,x,.99,.24,.67,1,.67);
      for(const y of [.67,1.34])part(pipe,linen,x,y,.24,.7,.06,.7);
    }
  }
  // Dock themes remain recognisable even when the player repaints the roof.
  if(village===0){
    for(const s of [-1,1]){
      const x=s*(half-.45),z=depth-.33;
      part(pipe,0xbb532f,x,.68,z,.68,.48,.68);
      for(let i=-2;i<=2;i++){
        part(round,i%2?0x81b62e:0x287732,x+.17*i,1.18,z+.12,.29,.89,.26,0,0,-.42*i);
        part(round,i%2?brass:0xff8621,x+.148*i,1.03+.08*(i%2),z+.29,.22,.22,.22);
      }
    }
  }else if(village===1){
    for(let i=-4;i<=4;i++){
      const x=i*half/5,y=eave-.49+.012*i*i;
      box(ink,x,y+.2,depth,.025,.52,.025);
      part(round,i%2?lacquer:brass,x,y,depth,.39,.5,.39);
      part(pipe,brass,x,y-.27,depth,.085,.2,.085);
    }
  }else{
    for(let i=0;i<22;i++)for(let j=0;j<2;j++)
      box((i+j)%2?ink:linen,half*((i+.5)/11-1),eave-.105-.18*j,depth+.06,half/11,.18,.04);
    box(wood,half-.42,eave+.49,0,.052,2.17,.052);
    box(lacquer,half-.85,eave+1.25,0,.85,.44,.045);
    box(linen,half-.84,eave+1.25,.03,.84,.08,.04);
  }
  for(const source of [cube,round,pipe,ring])source.dispose();
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  for(const [key,data] of [['position',vertices],['normal',normals],['color',colors]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  const mesh=new T.Mesh(geo,material);mesh.name='riverfront-'+kind;
  return mesh;
}

export function riverfront(root,course,style){
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const fleet=new Map();
  // Resolve obstructions once. A course can span thousands of objects.
  const berths=[];
  for(const stop of course.stops)for(const offset of [-22,22]){
    const d=stop.d+offset;
    if(d<4||d>course.length-4||berths.some(b=>Math.abs(b.d-d)<9))continue;
    const slips=[];
    for(const side of [-1,1]){
      if(course.items.some(o=>o.kind==='falls'&&o.side===side&&Math.abs(o.d-d)<10))continue;
      const edge=u=>course.center(u)+side*course.width(u);
      const yaw=-Math.atan((edge(d+3)-edge(d-3))/6)-side*Math.PI*.5;
      slips.push({kind:side===course.sign?'food':'supply',x:edge(d)+side*1.55,yaw});
    }
    if(slips.length)berths.push({d,slips});
  }
  berths.sort((a,b)=>a.d-b.d);
  function clear(kind){
    const mesh=fleet.get(kind);
    if(mesh){mesh.removeFromParent();mesh.geometry.dispose();fleet.delete(kind)}
  }
  function reset(){for(const kind of fleet.keys())clear(kind)}
  let village,tint;
  function place(kind,x,d,yaw,rise,time){
    let mesh=fleet.get(kind);
    if(!mesh){
      mesh=craft(kind,style,village,tint,material);
      root.add(mesh);fleet.set(kind,mesh);
    }
    mesh.visible=true;
    mesh.position.set(x,rise+.044*Math.sin(time*1.6+x),-d);
    mesh.rotation.set(.012*Math.cos(time+x),yaw,.013*Math.sin(time*1.24+d),'YXZ');
  }
  return {update(d,time,rise){
    const next=course.village||0;
    if(village!==next){village=next;reset()}
    if(tint!==course.houseColor){tint=course.houseColor;clear('home')}
    for(const mesh of fleet.values())mesh.visible=false;
    if(course.house){
      const at=d+9,mid=course.center(at),room=Math.max(0,course.width(at)-4.5);
      const offset=(course.houseX??course.center(d))-mid;
      place('home',mid+T.MathUtils.clamp(offset*.78+(offset>0?-2:2),-room,room),at,offset>0?.16:-.16,rise,time);
    }
    // Keep these in the widened market slips, between the existing traders.
    for(const berth of berths){
      if(berth.d<=d-10)continue;
      if(berth.d>=d+84)break;
      for(const slot of berth.slips)place(slot.kind,slot.x,berth.d,slot.yaw,rise,time);
      break;
    }
  },dispose(){reset();material.dispose()}};
}
