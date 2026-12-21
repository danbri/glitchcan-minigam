// Deterministic GPU queue + host timings on the public study bundle.
// Hold rAF between frames so the CPU cannot queue the next sample early.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {drawStride} from './heath-visibility.mjs'
const folder='docs/studies/picture-house/'
const out=process.env.HEATH_SHOTS
const mode=process.argv.includes('--direct')?'direct':'shared'
const moving=process.argv.includes('--moving')
const diagnose=process.argv.includes('--diagnose')
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage({viewport:{width:680,height:525},hasTouch:true})
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,480))})
  await page.route('https://heath.test/**',r=>{
    const name=new URL(r.request().url()).pathname.slice(1)
    return /^[\w-]+\.(html|js|bin|jpg)$/.test(name)?r.fulfill({path:folder+name}):r.abort()
  })
  await page.addInitScript(({drawStride,stepMs})=>{
    let next,queue,stamp=1000,omit=''
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>{next=fn;return 1}
    const q=GPUQueue.prototype,submit=q.submit
    q.submit=function(...args){queue=this;return submit.apply(this,args)}
    // Omit just the indexed people in selected passes. Keep physics,
    // camera, lighting of architecture and draw setup in these samples.
    const proto=GPURenderPassEncoder.prototype,draw=proto.drawIndexedIndirect
    proto.drawIndexedIndirect=function(args,offset){
      const kind=offset%drawStride===drawStride/2?'shadow':'people'
      if(omit!=='both'&&omit!==kind)return draw.call(this,args,offset)
    }
    window.frameReady=()=>!!next&&!!plaza.width
    window.measure=async skip=>{
      omit=skip
      await new Promise(raf)
      const t=performance.now(),prev=Number(plaza.dataset.frames||0)
      next(stamp)
      stamp+=stepMs
      if(queue)await queue.onSubmittedWorkDone()
      const ms=performance.now()-t
      if(plaza.dataset.failed||+plaza.dataset.frames!==prev+1)throw Error(message.textContent||'No frame')
      return ms
    }
  },{drawStride,stepMs:moving?80:1000/30})
  await page.goto('https://heath.test/streets.html?scene=wharf&solver=avbd&test=pushoff&view=all&stride=tendon&pace=varied&event=dragon&direction=scatter&skin='+mode)
  await page.waitForFunction(()=>plaza.dataset.failed||window.frameReady(),null,{polling:100,timeout:180000})
  assert.equal(await page.getAttribute('#plaza','data-failed'),null,await page.textContent('#message'))
  assert.equal(await page.getAttribute('#plaza','data-skin'),mode)
  assert.equal(await page.getAttribute('#plaza','data-actors'),'16')
  const step=skip=>page.evaluate(s=>window.measure(s),skip)
  const snaps=async name=>{
    if(out)await page.screenshot({path:out+'/'+mode+'-'+name+'.png',timeout:120000})
  }
  const series=async(name,skips)=>{
    const times=[]
    for(const skip of skips)times.push(Math.round(await step(skip)))
    console.log(mode,name,times)
  }
  await series('reset & warmup',['',''])
  if(diagnose){
    for(const skip of ['both','people','shadow'])await series('omit '+skip,[skip,skip,skip])
  }
  await series('plaza',Array(5).fill(''))
  const state=await page.locator('#plaza').evaluate(c=>({...c.dataset}))
  console.log(state)
  if(mode==='shared')assert.ok(+state.fitBytes>0)
  if(moving&&diagnose)assert.ok(+state.anaSteps>0&&+state.mira2Steps>0)
  await snaps('plaza')
  await page.selectOption('#view','attention')
  await series('attention',Array(3).fill(''))
  await snaps('attention')
  await page.evaluate(()=>document.getElementById('titan').click())
  await page.selectOption('#view','all')
  await series('market reset & warmup',['',''])
  await series('market',Array(3).fill(''))
  await snaps('market')
}finally{await browser.close()}
