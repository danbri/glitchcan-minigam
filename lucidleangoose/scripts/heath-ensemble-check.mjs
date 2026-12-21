// A full mixed street cast must match the same people solved in isolation.
// Read back link state, aligned pose and command bindings, including padding.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {streetCast,ana,mira2,chestSupport} from './heath-presets.mjs'
import {armsStart} from '../src/engine/characters/reflex-balance.js'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
const people=streetCast.map(p=>p.id==='robin'?ana:p.id==='nell'?mira2:p)
const inputs=people.map(p=>({name:p.id,...stanceProfile(p),depth:p.depth,support:chestSupport(p.form,'balance')}))
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://batch.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://batch.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const data=await page.evaluate(async ({actors,armsStart})=>{
    const {makeBodyAVBD,bodyStride}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    async function run(people,sign,split=false){
      const sim=await makeBodyAVBD(device,people)
      const offset=sim.memory.size
      const read=device.createBuffer({size:offset+sim.bodies.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      const cmd=people.map(({depth,support})=>({depth,support,kick:0}))
      async function step(ticks,reset=false,push=false){
        const enc=device.createCommandEncoder()
        for(const [i,person] of people.entries())cmd[i].kick=push&&(!split||person.name==='ana')?sign*11:0
        sim.advanceBatch(ticks,reset,cmd);sim.upload();sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,0,offset)
        enc.copyBufferToBuffer(sim.bodies,0,read,offset,sim.bodies.size)
        device.queue.submit([enc.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const raw=new Float32Array(read.getMappedRange())
        if(!raw.every(Number.isFinite))throw Error('Nonfinite mixed state')
        const out=people.map(({name},i)=>{
          const [b,c]=sim.bindings(i)
          const align=device.limits.minStorageBufferOffsetAlignment
          if(b.offset%align||c.offset%align)throw Error('Unaligned binding')
          const angle=raw[i*bodyStride+2],at=(offset+b.offset)/4,other=at+b.size/8
          if(raw[at+6]!==angle||raw[other+6]!==angle)throw Error('Wrong render record')
          return {name,angle,dx:raw[i*bodyStride],fallen:raw[at+11],
            heel:raw[at+32]+raw[other+32],toe:raw[at+33]+raw[other+33],
            height:Math.hypot(raw[at+46]-raw[at+44],raw[at+47]-raw[at+45]),
            arm:raw[at+armsStart],ticks:raw[at+7]}
        })
        read.unmap()
        return out
      }
      await step(2,true)
      const rest=await step(480)
      if(split){
        await step(1,false,true)
        // A bad last command must not reset the batch or consume Ana's push.
        const bad=cmd.slice()
        for(const input of [{kick:NaN},{friction:-1},{drive:2},{tone:Infinity},{support:-1},{depth:{arm:NaN}},{ground:[]},{ground:[0,NaN]},{ground:[0,-.2]}]){
          bad[bad.length-1]=input
          let rejected=false
          try{sim.advanceBatch(2,true,bad)}catch(e){if(e instanceof RangeError)rejected=true;else throw e}
          if(!rejected)throw Error('Accepted bad input')
        }
      }
      const pulse=await step(split?35:36,false,!split)
      await step(264)
      const end=await step(420)
      const times=[]
      for(let i=0;i<11;i++){
        const t=performance.now()
        await step(4)
        times.push(performance.now()-t)
      }
      sim.destroy();read.destroy()
      return {rest,pulse,end,median:times.sort((a,b)=>a-b)[5]}
    }
    const a=actors.find(p=>p.name==='ana'),m=actors.find(p=>p.name==='mira2')
    const full=await run(actors,1),back=await run(actors,-1)
    const selected=await run(actors,1,true),solo=await run([a],1),other=await run([m],0)
    if(errors.length)throw Error(errors.join('\\n'))
    return {full,back,selected,solo,other}
  },{actors:inputs,armsStart})
  const {full,back,selected,solo,other}=data
  for(const run of [full,back]){
    const sign=run===full?1:-1
    console.log('Impulse',11*sign,'Ns. Median ms, two steps with pose + state readback',run.median)
    for(const [i,p] of inputs.entries()){
      const a=run.rest[i],b=run.pulse[i],c=run.end[i]
      console.log(p.name,...[a.angle,b.angle,c.angle,(b.dx-a.dx)*1000,a.heel,a.toe,b.heel,b.toe,c.fallen].map(n=>+n.toFixed(4)))
    }
    for(const [i,p] of inputs.entries()){
      const a=run.rest[i],b=run.pulse[i],c=run.end[i]
      assert.ok(Math.abs((a.heel+a.toe)/p.massKg-9.81)<.15,p.name+' resting load')
      assert.ok(Math.abs(a.height-Math.hypot(.009,.466+p.rise))<1e-5,p.name+' shoulder')
      assert.ok((b.dx-a.dx)*sign>.011&&sign*(b.toe-a.toe)>45,p.name+' did not respond')
      assert.ok(!c.fallen&&Math.abs(c.angle-a.angle)<.015,p.name+' recovery')
    }
  }
  for(const [control,name] of [[solo,'ana'],[other,'mira2']]){
    const i=inputs.findIndex(p=>p.name===name)
    for(const phase of ['rest','pulse','end']){
      const a=selected[phase][i],b=control[phase][0]
      for(const k of ['dx','angle','arm','height','ticks','heel','toe'])
        assert.ok(Math.abs(a[k]-b[k])<1e-5,name+' differed in '+phase+' '+k)
    }
  }
  console.log('Solo match with split impulse. Unpushed Mira2 matched isolated control.')
}finally{await browser.close()}
