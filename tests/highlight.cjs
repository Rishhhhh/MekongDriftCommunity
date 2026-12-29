const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const {pilot,simulate,makeCourse}=await import('../engine/course.js');
 const {invite,logTurn,challenge}=await import('../engine/ghost.js');
 const build={engine:0,hull:0,livery:0},c=makeCourse(0),p=pilot(c,build),turns=[];
 while(!p.done&&p.time<220){
   const line=c.center(p.d+5)-p.x-p.vel*.23;
   const input=Math.abs(line)>.6?Math.sign(line):0;
   logTurn(turns,input);simulate(c,p,input);
 }
 const link=invite(0,build,turns);assert(challenge(link));
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
   const page=await browser.newPage({viewport:{width:390,height:844}});
   const issues=[];page.on('pageerror',e=>issues.push(e.message));
   await page.addInitScript(build=>localStorage.setItem('mekong.drift.v2',JSON.stringify({index:0,quality:2,build})),build);
   await page.goto('http://127.0.0.1:8696/mekongdrift'+link.replace('duel','film'));
   await page.click('#highlight',{timeout:8000});
   const rates=await page.evaluate(()=>new Promise(resolve=>{
     const start=performance.now(),values=[];
     function sample(t){
       values.push(parseFloat(document.querySelector('#filmRate').textContent));
       if(t-start<6500)requestAnimationFrame(sample);else resolve([Math.min(...values),Math.max(...values)]);
     }
     requestAnimationFrame(sample);
   }));
   console.log('Replay range',rates);assert(rates[0]<.6&&rates[1]>1.2);
   assert.deepEqual(issues,[]);
 }finally{await browser.close()}
})();
