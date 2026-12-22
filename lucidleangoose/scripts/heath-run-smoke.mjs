import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan','--disk-cache-size=1048576']})
try{
  const p=await browser.newPage({viewport:{width:390,height:815},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>console.error(m.text().slice(0,450)))
  // Nothing outside this static directory should ever be necessary. Refuse
  // all requests during the run, even ones Playwright could serve offline.
  const files=['gestures.css','gestures.js','heath-human-F.bin','run.html','run.js']
  const loaded=[]
  let offline=false
  p.on('websocket',socket=>errors.push(socket.url()))
  await p.exposeFunction('reportPolicyViolation',url=>errors.push('CSP blocked '+url))
  await p.context().route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()),file=url.pathname.slice(1)
    if(offline||req.method()!=='GET'||url.origin!=='https://heath.test'||!files.includes(file)){
      errors.push('Unexpected request '+req.method()+' '+url)
      return route.abort()
    }
    loaded.push(file)
    return route.fulfill({path:'docs/studies/picture-house/'+file})
  })
  await p.addInitScript(()=>{
    document.addEventListener('securitypolicyviolation',e=>window.reportPolicyViolation(e.blockedURI))
    let device
    const request=GPUAdapter.prototype.requestDevice,map=GPUBuffer.prototype.mapAsync
    GPUAdapter.prototype.requestDevice=async function(...args){return device=await request.apply(this,args)}
    GPUBuffer.prototype.mapAsync=function(...args){
      const pending=map.apply(this,args)
      if(window.failNextRead)device.destroy()
      return pending
    }
  })
  const beat=process.env.BEAT_TEST==='1'
  await p.goto('https://heath.test/run.html?person=ana&'+(beat?'bpm=202':'pace=easy'))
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
  assert.deepEqual(loaded.sort(),files)
  offline=true
  await p.context().setOffline(true)
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  assert.equal(await p.getAttribute('#easy','aria-pressed'),'true')
  const target=beat?'#limit':'#fast'
  await p.tap(target)
  assert.equal(await p.getAttribute(target,'aria-pressed'),'true')
  await check('ana',beat?420:310)
  await p.tap('#pause')
  if(beat){
    assert.match(await p.textContent('#foot'),/late/)
    assert.ok(parseFloat(await p.textContent('#offset'))>60)
    assert.equal(await p.getAttribute('#run','data-bpm'),'240')
    assert.equal(await p.evaluate(()=>lucidBeat.observe().status),'late')
    await assert.rejects(p.evaluate(()=>lucidBeat.cue(-5)),/Invalid beat request/)
  }else{
    assert.equal(await p.evaluate(()=>typeof window.lucidBeat),'undefined')
  }
  await picture('ana')
  await p.tap('#steady')
  if(beat){
    assert.equal(await p.getAttribute('#run','data-bpm'),'208')
    assert.equal(await p.textContent('#offset'),'–')
    await p.tap('#pause')
    await check('ana',560)
    assert.match(await p.textContent('#offset'),/ms/)
    const changed=await p.evaluate(()=>{
      const tick=lucidBeat.observe().tick
      const ok=lucidBeat.cue(211)
      const after=lucidBeat.observe()
      return ok&&tick===after.tick&&after.bpm===211&&after.lateMS===null
    })
    assert.ok(changed)
    await check('ana',700)
    assert.ok(await p.evaluate(()=>lucidBeat.observe().intervals>0))
  }
  await p.tap('#mira2')
  await p.setViewportSize({width:816,height:510})
  await check('mira2',250)
  await p.tap('#push')
  await check('mira2',350)
  await p.tap('#pause')
  if(beat)assert.match(await p.textContent('#foot'),/^[LR] · /)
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
  if(beat){
    assert.equal(await p.evaluate(()=>lucidBeat.observe().status),'support lost')
    assert.equal(await p.evaluate(()=>lucidBeat.cue(216)),false)
  }
  await p.tap('#restart')
  await check('mira2',40)
  assert.equal(await p.getAttribute('#drive','aria-pressed'),'true')
  await p.evaluate(()=>{window.failNextRead=true})
  await p.waitForFunction(()=>run.dataset.failed)
  assert.equal(await p.locator('#message button').count(),1)
  assert.ok(await p.locator('#message button').isVisible())
  assert.doesNotMatch(await p.textContent('#message'),/mapAsync/)
  assert.deepEqual(errors,[])
  console.log('Five static files at startup. Both runners, pace, push, drive and restart worked offline.')
  // A full page reload needs access to the static files again.
  await p.context().setOffline(false)
  offline=false
  loaded.length=0
  // Retry must create a new device and recover the current URL, including
  // the runner and pace chosen after startup.
  await Promise.all([p.waitForEvent('load'),p.tap('#message button')])
  await check('mira2',45)
  assert.deepEqual(loaded.sort(),files)
  assert.equal(await p.getAttribute('#steady','aria-pressed'),'true')
  assert.equal(await p.locator('#message').isVisible(),false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
