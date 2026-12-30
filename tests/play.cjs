const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const output=process.env.EVIDENCE || fs.mkdtempSync(path.join(require('node:os').tmpdir(),'screens-'));
fs.mkdirSync(output,{recursive:true});
const url='http://127.0.0.1:8684';
const server=spawn(process.execPath,['server.mjs','--review'],{env:{...process.env,PORT:'8684',REVIEW_DIR:fs.mkdtempSync(path.join(require('node:os').tmpdir(),'review-'))},stdio:'inherit'});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const errors=[];
 const capture=(page,file)=>page.screenshot({path:path.join(output,file+'.jpg'),quality:88});
 async function tab(width){
   const p=await browser.newPage({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
   p.setDefaultTimeout(9500);
   p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
   p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,130))});
   await p.goto(url);
   await p.waitForSelector('.skin');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   return p;
 }
 try{
   const a=await tab(1280), b=await tab(390);
   await capture(a,'desktop');await capture(b,'phone');
   await b.click('#replay');await b.waitForFunction(()=>document.querySelector('video').currentTime>0);await b.click('#close');
   await b.selectOption('#choice','lowerda');await b.click('#sail');
   await b.waitForSelector('#atlas[open]');assert.equal(await b.innerText('#chartName'),'Hạ Đà');
   await b.click('#sail');await b.waitForSelector('body[data-mode=run]');await capture(b,'ride');
   console.log('PASS video and river entry');
   await b.goto(url);await b.locator('.skin').first().click();await b.waitForSelector('body[data-ready]');
   await b.selectOption("#profile","barge");await b.selectOption("#trim","2");await b.fill("#bow","7");await b.fill('#primary','#eb1664');await b.click('#send');await b.fill('[name=artist]','An');await b.fill('[name=title]','Sắc hồng');
   await b.check('input[type=checkbox]');await b.click('#submit');await b.waitForFunction(()=>document.querySelector('output').textContent.includes('Chờ'));
   assert.deepEqual(await (await a.request.get(url+'/gallery')).json(),[]);
   const mod=await browser.newPage();await mod.goto('http://127.0.0.1:8685');await mod.getByText(/Approve/).click();
   await mod.getByText(/approved/).waitFor();await a.reload();await a.getByText(/Sắc hồng/).click();
   await a.waitForSelector('body[data-ready]');assert.equal(await a.inputValue('#primary'),'#eb1664');assert.equal(await a.inputValue("#profile"),"barge");assert.equal(await a.inputValue("#bow"),"7");await a.click('#tryPaint');await a.waitForSelector('#go');await capture(a,'trial');
   await a.click('#go');await a.waitForSelector('body[data-mode=run]');await mod.getByText(/Close/).click();await mod.getByText(/closed/).waitFor();
   assert.deepEqual(await (await a.request.get(url+'/gallery')).json(),[]);
   console.log('PASS local approval, gallery, paint trial, removal');
   await a.goto(url);await a.click('#lang');await a.click('[data-language="en"]');await a.waitForSelector('html[lang=en]');
   await a.fill('[name=title]','River test');await a.fill('textarea','Left bank');await a.click('#report button');
   await a.getByText(/Saved locally/).waitFor();await mod.reload();await mod.getByText('River test').waitFor();
   const report=mod.locator('article').filter({hasText:'River test'});
   await report.locator('textarea').fill('Thanks for the landmark');
   await report.getByText(/Close/).click();
   await report.getByText(/closed/).waitFor();
   await a.click('#refresh');
   await a.getByText('Thanks for the landmark').waitFor();
   await b.goto(url);await b.click('#refresh');await b.locator('#inbox article').waitFor();
   assert(!(await b.innerText('#inbox')).includes('landmark'));
   await mod.close();
   console.log('PASS English and river feedback');
   await a.goto(url);
   const save = () => a.evaluate(()=>localStorage.getItem('mekong.drift.v2'));
   const prior = await save();
   await a.click('#builder summary');
   await a.locator('#draw').scrollIntoViewIfNeeded();
   const box=await a.locator('#draw').boundingBox();
   for (const [x,y] of [[0,-125],[94,-45],[-64,18],[30,110]]) {
     await a.mouse.click(box.x+box.width/2+x,box.y+box.height/2+y);
   }
   assert.equal(await a.locator('#draw circle').count(),4);
   const downloading=a.waitForEvent('download');
   await a.click('#download');
   const draft=await (await downloading).path();
   await a.click('#undo');await a.setInputFiles('#routefile',draft);
   await a.waitForSelector('#draw circle:nth-child(4)');
   await capture(a,'editor');await a.click('#try');
   await a.getByRole('heading',{name:'My river'}).waitFor();
   await a.click('#sail');await a.waitForSelector('body[data-mode=run]');
   await a.click('#pause');await a.click('#turnAround');
   await a.waitForSelector('body[data-mode=run]');
   assert.equal(await save(),prior);
   await capture(a,'custom');
   console.log('PASS drawn river, export and import, launch, reverse and isolated save');
   const c=await tab(412);
   await Promise.all([a,b].map(async p=>{
     await p.goto(url);await p.click('a[href$="#race"]');await p.click('#quick');
   }));
   await Promise.all([a,b].map(p=>p.waitForSelector('body[data-mode=run]',{timeout:22000}))).catch(async e=>{for (const p of [a,b]) console.log(await p.locator('body').innerText());throw e});
   await c.click('a[href$="#watch"]');await c.waitForSelector('#broadcast');await c.click('#follow');await c.click('#angle');
   await capture(c,'live');console.log('PASS public race and spectator');
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().finally(()=>server.kill());
