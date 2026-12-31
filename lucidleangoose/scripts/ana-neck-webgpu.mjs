// Exercise the actual WebGPU skin cage at rest, including the startup design.
// A constrained point near the neck should not be pulled onto a shoulder.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { startShapes } from '../src/engine/ana/start-body.js'
import { calmNeck, withHead, poseSuit, reshape, cornersWGSL } from '../src/engine/ana/suit-body.js'
import { NECK } from '../src/engine/ana/body-joins.js'

const { a: { points } } = await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin',import.meta.url)))
calmNeck(points)
withHead(points,()=>1)
const base=[1,0,0,0,0,1,0,0,0,0,1,0]
const bones=Float32Array.from({length:110*12},(_,i)=>base[i%12])
const initial=()=>[...poseSuit(bones),...base,...base]
const models=[initial()]
reshape(startShapes())
models.push(initial())
const browser=await chromium.launch({ executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'] })
try {
  const page=await browser.newPage()
  await page.route('**/*',r=>r.fulfill({body:'<!doctype html>',contentType:'text/html'}))
  await page.goto('https://ana.test/')
  const result=await page.evaluate(async ({data,models,code})=>{
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code}),entryPoint:'place'}})
    const U=GPUBufferUsage,count=data.length/12
    function buffer(values){
      const a=new Float32Array(values)
      const b=device.createBuffer({size:a.byteLength,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
      device.queue.writeBuffer(b,0,a)
      return b
    }
    const placed=buffer(count*8)
    const read=device.createBuffer({size:placed.size,usage:U.COPY_DST|U.MAP_READ})
    const group=(i,...buffers)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(i),entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
    const inputs=group(0,buffer(data),placed,buffer(count*4))
    const out=[]
    for (const model of models){
      const encoder=device.createCommandEncoder()
      const pass=encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,inputs)
      pass.setBindGroup(1,group(1,buffer(model)))
      pass.dispatchWorkgroups(Math.ceil(count/32))
      pass.end()
      encoder.copyBufferToBuffer(placed,0,read,0,placed.size)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(GPUMapMode.READ)
      out.push(Array.from(new Float32Array(read.getMappedRange())))
      read.unmap()
    }
    return out
  },{data:Array.from(points),models,code:cornersWGSL})
  for(const [i,positions] of result.entries()){
    const worst=[0,0],turn=[0,0],seen=[0,0]
    for(let j=0;j<points.length/12;j++){
      const [x,y,z,share,...n]=points.slice(12*j,12*j+7)
      if(Math.abs(z)>65 || share>=.01 || y+.32*x<=NECK-50 || x>=0)continue
      const side=+(z<0), [u,v,w,,a,b,c]=positions.slice(8*j,8*j+7)
      const gap=Math.hypot(x-u,y-v,z-w)
      const angle=Math.acos(Math.max(-1,Math.min(1,n[0]*a+n[1]*b+n[2]*c)))*180/Math.PI
      worst[side]=Math.max(worst[side],gap)
      turn[side]=Math.max(turn[side],angle)
      seen[side]++
    }
    assert.ok(seen.every(n=>n>5))
    assert.ok(worst.every(mm=>mm<0.01),'Neck moved at rest '+worst)
    assert.ok(turn.every(deg=>deg<3),'Rear neck normal changed '+turn)
    console.log(JSON.stringify({model:i?'startup':'reference',worst,turn,seen}))
  }
}finally{await browser.close()}
