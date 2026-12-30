// Run with the local review server on PORT (default 8696).
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [375,844,1280]){
 const url='http://127.0.0.1:'+(process.env.PORT||8696)+'/mekongdrift'
 const p=await browser.newPage({viewport:{width,height:width===375?812:width===844?390:800},hasTouch:true,isMobile:width!==1280})
 const faults=[];p.on('pageerror',e=>faults.push(e.message))
 const errors=[];p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,500))})
 p.setDefaultTimeout(13500);await p.bringToFront()
 await p.goto(url+'#river=hau/6')
 await p.click('#sail');await p.waitForSelector('#brake');await p.waitForTimeout(1500)
 console.log(width,errors);assert(!errors.some(x=>x.includes('THREE')))
 const c=await p.context().newCDPSession(p)
 const center=async(id,key)=>{const b=await p.locator('#'+id).boundingBox();return {id:key,x:b.x+b.width/2,y:b.y+b.height/2}}
 const brake=await center('brake',7),right=await center('right',12)
 const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 for(const order of [0,1]){
 const first=order?right:brake,second=order?brake:right
 await send('touchStart',first);await p.waitForTimeout(65);await send('touchStart',first,second)
 await p.waitForTimeout(230);await p.waitForSelector('#brake.drifting')
 await p.waitForSelector('#right.on')
 const move=dx=>send('touchMove',...[first,second].map(t=>t===right?{...t,x:t.x-dx}:t))
 await move(43);await p.waitForSelector('#left.on')
 await move(21);assert(await p.locator('#left.on').count());await move(4);await p.waitForSelector('#right.on')
 await send('touchEnd')
 await p.waitForFunction(()=>!document.querySelector('footer button.on')&&document.querySelector('#brake').getAttribute('aria-pressed')==='false'&&Number(document.querySelector('#speed').textContent)>13)
 }
 await send('touchStart',brake,right);await p.waitForSelector('#brake.drifting');await send('touchCancel')
 await p.waitForFunction(()=>!document.querySelector('footer button.on')&&document.querySelector('#speed').textContent==='0')
 await p.click('#gas');await p.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>15)
 console.log('PASS dual touch either order, countersteer, return, neutral, cancel, restart',width)
 assert.deepEqual(faults,[])
 await c.detach()
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
