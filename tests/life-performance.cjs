// Browser-only timing. The comparison bypasses the riverfront meshes in memory.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 for(const width of [1280,390]){
   for(const front of (width===390?[true]:[false,true])){
     const p=await b.newPage({viewport:{width,height:width===390?844:780},isMobile:width===390,hasTouch:width===390});
     p.setDefaultTimeout(10000);
     if(!front)await p.route('**/engine/banks.js',async r=>{
       const response=await r.fetch();
       await r.fulfill({response,body:(await response.text()).replace('const front=style&&','const front=false&&')});
     });
     await p.goto('http://127.0.0.1:8696/mekongdrift#river=hau/6');
     await p.selectOption('#job','lights');await p.click('#sail');await p.waitForSelector('body[data-mode=run]');
     console.log({width,front},await p.evaluate(()=>new Promise(resolve=>{
       let last=performance.now(),start=last,frames=[],warm;
       function tick(now){
         frames.push(now-last);last=now;
         if(now-start>=4000){
           const rate=frames.length*1000/(now-start);
           if(warm)return resolve({first:warm,next:rate,p95ms:frames.sort((a,b)=>a-b)[Math.floor(.95*frames.length)],canvas:document.querySelector('canvas[aria-label]').width});
           warm=rate;frames=[];start=now;
         }
         requestAnimationFrame(tick);
       }
       requestAnimationFrame(tick);
     })));
     await p.close();
   }
 }
 }finally{await b.close()}
})();
