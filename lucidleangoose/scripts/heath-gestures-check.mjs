import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
const root='docs/studies/picture-house/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:390,height:815},isMobile:true,hasTouch:true})
  let live=false
  await page.route('**/*',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    const simulation=live&&['reflex.js','heath-body.bin','heath-envelope.bin','heath-human-F.bin'].includes(file)
    return simulation||/^[a-z-]+\.html$/.test(file)||/^gestures\.(js|css)$/.test(file)?
      r.fulfill({path:root+file}):r.abort()
  })
  const session=await page.context().newCDPSession(page)
  const size=()=>page.evaluate(()=>[visualViewport.scale,innerWidth,innerHeight])
  for(const file of readdirSync(root).filter(f=>f.endsWith('.html'))){
    await page.goto('https://heath.test/'+file)
    const before=await size()
    assert.ok(await page.evaluate(()=> {
      const guarded=el=>getComputedStyle(el).userSelect==='none'&&
        ['contextmenu','selectstart','dragstart'].every(type=>
          !el.dispatchEvent(new Event(type,{cancelable:true,bubbles:true})))
      const native=el=>el.dispatchEvent(new Event('contextmenu',{cancelable:true,bubbles:true}))
      return [...document.querySelectorAll('button, canvas')].every(guarded)&&
        [...document.querySelectorAll('p, input, select, a[href]')].every(native)
    }),file)
    for(const y of [320,40]){
      for(const [i,gap] of [30,60,100,50,30].entries()){
        await session.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',
          touchPoints:[{x:195-gap,y,id:1},{x:195+gap,y,id:2}]})
        assert.deepEqual(await size(),before)
      }
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    assert.ok(await page.evaluate(()=>['gesturestart','gesturechange','gestureend'].every(type=>
      !document.dispatchEvent(new Event(type,{cancelable:true})))))
    console.log(file,before)
  }
  // Exercise the real Brake/Step toggle after it replaces the Volley label.
  live=true
  await page.goto('https://heath.test/reflex.html?person=ana&solver=avbd&test=pushoff&model=surface')
  await page.waitForFunction(()=>volley.textContent==='Brake'||balance.dataset.failed,null,{timeout:60000})
  const brake=page.locator('#volley')
  assert.equal(await brake.textContent(),'Brake',await page.textContent('#status'))
  const before=await size()
  await page.evaluate(()=>{
    window.resizes=0
    window.activations=0
    for(const target of [window,visualViewport])target.addEventListener('resize',()=>window.resizes++)
    volley.addEventListener('click',()=>window.activations++)
  })
  const hold=async end=>{
    const {x,y,width,height}=await brake.boundingBox()
    const point={x:x+width/2,y:y+height/2,id:1}
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await page.waitForTimeout(950)
    assert.equal(await page.evaluate(()=>getSelection().toString()),'')
    assert.deepEqual(await size(),before)
    await session.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]})
    await page.waitForTimeout(150)
    assert.deepEqual(await size(),before)
  }
  await hold('touchCancel')
  assert.equal(await page.evaluate(()=>window.activations),0)
  await hold('touchEnd')
  assert.equal(await page.evaluate(()=>window.activations),1)
  assert.equal(await brake.textContent(),'Step')
  await brake.tap()
  assert.equal(await brake.textContent(),'Brake')
  await brake.press('Enter')
  assert.equal(await brake.textContent(),'Step')
  await brake.press('Space')
  assert.equal(await brake.textContent(),'Brake')
  assert.deepEqual(await page.evaluate(()=>[window.activations,window.resizes]),[4,0])
  console.log('Brake held, cancelled, tapped and keyboard activated',before)
  assert.equal(await page.innerText('#gait'),'Brisk')
  assert.equal(await page.innerText('#playback'),'1.5×')
  await page.tap('#gait')
  await page.tap('#playback')
  assert.equal(await page.innerText('#gait'),'Vary')
  assert.equal(await page.innerText('#playback'),'2×')
  const share=new URL(await page.getAttribute('#lab','href'),page.url())
  assert.equal(share.searchParams.get('gait'),'vary')
  assert.equal(share.searchParams.get('speed'),'2')
  await page.waitForFunction(()=>+balance.dataset.contacts>=2||balance.dataset.failed,null,{timeout:90000})
  assert.equal(await page.getAttribute('#balance','data-failed'),null)
  if(process.env.HEATH_SHOTS)await page.screenshot({path:process.env.HEATH_SHOTS+'/vary.jpg'})
  await page.tap('#playback')
  await page.tap('#gait')
  assert.equal(await page.innerText('#playback'),'1×')
  assert.equal(await page.innerText('#gait'),'Walk')
  assert.deepEqual(await size(),before)
  await page.tap('#gait')
  await page.tap('#tennis')
  await page.tap('#menu')
  const canvas=await page.locator('#balance').boundingBox()
  for(const gap of [24,44,78]){
    await session.send('Input.dispatchTouchEvent',{type:gap===24?'touchStart':'touchMove',
      touchPoints:[{x:195-gap,y:canvas.height*.6,id:1},{x:195+gap,y:canvas.height*.6,id:2}]})
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.deepEqual(await size(),before)
  assert.ok(await page.isVisible('#drawer'))
  if(process.env.HEATH_SHOTS)await page.screenshot({path:process.env.HEATH_SHOTS+'/drawer.jpg'})
  await page.tap('#close')
  await page.setViewportSize({width:780,height:540})
  await page.goto('https://heath.test/reflex.html?person=mira2&solver=avbd&test=pushoff&model=surface&gait=vary&speed=1')
  await page.waitForFunction(()=>+balance.dataset.contacts>=1||balance.dataset.failed,null,{timeout:180000})
  assert.equal(await page.getAttribute('#balance','data-failed'),null)
  assert.equal(await page.innerText('#gait'),'Vary')
  assert.equal(await page.innerText('#playback'),'1×')
  if(process.env.HEATH_SHOTS)await page.screenshot({path:process.env.HEATH_SHOTS+'/mira2.jpg'})
  console.log('Pace controls, live push, drawer pinch and Mira2 replay passed')
}finally{await browser.close()}
