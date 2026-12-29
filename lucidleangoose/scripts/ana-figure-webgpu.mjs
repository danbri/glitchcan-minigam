// Compare the production WebGPU placement pass against the offline garment
// and hand reference, including both shoulder girdles and reserved slots.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { who, root } from './garments/figure-node.mjs'
import { frameOffset, shoulderFrames, handRestFrames } from '../src/engine/ana/hand-anatomy.js'
import { beltBone } from '../src/engine/ana/belt-bone.js'

const figure=await import(new URL('docs/studies/rummage/figure.js',root))
await figure.frames()
const cases=[], offsets=Array.from({length:60},(_,b)=>frameOffset(b))
for(const [name,size] of [['dance',.91],['push',1.08]]){
  const actor=await (await import('../src/engine/ana/'+name+'.js'))[name](who)
  const poses=[]
  for(let i=0;i<180;i++){
    if(i===30)actor.push(24,[-1,.5])
    actor.advance(1/60)
    if(i%6)continue
    const state=actor.handSample, fingers=actor.fingers
    const links=new Float32Array(60*18)
    offsets.forEach((o,b)=>links.set(state.subarray(o,o+12),18*b))
    const expected=Array.from(beltBone(figure.matrices(actor.links,actor.rest,fingers,true)),v=>v*size)
    const shoulders=[]
    for(const g of shoulderFrames(fingers,actor.rest)){
      for(const [r,p] of [[g.rotation,g.pivot],[g.blade,g.ac]]){
        for(let j=0;j<3;j++)shoulders.push(...r.slice(3*j,3*j+3),p[j])
      }
    }
    poses.push({links:[...links],expected,shoulders})
  }
  cases.push({name,size,poses,rest:actor.rest})
  actor.close?.()
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,600)))
  await page.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!=='https://figure.test')return r.abort()
    if(url.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!/^\/(ana|characters)\/[a-z-]+\.(js|json|wasm)$/.test(url.pathname))return r.abort()
    const contentType={js:'text/javascript',json:'application/json',wasm:'application/wasm'}[url.pathname.split('.').pop()]
    return r.fulfill({contentType,body:readFileSync(new URL('../src/engine'+url.pathname,import.meta.url))})
  })
  await page.goto('https://figure.test/')
  await page.evaluate(async({cases,frames,live,offsets})=>{
    const {createFigurePlacement}=await import('./ana/figure-gpu.js')
    const {createLayerPalette}=await import('./characters/layer-rig-gpu.js')
    const info=await (await fetch('./ana/bone-rig.json')).json()
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const U=GPUBufferUsage
    const storage=size=>device.createBuffer({size,usage:U.COPY_SRC|U.COPY_DST|U.STORAGE})
    const read=size=>device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
    const source=storage(60*18*4), bones=storage(256*48)
    const palette=await createLayerPalette(device,bones,info)
    const result=read(bones.size+palette.shoulder.size)
    device.pushErrorScope('validation')
    for(const {name,size,poses,rest} of cases){
      const place=await createFigurePlacement(device,bones,palette.shoulder,rest,frames,size,
        (cmd,buffer)=>cmd.copyBufferToBuffer(source,0,buffer,0,source.size))
      const maxima={}
      for(const [i,{links,expected,shoulders}] of poses.entries()){
        device.queue.writeBuffer(source,0,new Float32Array(links))
        palette.update(null,rest,null,0,place)
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(bones,0,result,0,bones.size)
        cmd.copyBufferToBuffer(palette.shoulder,0,result,bones.size,palette.shoulder.size)
        device.queue.submit([cmd.finish()])
        await result.mapAsync(GPUMapMode.READ)
        const a=new Float32Array(result.getMappedRange())
        if(new Uint32Array(a.buffer)[256*12+48]!==1)throw Error('Missing shoulders')
        for(let j=0;j<260*12;j++){
          const b=Math.floor(j/12)
          const ref=b>=256?shoulders[j-256*12]:b>=253?expected[j-143*12]:b>=110?0:expected[j]
          const err=Math.abs(ref-a[j])
          const key=b<17?'body':b<45?'twist':b<77?'right':b<109?'left':b<110?'palm':b<253?'reserved':b<256?'extras':'shoulder'
          if(!(err>=0))throw Error('Nonfinite frame '+name+' '+i+' slot '+b)
          if(!maxima[key]||maxima[key].err<err)maxima[key]={err,i,b,row:j%12,ref,gpu:a[j]}
        }
        result.unmap()
      }
      console.log(name,JSON.stringify(Object.fromEntries(Object.entries(maxima).map(([k,v])=>[k,v.err]))))
      const bad=Object.entries(maxima).filter(([k,v])=>v.err>(k==='reserved'?0:2e-5))
      if(bad.length)throw Error(JSON.stringify(bad))
      place.destroy()
    }
    palette.destroy();result.destroy();source.destroy();bones.destroy()
    if(live){
      const {motorBatch}=await import('./ana/motor-gpu.js')
      const module=await WebAssembly.compileStreaming(fetch('./ana/controller.wasm'))
      const batch=await motorBatch(device,2)
      const actors=['dance','box'].map((mode,i)=>{
        const w=new WebAssembly.Instance(module,{}).exports
        w.ana_who(0);w.ana_body(2)
        if(!w.gpu_stand(1,3*i,0))throw Error('Cannot stand')
        return {runtime:w,mode}
      })
      async function check({runtime:w}){
        const data=read(60*18*4), cmd=device.createCommandEncoder()
        const ref=new Float32Array(w.memory.buffer,w.ana_tick(0)+512*4,1246).slice()
        batch.copyLinks(w,cmd,data)
        device.queue.submit([cmd.finish()])
        await data.mapAsync(GPUMapMode.READ)
        const actual=new Float32Array(data.getMappedRange())
        offsets.forEach((o,b)=>{
          for(let k=0;k<12;k++){
            if(!(Math.abs(ref[o+k]-actual[b*18+k])<1e-6))throw Error('Committed link '+b+' component '+k+' '+ref[o+k]+' vs '+actual[b*18+k])
          }
        })
        data.unmap();data.destroy()
      }
      await batch.step(actors,4)
      for(let i=0;i<3;i++){
        const pending=batch.step(actors.reverse(),4)
        await Promise.all([pending,...actors.map(check)])
        await Promise.all(actors.map(check))
      }
      const w=actors[0].runtime
      w.gpu_stand(1,0,0)
      let rejected=false
      try{batch.copyLinks(w,device.createCommandEncoder(),null)}catch(e){rejected=/No committed/.test(e.message)}
      if(!rejected)throw Error('Stale pose after reset')
      batch.close()
      console.log('Verified 60 links on both actors across pending, reordered and reset steps')
    }
    const error=await device.popErrorScope()
    if(error)throw Error(error.message)
    device.destroy()
  },{cases,frames:handRestFrames,live:process.argv.includes('--live'),offsets})
}finally{await browser.close()}
