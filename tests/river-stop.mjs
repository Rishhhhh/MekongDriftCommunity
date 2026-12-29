// Simulator-only rehearsal on an isolated origin. Use ?falls for the race.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const demo=`
async function rehearsal(){
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const falls=location.search.includes('falls');
 const report=document.createElement('output');
 report.style.cssText='position:fixed;top:9px;left:12px;background:#032d32;color:#fff;padding:5px;z-index:99;font-size:11px';
 document.body.append(report);
 const until=async fn=>{for(let i=0;i<340;i++){if(fn())return;await wait(50)}throw Error('Timeout')};
 try{
  atlas.open(falls?'islands':'hau',falls?0:6);
  $('#job').value=falls?'rapids':'free';$('#job').onchange();$('#sail').click();
  if(falls){
   await until(()=>course.rapids.index>=2);
   pause();report.textContent='PASS · 2 drops · '+Math.round(player.d)+' m';
   return;
  }
  await until(()=>course.marketStop);
  $('#anchorBoat').click();
  if(location.search.includes('inside')){
    $('#sellCatch').click();$('#marketOpen').click();$('#buyLot').click();
    if(!save.hold?.length)throw Error('Cargo');
    $('#homeOpen').click();$('#inside').click();
    await until(()=>roomView);
    $('#lookAround').click();
    if(course.cargo!==1||!course.inside)throw Error('Interior');
    report.textContent='PASS · Cabin · Cargo';return;
  }
  if(location.search.includes('home')){
    $('#homeOpen').click();$('#roof1').click();$('#pack').click();
    if(!course.house||!course.reserve||save.houseRoof!==1)throw Error('Home');
    report.textContent='PASS · Houseboat · Reserve';return;
  }
  if(location.search.includes('cup')){
    $('#cupOpen').click();$('#startCup').click();
    for(let n=1;n<=3;n++){
      await until(()=>$('#fishReel')&&!$('#fishReel').disabled);
      $('#fishReel').click();await until(()=>save.fish?.vn===n);
    }
    if(!save.anglers.vn)throw Error('Cup');
    report.textContent='PASS · 3 casts · '+save.anglers.vn+' g';return;
  }
  $('#castLine').click();
  await until(()=>!$('#fishReel').disabled);
  $('#fishReel').click();await until(()=>save.fish?.vn===1);
  const before=save.credits;
  $('#sellCatch').click();$('#pit').click();
  if(save.credits!==before+8||course.fuel!==100)throw Error('Trade');
  report.textContent='PASS · Fish · Sell · Service';
 }catch(e){report.textContent='Failed '+e.message}
}
rehearsal();`;
createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:8699'||req.method!=='GET')throw Error();
  const path=new URL(req.url,'http://127.0.0.1:8699').pathname;
  if(path!=='/studio/paint.mjs'&&path!=='/mekongdrift'&&!/^\/(engine|game\/vendor)\/[\w.-]+\.(css|js)$/.test(path))throw Error();
  let data=await readFile('.'+(path==='/mekongdrift'?'/engine/index.html':path),'utf8');
  if(path==='/engine/drift.js')data=data.replace('if(!sandbox)try{const rec=', 'if(false)try{const rec=').replace('function persist(){','function persist(){return true;').replace('arrive(atlas);',demo);
  res.writeHead(200,{'Content-Type':path.endsWith('js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404).end()}
}).listen(8699,'127.0.0.1');
