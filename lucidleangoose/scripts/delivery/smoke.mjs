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
  await page.keyboard.press('Space')
  assert.equal((await step(39)).phase,'air')
  console.log('flight',await step())
  await snap('throw')
  if(out)await page.locator('canvas').screenshot({path:out+'/delivery.jpg',quality:94})
  await page.keyboard.press('p')
  const frozen=await step()
  assert.ok(frozen.paused)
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
  await page.locator('#pause').click()
  assert.equal((await step(56)).score,1)
  await snap('delivered')
  await page.setViewportSize({width:390,height:844})
  await step(76)
  await snap('phone')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await page.locator('canvas').tap()
  console.log('mobile air',await step(24))
  await snap('phone-air')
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
    await page.goto(url+'?view=shadow')
    await page.locator('canvas[data-view=silhouette]').waitFor()
    await page.locator('#view').click()
    await page.locator('canvas[data-view=quay]').waitFor()
  }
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
