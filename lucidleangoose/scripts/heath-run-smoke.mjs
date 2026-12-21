import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan','--disk-cache-size=1048576']})
try{
  const p=await browser.newPage({viewport:{width:390,height:815},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>console.error(m.text().slice(0,450)))
  await p.route('https://heath.test/**',r=>r.fulfill({path:'docs/studies/picture-house/'+new URL(r.request().url()).pathname.slice(1)}))
  await p.addInitScript(()=>{
    let device
    const request=GPUAdapter.prototype.requestDevice,map=GPUBuffer.prototype.mapAsync
    GPUAdapter.prototype.requestDevice=async function(...args){return device=await request.apply(this,args)}
    GPUBuffer.prototype.mapAsync=function(...args){
      const pending=map.apply(this,args)
      if(window.failNextRead)device.destroy()
      return pending
    }
  })
  await p.goto('https://heath.test/run.html?person=ana&pace=easy')
  async function check(id,tick){
    await p.waitForFunction(t=>run.dataset.failed||+run.dataset.tick>=t,tick,{timeout:90000})
    const state=await p.locator('#run').evaluate(e=>({...e.dataset}))
    assert.ok(!state.failed,await p.textContent('#message'))
    assert.equal(state.person,id)
    assert.equal(state.control,'learned')
    console.log(id,state.tick,await p.textContent('#speed'),await p.textContent('#flight'))
  }
  async function picture(name){
    if(process.env.PICTURES)await p.screenshot({path:process.env.PICTURES+'/'+name+'.jpg'})
  }
  await check('ana',45)
  assert.equal(await p.getAttribute('#easy','aria-pressed'),'true')
  await p.tap('#fast')
  assert.equal(await p.getAttribute('#fast','aria-pressed'),'true')
  await check('ana',310)
  await p.tap('#pause')
  await picture('ana')
  await p.tap('#steady')
  await p.tap('#mira2')
  await p.setViewportSize({width:816,height:510})
  await check('mira2',250)
  await p.tap('#push')
  await check('mira2',350)
  await p.tap('#pause')
  await picture('mira2')
  await p.mouse.move(430,265)
  await p.mouse.down()
  await p.mouse.move(563,265,{steps:5})
  await p.mouse.up()
  await p.waitForTimeout(750)
  await picture('mira2-front')
  await p.tap('#rate')
  assert.equal(await p.textContent('#rate'),'½×')
  await p.tap('#drive')
  await p.waitForFunction(()=>run.dataset.stopped==='true')
  await p.tap('#restart')
  await check('mira2',40)
  assert.equal(await p.getAttribute('#drive','aria-pressed'),'true')
  await p.evaluate(()=>{window.failNextRead=true})
  await p.waitForFunction(()=>run.dataset.failed)
  assert.equal(await p.locator('#message button').count(),1)
  assert.ok(await p.locator('#message button').isVisible())
  assert.doesNotMatch(await p.textContent('#message'),/mapAsync/)
  // Retry must create a new device and recover the current URL, including
  // the runner and pace chosen after startup.
  await Promise.all([p.waitForEvent('load'),p.tap('#message button')])
  await check('mira2',45)
  assert.equal(await p.getAttribute('#steady','aria-pressed'),'true')
  assert.equal(await p.locator('#message').isVisible(),false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
