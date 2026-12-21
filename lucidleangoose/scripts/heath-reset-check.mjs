// Run after build-heath-screen.mjs. Exercise the actual matched walk and
// deliberately lose the WebGPU device during a diagnostic read.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan','--disk-cache-size=1048576']})
try{
  const page=await browser.newPage({viewport:{width:390,height:640}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('https://heath.test/**',route=>{
    const file=new URL(route.request().url()).pathname.slice(1)
    return route.fulfill({path:'docs/studies/picture-house/'+file})
  })
  await page.addInitScript(()=>{
    const log=window.check={slices:[],impulses:[],maxBatch:0,reports:[]}
    let device,queued=0
    const adapter=GPUAdapter.prototype,request=adapter.requestDevice
    adapter.requestDevice=async function(...args){return device=await request.apply(this,args)}
    const queue=GPUQueue.prototype,write=queue.writeBuffer,done=queue.onSubmittedWorkDone
    queue.writeBuffer=function(buffer,offset,data,...rest){
      // The matched command has 48 floats. Slots 0, 3 and 29 are solver
      // ticks, forward impulse and requested step length respectively.
      if(data instanceof Float32Array&&data.length===48&&data[1]>40){
        if(!data[29])log.slices.push(data[0])
        if(data[0]&&data[3])log.impulses.push([log.slices.length,data[3]])
        log.maxBatch=Math.max(log.maxBatch,++queued)
      }
      return write.call(this,buffer,offset,data,...rest)
    }
    queue.onSubmittedWorkDone=function(){
      queued=0
      if(log.slices.length===2)document.getElementById('tennis').click()
      if(log.destroyed)return Promise.reject(new Error('Device lost at queue fence'))
      return done.call(this)
    }
    const buffer=GPUBuffer.prototype,range=buffer.getMappedRange,map=buffer.mapAsync
    buffer.getMappedRange=function(...args){
      const data=range.apply(this,args)
      if(this.size===196){
        const f=new Float32Array(data)
        log.reports.push([f[7],f[14]]) // input clock, completed steps
      }
      return data
    }
    buffer.mapAsync=function(...args){
      const result=map.apply(this,args)
      if(log.lose){
        log.destroyed=true
        device.destroy()
        device.lost.then(()=>device.onuncapturederror({error:{message:'Later error'}}))
      }
      return result
    }
  })
  await page.goto('https://heath.test/reflex.html?person=ana&solver=avbd&test=pushoff&model=human&gait=matched&speed=1')
  await page.waitForFunction(()=>balance.dataset.failed||+balance.dataset.contacts>0,null,{timeout:90000})
  assert.equal(await page.getAttribute('#balance','data-failed'),null,await page.textContent('#status'))
  const log=await page.evaluate(()=>{window.check.lose=true;return window.check})
  assert.deepEqual(log.slices,Array(60).fill(4))
  assert.equal(log.maxBatch,2)
  assert.deepEqual(log.reports[0],[480,0])
  assert.deepEqual(log.impulses,[[60,5]])
  await page.waitForFunction(()=>balance.dataset.failed)
  const retry=page.locator('#status button')
  assert.equal(await retry.count(),1)
  assert.ok(await retry.isVisible())
  assert.match(await retry.textContent(),/Retry/)
  assert.ok(await page.locator('#status a[download]').isVisible())
  assert.doesNotMatch(await page.textContent('#status'),/mapAsync|Later error/)
  assert.deepEqual(errors,[])
  console.log('Matched walk passed. 240 solver ticks, one queued push, first landing and device-loss recovery.')
}finally{await browser.close()}
