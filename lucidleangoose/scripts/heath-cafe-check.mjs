// Two matched supports, mirrored arms and independent GPU state.
// CHROMIUM=/usr/bin/chromium node scripts/heath-cafe-check.mjs
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {cafeArms} from './scripts/heath-cafe-arms.mjs'
  export {armsStart,stateFloats} from './src/engine/characters/reflex-balance.js'
  export {plaza} from './src/engine/characters/heath-plaza.js'`},
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,300)))
  await page.route('https://cafe.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://cafe.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const data=await page.evaluate(async()=>{
    const {cafeArms,armsStart,stateFloats,plaza}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const U=GPUBufferUsage,errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const store=a=>{
      const buffer=device.createBuffer({size:a.byteLength,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
      device.queue.writeBuffer(buffer,0,a);return buffer
    }
    const body=new Float32Array(2*stateFloats)
    for(const i of [0,1]){
      const offset=i*stateFloats
      body[offset+6]=.16
      body[offset+armsStart-4]=i?-1:1
      body.set([-.40,-1.27,0,0],offset+armsStart)
    }
    const people=['robin','nell'].map(id=>({world:{bodies:store(body)},p:{id}}))
    const city=store(new Float32Array(4*plaza.size))
    const sim=await cafeArms(device,city,people,code=>device.createShaderModule({code}))
    const step=(ticks,reset=false)=>{
      const enc=device.createCommandEncoder()
      sim.encode(enc,ticks,reset);device.queue.submit([enc.finish()])
    }
    const view=device.createBuffer({size:64,usage:U.COPY_DST|U.MAP_READ})
    async function sample(){
      const enc=device.createCommandEncoder()
      sim.nodes.forEach(({meter},j)=>{
        enc.copyBufferToBuffer(meter,0,view,j*32,16)
        for(const i of [0,1]){
          const offset=(i*stateFloats+armsStart)*4
          enc.copyBufferToBuffer(people[j].world.bodies,offset,view,j*32+16+i*8,8)
        }
      })
      device.queue.submit([enc.finish()])
      await view.mapAsync(GPUMapMode.READ)
      const f=new Float32Array(view.getMappedRange())
      const rows=[0,1].map(j=>{
        const [q,want,flex,extend,shoulderR,right,shoulderL,left]=f.slice(j*8,j*8+8)
        if(Math.abs(q+(j?right:left))>1e-6||Math.abs((j?left:right)+1.27)>1e-6||
           Math.max(Math.abs(shoulderL+.4),Math.abs(shoulderR+.4))>1e-6)throw Error('Wrong limb')
        return [q*180/Math.PI,want*180/Math.PI,flex,extend]
      })
      view.unmap()
      return rows
    }
    device.queue.writeBuffer(city,plaza.activity*16,new Float32Array([.46,0,0,0,.46,0,0,0]))
    step(0,true)
    const reset=await sample()
    step(480)
    const rest=await sample()
    sim.nodes[0].load(true)
    step(1)
    const odd=await sample()
    step(35)
    const dip=await sample()
    step(444)
    const recovery=await sample()
    device.queue.writeBuffer(city,plaza.activity*16,new Float32Array([.46,0,0,0,.46,.65,0,0]))
    step(192)
    const conversation=await sample()
    sim.nodes[0].load(false)
    device.queue.writeBuffer(city,plaza.activity*16,new Float32Array([.46,0,0,0,.46,0,0,0]))
    step(0,true)
    const replay=await sample()
    // Warm pipelines, including CPU encoding and queue submission. No
    // draw, readback or synchronisation between frames in a sample.
    const ms=[]
    for(let i=0;i<3;i++){
      const t=performance.now()
      for(let j=0;j<30;j++)step(4)
      await device.queue.onSubmittedWorkDone()
      ms.push((performance.now()-t)/30)
    }
    return {reset,rest,odd,dip,recovery,conversation,replay,ms,errors}
  })
  console.log(JSON.stringify(data))
  const {reset,rest,odd,dip,recovery,conversation,replay,errors}=data
  assert.deepEqual(errors,[])
  assert.deepEqual(rest[0],rest[1])
  assert.deepEqual(odd,rest)
  assert.deepEqual(reset,replay)
  assert.ok(Math.abs(rest[0][0]-rest[0][1])<2)
  assert.ok(dip[1][0]-dip[0][0]>3)
  assert.ok(Math.abs(dip[1][0]-rest[1][0])<1)
  assert.ok(Math.abs(recovery[0][0]-rest[0][1])<3)
  assert.ok(recovery[0][2]>recovery[1][2]+.02)
  assert.ok(conversation[1][0]-recovery[1][0]>10)
  assert.ok(Math.abs(conversation[0][0]-recovery[0][0])<2)
}finally{await browser.close()}
