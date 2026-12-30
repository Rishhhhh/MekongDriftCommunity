import {capacity,deal,market} from './exchange.js';
import {regions} from './delta.js';
import {homes,fishResult,cupResult,card} from './life.js';
import {lifeText as L} from './life-words.js';
import {fishing} from './angling.js';
import {flags} from './expedition.js';
import {trade} from './regatta.js';

export const cruising=c=>c.tour&&!c.slalom&&!c.rapids&&c.river.id!=='draft';
export function burnFuel(c,p,metres){
 if(!cruising(c))return;
 c.fuel=Math.max(0,c.fuel-metres*(p.pace===2?.024:.016));
 if(!c.fuel&&c.reserve){c.reserve=false;c.fuel=40}
 if(!c.fuel)p.pace=0;
}

const palette=['#f24f29','#11bd9c','#ffb108','#477ae1','#c554b2'];
export function mooring({t,save,scene,checkpoint,repaint,resume,openCrew,openMap}){
 const panel=document.createElement('aside');
 panel.id='mooring';panel.hidden=true;
 panel.innerHTML=`<div class="mooringTitle"><div><small></small><strong></strong></div><button id="chartStop">${t('Map','Bản đồ')}</button></div>
 <div id="supplies"></div><nav id="lifeNav"></nav><div id="lifePane" hidden></div><div id="pierActions">
 <button id="castLine">${t('Fish','Câu cá')}</button><button id="sellCatch"></button>
 <button id="pit">${t('Service','Bảo dưỡng')}</button>
 <button id="paintStop">${t('Paint','Sơn')}</button></div>
 <button id="marketOpen" hidden></button>
 <div id="shades" hidden></div>
 <output id="pierNews" aria-live="polite"></output>
 <button id="weigh" class="gold">${t('Raise anchor','Nhổ neo')} →</button>`;
 document.body.append(panel);
 const $=s=>panel.querySelector(s);
 let c,p,boat,rod;
 const catchKey=()=>c.river.country||'vn';
 const place=()=>c.marketStop;
 const caught=()=>save.fish?.[catchKey()]||0;
 function report(message){
   const ok=checkpoint();
   $('#pierNews').textContent=ok?message:t('Save unavailable on this device','Không thể lưu trên thiết bị');
 }
 function refresh(){
   const port=place();
   $('small').textContent=flags[catchKey()]+' '+c.name+'  /  '+t('At anchor','Đã neo');
   $('strong').textContent=port?.name||t('Open water','Giữa dòng');
   $('#supplies').textContent=t('Fuel ','Xăng ')+Math.ceil(c.fuel)+'%   ·   '+t('Hull ','Thân ')+p.hp+'%   ·   '+caught()+t(' fish',' cá');
   $('#sellCatch').textContent=caught()?t('Sell fish','Bán cá'):t('Trade','Bán hàng');
   $('#sellCatch').disabled=!port||(!caught()&&save.trades?.includes(c.river.id+'/'+port.name));
   $('#pit').disabled=$('#paintStop').disabled=!port;
   [...$('#shades').children].forEach((el,i)=>el.setAttribute('aria-pressed',save.build.livery===i));
 }
 $('#chartStop').onclick=openMap;
 $('#weigh').onclick=()=>{if(c.meal){p.boost=2.5;c.meal=false}resume()};
 $('#pit').onclick=()=>{
   if(!place())return;
   c.fuel=100;p.hp=100;p.pace=save.pace??1;
   report(t('Tank full · Hull repaired · Oil checked','Đầy bình · Đã sửa thuyền và kiểm tra dầu'));
   refresh();
 };
 $('#sellCatch').onclick=()=>{
   if(!place())return;
   let earned=0;
   if(caught()){
     earned=caught()*8;save.fish[catchKey()]=0;save.credits+=earned;
   }else if(trade(save,c,place()))earned=10;
   report('+'+earned+t(' credits · ',' xu · ')+save.credits+t(' total',' xu'));
   refresh();
 };
 $('#paintStop').onclick=()=>$('#shades').hidden=!$('#shades').hidden;
 palette.forEach((color,i)=>{
   const b=document.createElement('button');
   b.style.setProperty('--swatch',color);
   b.setAttribute('aria-label',t(['Coral','Jade','Saffron','Cobalt','Orchid'],['San hô','Ngọc','Vàng','Xanh lam','Tím'])[i]);
   b.onclick=()=>{
     if(!place())return;
     save.build.livery=p.build.livery=i;
     boat=repaint();
     report(t('Paint saved','Đã lưu màu sơn'));refresh();
   };
   $('#shades').append(b);
 });
 let cup,rare;
 function pane(tab){
   c.inside=tab==='cabin';
   panel.classList.toggle('inside',c.inside);
   $('#marketOpen').hidden=tab!=='pier'||!place();
   $('#marketOpen').textContent=L('market')+'  ·  '+L('freight')+' '+(save.hold?.length||0)+'/'+capacity+'   →';
   c.house=tab==='home'||tab==='village';c.houseX=p.x;
   $('#shades').hidden=true;
   $('#pierActions').hidden=tab!=='pier';
   const content=$('#lifePane');
   content.hidden=tab==='pier';content.replaceChildren();
   for(const b of $('#lifeNav').children)b.setAttribute('aria-pressed',b.dataset.tab===tab);
   const row=()=>content.appendChild(document.createElement('div'));
   function button(parent,id,label,action){
     const b=document.createElement('button');
     b.id=id;b.textContent=label;b.onclick=action;parent.append(b);return b;
   }
   const goods=region=>t(...regions[region].goods);
   if(tab==='market'){
     const {lots,region,cost,total}=market(save,c);
     const head=row();head.className='manifest';
     head.textContent=flags[region]+' '+goods(region)+'  ·  '+save.credits+' 🪙';
     const list=row();
     list.textContent=lots.length?lots.map(a=>flags[a.origin]+' '+goods(a.origin)+' '+a.value).join('   /   '):L('empty');
     const actions=row();
     function exchange(buy){
       // A crew's tide keeps moving while moored. Requote before accepting a new price.
       if(!buy&&total!==market(save,c).total){pane('market');return}
       if(!deal(save,c,buy))return;
       pane('market');
       report((buy?'−'+cost:'+'+total)+' 🪙 · '+L('freight')+' '+save.hold.length+'/'+capacity);
     }
     button(actions,'buyLot',L('buy')+' · '+cost,()=>exchange(true)).disabled=lots.length>=capacity||save.credits<cost;
     button(actions,'sellLots',L('sell')+' · '+total,()=>exchange(false)).disabled=!lots.length;
     $('#pierNews').textContent=lots.length===capacity?L('full'):save.credits<cost&&!lots.length?L('earn'):L('hint');
   }
   if(tab==='cabin'){
     const controls=row();
     button(controls,'outside',L('deck'),()=>pane('home'));
     button(controls,'lookAround',L('view'),()=>{c.angle=((c.angle||0)+1)%3});
     button(controls,'cargoMarket',L('market'),()=>pane('market'));
     $('#pierNews').textContent=save.hold?.length?save.hold.map(a=>flags[a.origin]+' '+goods(a.origin)).join(' · '):L('empty');
   }
   if(tab==='home'){
     const roofs=row();
     roofs.textContent=L('roof');
     homes.forEach((color,i)=>{
       const b=button(roofs,'roof'+i,'',()=>{
         save.houseRoof=i;c.houseColor=color;
         pane('home');report(L('roof')+' ✓');
       });
       b.style.background='#'+color.toString(16).padStart(6,'0');
       b.setAttribute('aria-label',L('roof')+' '+(i+1));
       b.setAttribute('aria-pressed',color===c.houseColor);
     });
     const kitchen=row();
     button(kitchen,'eat',L('cook'),()=>{
       c.meal=true;p.hp=Math.min(100,p.hp+25);refresh();pane('home');report(L('meal'));
     }).disabled=!!c.meal;
     button(kitchen,'pack',L('pack'),()=>{
       c.reserve=true;pane('home');report(L('packed'));
     }).disabled=!!c.reserve;
     const door=row();
     button(door,'inside',L('cabin')+' →',()=>pane('cabin')).className='gold';
     button(door,'designer',L('village'),()=>pane('village'));
     $('#pierNews').textContent=c.reserve?L('packed'):c.meal?L('meal'):L('kitchen');
   }
   if(tab==='village'){
     const styles=row();
     ['orchard','lantern','club'].forEach((key,i)=>{
       const b=button(styles,'style'+i,L(key),()=>{
         save.villages??={};save.villages[c.river.id]=c.village=i;
         pane('village');report(L(key)+' ✓');
       });
       b.setAttribute('aria-pressed',c.village===i);
     });
     const share=row(),job=document.createElement('select');
     job.setAttribute('aria-label',L('village'));share.append(job);
     for(const k of ['rescue','freight','lights'])job.add(new Option(L(k),k));
     button(share,'copyVillage',L('copy'),async()=>{
       const port=c.river.stops.findIndex(s=>s.name===place().name);
       const link=location.origin+location.pathname+'#village='+card(c.river.id,port,c.village,job.value);
       try{await navigator.clipboard.writeText(link);$('#pierNews').textContent=L('copied')}
       catch{const input=document.createElement('input');input.readOnly=true;input.value=link;row().append(input);input.select()}
     });
     $('#pierNews').textContent=L('village')+' · '+place().name;
   }
   if(tab==='cup'){
     row().textContent=L('round')+' · '+L('best')+' '+(save.anglers?.[catchKey()]||0)+' g';
     const album=row();
     album.textContent=L('album')+' '+Object.keys(save.album||{}).length+'/8';
     for(const key of ['vn','kh','la','th']){
       const a=document.createElement('span');
       a.textContent=flags[key]+' '+(save.album?.[key]||'–')+(save.album?.[key+'-gold']?' ★':'');
       album.append(a);
     }
     button(row(),'startCup',L('catch')+' 1 / 3',()=>{cup={tries:0,points:0};cast()});
     $('#pierNews').textContent='★ '+L('rare')+' · '+(save.album?.[catchKey()+'-gold']||0)+' g';
   }
 }
 $('#marketOpen').onclick=()=>pane('market');
 for(const tab of ['pier','home','cup','crew']){
   const b=document.createElement('button');b.dataset.tab=tab;b.id=tab+'Open';
   b.onclick=()=>{
     if(tab==='crew')return openCrew(c,p);
     $('#pierNews').textContent=place()?.name||L('moor');pane(tab);
   };
   $('#lifeNav').append(b);
 }
 function endFishing(name,cancelled=false,weight=0){
   rod?.dispose();rod=null;
   panel.hidden=false;
   if(name){
     fishResult(save,catchKey(),rare,weight);
     report((rare?'★ '+L('rare'):name)+' · '+weight+' g');
   }else $('#pierNews').textContent=t('Ready for another cast?','Thử câu lần nữa nhé?');
   refresh();
   if(cup&&!cancelled){
     cup.points+=weight;
     if(++cup.tries<3)return cast();
     const {rank,reward}=cupResult(save,catchKey(),cup.points);
     pane('cup');
     report(['','🥇','🥈','🥉'][rank]+' '+cup.points+' g'+(reward?' · +'+reward:''));
   }
   cup=null;
 }
 function cast(){
   panel.hidden=true;
   rare=Math.random()<.18;
   const round=cup?(cup.tries+1)+' / 3 · '+cup.points+' g':'';
   rod=fishing({scene,boat,region:catchKey(),rare,round,side:p.x>c.center(p.d)?-1:1,t,onCatch:endFishing});
   rod.cast();
 }
 $('#castLine').onclick=cast;
 return {
   open(course,player,vessel){
     c=course;p=player;boat=vessel;panel.hidden=false;$('#shades').hidden=true;
     for(const b of $('#lifeNav').children)b.textContent=L(b.dataset.tab);
     $('#homeOpen').disabled=!place();pane('pier');refresh();
     report(place()?t('Checkpoint saved · Free service','Đã lưu · Bảo dưỡng miễn phí'):
       t('Saved · Find a pier to trade or refuel','Đã lưu · Ghé bến để bán hàng hoặc đổ xăng'));
   },
   update(dt){rod?.update(dt)},
   cancel(){if(rod)endFishing(null,true);else $('#weigh').click()},
   close(){if(c)c.house=c.inside=false;cup=null;rod?.dispose();rod=null;panel.hidden=true}
 };
}
