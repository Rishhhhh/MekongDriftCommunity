const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const {trail,offer,settle}=await import('../engine/delta.js');
 const {rivers}=await import('../engine/vietnam.js');
 for(const kind of ['ferry','lights','freight']){
   const save={credits:0},make=()=>({...offer(rivers[0],1,-1,kind,'en'),startHits:0});
   if(kind==='lights')assert.equal(settle(save,make(),{hits:1}),0);
   assert.equal(settle(save,make(),{hits:0}),make().reward);
   assert.equal(settle(save,make(),{hits:0}),0);
 }
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:780}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  const base='http://127.0.0.1:8696';
  await p.goto(base+'/world');
  for(const sign of [-1,1]){
   const ids=sign===1?[...trail].reverse():trail;
   for(const [i,id] of ids.slice(0,-1).entries()){
    await p.evaluate(({id,sign})=>{
     localStorage.setItem('mekong.lang','en');
     localStorage.setItem('mekong.drift.v2',JSON.stringify({index:0,credits:10,build:{engine:0,hull:0,livery:0,helmet:0},charts:{[id]:{sign,f:sign===1?.997:.003,hp:80,coins:7,points:100}}}));
    },{id,sign});
    await p.goto(base+'/mekongdrift#river='+id);
    await p.waitForSelector('#atlas[open]');
    await p.selectOption('#job','freight');
    await p.click('#sail');
    await p.waitForFunction(next=>JSON.parse(localStorage.getItem('mekong.drift.v2')).river===next,ids[i+1]);
    const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('mekong.drift.v2')));
    assert.equal(state.jobs.length,1);assert(state.credits>=55);
    assert.equal(state.charts[ids[i+1]].sign,sign);
    assert.equal(state.charts[ids[i+1]].coins,7);
    assert.equal(await p.getAttribute('body','data-mode'),'run');
    console.log('PASS',id,ids[i+1]);
    await p.goto(base+'/world');
   }
  }
  await p.goto(base+'/mekongdrift#river=hau/6');
  await p.selectOption('#job','lights');await p.click('#sail');
  await p.waitForSelector('body[data-mode=run]');
  const frames=await p.evaluate(()=>new Promise(resolve=>{
    const start=performance.now();let count=0;
    function sample(t){count++;if(t-start<4000)requestAnimationFrame(sample);else resolve(count*1000/(t-start))}
    requestAnimationFrame(sample);
  }));
  console.log('festival RAF/s',frames);
  await p.screenshot({path:process.env.EVIDENCE+'/festival.jpg'});
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})();
