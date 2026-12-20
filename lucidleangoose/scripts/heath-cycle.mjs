// CHROMIUM=/usr/bin/chromium node scripts/heath-cycle.mjs
// Readback here is strictly for validation. Sample the demo every 50 ms.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await page.goto('https://heath.test/')
  const data=await page.evaluate(async ()=>{
    const {makeStance,stateFloats}=await import('/reflex-balance.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const world=await makeStance(device,1)
    const depth={chest:1.55,arm:1.45,glutes:1.3,abdomen:1.3,jaw:1.25}
    // Fixed fixture for the 74 kg exercise. Each change falls exactly on
    // a batch boundary. Only the very first batch sets the body upright.
    const laps=5,frames=2520/12
    const output=device.createBuffer({size:world.size*frames*laps,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(let f=0;f<frames*laps;f++){
      const e=device.createCommandEncoder(),t=f*12%2520
      world.command(0,{reset:f===0,ticks:12,kick:t===1008?8:t===1752?-8:0,stimulus:6,amplitude:t>=72&&t<312?.7:0,depth})
      world.upload()
      world.encode(e)
      e.copyBufferToBuffer(world.bodies,0,output,f*world.size,world.size)
      device.queue.submit([e.finish()])
    }
    await output.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(output.getMappedRange())
    if(!data.every(Number.isFinite))throw Error('nonfinite')
    const cycles=Array.from({length:laps},(_,lap)=>{
      const col=k=>Array.from({length:frames},(_,i)=>data[(lap*frames+i)*stateFloats+k])
      const thigh=col(48)
      return {peakKneeDegrees:Math.max(...col(5).map((shank,i)=>(shank-thigh[i])*180/Math.PI)),
        stop:Math.max(...col(11)),tick:col(7).at(-1),finalAnkleMm:col(0).at(-1)*1000}
    })
    output.unmap();output.destroy();world.destroy();device.destroy()
    return cycles
  })
  for(const [i,d] of data.entries()){
    assert.equal(d.stop,0)
    assert.equal(d.tick,(i+1)*2520)
    assert.ok(d.peakKneeDegrees>28&&d.peakKneeDegrees<36)
    assert.ok(Math.abs(d.finalAnkleMm)<1)
  }
  console.log(JSON.stringify(data))
}finally{await browser.close()}
