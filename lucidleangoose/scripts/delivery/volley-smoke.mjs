// CHROMIUM=/usr/bin/chromium node scripts/delivery/volley-smoke.mjs [output directory]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync,readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const out=process.argv[2],errors=[]
if(out)mkdirSync(out,{recursive:true})
const base=new URL('../../docs/studies/05-figures/',import.meta.url)
const server=process.env.PAGES?null:await createServer({root:fileURLToPath(base),
  configFile:false,optimizeDeps:{noDiscovery:true},server:{host:'127.0.0.1',port:0}})
let browser
try{
  await server?.listen()
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const url=(server?.resolvedUrls.local[0]??'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/')+
    'delivery.html?volley=1&bench=1'
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('pageerror',e=>errors.push(e.message))
  const tap=id=>page.locator(id).tap()
  const read=(n=0)=>page.evaluate(k=>{
    if(k)window.deliveryBench.advance(k)
    return window.deliveryBench.read()
  },n)
  const snap=async name=>{if(out)await page.screenshot({path:out+'/'+name+'.png'})}
  await page.goto(url)
  await page.waitForFunction(()=>window.deliveryBench!==undefined)
  await snap('serve')
  assert.equal(await page.locator('canvas').getAttribute('data-view'),'quay')
  for(const [i,tick] of [26,54,65,111].entries()){
    await tap('#beats a:nth-of-type('+(i+1)+')')
    const state=await read()
    console.log(state)
    assert.equal(state.tick,tick)
    assert.ok(state.paused)
    assert.equal(new URL(page.url()).searchParams.get('serve'),String(tick))
    await snap('at-'+tick)
  }
  await page.setViewportSize({width:390,height:844})
  await tap('#beats a:nth-of-type(2)')
  await snap('contact')
  await tap('#step')
  assert.equal(new URL(page.url()).searchParams.get('serve'),'55')
  await tap('#view')
  await snap('shadow')
  assert.equal((await read()).tick,55)
  await tap('#throw')
  assert.equal((await read(120)).score,1)
  await tap('#restart')
  await tap('#throw')
  assert.equal((await read(31)).cue,false)
  assert.equal((await read(1)).cue,true)
  await snap('green')
  await page.keyboard.press('Space')
  assert.equal((await read()).cue,false)
  assert.equal((await read(150)).score,1)
  await tap('#restart')
  await tap('#throw')
  assert.equal((await read(145)).score,0)
  assert.equal(await page.locator('#screen strong').innerText(),'Untouched')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.goto(url+'&serve=54&camera=hand')
  await page.waitForFunction(()=>window.deliveryBench!==undefined)
  assert.equal((await read()).tick,54)
  await tap('#throw')
  assert.equal((await read(100)).score,1)
  const download=page.waitForEvent('download')
  await tap('#data')
  assert.deepEqual(readFileSync(await (await download).path()),readFileSync(new URL('ape-volley.json',base)))
  assert.deepEqual(errors,[])
}finally{await browser?.close();await server?.close()}
