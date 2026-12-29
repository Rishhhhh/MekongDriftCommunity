// Standalone loopback test. Inject a virtual tiller and fixed time budget only
// into the disposable test response. No diagnostic hooks in the player build.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const endpoint='http://127.0.0.1:8698';
const driver=`
const journey=[],issues=[];
const proof=document.createElement('output');
proof.style.cssText='position:fixed;z-index:500;top:2%;left:5%;background:#062b33ed;color:white;padding:12px;white-space:pre;font:13px/1.6 monospace;pointer-events:none';
document.body.append(proof);
window.addEventListener('error',e=>issues.push(e.message));
function runJourney(){
 if(mode==='run'){
   const row=journey.at(-1);
   if(!row||row.id!==course.river.id)journey.push({id:course.river.id,length:course.length,steps:0,metres:0});
   const active=journey.at(-1);
   for(let i=0;i<240&&!player.done;i++){
     const gate=course.slalom?.gates[course.slalom.index];
     const target=gate&&gate.d-player.d<23?gate.x-course.center(gate.d):0;
     const error=course.center(player.d)+target-player.x-player.vel*.24;
     simulate(course,player,Math.max(-1,Math.min(1,error*.32)));
     if(course.slalom)raceStep(course,player);
     tick++;active.steps++;active.metres=player.d;
   }
   hud();
   if(course.neighbours&&!active.wave){$('#wave').click();active.wave=!!course.greeting}
   if(player.done)finish();
 }
 proof.textContent=['Cần Thơ → Ubon Ratchathani',...journey.map(r=>r.id+'  '+Math.round(r.metres)+' / '+r.length+' m'),issues[0]|| (mode==='done'?'FINISHED · '+journey.reduce((n,r)=>n+r.steps,0)+' steps':'Testing · accelerated')].join('\\n');
 proof.dataset.status=issues.length?'failed':mode;
 if(mode==='done')proof.dataset.result=JSON.stringify(journey);
}
`;
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,endpoint);
  if(req.headers.host!=='127.0.0.1:8698'||req.method!=='GET')throw Error();
  const path=url.pathname;
  if(path!=='/studio/paint.mjs'&&path!=='/mekongdrift'&&!/^\/(engine|game\/vendor)\/[\w.-]+\.(css|js)$/.test(path))throw Error();
  let data=await readFile('.'+(path==='/mekongdrift'?'/engine/index.html':path),'utf8');
  if(path==='/engine/drift.js'){
    data=data.replace("const sandbox = location.search === '?draft';","const sandbox = false;")
     .replace('if(!sandbox)try{const rec=', 'if(false)try{const rec=')
     .replace('function persist(){','function persist(){return;')
     .replace("if(film)playFrame(dt);else if(mode==='run'){","if(phase==='tour')runJourney();else if(film)playFrame(dt);else if(mode==='run'){")
     .replace('arrive(atlas);',driver+"\ncastOff(rivers[0],1,-1,null,{auto:true,cup:true});");
  }
  res.writeHead(200,{'Content-Type':path.endsWith('js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404).end()}
}).listen(8698,'127.0.0.1');
