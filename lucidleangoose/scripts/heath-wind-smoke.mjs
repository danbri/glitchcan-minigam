import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const out=process.env.HEATH_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage({viewport:{width:960,height:710},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://wind.test/**',r=>{
    const file=new URL(r.request().url()).pathname.slice(1)
    return ['wind.html','wind.js','gestures.css','gestures.js'].includes(file)?
      r.fulfill({path:'docs/studies/picture-house/'+file}):r.abort()
  })
  async function shot(name,tick){
    await p.waitForFunction(n=>wind.dataset.failed||+wind.dataset.sampled>=n,tick,{timeout:90000})
    const data=await p.evaluate(()=>({...wind.dataset,overflow:document.documentElement.scrollWidth>innerWidth}))
    assert.ok(!data.failed,await p.innerText('#note'))
    assert.deepEqual(errors,[])
    assert.equal(data.overflow,false)
    console.log(name,data)
    if(out)await p.screenshot({path:out+'/'+name+'.jpg',quality:94})
    return data
  }
  await p.goto('https://wind.test/wind.html?solver=avbd&speed=24&tick=360')
  const front=await shot('storm',360)
  assert.equal(await p.innerText('#pause'),'Resume')
  assert.ok(+front.tip>.10)
  await p.mouse.move(250,310);await p.mouse.down();await p.mouse.move(165,310);await p.mouse.up()
  await p.waitForTimeout(400)
  assert.equal((await shot('turned',360)).tip,front.tip)
  await p.setViewportSize({width:390,height:812})
  await p.selectOption('#method','vbd')
  await p.waitForURL('**/*solver=vbd*')
  const mobile=await shot('phone',360)
  assert.ok(+mobile.tip>.10)
  await p.tap('#reverse')
  await p.waitForFunction(()=>+wind.dataset.sampled>=395)
  await p.tap('#pause')
  await p.tap('[data-speed="4"]')
  assert.equal(await p.getAttribute('[data-speed="4"]','aria-pressed'),'true')
  await p.tap('#reset')
  await p.waitForFunction(()=>+wind.dataset.sampled<300)
  await p.tap('[data-speed="0"]')
  await p.waitForTimeout(300)
  assert.deepEqual(errors,[])
  assert.equal(await p.getAttribute('#wind','data-failed'),null)
}finally{await browser.close()}
