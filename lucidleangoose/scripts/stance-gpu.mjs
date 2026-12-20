// CHROMIUM=/usr/bin/chromium node scripts/stance-gpu.mjs
// Readback here is strictly for validation. Snapshot one batch every 25 ms.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
  const source=readFileSync('src/engine/characters/reflex-balance.js','utf8')
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',body:source}))
  await page.goto('https://heath.test/')
  const {name,trials,results}=await page.evaluate(async()=>{
    const {makeStance,stateFloats}=await import('/stance.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const trials=[{},...[-8,8,-14,14].flatMap(kick=>[{kick},{kick,reflex:false}]),{kick:14,friction:0},{kick:50},{drive:0}]
    const world=await makeStance(device,trials.length)
    const frames=240
    const output=device.createBuffer({size:world.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(let f=0;f<frames;f++){
      const e=device.createCommandEncoder()
      trials.forEach(({kick,reflex,friction,drive},i)=>world.command(i,
        {reset:f===0,ticks:6,kick:f===80?kick:0,reflex:f<80||reflex!==false,drive,friction}))
      world.upload()
      world.encode(e)
      e.copyBufferToBuffer(world.bodies,0,output,f*world.size,world.size)
      device.queue.submit([e.finish()])
    }
    await output.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(output.getMappedRange())
    const results=trials.map((_,i)=>Array.from({length:frames},(_,f)=>{
      const a=(f*trials.length+i)*stateFloats
      return [...data.subarray(a,a+stateFloats)]
    }))
    output.unmap();output.destroy();world.destroy();device.destroy()
    return {name:adapter.info.description,trials,results}
  })
  console.log(name)
  if(process.env.STANCE_TRACE)writeFileSync(process.env.STANCE_TRACE,JSON.stringify({name,trials,results}))
  for(const [i,series] of results.entries()){
    assert.ok(series.flat().every(Number.isFinite))
    const end=series.at(-1),mid=series[79]
    const peak=k=>Math.max(...series.map(s=>Math.abs(s[k]-mid[k])))
    console.log(i,[end[7],end[0],end[5],end[6],end[32]+end[33],peak(0),peak(36),peak(5),peak(6),peak(16),peak(17)].map(v=>+v.toFixed(5)).join(' '))
  }
}finally{await browser.close()}
