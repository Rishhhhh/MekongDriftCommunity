// Start server.mjs with PORT=8696 first.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height,language] of [[320,568,'lo'],[375,812,'vi'],[390,844,'km'],[812,375,'th'],[1280,780,'en']]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});
   p.setDefaultTimeout(12000);
   await p.addInitScript(lang=>localStorage.setItem('mekong.lang',lang),language);
   await p.goto('http://127.0.0.1:8696/mekongdrift#river=hau/6');
   await p.tap('#sail');
   const moving=()=>p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>15);
   await moving();
   const box=await p.locator('#right').boundingBox();
   assert(box.x>width*.7);
   assert((await p.locator('#left').boundingBox()).x<width*.2);
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+3,y);
   assert(await p.locator('#right.on').count());
   await p.mouse.up();
   await p.tap('#brake');
   await p.waitForFunction(()=>document.querySelector('#speed').textContent==='0');
   await p.tap('#extras');
   for(const id of ['sound','fx','brake','gas','left','right']){
    const hit=await p.locator('#'+id).evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    assert(hit,width+' '+id);
   }
   assert.equal(await p.innerText('#speed'),'0');
   await p.tap('#gas');await moving();
   assert(await p.isHidden('#sound'));
   console.log('PASS',width,language);
   await p.close();
  }
 }finally{await browser.close()}
})();
