const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8696/mekongdrift';
const shot=(p,name)=>p.screenshot({path:'.local/evidence/convoy/'+name+'.jpg'});
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 const errors=[];
 try{
 for(const width of [1280,390]){
   const p=await b.newPage({viewport:{width,height:width===390?844:780},isMobile:width===390,hasTouch:width===390});
   p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
   p.setDefaultTimeout(11000);
   const tap=s=>width===390?p.tap(s):p.click(s);
   const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')));
   await p.addInitScript(lang=>localStorage.setItem('mekong.lang',lang),width===390?'th':'en');
   await p.goto(base+'#river=hau/6');await tap('#sail');await p.waitForSelector('#trade:not([hidden])',{state:'attached'});await tap('#anchorBoat');
   await tap('#sellCatch');await tap('#marketOpen');await tap('#buyLot');
   const start=await save();assert.equal(start.hold.length,1);
   await tap('#homeOpen');await tap('#inside');await p.waitForTimeout(1050);await shot(p,'cabin'+width);
   await tap('#lookAround');await p.waitForTimeout(650);await shot(p,'view'+width);
   await tap('#outside');await tap('#weigh');
   await p.goto('http://127.0.0.1:8696/world');await p.goto(base+'#river=mun/0');
   await tap('#sail');await p.waitForSelector('#trade:not([hidden])',{state:'attached'});await tap('#anchorBoat');await tap('#marketOpen');
   await shot(p,'market'+width);await tap('#sellLots');
   const end=await save();assert.equal(end.hold.length,0);assert.equal(end.credits-start.credits,21);
   assert(await p.isDisabled('#sellLots'));assert.deepEqual(errors,[]);
   console.log('PASS',width,'Vietnam cargo to Thailand',start.credits,end.credits);await p.close();
 }
 }finally{await b.close()}
})();
