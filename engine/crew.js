import {createBoat} from './boats.js';

// A partner is a non-contact visual companion. Race state, save data and
// rewards are never shared. One outstanding pose per pilot, even on slow links.
const url='/mekongdrift/crew';
async function send(body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
 try{
   const response=await fetch(url,{method:'POST',credentials:'omit',signal:controller.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   return await response.json();
 }finally{clearTimeout(timer)}
}
function release(seat){
 fetch(url,{method:'POST',keepalive:true,credentials:'omit',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...seat,op:'leave'})}).catch(()=>{});
}
export function crewLink({scene,t,notify,onAnchor}){
 const lang=document.documentElement.lang;
 const text=(en,vi,km,lo,th)=>({km,lo,th}[lang]||t(en,vi));
 const title=text('Crew','Đồng đội','ក្រុម','ທີມ','ทีม');
 const transfer=text('Crossing · wait for crew','Chuyển vùng · chờ đội','ឆ្លងតំបន់ · រង់ចាំក្រុម','ຂ້າມເຂດ · ລໍຖ້າທີມ','ข้ามเขต · รอทีม');
 const wait=text('Waiting for partner','Chờ đồng đội','រង់ចាំដៃគូ','ລໍຖ້າຄູ່ຮ່ວມທີມ','รอเพื่อนร่วมทีม');
 const sail=text('Sail 250 m together','Cùng đi 250 m','បើកទូកជាមួយគ្នា 250 ម','ຂັບເຮືອນຳກັນ 250 ມ','แล่นเรือด้วยกัน 250 ม.');
 const pier=text('Use the same pier and direction','Cùng bến, cùng hướng','ចេញពីកំពង់ផែ និងទិសដៅដូចគ្នា','ອອກຈາກທ່າດຽວກັນ ແລະ ໄປທາງດຽວກັນ','ออกจากท่าเดียวกันและไปทางเดียวกัน');
 const unavailable=text('Crew unavailable','Không thể vào đội','មិនអាចចូលក្រុមបាន','ເຂົ້າທີມບໍ່ໄດ້','เข้าทีมไม่ได้');
 const done=text('Complete','Hoàn thành','រួចរាល់','ສຳເລັດ','สำเร็จ');
 const regroup=text('Regroup','Đi gần nhau','មកជិតគ្នា','ເຂົ້າໃກ້ກັນ','กลับมารวมกลุ่ม');
 const together=text('Together','Đồng hành','ជាមួយគ្នា','ໄປນຳກັນ','ไปด้วยกัน');
 const codeLabel=text('Crew code','Mã đội','លេខកូដក្រុម','ລະຫັດທີມ','รหัสทีม');
 const ended=text('Crew ended','Đã rời đội','ក្រុមបានបញ្ចប់','ຈົບການຮ່ວມທີມ','ทีมสิ้นสุดแล้ว');
 const dialog=document.createElement('dialog'),badge=document.createElement('button');
 dialog.id='crewDialog';badge.id='crewBadge';badge.hidden=true;
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML=`<small></small><strong></strong><div id="crewSetup"><button id="crewHost" class="gold"></button>
   <div><input id="crewInput" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false"><button id="crewJoin"></button></div></div>
   <div id="crewCode"></div><div id="crewStatus" role="status"></div>
   <div><button id="crewLeave"></button><button id="crewClose"></button></div>`;
 const style=document.createElement('style');
 style.textContent=`
 #crewDialog{width:min(350px,92vw);border:1px solid #80d6c27a;border-radius:23px;background:#062c31;color:#fff4d1;padding:20px;overflow:auto;touch-action:pan-y}
 #crewDialog::backdrop{background:#011e24ba}
 #crewDialog strong{display:block;font-size:21px;margin:6px 0 16px}
 #crewDialog>div:last-child,#crewSetup div{display:flex;gap:8px}
 #crewDialog button,#crewInput{min-width:0;flex:1;min-height:46px;font-size:15px;white-space:normal;padding:6px}
 #crewInput{border:1px solid #bde7d055;border-radius:14px;background:#011b21;color:#fff;text-align:center;font-size:16px;text-transform:uppercase}
 #crewHost{width:100%;margin-bottom:10px}
 #crewCode{font-size:29px;letter-spacing:.14em;color:#ffd177;user-select:text;-webkit-user-select:text}
 #crewStatus{margin:12px 0;color:#a7e9dc;font-size:14px}
 #crewBadge{position:fixed;z-index:3;top:max(19vh,140px);left:50%;transform:translateX(-50%);min-height:38px;border-radius:30px;color:#a7ffed;background:#03242ce6;font-size:13px;max-width:88vw}
 body:not([data-mode=run]) #crewBadge{display:none}
 @media(max-height:550px){#crewBadge{top:101px;font-size:11px}}
 `;
 document.head.append(style);document.body.append(dialog,badge);
 const q=s=>dialog.querySelector(s);
 const input=q('#crewInput');
 input.placeholder=codeLabel;input.setAttribute('aria-label',codeLabel);
 q('small').textContent=title;q('strong').textContent=sail;
 q('#crewHost').textContent=text('Create crew','Lập đội','បង្កើតក្រុម','ສ້າງທີມ','สร้างทีม');
 q('#crewJoin').textContent=text('Join','Tham gia','ចូលរួម','ເຂົ້າຮ່ວມ','เข้าร่วม');
 q('#crewLeave').textContent=text('Leave crew','Rời đội','ចាកចេញពីក្រុម','ອອກຈາກທີມ','ออกจากทีม');
 q('#crewClose').textContent=text('Close','Đóng','បិទ','ປິດ','ปิด');
 let offset,finishTimer,finishing=false,nearFinish=false;
 let course,player,seat,peer,ship,timer,epoch=0,failures=0,received=0,busy=false;
 function display(message){
   q('#crewSetup').hidden=!!seat;q('#crewLeave').hidden=!seat;
   q('#crewCode').textContent=seat?.code||'';
   q('#crewStatus').textContent=message;
   badge.hidden=!seat;
   badge.textContent=message;
   q('#crewJoin').disabled=q('#crewHost').disabled=busy;
 }
 function leave(){
   epoch++;clearTimeout(timer);clearTimeout(finishTimer);finishing=nearFinish=false;
   if(seat)release(seat);
   offset=undefined;seat=peer=course=player=null;busy=false;failures=0;
   if(ship)ship.visible=false;
   dialog.close();badge.hidden=true;
 }
 function schedule(){
   timer=setTimeout(()=>exchange('sync'),document.hidden?1800:failures?800:nearFinish?105:peer?190:600);
 }
 async function exchange(op){
   if(busy||!course||(op==='sync'&&!seat))return;
   const code=input.value.trim().toUpperCase();
   if(op==='join'&&!/^[A-Z2-9]{6}$/.test(code)){display(codeLabel);return}
   const id=epoch;
   busy=true;
   if(!seat)display('…');
   const p=player,c=course;
   const d=(c.sign===1?c.fraction(p.d):1-c.fraction(p.d))*c.map.meters;
   const pose={d,x:p.x-c.center(p.d),yaw:p.yaw,roll:p.roll,v:p.v};
   try{
     const sent=performance.now();
     const res=await send({op,code,...seat,river:c.river.id,sign:c.sign,...pose});
     if(id!==epoch){if(res.token)release({code:res.code,token:res.token});return}
     if(res.status===429&&seat)throw Error();
     if(res.status!==200){
       if(seat){const result=finishing?'★ '+done+' · 250/250 m':ended;leave();notify?.(result)}
       else{busy=false;display(res.error==='pier'?pier:unavailable)}
       return;
     }
     if(res.ended){
       leave();notify?.('★ '+done+' · '+res.goal+'/'+res.goal+' m');
       return;
     }
     if(res.token)seat={code:res.code,token:res.token};
     received=performance.now();
     const sample=res.weatherTime-(sent+received)/2000;
     if(offset===undefined||received-sent<400)offset=sample;
     peer=c===course?res.peer:null;failures=0;busy=false;
     nearFinish=res.near&&res.progress>=res.goal-12&&res.progress<res.goal;
     if(res.progress===res.goal){
       // Both clocks target one server deadline, even with staggered polls.
       if(!finishing){
         finishing=true;
         finishTimer=setTimeout(()=>{
           if(id===epoch)display('★ '+done+' · '+res.goal+'/'+res.goal+' m');
         },Math.max(0,(res.finishIn||0)-(received-sent)/2));
       }
     }else{
       const label=res.near?together:regroup+' ≤45 m';
       display(res.crossing?transfer:peer?label+' · '+res.progress+'/'+res.goal+' m':wait);
     }
     schedule();
   }catch{
     if(id!==epoch)return;
     busy=false;
     if(!seat){display(unavailable);return}
     if(++failures>=5){leave();notify?.(ended);return}
     if(!finishing)display(text('Reconnecting','Đang kết nối lại','កំពុងភ្ជាប់ឡើងវិញ','ກຳລັງເຊື່ອມຕໍ່ໃໝ່','กำลังเชื่อมต่อใหม่'));
     schedule();
   }
 }
 q('#crewHost').onclick=()=>exchange('host');
 q('#crewJoin').onclick=()=>exchange('join');
 q('#crewClose').onclick=()=>dialog.close();
 q('#crewLeave').onclick=leave;
 badge.onclick=()=>{
   onAnchor?.(true);
 };
 dialog.addEventListener('keydown',event=>event.stopPropagation());
 window.addEventListener('pagehide',leave);
 function open(c,p){
   course=c;player=p;
   if(!seat){input.value='';display(pier)}
   dialog.showModal();
 }
 function update(c,p,dt){
   if(!peer||c!==course){if(ship)ship.visible=false;return}
   const age=(performance.now()-received)/1000;
   const start=(c.sign===1?c.fraction(0):1-c.fraction(0))*c.map.meters;
   const d=peer.d-start+Math.min(.32,age)*peer.v;
   if(age>3||Math.abs(d-p.d)>80){if(ship)ship.visible=false;return}
   if(!ship){
     ship=createBoat({livery:1,driver:1,helmet:1});
     ship.visible=false;scene.add(ship);
   }
   // Non-contact partners can occupy the same line. Draw a staggered pair
   // when their hull would obscure the local pilot.
   const x=c.center(d)+peer.x;
   const gap=Math.abs(p.d-d);
   const blend=ship.visible?1-Math.exp(-dt*17):1;
   ship.visible=true;
   const target=Math.abs(x-p.x)<2.7&&gap<6?p.x+(p.x>c.center(p.d)?-3:3):x;
   ship.position.x+=(target-ship.position.x)*blend;
   ship.position.z+=(-d-ship.position.z)*blend;
   ship.position.y=.07+.047*Math.sin(performance.now()*.003);
   ship.rotation.set(.035,peer.yaw,peer.roll,'YXZ');
   ship.userData.pose(0,peer.roll,0,performance.now()/1000,peer.v);
 }
 function advance(next,p){
   if(!seat)return;
   course=next;player=p;peer=null;
   if(ship)ship.visible=false;
   if(!finishing)display(transfer);
 }
 function clock(c){
   if(seat&&course===c&&offset!==undefined)return performance.now()/1000+offset;
 }
 return {open,update,leave,advance,clock};
}
