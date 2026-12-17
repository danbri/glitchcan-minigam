// CHROMIUM=/usr/bin/chromium node scripts/delivery/smoke.mjs [output directory]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'
const out=process.argv[2],errors=[]
if(out)mkdirSync(out,{recursive:true})
const server=await createServer({root:fileURLToPath(new URL('../../docs/studies/05-figures/',import.meta.url)),
  configFile:false,optimizeDeps:{noDiscovery:true},server:{host:'127.0.0.1',port:0}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  const url=server.resolvedUrls.local[0]+'delivery.html'
  const cutout=process.env.NO_WEBGL==='1'
  if(cutout)await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name==='webgl2'?null:original.call(this,name,...args)
    }
  })
  await page.goto(url+'?bench=1')
  await page.waitForFunction(()=>window.deliveryBench!==undefined,null,{timeout:15000})
  assert.equal(await page.locator('canvas').getAttribute('data-view'),cutout?'silhouette':'quay')
  const step=n=>page.evaluate(t=>{
    if(t)window.deliveryBench.advance(t)
    return window.deliveryBench.read()
  },n)
  const snap=async name=>{if(out)await page.screenshot({path:out+'/'+name+'.png'})}
  console.log('initial',await step())
  await snap('ready')
  assert.ok((await step(25)).cue)
  await page.keyboard.press('Space')
  await page.locator('#follow').click()
  assert.equal((await step(15)).phase,'swing')
  await snap('loaded')
  assert.equal((await step(1)).phase,'air')
  await snap('opening')
  await step(9)
  await snap('spinning')
  if(out)await page.locator('canvas').screenshot({path:out+'/spin.jpg',quality:93})
  await step(14)
  await page.locator('#follow').click()
  assert.equal((await step()).phase,'air')
  console.log('flight',await step())
  await snap('throw')
  if(out)await page.locator('canvas').screenshot({path:out+'/delivery.jpg',quality:94})
  await page.keyboard.press('p')
  const frozen=await step()
  assert.ok(frozen.paused)
  await page.locator('#follow').click()
  assert.ok((await step()).close)
  await snap('follow')
  await page.locator('#follow').click()
  if(!cutout){
    await page.locator('#view').click()
    assert.equal(await page.locator('canvas').getAttribute('data-view'),'silhouette')
    assert.equal(new URL(page.url()).searchParams.get('view'),'shadow')
    const shadow=await step(54)
    assert.equal(shadow.tick,frozen.tick)
    assert.equal(shadow.phase,'air')
    await page.locator('#view').click()
    assert.equal(await page.locator('canvas').getAttribute('data-view'),'quay')
  }else assert.equal(await page.locator('#view').isDisabled(),true)
  assert.deepEqual(await step(160),frozen)
  await page.locator('#step').click()
  assert.equal((await step()).tick,frozen.tick+1)
  await page.locator('#pause').click()
  assert.equal((await step(55)).score,1)
  await page.locator('#follow').click()
  await snap('catch')
  await page.locator('#follow').click()
  await snap('delivered')
  await page.setViewportSize({width:390,height:844})
  await step(76)
  await snap('phone')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await page.locator('canvas').tap()
  console.log('mobile air',await step(24))
  await snap('phone-air')
  await page.locator('#follow').tap()
  await snap('phone-close')
  await page.locator('#follow').tap()
  await step(150)
  for(let i=0;i<3;i++){
    await page.locator('#throw').tap()
    await step(170)
  }
  assert.equal((await step()).phase,'done')
  await snap('result')
  await page.locator('#throw').tap()
  assert.equal((await step()).score,0)
  await page.setViewportSize({width:844,height:390})
  await step(20)
  await snap('landscape')
  if(!cutout){
    await page.goto(url+'?view=shadow&camera=follow')
    await page.locator('canvas[data-view=silhouette]').waitFor()
    assert.equal(await page.locator('#follow').getAttribute('aria-pressed'),'true')
    await page.locator('#view').click()
    await page.locator('canvas[data-view=quay]').waitFor()
    await snap('grip')
  }
  await page.setViewportSize({width:1280,height:800})
  await page.goto(url+'?camera=follow&throw=15')
  await page.locator('#step:visible').waitFor()
  assert.match(await page.locator('#status').innerText(),/Lifting/)
  await page.locator('#step').click()
  assert.equal(new URL(page.url()).searchParams.get('throw'),'16')
  assert.match(await page.locator('#status').innerText(),/In flight/)
  await page.reload()
  await page.locator('#step:visible').waitFor()
  assert.match(await page.locator('#status').innerText(),/In flight/)
  await page.locator('#throw').click()
  assert.equal(new URL(page.url()).searchParams.has('throw'),false)
  await page.goto(url)
  await page.locator('#throw').click()
  await page.waitForFunction(()=>document.querySelector('#pips .hit,#pips .miss')!==null)
  await page.locator('#restart').click()
  assert.equal(await page.locator('#score').innerText(),'0 / 5 ABOARD')
  assert.deepEqual(errors,[])
  console.log('Pass · desktop, touch, five throws, pause, replay and live clock')
}finally{
  await browser?.close()
  await server.close()
}
