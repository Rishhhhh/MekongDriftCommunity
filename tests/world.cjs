const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
 for(const width of [390,1280]){
  const p=await b.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
  await p.addInitScript(()=>{
    window.songs=[];
    const A=window.Audio;
    window.Audio=function(...args){const song=new A(...args);songs.push(song);return song};
  });
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto('http://127.0.0.1:8696/world');
  const expected=width>500?'en':'vi';
  for(const code of ['km','lo','th',expected]){
   await p.click('#language');
   assert.equal(await p.locator('#languageSheet [data-language]').count(),5);
   await p.click('#languageSheet [data-language="'+code+'"]');
   await p.waitForSelector('html[lang="'+code+'"] #map circle');
   assert.equal(await p.evaluate(()=>localStorage.getItem('mekong.lang')),code);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const text=await p.innerText('#play');
   assert.equal(text.trim().split(/\s+/)[0],{km:'ដំណើរសេរី',lo:'ລ່ອງເຮືອເສລີ',th:'ล่องเรืออิสระ',vi:'Du',en:'Free'}[code]);
  }
  await p.waitForSelector('#map circle');
  await p.screenshot({path:process.env.EVIDENCE+'/world'+width+'.jpg',fullPage:true});
  for(const [i,id] of ['hau','bassac','islands','mun'].entries()){
   await p.click('#countries button:nth-child('+(i+1)+')');
   assert.equal(await p.inputValue('#routes'),id);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.click('#music');
   await p.waitForFunction(()=>document.querySelector('#music').textContent.startsWith('Ⅱ'));
   await p.click('#play');await p.waitForSelector('#atlas[open]');
   console.log(width,id,await p.locator('#pier').evaluate(e=>e.selectedOptions[0].text));
   if(await p.getAttribute('#music','aria-pressed')==='false')await p.click('#music');
   await p.click('#sail');await p.waitForSelector('body[data-mode=run]');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')).river);
   const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')));
   assert.equal(state.river,id);assert.equal(state.charts[id].sign,-1);
   await p.waitForFunction(()=>songs.some(s=>!s.paused&&s.currentTime>0));
   if(id==='islands'&&width===390){
     await p.waitForFunction(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')).found.includes('Ban Nakasang'),null,{timeout:65000});
     await p.screenshot({path:process.env.EVIDENCE+'/islands.jpg'});
   }
   await p.click('#pause');await p.waitForSelector('body[data-mode=pause]');
   assert(await p.evaluate(()=>songs.every(s=>s.paused)));
   await p.goto('http://127.0.0.1:8696/world');
   if(id==='islands'&&width===390){
    await p.reload();await p.click('#countries button:nth-child(3)');
    assert.match(await p.innerText('#ports'),/✓ Ban Nakasang/);
    console.log('PASS earned stamp after reload');
   }
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})();
