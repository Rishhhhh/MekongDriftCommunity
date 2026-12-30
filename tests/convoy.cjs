// Two independent browser profiles. Expose weather and a test-only seek to this test response.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8696/mekongdrift';
const shot=(p,name)=>p.screenshot({path:'.local/evidence/convoy/'+name+'.jpg'});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const errors=[];
 try{
 const pages=[];
 for(const width of [1280,390]){
   const p=await b.newPage({viewport:{width,height:width===390?844:780},isMobile:width===390,hasTouch:width===390});
   pages.push(p);p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   p.setDefaultTimeout(12000);
   await p.route('**/engine/drift.js',async r=>{
     const response=await r.fetch();
     await r.fulfill({response,body:await response.text()+'\nwindow.seekBorder=()=>{player.d=course.length-38;player.x=course.center(player.d);player.hp=100;player.v=13;player.wreck=0;player.pace=1;};window.sample=()=>[course.river.id,together.clock(course),course.flood,course.cargo];'});
   });
   await p.addInitScript(()=>{
     localStorage.setItem('mekong.lang','en');
     localStorage.setItem('mekong.drift.v2',JSON.stringify({index:0,credits:20,build:{engine:0,hull:0,livery:0},charts:{hau:{sign:-1,f:.008,hp:90,coins:0,points:0}}}));
   });
   await p.goto(base+'#river=hau');await p.click('#sail');await p.click('#anchorBoat');await p.click('#crewOpen');
 }
 const [a,g]=pages,both=f=>Promise.all(pages.map(f));
 await a.click('#crewHost');await a.waitForFunction(()=>document.querySelector('#crewCode').textContent.length===6);
 await g.fill('#crewInput',await a.innerText('#crewCode'));await g.click('#crewJoin');
 await both(p=>p.waitForFunction(()=>document.querySelector('#crewStatus').textContent.includes('/250')));
 await both(p=>p.click('#crewClose'));await both(p=>p.click('#weigh'));
 await both(p=>p.waitForFunction(()=>sample()[0]==='bassac'));
 await both(p=>p.waitForFunction(()=>document.querySelector('#crewBadge').textContent.includes('/250')));
 await both(p=>p.waitForFunction(()=>sample()[2]>.4,null,{timeout:32000}));
 const [x,y]=await both(p=>p.evaluate(()=>sample()));
 console.log(x,y);assert(Math.abs(x[1]-y[1])<.25);assert(Math.abs(x[2]-y[2])<.04);
 await shot(a,'border');
 // Skip the middle of each long reach, keeping real handoffs, saves and crew requests.
 for(const id of ['cham','treng','islands','mun']){
   await both(p=>p.evaluate(()=>seekBorder()));
   await both(p=>p.waitForFunction(next=>sample()[0]===next,id));
   await both(p=>p.waitForFunction(()=>document.querySelector('#crewBadge').textContent.includes('/250')&&Number.isFinite(sample()[1])));
   await a.waitForTimeout(850);
   console.log(id,await both(p=>p.textContent('#crewBadge')));
   for(const p of pages)assert((await p.textContent('#crewBadge')).includes('/250'));
 }
 await both(p=>p.click("#extras"));
 for(const p of pages)assert(await p.evaluate(()=>['#trade','#wave'].every(s=>{
   const el=document.querySelector(s);
   return !el.getClientRects().length||document.querySelector('#message').getBoundingClientRect().bottom<=el.getBoundingClientRect().top;
 })));
 await shot(g,'thailand');assert.deepEqual(errors,[]);console.log('PASS shared weather and crossing');
 }finally{await b.close()}
})();
