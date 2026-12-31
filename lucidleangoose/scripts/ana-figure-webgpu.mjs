// Compare the production WebGPU placement pass against the offline garment
// and hand reference, including both shoulder girdles and reserved slots.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { who, root } from './garments/figure-node.mjs'
import { frameOffset, shoulderFrames, handRestFrames } from '../src/engine/ana/hand-anatomy.js'
import { beltBone } from '../src/engine/ana/belt-bone.js'

const {poser,POSES}=await import('./layers/body-poses.mjs')
const {skinShapes,ANA_BODY}=await import('../src/engine/characters/skin-shapes.js')
const {surfaceBinding,poseSuit,reshape}=await import('../src/engine/ana/suit-body.js')
function serializeBinding(){
  const data=surfaceBinding()
  for(const k of ['ops','arcs','samples','rest'])data[k]=[...data[k]]
  return data
}
const bindings=[serializeBinding()]
const figure=await import(new URL('docs/studies/rummage/figure.js',root))
await figure.frames()
const {bindPalms}=await import('../src/engine/ana/palm-fields.js')
const quick=process.argv.includes('--quick')
const cases=[], offsets=Array.from({length:60},(_,b)=>frameOffset(b))
for(const [name,size] of [['dance',.91],['push',1.08]]){
  const actor=await (await import('../src/engine/ana/'+name+'.js'))[name](who)
  const palms=bindPalms(figure.wrists(actor.rest,true))
  const opposed=palms.filter(f=>f.name.startsWith('Opponens '))
  if(opposed.length!==4)throw Error('Missing bilateral thumb or fifth-ray fields')
  const poses=[]
  for(let i=0;i<(quick?12:180);i++){
    if(i===30)actor.push(24,[-1,.5])
    actor.advance(1/60)
    // Dance replays its 30 Hz telemetry with a straight interpolation
    // of world points, while its links follow arcs. Keep the intermediate
    // poses for the rig comparison. Sample adjacent whole ticks as well
    // so the independent tendon sites and the links have the same pose.
    if(i%6 && !(name==='dance' && i%6===1))continue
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
    const primary=Float32Array.from(expected.slice(0,110*12))
    primary.girdles=shoulderFrames(fingers,actor.rest)
    const air=.5+.4*Math.sin(i/9)
    const surface=[...poseSuit(primary,undefined,undefined,air)]
    // Read the mechanical endpoints independently of the field fit.
    let spans=null
    if(name!=='dance' || i%2===1){
      const muscles=actor.handAnatomy((b,p)=>p.map((_,r)=>{
        const o=18*b+3+3*r
        return links[18*b+r]+p[0]*links[o]+p[1]*links[o+1]+p[2]*links[o+2]
      })).muscles
      spans=opposed.map(f=>{
        const label=(f.sign===1?'Right ':'Left ')+f.name.toLowerCase()
        const line=muscles.find(m=>m.name===label)?.sites
        if(line?.length!==2)throw Error('Missing mechanical line for '+label)
        return line.flat().map(x=>x*size)
      })
    }
    poses.push({links:[...links],expected,shoulders,surface,air,spans})
  }
  cases.push({name,size,poses,rest:actor.rest,palms,opposed})
  if(name==='push'){
    // Stress the field independent of controller competence. These are
    // reference fixtures only. No joint targets enter the live actor.
    const rig=JSON.parse(readFileSync(new URL('../src/engine/ana/bone-rig.json',import.meta.url)))
    const pose=poser(rig,actor.rest)
    const edited=skinShapes({...ANA_BODY,wide:{...ANA_BODY.wide,chest:1.08},muscle:1.15,seed:3})
    const girdles=shoulderFrames(actor.fingers,actor.rest)
    const fixtures=[...Object.values(POSES),{upper:[-132,0,10],fore:[0,65,105],'upper/1':[112,0,0],chest:[0,0,-35]}]
    for(const variant of [0,1]){
      if(variant){reshape(edited);bindings.push(serializeBinding())}
      for(const f of fixtures){
        const primary=Float32Array.from(pose(f).slice(0,110*12),v=>v*size)
        primary.girdles=girdles
        const surface=[...poseSuit(primary,undefined,undefined,.7)]
        poses.push({expected:[...primary],girdles,surface,air:.7,variant})
      }
    }
  }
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
  await page.evaluate(async({cases,frames,live,offsets,bindings})=>{
    const [binding]=bindings
    for(const binding of bindings)for(const k of ['ops','arcs','samples','rest'])binding[k]=Float32Array.from(binding[k])
    const {createSurfacePose}=await import('./ana/surface-gpu.js')
    const {createFigurePlacement}=await import('./ana/figure-gpu.js')
    const {createLayerPalette}=await import('./characters/layer-rig-gpu.js')
    const info=await (await fetch('./ana/bone-rig.json')).json()
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const U=GPUBufferUsage
    const storage=size=>device.createBuffer({size,usage:U.COPY_SRC|U.COPY_DST|U.STORAGE})
    const read=size=>device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
    const source=storage(60*18*4), bones=storage(256*48)
    const palette=await createLayerPalette(device,bones,info)
    const form=storage(binding.rest.byteLength+96), join=storage(binding.rest.byteLength)
    const at=bones.size+palette.shoulder.size
    const worldAt=at+form.size+join.size
    const result=read(worldAt+palette.world.size)
    device.pushErrorScope('validation')
    for(const {name,size,poses,rest,palms,opposed} of cases){
      const errors=opposed.map(()=>0)
      let minSpan=Infinity,maxSpan=0
      const place=await createFigurePlacement(device,bones,palette.shoulder,rest,frames,size,
        (cmd,buffer)=>cmd.copyBufferToBuffer(source,0,buffer,0,source.size))
      const field=await createSurfacePose(device,palette,size)
      console.log(name,poses.length,'poses')
      const maxima={},peak={}
      const arcs=Array.from({length:5},(_,i)=>binding.arcs[i*8])
      const turns=new Set(binding.quats)
      for(const [i,{links,expected,shoulders,surface,air,girdles,spans,variant=0}] of poses.entries()){
        if(links){
          device.queue.writeBuffer(source,0,new Float32Array(links))
          palette.update(null,rest,null,0,place)
        }else{
          const m=new Float32Array(expected)
          m.girdles=girdles
          device.queue.writeBuffer(bones,0,m)
          palette.update(m,rest)
        }
        field.request(form,23);field.request(join)
        field.update(air,bindings[variant],()=>bindings[variant])
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(form,0,result,at,form.size)
        cmd.copyBufferToBuffer(join,0,result,at+form.size,join.size)
        cmd.copyBufferToBuffer(palette.world,0,result,worldAt,palette.world.size)
        cmd.copyBufferToBuffer(bones,0,result,0,bones.size)
        cmd.copyBufferToBuffer(palette.shoulder,0,result,bones.size,palette.shoulder.size)
        device.queue.submit([cmd.finish()])
        await result.mapAsync(GPUMapMode.READ)
        const a=new Float32Array(result.getMappedRange())
        if(new Uint32Array(a.buffer)[256*12+48]!==1)throw Error('Missing shoulders')
        if(links)for(let j=0;j<260*12;j++){
          const b=Math.floor(j/12)
          const ref=b>=256?shoulders[j-256*12]:b>=253?expected[j-143*12]:b>=110?0:expected[j]
          const err=Math.abs(ref-a[j])
          const key=b<17?'body':b<45?'twist':b<77?'right':b<109?'left':b<110?'palm':b<253?'reserved':b<256?'extras':'shoulder'
          if(!(err>=0))throw Error('Nonfinite frame '+name+' '+i+' slot '+b)
          if(!maxima[key]||maxima[key].err<err)maxima[key]={err,i,b,row:j%12,ref,gpu:a[j]}
        }
        if(links){
          const world=a.subarray(worldAt/4)
          function atPoint([x,y,z,b]){
            return [0,4,8].map(r=>{
              const o=12*b+r
              return x*world[o]+y*world[o+1]+z*world[o+2]+world[o+3]
            })
          }
          if(spans)for(const [line,f] of opposed.entries()){
            const points=[...atPoint(f.a),...atPoint(f.b)]
            for(const j of [0,3]){
              const dist=Math.hypot(...[0,1,2].map(k=>points[j+k]-spans[line][j+k]))
              errors[line]=Math.max(errors[line],dist)
              if(!(dist<.00001))throw Error(f.name+' '+name+' '+i+' sign '+f.sign+' end '+j+' error '+dist)
            }
          }
          for(const {a,b,name} of palms){
            const p=atPoint(a),q=atPoint(b)
            const ratio=Math.hypot(...p.map((v,k)=>v-q[k]))/(size*Math.hypot(...p.map((_,k)=>a[k]-b[k])))
            if(!(ratio>=.5 && ratio<=2))throw Error(name+' span outside volume compensation '+ratio)
            minSpan=Math.min(minSpan,ratio)
            maxSpan=Math.max(maxSpan,ratio)
          }
        }
        const gpu=a.subarray(at/4,(at+form.size)/4)
        const other=a.subarray((at+form.size)/4)
        if(gpu[7]!==23 || other[7]!==surface[7])throw Error('Layer mask lost')
        for(let j=0;j<surface.length;j++){
          if(j!==7 && gpu[j]!==other[j])throw Error('Mismatched surface consumers')
          const q=Math.floor(j/4), c=j%4, arc=arcs.find(o=>q>=o&&q<o+binding.frames*4)
          const key=q<12?'boxes':arc?((q-arc)%4&&c===3?'centre':'bend'):turns.has(q)?'rotation':'shape'
          const sign=turns.has(q)&&gpu[4*q+3]*surface[4*q+3]<0?-1:1
          const err=Math.abs(sign*gpu[j]-(j===7?23:surface[j]))
          if(!(err>=0))throw Error('Nonfinite SDF '+q+' '+c)
          if(!peak[key]||peak[key].err<err)peak[key]={err,i,q,c,ref:surface[j],gpu:gpu[j]}
        }
        for(const [n,b] of [16,1].entries())for(let k=0;k<12;k++){
          const value=expected[b*12+k]/size*(k%4===3?1000:1)
          if(!(Math.abs(value-gpu[surface.length+n*12+k])<.002))throw Error('Head/chest mismatch')
        }
        result.unmap()
      }
      console.log(name,'intrinsics',JSON.stringify({errors,minSpan,maxSpan}))
      console.log(name,JSON.stringify(Object.fromEntries(Object.entries(maxima).map(([k,v])=>[k,v.err]))))
      const bad=Object.entries(maxima).filter(([k,v])=>v.err>(k==='reserved'?0:2e-5))
      if(bad.length)throw Error(JSON.stringify(bad))
      for(const [key,v] of Object.entries(peak))console.log(name,key,JSON.stringify(v))
      if(Object.entries(peak).some(([k,v])=>v.err>(['rotation','bend'].includes(k) ? .0001 : .03)))throw Error('SDF deviation')
      field.destroy();place.destroy()
    }
    form.destroy();join.destroy();palette.destroy();result.destroy();source.destroy();bones.destroy()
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
  },{cases,bindings,frames:handRestFrames,live:process.argv.includes('--live'),offsets})
}finally{await browser.close()}
