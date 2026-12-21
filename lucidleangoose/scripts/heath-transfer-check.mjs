// Lateral transfer in the opt-in spatial AVBD model.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
const trials=[ana,mira2].flatMap(p=>[{}, {transfer:1}, {transfer:-1},
  {transfer:1,release:true}, {transfer:1,impulse:-3},{transfer:1,impulse:3},
  {transfer:1,impulse:15},{transfer:1,lift:false},{sideKick:12},{sideKick:45}
].map(c=>({name:p.name,...stanceProfile(p),...c})))
for(const [i,p] of streetCast.entries())trials.push({name:p.name,...stanceProfile(p),transfer:(i%2?1:-1),release:true})
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://step.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://step.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(async trials=>{
    const {makeBodyAVBD,bodyStride,bodyHz}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await makeBodyAVBD(device,trials,1,{spatial:true})
    const n=6*bodyHz
    const read=device.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const inputs=trials.map(t=>({}))
    function run(start,end){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(2,start===0,inputs,240)
      sim.upload()
      for(let k=start;k<=end;k++){
        sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,k*sim.memory.size,sim.memory.size)
      }
      device.queue.submit([enc.finish()])
    }
    run(0,0)
    trials.forEach((t,i)=>Object.assign(inputs[i],t))
    run(1,1)
    inputs.forEach(c=>c.sideKick=0)
    run(2,360)
    inputs.forEach(c=>{if(c.release)c.transfer=0;c.sideKick=c.impulse??0})
    run(361,361)
    inputs.forEach(c=>c.sideKick=0)
    run(362,n)
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('Nonfinite trajectory')
    const output=trials.map((t,j)=>Array.from({length:n+1},(_,k)=>{
      const at=(i,f)=>a[k*sim.memory.size/4+j*sim.strideFloats+16*i+f]
      const load=s=>[0,1,2,3].reduce((x,i)=>x-at(11+s*4+i,9),0)
      const sole=s=>Math.min(...[0,1,2,3].map(i=>at(11+s*4+i,13)))
      const pins=Math.max(...Array.from({length:10},(_,i)=>at(1+i,12)))
      return {z:at(0,12),v:at(0,13),roll:at(0,14),shin:at(3,14),ankle:at(5,14),
        x:at(0,0),thigh:at(1,2),lower:at(3,2),knee:at(3,2)-at(1,2),xf:at(5,0),toe:-at(13,9)-at(14,9),r:load(0),l:load(1),min:sole(0),other:sole(1),pins,hip:at(1,13),
        ext:at(5,13),y:at(0,1),pitch:at(0,2),rz:at(5,3),lz:at(6,3)}
    }))
    read.unmap();read.destroy();sim.destroy()
    return output
  },trials)
  if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(result))
  for(const [i,rows] of result.entries()){
    const t=trials[i]
    const r=rows.at(-1)
    if(i===+process.env.DETAIL){
      console.log(Object.keys(r).join(' '))
      for(const k of [0,1,3,6,12,18,24,30,45,60,90,120,150,180,240,300,360])console.log(k,...Object.values(rows[k]).map(x=>+x.toFixed(4)))
    }
    console.log(i,t.name,t.transfer||t.sideKick||0,...[r.z,r.v,r.roll,r.r,r.l,r.pitch,Math.max(...rows.map(x=>x.pins)),Math.max(...rows.map(x=>Math.abs(x.z)))].map(x=>+x.toFixed(5)))
  }
}finally{await browser.close()}
