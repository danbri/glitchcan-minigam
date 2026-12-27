// Headless local test. Supply a directory outside the repository for screenshots.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const out=process.argv[2]??'/workspace/hall-check'
await mkdir(out,{recursive:true})
const root='snapshots/estuary-hall-4b/'
const browser=await chromium.launch({executablePath:['/opt/pw-browsers/chromium','/usr/bin/chromium'].find(existsSync),args:['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:1120,height:710},hasTouch:true})
  page.setDefaultTimeout(110000)
  const errors=[]
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,550))})
  await page.addInitScript(()=>{
    window.maps=0
    if(window.GPUBuffer){
      const map=GPUBuffer.prototype.mapAsync
      GPUBuffer.prototype.mapAsync=function(...args){window.maps++;return map.apply(this,args)}
    }
  })
  await page.route('**/*',r=>{
    const name=new URL(r.request().url()).pathname.split('/').pop()||'index.html'
    return /^[a-zA-Z0-9.-]+$/.test(name)&&existsSync(root+name)?r.fulfill({path:root+name}):r.abort()
  })
  const aisle=process.argv.includes('--aisle')
  const low=process.argv.includes('--floor-apple')
  await page.goto('https://hall.local/'+(low?'?view=apple&fruit=floor':aisle?'?view=walk&paused':'?paused'))
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.ticks||document.getElementById('message').textContent!=='Opening Estuary Hall…')
  if(errors.length)throw Error(errors[0])
  async function shot(name){
    await page.screenshot({path:out+'/'+name+'.png'})
    console.log(name,await page.evaluate(()=>({ticks:document.querySelector('canvas').dataset.ticks,maps:window.maps})))
  }
  if(low){
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks>=96,null,{timeout:360000})
    await page.tap('#pause')
  }
  await shot(low?'low':aisle?'aisle':'hall')
  if(aisle || low){
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(900)
    await shot(aisle?'aisle-phone':'low-phone')
    await page.setViewportSize({width:1120,height:710})
  }
  if(process.argv.includes('--grip')){
    await page.tap('#pick')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks>=390,null,{timeout:480000})
    await shot('grip')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks>=795,null,{timeout:480000})
    await page.tap('#pause')
    await shot('held')
  }
  if(!process.argv.includes('--quick')){
    for(const id of ['floor','ana','apple']){
      await page.tap('#'+id);await page.waitForTimeout(650);await shot(id)
    }
    await page.tap('#travel')
    assert.equal(await page.textContent('#travel'),'Stop')
    await page.waitForTimeout(900);await shot('walk')
    await page.tap('#travel')
    assert.equal(await page.textContent('#travel'),'Walk')
    await page.tap('#pause')
    await page.setViewportSize({width:390,height:844})
    await page.tap('#hall');await page.waitForTimeout(900);await shot('phone')
    assert(await page.evaluate(()=>document.querySelector('nav').getBoundingClientRect().right<=innerWidth))
    await page.tap('#call')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks>12)
    await page.tap('#gust')
    await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks>42)
    await page.tap('#pause');await shot('gust')
    await page.tap('#reset');await page.waitForFunction(()=>+document.querySelector('canvas').dataset.ticks===1)
  }
  assert.equal(await page.evaluate(()=>window.maps),0)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
