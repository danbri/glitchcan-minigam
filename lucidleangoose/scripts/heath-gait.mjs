// CHROMIUM=/usr/bin/chromium node scripts/heath-gait.mjs
// Readback here is strictly for validation. Opposing pulses, held drive and loss of support.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'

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
  const pass=await page.evaluate(async args=>{
    const {makeStance,stateFloats,ballStart,sideStart}=await import('/reflex-balance.js')
    const {gaitCode}=await import('/heath-gait.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const results=[]
    for(const run of [false,true]){
      const sim=await makeStance(device,2,{massKg:args.kg,gait:gaitCode(run)})
      const frames=args.frames
      const buffer=device.createBuffer({size:sim.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      for(let k=0;k<frames;k++){
        const enc=device.createCommandEncoder()
        sim.command(0,{reset:k===0,ticks:4,shot:k===300?1:k===450?2:0})
        sim.upload();sim.encode(enc)
        enc.copyBufferToBuffer(sim.bodies,0,buffer,k*sim.size,sim.size)
        device.queue.submit([enc.finish()])
      }
      await buffer.mapAsync(GPUMapMode.READ)
      const arr=new Float32Array(buffer.getMappedRange())
      if(!arr.every(Number.isFinite))throw Error('Nonfinite')
      results.push(Array.from({length:frames},(_,k)=>[0,1].map(i=>{
        const s=arr.subarray((2*k+i)*stateFloats,(2*k+i+1)*stateFloats)
        return [...s.slice(0,12),...s.slice(32,52),...s.slice(ballStart+8,ballStart+20),...s.slice(sideStart,sideStart+4),...s.slice(ballStart,ballStart+8)]
      })))
      buffer.unmap();buffer.destroy();sim.destroy()
    }
    return results
  },{kg:+process.env.KG||74,frames:+process.env.FRAMES||600})
  console.log(JSON.stringify(pass))
}finally{await browser.close()}
