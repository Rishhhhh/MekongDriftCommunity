import {pilotHead,pilotVest} from './pilot-mesh.js';
import * as T from '../game/vendor/three.module.min.js';

// Model coordinates are metres. +Z is the transom and y=0 the waterline.
// One colour stream for the whole boat. Only the steerable drive is separate.
const pi=Math.PI, sides=[-1,1], {sin,cos}=Math;
const ink=0x18232e, rubber=0x101a22, wood=0xa55e35, bamboo=0xebbd72, copper=0xb46537,
  steel=0x577080, chrome=0xbecbd1, cream=0xffedbb, gold=0xffaf28;
const paints=[
  [0xf43c26,0x9e201a,0xffb52c],
  [0x00b8a6,0x075358,0xf6ce51],
  [0xffad15,0xc25016,0x18445c],
  [0x276de1,0x172d76,0x53ddd2],
  [0xdb3899,0x622479,0xffb537]
];
const cube=new T.BoxGeometry(), oval=new T.SphereGeometry(1,10,7), fruit=new T.IcosahedronGeometry(1,0);
const tyre=new T.TorusGeometry(1,.31,5,11), tubes=new Map(), up=new T.Vector3(0,1,0);
fruit.attributes.normal.copy(fruit.attributes.position);
function batch(){
  const pos=[],norm=[],rgb=[],idx=[],joint=[],finishKind=[],v=new T.Vector3(),q=new T.Quaternion(),matrix=new T.Matrix4(),nm=new T.Matrix3();
  const color=new T.Color();
  let bone=0,kind=0;
  const close=[];
  function smallDetail(fn){
    const at=idx.length;
    fn();
    for(let i=at;i<idx.length;i++)close.push(idx[i]);
    idx.length=at;
  }
  function layer(material,rig=0){kind=material;bone=rig}
  function vertex(x,y,z,n){
    pos.push(x,y,z);joint.push(bone);finishKind.push(kind);
    norm.push(Math.round(n.x*32767),Math.round(n.y*32767),Math.round(n.z*32767));
    rgb.push(Math.round(color.r*65535),Math.round(color.g*65535),Math.round(color.b*65535));
  }
  function append(g,c,xyz,scale,rot){
    const start=pos.length/3;
    color.setHex(c);
    matrix.compose(v.fromArray(xyz),rot,new T.Vector3(...scale));
    nm.getNormalMatrix(matrix);
    const p=g.attributes.position,n=g.attributes.normal,dir=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(matrix);
      dir.fromBufferAttribute(n,i).applyNormalMatrix(nm);
      vertex(v.x,v.y,v.z,dir);
    }
    if(g.index)for(const i of g.index.array)idx.push(start+i);
    else for(let i=0;i<p.count;i++)idx.push(start+i);
  }
  function rim(c,x,y,z,r,rx=0,ry=pi/2,rz=0){
    append(tyre,c,[x,y,z],[r,r,r],q.setFromEuler(new T.Euler(rx,ry,rz)));
  }
  // Lathe through elliptical cross sections. Each row is a fitted contour
  // around the shoulder, helmet, vest or moulded engine cover.
  function loft(c,x,y,z,rows,n=16){
    const start=pos.length/3;
    color.setHex(c);
    for(let j=0;j<rows.length;j++){
      const [h,rx,rz,dz=0]=rows[j],a=rows[Math.max(0,j-1)],b=rows[Math.min(rows.length-1,j+1)];
      for(let i=0;i<n;i++){
        const u=i*2*pi/n,co=cos(u),si=sin(u),k=start+j*n+i,l=start+j*n+(i+1)%n;
        const slope=((b[1]-a[1])*co*co+(b[2]-a[2])*si*si+((b[3]||0)-(a[3]||0))*si)/(b[0]-a[0]);
        vertex(x+rx*co,y+h,z+dz+rz*si,v.set(co*rz/rx,-slope,si).normalize());
        if(j)idx.push(k-n,k,l,l,l-n,k-n);
      }
    }
  }
  function panel(c,a,b,d,e){
    const start=pos.length/3;
    color.setHex(c);
    const axis=new T.Vector3().fromArray(a);
    const n=new T.Vector3().fromArray(b).sub(axis).cross(v.fromArray(d).sub(axis)).normalize();
    vertex(...a,n);vertex(...b,n);vertex(...d,n);
    idx.push(start,start+1,start+2);
    if(e){vertex(...e,n);idx.push(start,start+2,start+3)}
  }
  // Smooth two-dimensional cut of a curved surface. Increasing u runs left
  // to right, v runs from jaw to crown, front faces point down -Z.
  function cut(c,n,m,point){
    const start=pos.length/3,rows=[],axis=new T.Vector3(),normal=new T.Vector3();
    color.setHex(c);
    for(let j=0;j<=m;j++){
      const row=[];
      for(let i=0;i<=n;i++)row.push(new T.Vector3(...point(2*i/n-1,j/m)));
      rows.push(row);
    }
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const k=start+j*(n+1)+i,p=rows[j][i];
      axis.subVectors(rows[j][Math.min(n,i+1)],rows[j][Math.max(0,i-1)]);
      normal.subVectors(rows[Math.min(m,j+1)][i],rows[Math.max(0,j-1)][i]).cross(axis).normalize();
      vertex(p.x,p.y,p.z,normal);
      if(i<n&&j<m)idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
    }
  }
  function box(c,x,y,z,w,h,l,rx=0,ry=0,rz=0){
    append(cube,c,[x,y,z],[w,h,l],q.setFromEuler(new T.Euler(rx,ry,rz)));
  }
  function ball(c,x,y,z,a,b,l,low=false){
    append(low?fruit:oval,c,[x,y,z],[a,b,l],q.identity());
  }
  function tube(c,a,b,r,top=r,n=8){
    const tap=top/r,key=n+'-'+tap;
    if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(tap,1,1,n));
    const dir=new T.Vector3().fromArray(b).sub(v.fromArray(a)),h=dir.length();
    append(tubes.get(key),c,a.map((x,i)=>(x+b[i])*.5),[r,h,r],q.setFromUnitVectors(up,dir.normalize()));
  }
  // A sleeve or trouser leg is one curved and tapered surface. Transport its
  // section frame along the limb so knees and elbows bend without a hard seam.
  function fabric(c,rows,n=10){
    const start=pos.length/3,normal=new T.Vector3(),tangent=new T.Vector3();
    const axis=new T.Vector3(1,0,0),other=new T.Vector3();
    color.setHex(c);
    for(let j=0;j<rows.length;j++){
      const [x,y,z,r,w=r]=rows[j],prev=rows[Math.max(0,j-1)],next=rows[Math.min(rows.length-1,j+1)];
      tangent.fromArray(next).sub(v.fromArray(prev));
      const slope=(next[3]-prev[3])/Math.max(.008,tangent.length());
      tangent.normalize();
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
      other.crossVectors(axis,tangent);
      for(let i=0;i<n;i++){
        const u=i*2*pi/n,co=cos(u),si=sin(u),k=start+j*n+i,l=start+j*n+(i+1)%n;
        v.set(x,y,z).addScaledVector(axis,r*co).addScaledVector(other,w*si);
        normal.copy(axis).multiplyScalar(co*w/r).addScaledVector(other,si).addScaledVector(tangent,-slope).normalize();
        vertex(v.x,v.y,v.z,normal);
        if(j)idx.push(k-n,k,l,l,l-n,k-n);
      }
    }
  }
  function finish(name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Int16BufferAttribute(norm,3,true));
    g.setAttribute('color',new T.Uint16BufferAttribute(rgb,3,true));
    g.setAttribute('joint',new T.Uint8BufferAttribute(joint,1));
    g.setAttribute('finishKind',new T.Uint8BufferAttribute(finishKind,1));
    const coarse=idx.length;
    if(close.length)for(const i of close)idx.push(i);
    g.setIndex(idx);g.computeBoundingSphere();
    g.userData.coarse=coarse;
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.09,side:T.DoubleSide});
    const mesh=new T.Mesh(g,mat);mesh.name=name;
    const turn=new T.Vector4(0,0,0,0),pivot=new T.Vector3(0,.57,1.04);
    mat.userData.turn=turn;mat.userData.pivot=pivot;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{lean:{value:turn},hips:{value:pivot}});
      shader.vertexShader=`
        attribute float joint,finishKind;
        uniform vec4 lean;
        uniform vec3 hips;
        varying vec3 localPos;
        varying float kind;
        mat2 tilt(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
      `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        kind=finishKind;localPos=position;
        vec3 pt=position-hips;
        if(finishKind>7.5)localPos=pt;
        if(joint>0.5){
          // Grip stays planted as shoulder and elbows shift weight.
          float wt=1.;
          if(joint>2.5){
            // Right wrist stays on the motor grip regardless of seat height.
            // Left wrist anchors at the rail, away from the chest.
            float reach=joint>3.5?distance(position,vec3(.37,.83,1.392)):length(pt.xy-vec2(-.675,-.048));
            wt=smoothstep(.092,.57,reach);
          }
          if(joint>1.5&&joint<2.5){
            vec3 neck=vec3(0.,.573,-.174);
            pt-=neck;
            pt.xz=tilt(lean.y)*pt.xz;
            pt.yz=tilt(lean.z*.44)*pt.yz;
            pt+=neck;
            objectNormal.xz=tilt(lean.y)*objectNormal.xz;
            objectNormal.yz=tilt(lean.z*.44)*objectNormal.yz;
          }
          pt.xy=tilt(lean.x*wt)*pt.xy;
          pt.yz=tilt(lean.z*wt)*pt.yz;
          objectNormal.xy=tilt(lean.x*wt)*objectNormal.xy;
          objectNormal.yz=tilt(lean.z*wt)*objectNormal.yz;
          pt.y+=lean.w*wt;
        }
      `).replace('#include <begin_vertex>','vec3 transformed=joint>.5?pt+hips:position;');
      shader.fragmentShader='varying vec3 localPos; varying float kind;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        // Patterns live in the boat's rest frame to follow yaw and wake.
        float band=localPos.y*260.+localPos.x*215.;
        float grain=sin(band+sin(7.*localPos.z+band*.15)*2.1+sin(band*.18));
        float edge=1.-smoothstep(.15,1.6,fwidth(band));
        if(kind>.5 && kind<1.5){
          diffuseColor.rgb*=.92+.15*grain*edge+.07*sin(.052*band+.69*localPos.z);
        }else if(kind>1.5 && kind<2.5){
          float age=sin(band*.16+sin(localPos.z*3.));
          diffuseColor.rgb*=.967+.016*age+.034*grain*edge;
        }else if(kind>2.5&&kind<3.5){
          float seam=sin(localPos.y*740.+localPos.x*22.+localPos.z*28.);
          float fold=sin(localPos.y*105.+localPos.z*40.+localPos.x*21.);
          diffuseColor.rgb*=.96+.033*edge*grain+.024*fold+.037*seam*edge;
        }else if(kind>7.5){
          // Soft tonal transitions around the eye sockets, temples and lip.
          vec2 f=vec2(abs(localPos.x),localPos.y);
          vec2 eye=(f-vec2(.039,.678))*vec2(31.,63.);
          vec2 cheek=(f-vec2(.059,.649))*vec2(30.,51.);
          float hemlight=.66+.34*smoothstep(.556,.641,f.y);
          float temple=1.-.26*smoothstep(.685,.728,f.y);
          diffuseColor.rgb*=hemlight*temple*(1.-.33*exp(-dot(eye,eye)));
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.77,.72),exp(-dot(cheek,cheek)));
        }
        if(kind>5.5 && kind<6.5){
          float weave=sin(355.*localPos.z+band)*sin(355.*localPos.z-band);
          diffuseColor.rgb*=.92+.36*weave*edge;
        }
        float ao=mix(.49,1.,smoothstep(-.06,.61,localPos.y));
        diffuseColor.rgb*=ao;
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=kind>7.5?.58:kind>6.5?.24:kind>5.5?.33:kind>4.5?.115:kind>3.5?.275:kind>2.5?.78:kind>1.5?.34:kind>.5?.69:.57;
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=kind>7.5?0.:kind>6.5?.72:kind>5.5?.15:kind>4.5?.29:kind>3.5?.49:kind>2.5?.005:kind>1.5?.17:.04;
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(kind>4.5 && kind<5.5){
          // Mirrored face shield. Broad cool sky and warm bank reflections
          // slide across the visor as the driver turns into a bend.
          vec3 refl=reflect(-normalize(vViewPosition),normal);
          float graz=1.-abs(dot(normalize(vViewPosition),normal));
          totalEmissiveRadiance+=mix(vec3(.008,.019,.022),vec3(.06,.21,.25),smoothstep(-.3,.22,refl.y));
          totalEmissiveRadiance+=vec3(.57,.35,.14)*exp(-38.*abs(refl.y+.12))+.2*graz*graz;
        }
      `);
    };
    return mesh;
  }
  return {append,box,ball,tube,panel,finish,loft,fabric,layer,rim,smallDetail,cut};
}

// Each station describes the cross-section of the boat. The rail sweeps up
// into a long pointed bow and the chine pinches in underneath the deck.
function shell(b,style,paint,trim=0,bowLift=0) {
  const [primary,shade,accent]=paint;
  const market=style==='trade', cargo=style==='barge'||market, dart=style==='dart';
  const beam=market?1.11:dart?.69:cargo?.83:.76;
  const length=market?1.19:1, height=market?.81:cargo?.67:dart?.45:.54;
  const ring=t=>{
    const bow=Math.max(-t,0),stern=Math.max(t,0);
    return {
      z:(t*2.78-.12)*length,
      x:beam*(1-.94*bow**(cargo?3.4:dart?1.56:2.1)-(market?.73:cargo?.09:.16)*stern**3),
      y:height+((dart?.32:.46)+bowLift*.012)*bow**3+(market?.39:.095)*stern**3
    };
  };
  const stations=[-1,-.95,-.85,-.72,-.56,-.35,-.13,.13,.36,.59,.8,.92,1];
  if(!market)for(let i=stations.length-1;i>0;i--)stations.splice(i,0,(stations[i-1]+stations[i])*.5);
  const sections=stations.map(ring);
  const strips=market?
    [[0,.5,0x362422],[.41,.83,0x613b28],[.72,.95,primary],[.86,.99,accent],[.94,1,wood],[1,1.01,bamboo],[1,.94,0x714121]]:
    [[0,.55,ink],[.38,.79,shade],[.48,.86,primary],[.58,.90,cream],[.62,.92,shade],[.69,.97,primary],
     [.86,1,accent],[.89,1.01,primary],[.94,1.01,ink],[1,1.016,cream],[1,.92,wood],[.68,.79,0x553124]];
  const rail=trim===1?0xfec651:trim===2?0x243041:accent;
  const finish=trim===1?7:trim===2?6:2;
  if(!market&&trim){
    strips[3][2]=trim===1?0xffdc8b:0x101828;
    strips[6][2]=rail;
    strips[7][2]=trim===1?0x784520:0x192932;
    strips[9][2]=rail;
  }
  const point=(s,j,side)=>[s.x*side*strips[j][1],-.21+(s.y+.21)*strips[j][0],s.z];
  const {box,tube,panel}=b;
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],z=sections[i];
    for(const side of sides){
      b.layer(market?1:2);
      for(let j=0;j<strips.length-1;j++){
        if(!market)b.layer(j===3||j===6||j===7||j===9?finish:2);
        panel(strips[j][2],point(a,j,side),point(a,j+1,side),point(z,j+1,side),point(z,j,side));
      }
      if(!market){
        b.layer(finish);tube(rail,[a.x*side*.96,a.y+.012,a.z],[z.x*side*.96,z.y+.012,z.z],.018,.018,5);
        if(i>=8&&i%2===0&&i<sections.length-1)tube(wood,[z.x*side*.61,.18,z.z],[z.x*side*.89,z.y-.04,z.z],.025,.025,4);
      }
    }
    b.layer(1);
    const f=.68;
    panel(i%2?wood:0x854825,[-a.x*f,.19,a.z],[a.x*f,.19,a.z],[z.x*f,.19,z.z],[-z.x*f,.19,z.z]);
    if(i<=8||market){
      const ax=a.x*.89,bx=z.x*.89,ay=a.y-.052,by=z.y-.052;
      panel(i%2?0xcc8850:0xe59d5a,[-ax,ay,a.z],[ax,ay,a.z],[bx,by,z.z],[-bx,by,z.z]);
      if(!market)for(const side of sides){
        // Pinstripes contour the foredeck all the way up to the bow.
        const band=(c,l,r)=>panel(c,[side*ax*l,ay+.006,a.z],[side*ax*r,ay+.006,a.z],
          [side*bx*r,by+.006,z.z],[side*bx*l,by+.006,z.z]);
        b.layer(2);
        band(primary,0,.48);
        if(i>=3)band(shade,.665,.708);
        b.layer(finish);
        band(trim?rail:cream,.54,trim?.86:.62);
        if(trim===1&&i>3)band(rail,.38,.42);
        if(trim===2)band(chrome,.49,.53);
      }
    }
  }
  b.layer(market?1:2);
  const first=sections[0],last=sections.at(-1);
  for(const s of [first,last])for(let j=0;j<strips.length-1;j++){
    // The top rail doubles back at the same height, so it has no end cap.
    if(strips[j][0]===strips[j+1][0]||(j===strips.length-2&&!market))continue;
    panel(strips[j][2],point(s,j,-1),point(s,j,1),point(s,j+1,1),point(s,j+1,-1));
  }
  if(!market){
    b.layer(1);
    if(trim===2)b.layer(6);
    for(let i=-2;i<=2;i++)box(trim===2?(i%2?0x27323b:0x415261):(i%2?0xd78c50:0xe89f62),i*.247*beam,.21,.61,.235*beam,.036,3.22);
    for(let i=0;i<3;i++){
      const z=-.96+i*1.03,w=ring(z/2.78).x;
      box(wood,0,height-.14,z,1.62*w,.12,.28);
      b.layer(trim?finish:1);
      box(trim===2?rail:bamboo,0,height-.066,z,1.66*w,.033,.29);
      if(trim)box(trim===1?rail:chrome,0,height-.073,z+.149,1.65*w,.046,.018);
      b.layer(1);
      for(const side of sides)for(const e of [-1,1]){
        tube(steel,[side*w*.71,height-.054,z+e*.086],[side*w*.71,height-.043,z+e*.086],.014,.014,6);
      }
    }
    box(ink,0,last.y-.13,last.z+.026,last.x*1.74,.16,.054);
    for(const side of sides)for(let k=0;k<3;k++){
      box(k===0?cream:accent,side*last.x*(.72-k*.16),last.y-.13,last.z+.057,.058,.11,.015,0,0,side*-.5);
    }
    // Tow-eye, twisted lines and contrasting bands on the prow.
    b.layer(4);b.rim(chrome,0,first.y-.12,first.z-.016,.057);
    const cleat=ring(-.64),spacing=dart?.144:.208,deck=cleat.y-.048;
    for(const side of sides){
      tube(steel,[spacing*side,deck-.018,cleat.z],[spacing*side,deck+.086,cleat.z],.018);
      tube(chrome,[spacing*side,deck+.069,cleat.z+.082],[spacing*side,deck+.098,cleat.z-.082],.018);
    }
    b.layer(1);
    const tilt=pi/2+(dart?.142:.202);
    for(let j=0;j<3;j++)b.rim(j===2?0xdabd89:bamboo,spacing,deck+.026+j*.018,cleat.z,.083+j*.015,tilt,0);
    // Painted bow binding.
    tube(primary,[0,first.y-.24,first.z],[0,first.y+.14,first.z-.14],.08,.049,6);
    box(accent,0,first.y+.06,first.z-.105,.15,.074,.13,.24);
    panel(0xff532c,[-.06,first.y+.09,first.z-.09],[-.15,first.y-.03,first.z+.27],[-.08,first.y-.04,first.z+.24],[.03,first.y+.05,first.z-.1]);
  }
}

// The pilot is seated forward of the drive pivot. One hand holds the
// extended tiller, the other rests on the rail on the opposite side.
function pilot(b,hull,paint,driver,lid){
  const {tube,ball,box,loft,layer}=b,[primary,,accent]=paint;
  const y=hull==='barge'?.69:hull==='dart'?.49:.57;
  // Minh, Lan, Hải. Team colours stay recognisable with any paint.
  const [shirt,skin,vest,stripe,shoulderWidth]=[
    [0x133452,0xb97751,0xff7619,0xffdc6e,.202],
    [0xe8ede4,0xd3976c,0x00887a,0xb4ffcf,.187],
    [0x25202c,0x905436,0xc72b37,0xffb335,.22]
  ][driver]||[0x133452,0xb97751,0xff7619,0xffdc6e,.202];
  const fit=shoulderWidth/.202;
  const rail=hull==='barge'?.789:hull==='dart'?.656:.721;
  const limb=(c,rows,n=9)=>b.fabric(c,rows.map(([x,h,z,...size])=>[x,y+h,z,...size]),n);
  const between=(a,d,t)=>a.map((x,i)=>x+(d[i]-x)*t);
  const base=(x,h,z)=>[x,y+h,z];
  const arm=(c,a,z,w,h)=>tube(c,base(...a),base(...z),w,h,10);
  layer(3);
  box(rubber,0,y-.093,1.04,.469,.069,.31);
  ball(ink,0,y,1.04,.21,.115,.18);
  for(const side of sides){
    const hip=side*.109,knee=side*.215,ankle=side*.205;
    limb(ink,[[hip,.005,1.05,.094],[hip,.014,.954,.112],[knee*.88,.044,.743,.089],
      [knee,.049,.672,.092],[knee,.045,.659,.087],[knee,.041,.641,.091],[knee,.021,.594,.078],[knee,-.039,.561,.072],
      [ankle,.325-y,.491,.054],[ankle,.267-y,.471,.051]]);
    limb(rubber,[[ankle,.344-y,.504,.065],[ankle,.291-y,.471,.068],
      [ankle,.272-y,.392,.079,.059],[ankle,.271-y,.304,.068,.045],[ankle,.263-y,.27,.024,.018]]);
    b.smallDetail(()=>{
      // Raised knee reinforcement with contrasting edge piping.
      b.cut(0x343f48,8,5,(u,v)=>base(knee+.069*u,.079-.076*v+.024*sin(v*pi)-.028*u*u,.728-.2*v+.03*u*u));
      b.cut(0x778485,8,1,(u,v)=>base(knee+.066*u,.079-.064*v+.003-.029*u*u,.723-.199*v+.024*u*u));
    });
    box(steel,ankle,.233,.396,.131,.026,.235);
    box(stripe,ankle,.329,.409,.114,.013,.026,.19);
  }
  layer(3,1);
  loft(shirt,0,y,1.04,[[.01,.16,.12],[.2,.192,.134,-.053],[.44,.214,.139,-.122],[.493,.232,.126,-.135],[.54,.145,.091,-.14],[.55,.071,.088,-.141]]);
  // Sewn buoyancy cells narrow at the waist and taper beneath the arms.
  // The lower webbing compresses both sides against the pilot's ribs.
  b.append(pilotVest,vest,[0,y,1.04],[.6+.4*fit,1,1],new T.Quaternion());
  for(const h of [.165,.267]){
    loft(rubber,0,y,1.04,[[h,.215,.17,-h*.261],[h+.035,.215,.17,-(h+.035)*.261]]);
    box(steel,.077,y+h+.019,1.205-h*.261,.05,.045,.012,-.24);
    box(ink,0,y+h+.017,.863-h*.261,.084,.043,.025,-.25);
    box(steel,0,y+h+.017,.851-h*.261,.041,.031,.014,-.25);
    box(rubber,0,y+h+.017,.842-h*.261,.019,.015,.008,-.25);
  }
  loft(ink,0,y,.897,[[.519,.142,.128],[.545,.155,.136],[.558,.147,.131],[.571,.115,.11],[.576,.097,.092]],20);
  for(const side of sides){
    const x=side*.117;
    box(cream,x,y+.408,1.077,.088,.043,.016,-.28,side*.48);
    box(ink,x,y+.359,1.095,.087,.016,.014,-.28,side*.47);
    arm(vest,[side*.16,.493,.94],[side*.074,.532,.971],.052,.044);
    const fabricPoint=(u,v,d=0)=>{
      const w=.015+(.149+.018*sin(v*pi))*u;
      const z=.795-.049*sin(v*pi*.87)+.006*v+.068*u*u;
      return base(side*w*fit,.312+.209*v+.015*sin(v*pi)*u-.012*u*u,z-.022*sin(pi*u)*sin(v*pi)+d);
    };
    b.cut(vest,8,5,(u,v)=>fabricPoint((1+u)*.5,v));
    b.cut(ink,2,5,(u,v)=>fabricPoint(.03+.045*u,v,-.005));
    b.cut(ink,2,5,(u,v)=>fabricPoint(.793+.103*u-.149*v,v,-.005));
    b.cut(cream,5,2,(u,v)=>fabricPoint(.53+.29*u,.622+.134*v-.04*u,-.012));
    b.smallDetail(()=>{
      b.cut(stripe,5,1,(u,v)=>fabricPoint(.53+.29*u,.558+.031*v-.04*u,-.012));
      b.cut(stripe,2,6,(u,v)=>fabricPoint(.081+.012*u,v,-.009));
      b.cut(0x1f343c,5,2,(u,v)=>fabricPoint(.39+.25*u,.24+.2*v,-.01));
      // Contrasting team marks, one, two or three strokes.
      for(let j=0;j<=driver;j++)
        b.cut(stripe,1,1,(u,v)=>fabricPoint(.18+.112*j+.032*u+.067*v,.27+.135*v,-.014));
    });
    // Raglan shoulder, bicep, compressed elbow and tapered cuff. The
    // shoulder follows the torso and the two hands stay on separate grips.
    layer(3,side<0?3:4);
    const shoulder=[side*shoulderWidth,.471,.917];
    const elbow=side<0?[-.413,.212,.933]:[.336,.214,1.079];
    const hand=side<0?[-rail,.009,.839]:[.37,.83-y,1.392];
    const upper=t=>between(shoulder,elbow,t),lower=t=>between(elbow,hand,t);
    limb(shirt,[[side*.136,.498,.929,.04],[side*.171,.482,.923,.087],[...shoulder,.096,.099],[...upper(.101),.097],[...upper(.23),.089],
      [...upper(.47),.078],[...upper(.67),.078],[...upper(.765),.067],[...upper(.831),.074],[...upper(.898),.065],[...elbow,.072],
      [...lower(.11),.064],[...lower(.23),.074],[...lower(.37),.066],[...lower(.48),.063],[...lower(.54),.066],[...lower(.63),.053],[...lower(.8),.044]]);
    limb(vest,[[...upper(.29),.091],[...upper(.442),.083]]);
    limb(stripe,[[...upper(.445),.084],[...upper(.493),.082]]);
    limb(ink,[[...lower(.64),.061],[...lower(.81),.052],[...lower(.93),.05]]);
    limb(stripe,[[...lower(.676),.062],[...lower(.723),.059]]);
    b.smallDetail(()=>{
      limb(stripe,[[...upper(.24),.093],[...upper(.259),.092]]);
      limb(ink,[[...lower(.457),.067],[...lower(.476),.068]]);
    });
    layer(3);
    const [gx,gy,gz]=base(...hand);
    ball(ink,gx,gy+.012,gz,.062,.052,.071);
    arm(ink,[hand[0]-side*.04,hand[1]+.016,gz-.02],[hand[0]-side*.044,hand[1]-.029,gz+.017],.025,.019);
    b.smallDetail(()=>{for(let j=-1.5;j<=1.5;j++){
      const z=gz+j*.029;
      b.fabric(rubber,[[gx+side*.038,gy+.033,z,.016],[gx+side*.059,gy+.014,z,.016],
        [gx+side*.055,gy-.024,z,.014],[gx+side*.031,gy-.046,z,.01]],6);
      box(stripe,gx+side*.031,gy+.055,z,.027,.009,.019,0,0,-side*.45);
    }});

    layer(3,1);
  }
  layer(0,1);arm(skin,[0,.522,.912],[0,.66,.86],.079,.064);
  const helmet=(c,rows)=>loft(c,0,y,.836,rows,20);
  const jet=lid===2,rally=lid===1,shell=jet?cream:rally?shirt:primary;
  if(driver===1){
    // Hair clears the collar and follows the head rather than the torso.
    layer(3,2);
    limb(0x271b19,[[0,.638,.938,.043],[0,.596,1.011,.039],[0,.522,1.062,.05],
      [.013,.456,1.086,.038],[.023,.404,1.127,.014]]);
  }
  if(jet){
    // Open-face shell, with two separate eye cups. Chin, nose and mouth
    // follow the head joint, rather than floating over the helmet glass.
    const lan=driver===1,hai=driver===2,span=lan?.93:hai?1.055:1;
    const lip=lan?0x9d4944:hai?0x66332c:0x844736;
    layer(8,2);
    b.append(pilotHead,skin,[0,y,.836],[span,1,1],new T.Quaternion());
    const smile=lan?.006:hai?.001:.003,hair=0x241b1a;
    b.cut(lip,10,3,(u,v)=>base(u*.029,.600+smile*u*u+(.013-.008*u*u)*(v-.53),.714+.011*u*u-.003*sin(v*pi)));
    b.cut(0x4d2823,10,1,(u,v)=>base(u*.03,.599+smile*u*u+v*.002,.710+.011*u*u));
    // Padded ear covers, webbing, nape and goggle strap.
    layer(3,2);
    for(const side of sides){
      arm(ink,[side*.099,.681,.826],[side*.051,.565,.768],.011,.009);
      arm(ink,[side*.099,.715,.87],[side*.095,.619,.856],.034,.028);
      arm(hair,[side*.095,.693,.807],[side*.089,.641,.815],.018,.009);
    }
    {
      for(const side of sides){
        const x=side*.041*span;
        layer(8,2);
        ball(skin,side*.015,y+.627,.706,.01,.0075,.009,true);
        ball(0x593027,side*.012,y+.622,.702,.005,.002,.003,true);
        layer(0,2);
        // A curved eye opening, slightly hooded with an upper lash line.
        const eye=(u,v)=>base(x+.020*u,.677+side*u*.003+v*(1-u*u),
          .718+(.022*side*u+.006*u*u)*span);
        b.cut(0xd6c8b4,10,3,(u,v)=>eye(u,.015*(v-.43)));
        ball(0x321e17,x,y+.678,.714,.0077,.0072,.0045,true);
        ball(0xefd9b3,x-.002,y+.68,.709,.0018,.0017,.001,true);
        b.cut(0x291b1b,10,1,(u,v)=>{
          const a=eye(u,.006+v*.004);a[2]-=.003;return a;
        });
        b.cut(hair,8,1,(u,v)=>base(x+.029*u,.697+.004*side*u-.006*u*u+v*(lan?.006:.009),
          .717+.020*side*u+.009*u*u));
        // Slim rounded goggles leave the gaze visible in the portrait.
        const frame=(u,v)=>base(x+.033*u,.677+.003*side*u+v*(.023-.008*u*u),
          .692+.019*side*u+.012*u*u);
        for(const edge of sides)b.cut(ink,8,1,(u,v)=>frame(u,edge*(.91+v*.22)));
        for(const end of sides)b.cut(ink,1,1,(u,v)=>frame(end*(1+.061*u),v*2-1));
        arm(ink,[side*.072,.687,.721],[side*.12,.69,.842],.005,.008);
        // Thin transparent highlights catch light on the upper lens rim.
        b.cut(0x8eaaac,6,1,(u,v)=>frame(.64*u,.795+.064*v));
        if(hai){
          b.cut(0x47271f,7,2,(u,v)=>base(side*(.014+u*.013),.607+.006*v-.002*u,.714+.008*u));
          b.cut(0x412a20,8,2,(u,v)=>base(side*(.036+.023*u),.571+.011*v+.013*u,.729+.028*u));
        }
      }
      arm(ink,[-.014,.69,.688],[.014,.69,.688],.003,.003);
    }
  }else{
    layer(3,2);
    helmet(ink,[[.568,.082,.084,.012],[.59,.118,.134],[.637,.129,.145],[.705,.134,.163],[.763,.133,.149],[.784,.12,.139]]);
    layer(2,2);
    helmet(shell,[[.583,.094,.118,-.028],[.594,.116,.149,-.027],[.638,.132,.159,-.016],[.646,.129,.154,-.016]]);
    for(let i=-1;i<=1;i++)box(ink,i*.022,y+.617,.662,.011,.026,.019,-.11,0,-i*.16);
  }
  layer(2,2);
  helmet(shell,[[.719,.133,.159],[.76,.137,.163],[.805,.126,.151],[.842,.093,.109],[.865,.051,.072],[.872,.002,.003]]);
  helmet(jet?vest:accent,[[.727,.138,.167],[.74,.139,.167]]);
  if(rally){
    // Canted peak, with flexible side mounts.
    b.panel(primary,[-.122,y+.744,.76],[.122,y+.744,.76],[.095,y+.773,.578],[-.095,y+.773,.578]);
    for(const side of sides)b.panel(primary,[side*.122,y+.744,.76],[side*.132,y+.686,.811],[side*.095,y+.773,.578]);
    arm(accent,[-.095,.773,.578],[.095,.773,.578],.007,.007);
  }
  // Continuous normals across the curved face shield and rear shell.
  layer(2,2);
  b.cut(shell,18,3,(u,v)=>{
    const a=pi*(u+1)/2;
    return base(.137*cos(a),.73-(1-v)*(jet?.09:.093),.836+.164*sin(a));
  });
  const lens=(u,v)=>{
    const a=u*pi*.5,front=cos(a);
    const edge=jet?.65+.027*front**12:.645-.005*front;
    const r=.162+.009*sin(v*pi);
    return base(.136*sin(a)*(1+.025*sin(v*pi)),edge+v*(.726-edge),.836-r*front);
  };
  if(jet){
    // An overhanging sun strip leaves the eye cups clear.
    layer(5,2);b.cut(0x103446,22,1,(u,v)=>lens(u,.92+.08*v));
  }else{
    layer(5,2);b.cut(0x103446,24,4,lens);
    layer(3,2);b.cut(ink,24,1,(u,v)=>lens(u,-.05+.06*v));
  }
  layer(4,2);
  for(const side of sides){
    arm(chrome,[side*.126,.692,.86],[side*.143,.692,.86],.036,.036);
    arm(ink,[side*.143,.692,.86],[side*.15,.692,.86],.019,.019);
  }
  layer(2,2);
  for(let j=0;j<12;j++){
    const t=j*.19-.57;
    const f=a=>[.023,y+.751+.125*cos(a),.836+.169*sin(a)];
    const a=f(t),c=f(t+.19);
    b.panel(jet?primary:stripe,[-a[0],a[1],a[2]],a,c,[-c[0],c[1],c[2]]);
  }
  layer(0);return y;
}

function motor(b,engine,paint){
  const {box,tube}=b,[primary,,accent]=paint;
  b.layer(4);
  box(ink,0,.61,2,.86,.14,.85);
  for(const side of sides){
    box(steel,side*.31,.51,2,.077,.49,.74,-.08);
    tube(chrome,[side*.46,.7,2.69],[side*.32,.89,2.1],.038);
    box(chrome,side*.28,.89,2,.135,.42,.65);
  }
  box(0x27343a,0,.91,2,.58,.49,.72);
  b.layer(2);
  b.loft(primary,0,1.064,1.99,[[.008,.29,.36],[.085,.343,.419],[.138,.322,.403],[.17,.266,.338],[.176,.04,.05]],20);
  box(cream,0,1.247,1.99,.164,.012,.7);
  box(accent,.12,1.247,1.99,.05,.014,.7);
  b.layer(4);
  tube(ink,[0,1.237,2.21],[0,1.275,2.21],.092,.09,12);
  tube(chrome,[0,1.27,2.21],[0,1.286,2.21],.08,.074,12);
  for(const side of sides){
    box(ink,side*.352,.913,1.993,.029,.312,.623);
    for(let i=0;i<5;i++)box(i%2?chrome:steel,side*.373,.784+i*.063,1.993,.024,.029,.559);
    for(let j=0;j<4;j++)tube(chrome,[side*.217,.739+j*.113,2.38],[side*.217,.739+j*.113,2.414],.016,.016,6);
  }
  for(let j=0;j<4;j++)box(steel,0,.82+j*.068,2.37,.51,.024,.036);
  tube(ink,[0,.854,2.37],[0,.854,2.435],.143,.141,14);
  tube(chrome,[0,.854,2.43],[0,.854,2.45],.073,.074,12);
  tube(steel,[0,.854,2.45],[0,.854,2.46],.039);
  tube(steel,[.315,.87,1.86],[.37,.83,1.25],.031);
  tube(rubber,[.37,.83,1.51],[.37,.83,1.25],.04);
  for(const side of engine>=1?sides:[-1]){
    for(let i=0;i<3;i++)tube(copper,[side*.318,.934,1.84+i*.17],[side*.456,1.045,1.86+i*.17],.047);
    const h=engine===2?1.25:1.101;
    tube(steel,[side*.472,1.05,1.818],[side*.472,h,2.42],.078,.081);
    tube(chrome,[side*.472,h,2.4],[side*.472,h+.012,2.52],.089,.089,12);
    tube(rubber,[side*.472,h+.012,2.52],[side*.472,h+.013,2.53],.066,.066,12);
  }
  if(engine===2)for(let i=-1;i<=1;i++){
    tube(ink,[i*.16,1.23,1.85],[i*.16,1.334,1.85],.051,.071);
    tube(chrome,[i*.16,1.322,1.85],[i*.16,1.35,1.85],.077);
    tube(rubber,[i*.16,1.349,1.85],[i*.16,1.352,1.85],.058);
  }
  const tail=batch(),point=z=>[0,-.284*z,z];
  tail.tube(steel,point(0),point(2.78),.052,.032,9);
  tail.tube(chrome,point(.14),point(.76),.064,.051);
  for(const d of [.25,.74,1.68,2.3])tail.tube(ink,point(d-.035),point(d+.035),.061);
  tail.tube(copper,point(2.64),point(2.93),.059,.04);
  tail.box(ink,0,-.646,2.57,.4,.034,.36,.26);
  for(const side of sides)tail.box(gold,side*.09,-.79,2.811,.182,.103,.043,side*.7);
  const group=tail.finish('tail');
  group.position.set(0,.723,2.337);
  return group;
}

export function createBoat(spec = {}, localPaint) {
  if (localPaint?.version === 2) {
    const {profile, trim, bow, palette} = localPaint;
    return assembleBoat({...spec, hull:profile, trim, bow}, palette);
  }
  return assembleBoat(spec, localPaint || paints[spec.livery] || paints[0]);
}

// Legacy three-colour previews use the stock Swift.
export function previewPaint(primary, shade, accent) {
  return assembleBoat({}, [primary, shade, accent]);
}

function assembleBoat({hull='swift',engine=0,driver=0,helmet=0,trim=0,bow=0}, paint) {
  const root=new T.Group(),b=batch();
  shell(b,hull,paint,trim,bow);
  const y=pilot(b,hull,paint,driver,helmet);
  const tail=motor(b,engine,paint);
  const chassis=b.finish('racer'),u=chassis.material.userData.turn;
  const mesh=chassis.geometry;
  root.userData.portrait=close=>mesh.setDrawRange(0,close?mesh.index.count:mesh.userData.coarse);
  root.userData.portrait(false);
  chassis.material.userData.pivot.y=y;
  root.add(chassis,tail);
  root.userData.pose=(steer=0,roll=0,slam=0,t=0,speed=0)=>{
    const pace=Math.min(1,speed/24),impact=Math.min(1,Math.max(0,slam));
    const bend=steer*(.15+.135*pace),breath=.0045*sin(t*3.2)*(1-.7*pace);
    u.set(-bend-.42*roll,.62*steer+.117*sin(t*1.25)*(1-pace),
      -.076*pace-.16*impact-.15*Math.abs(bend)+breath*3,-.041*impact+breath);
  };
  return root;
}

export function createTrader(variant=0){
  const root=new T.Group(),b=batch(),{tube,box,panel,ball}=b;
  const paint=paints[variant%paints.length]||paints[1];
  const awning=[0x167b75,0xcd5331,0x305aa1,0x9d2832,0xca8235][variant%5];
  shell(b,'trade',paint);
  for(const side of sides){
    for(const z of [-.63,2.15])tube(wood,[side*.78,.735,z],[side*.78,2.1,z],.045,.035,5);
    tube(bamboo,[side*.78,2.1,-.72],[side*.78,2.1,2.28],.031,.031,5);
    box(wood,side*.78,1,.69,.054,.08,3.04);
    for(let j=0;j<7;j++){
      const z=-.8+j*.461,c=j%2?cream:awning;
      panel(c,[0,2.39,z],[side*1.06,2.08,z],[side*1.06,2.08,z+.461],[0,2.39,z+.461]);
      panel(c,[side*1.06,2.08,z],[side*1.06,1.898,z+.08],[side*1.06,1.898,z+.38],[side*1.06,2.08,z+.461]);
    }
  }
  b.layer(3);
  // Lashed tyre fenders, worn rubbing strakes and hanging lines.
  b.smallDetail(()=>{for(const side of sides){
    for(const z of [-1.39,.31,1.965]){
      b.rim(rubber,side*1.076,.615,z,.217,0,side*pi/2);
      tube(bamboo,[side*1.092,.76,z],[side*.95,.904,z+.093],.017,.014,5);
    }
  }});
  b.layer(1);
  // Baskets on the forward deck and produce displayed on a tall marker pole.
  const produce=[0xf7a524,0x9dbd29,0xdc5937,0xffda55,0x378557];
  for(let i=0;i<6;i++){
    const x=(i%2?1:-1)*(i<2?.283:.39),z=-2.375+Math.floor(i/2)*.726;
    const y=i<2?.945:.82;
    tube(wood,[x,y-.04,z],[x,y+.194,z],.204,.31,9);
    tube(bamboo,[x,y+.174,z],[x,y+.215,z],.324,.324,9);
    b.smallDetail(()=>{for(let j=0;j<5;j++){
      const a=j*1.257;
      ball(produce[(variant+i)%5],x+.182*cos(a),y+.239,z+.182*sin(a),.127,.135,.126,true);
    }});
    ball(produce[(variant+i)%5],x,y+.329,z,.141,.157,.141,true);
  }
  tube(wood,[.55,.57,-1.57],[.55,3.63,-1.57],.049,.025,6);
  tube(bamboo,[.55,3.54,-1.57],[.025,3.54,-1.57],.019,.017,5);
  tube(wood,[.103,3.54,-1.57],[.103,3.07,-1.57],.009,.009,4);
  for(let i=0;i<3;i++)ball(produce[variant%5],.103,3.38-i*.195,-1.57,.107,.118,.109,true);
  // Seated vendor behind the baskets, with two closed cargo crates aft.
  for(const side of sides){
    box(wood,side*.365,.992,1.543,.658,.42,.76);
    box(bamboo,side*.365,1.23,1.543,.703,.064,.801);
    for(const z of [1.29,1.8])box(copper,side*.365,1.242,z,.71,.055,.057);
    b.smallDetail(()=>{
      b.layer(3);
      tube(ink,[side*.105,.91,.4],[side*.184,.928,.082],.102,.111);
      tube(ink,[side*.184,.928,.082],[side*.086,.852,-.149],.103,.059);
      ball(ink,side*.086,.852,-.147,.067,.067,.11);
    });
    b.layer(1);
  }
  // Seated at the forward edge of the awning, preparing a basket.
  const shirt=[0x265677,0x724e8b,0x407350,0x78423a,0x3e628f][variant%5];
  const skin=0xb8784e,scarf=0x9b3639;
  const loose=[[0,.178,.126],[.093,.204,.154],[.246,.16,.126,-.035],[.433,.195,.13,-.075],
               [.477,.182,.122,-.085],[.515,.104,.09,-.099],[.532,.063,.071,-.105]];
  b.layer(3,1);
  b.loft(shirt,0,.868,.421,loose,12);
  b.loft(scarf,0,1.341,.326,[[0,.141,.112],[.045,.123,.112],[.075,.079,.088]],10);
  b.smallDetail(()=>{for(const side of sides){
    const shoulder=[side*.167,1.303,.343],elbow=[side*.275,1.117,.1];
    b.layer(3,1);
    ball(shirt,...shoulder,.083,.081,.09);
    tube(shirt,shoulder,elbow,.082,.056);
    ball(shirt,...elbow,.061,.063,.053);
    b.layer(0,1);
    const hand=[side*.148,1.023,-.093];
    tube(skin,elbow,hand,.054,.033);
    ball(skin,...hand,.048,.038,.056);
  }});
  b.layer(0,2);
  tube(skin,[0,1.369,.302],[0,1.473,.295],.07,.062,9);
  b.loft(skin,0,1.414,.297,[[0,.046,.084,-.048],[.054,.092,.118,-.027],[.127,.118,.132,-.019],[.204,.117,.124],[.257,.077,.107]],12);
  b.smallDetail(()=>{
    ball(0x281f22,0,1.565,.35,.122,.139,.106);
    ball(0x281f22,0,1.553,.477,.072,.078,.079);
    ball(skin,0,1.529,.147,.023,.03,.021,true);
    for(const side of sides){
      ball(ink,side*.052,1.557,.151,.017,.005,.007,true);
      ball(skin,side*.11,1.524,.3,.024,.035,.019,true);
      tube(scarf,[side*.243,1.631,.306],[side*.069,1.403,.244],.012,.013,4);
    }
  });
  b.layer(1,2);
  tube(bamboo,[0,1.633,.308],[0,1.889,.308],.351,.012,18);
  tube(wood,[0,1.626,.308],[0,1.642,.308],.352,.349,18);
  const vendor=b.finish('sampan');
  vendor.material.userData.pivot.set(0,.868,.421);
  root.add(vendor);
  // Distant boats use another draw range over the same GPU vertex/index
  // buffers. Fenders, facial features and individual fruit disappear first.
  const near=vendor.geometry,far=new T.BufferGeometry();
  for(const [name,attribute] of Object.entries(near.attributes))far.setAttribute(name,attribute);
  far.setIndex(near.index);far.boundingSphere=near.boundingSphere;
  far.setDrawRange(0,near.userData.coarse);
  root.userData.detail=(ship,close)=>{ship.children[0].geometry=close?near:far};
  // Repeated boats share a template material. A single gesture update serves
  // all clones of each variant while the hulls follow separate trajectories.
  root.userData.pose=(t=0)=>vendor.material.userData.turn.set(.046*sin(.83*t),.46*sin(1.1*t),-.062+.074*cos(.89*t),.007*sin(2.4*t));
  return root;
}
