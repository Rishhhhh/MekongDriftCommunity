const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8696/mekongdrift';
const photo=(p,name)=>p.screenshot({path:'.local/evidence/life/'+name+'.jpg',quality:87});
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')));
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const errors=[];
 async function pier(lang,phone){
   const p=await b.newPage({viewport:phone?{width:390,height:844}:{width:1280,height:760},isMobile:phone,hasTouch:phone});
   p.setDefaultTimeout(8000);
   p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
   await p.addInitScript(l=>localStorage.setItem('mekong.lang',l),lang);
   await p.goto(base+'#river=hau/6');
   await p.click('#sail');await p.waitForSelector('#trade:not([hidden])',{state:'attached'});await p.click('#anchorBoat');
   assert.equal(await p.getAttribute('html','lang'),lang);
   await p.click('#homeOpen');await p.click('#roof2');await p.click('#pack');
   assert.equal((await saved(p)).houseRoof,2);assert((await saved(p)).charts.hau.reserve);
   await p.waitForTimeout(400);
   console.log(lang,await p.innerText('#lifeNav'));await photo(p,'home-'+lang);
   assert(await p.locator('#mooring').evaluate(el=>el.scrollWidth<=el.clientWidth));
   return p;
 }
 try{
 if(!process.env.SOLO){
   const a=await pier('en',false),g=await pier('vi',true);
   await a.click('#crewOpen');await a.click('#crewHost');
   await a.waitForFunction(()=>document.querySelector('#crewCode').textContent.length===6);
   await g.click('#crewOpen');await g.fill('#crewInput',await a.innerText('#crewCode'));await g.click('#crewJoin');
   const both=f=>Promise.all([a,g].map(f));
   await both(p=>p.waitForFunction(()=>document.querySelector('#crewStatus').textContent.includes('/250')));
   await both(p=>p.click('#crewClose'));await both(p=>p.click('#weigh'));
   await a.waitForTimeout(3800);await photo(a,'pair');
   for(let i=0;i<10;i++){
     const badges=await both(p=>p.textContent('#crewBadge'));
     console.log(badges);
     if(badges.every(v=>v.includes('250/250')))break;
     await a.waitForTimeout(3800);
   }
   await both(async p=>assert((await p.textContent('#crewBadge')).includes('250/250')));
   await photo(g,'paired');await a.waitForFunction(()=>document.querySelector('#lead').textContent.includes('High water'),null,{timeout:25000});
   await both(p=>p.waitForFunction(()=>document.querySelector('#lead').textContent.length>0,null,{timeout:18000}));
   for(const p of [a,g]){
     assert(await p.evaluate(()=>document.querySelector('#crewBadge').getBoundingClientRect().bottom<=document.querySelector('#lead').getBoundingClientRect().top));
   }
   await photo(a,'flood');await both(p=>p.close());
 }
 if(!process.env.PAIR){
   for(const lang of ['km','lo','th']){
     const p=await pier(lang,true);await p.click('#designer');await p.click('#style1');assert.equal((await saved(p)).villages.hau,1);
     if(lang==='th'){
       await p.click('#cupOpen');await p.click('#startCup');
       for(let i=0;i<3;i++){await p.waitForSelector('#fishReel:enabled');await p.tap('#fishReel')}
       await p.waitForSelector('#mooring');assert((await saved(p)).anglers.vn>=1700);await photo(p,'cup');
       await p.goto(base+'#village=hau.6.1.rescue');await p.reload();assert.equal(await p.inputValue('#job'),'rescue');
       await p.click('#sail');await p.waitForTimeout(4200);await photo(p,'rescue');
     }
     await p.close();
   }
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})();
