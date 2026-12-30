const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try {
  for(const width of [1280,390]){
   const p=await b.newPage({viewport:{width,height:width===390?844:760},isMobile:width===390,hasTouch:width===390});
   const issues=[];
   p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,130))});
   p.setDefaultTimeout(14000);
   for(const [id,i] of [['hau',6],['bassac',0],['islands',0],['mun',3]]){
    await p.goto('http://127.0.0.1:8696/world');
    await p.goto('http://127.0.0.1:8696/mekongdrift#river='+id+'/'+i);
    await p.selectOption('#job','cup');await p.click('#sail');
    await p.waitForSelector('body[data-mode=run]');
    await p.waitForFunction(()=>document.querySelector('#lead').textContent.includes('/3'));
    await p.waitForFunction(()=>document.querySelector('#speed').textContent*1>=35);
    await p.click('#extras');
    assert(await p.evaluate(()=>['pause','camera','sound','fx'].every(id=>{
      const r=document.getElementById(id).getBoundingClientRect();
      return r.width>0&&r.left>=0&&r.right<=innerWidth;
    })));
    await p.screenshot({path:''+(process.env.EVIDENCE||'.local/evidence/cup')+'/'+id+width+'.jpg'});
    if(id==='hau'){
     await p.click('#trade');
     await p.waitForFunction(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')).trades?.length===1);
     await p.click('#extras');
     await p.click('#wave');
     await p.waitForFunction(()=>document.querySelector('#message').textContent.includes('Xin'));
    }
    await p.click('#pause');await p.waitForSelector('body[data-mode=pause]');
    console.log(width,id,issues);
   }
   assert.deepEqual(issues,[]);await p.close();
  }
 }finally{await b.close()}
})();
