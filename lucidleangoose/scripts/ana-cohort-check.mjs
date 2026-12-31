// Fixed weights. Never invokes an optimizer or saves a candidate.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { practicePage } from './ana-practice-page.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  await practicePage(page,{measure:true})
  const result=await page.evaluate(async ()=>{
    const {cohort,bodies,loadBody}=await import('./ana-cohort.mjs')
    const {block,width,actionStart,telemetry,parity}=await import('./ana-ctrnn.mjs')
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const {features,cells,outputs,defaultWeights}=await import('./src/engine/ana/ctrnn-gpu.js')
    const {secondsPerTick,fibres,muscleCount}=await import('./src/engine/ana/anatomy-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice(),errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const create=bodies(module)
    const specs=cohort(417,0,true,8)
    const size=4*block*specs.length
    const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
    const observations=new Map()
    function audit(w,frame,ledger){
      let kg=0
      for(let i=0;i<ledger.length;i+=24)kg+=ledger[i]
      observations.set(w,{kg,strength:frame[7],slow:frame[11],
        activation:Array.from({length:muscleCount},(_,i)=>frame[fibres+5*i])})
    }
    audit.lastOnly=true
    const batch=await motorBatch(device,specs.length,{practice,audit})
    const step=async (actors,chunk=8)=>{
      device.queue.writeBuffer(practice,0,new Float32Array(size/4))
      actors.forEach(a=>loadBody(a))
      for(let k=0;k<24;k+=chunk)await batch.step(actors,chunk)
    }
    const read=({runtime:w})=>{
      // The first 105 mailbox words are external events. Sample physical
      // observations from the rest of the report and mass ledger.
      const p=w.gpu_mailbox()
      return [...new Float32Array(w.memory.buffer,p+105*4,1969-105),
        ...new Float32Array(w.memory.buffer,p+4096*4,w.gpu_ledger_words())]
    }
    function spawn(spec){
      const {runtime,condition}=create(spec)
      return {...studioActor(runtime,'balance',{scene:{air:spec.air}}),condition}
    }
    const delta=(a,b)=>a.reduce((max,x,i)=>Math.max(max,Math.abs(x-b[i])),0)
    // Compare the physically committed activations to the implicit
    // update with the actual excitation and the observed previous state.
    const single=specs.map(spawn)
    const copies=single.map(()=>device.createBuffer({size:4*muscleCount,
      usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}))
    let maxError=0,largestRise=0,largestFall=0,checked=0,maxMassError=0
    const history=specs.map(()=>[])
    single.forEach(a=>loadBody(a))
    for(let tick=0;tick<24;tick++){
      const status=await batch.step(single,1)
      const cmd=device.createCommandEncoder()
      single.forEach((a,i)=>batch.copyActivation(a.runtime,cmd,copies[i]))
      device.queue.submit([cmd.finish()])
      await Promise.all(copies.map(c=>c.mapAsync(GPUMapMode.READ)))
      for(const [i,actor] of single.entries()){
        const {physical,spec}=actor.condition
        const {kg,strength,slow,activation}=observations.get(actor.runtime)
        maxMassError=Math.max(maxMassError,Math.abs(kg-74*physical[1]))
        if(strength!==Math.fround(spec.strength)||slow!==physical[3])throw Error('Wrong actor constants')
        const actual=new Float32Array(copies[i].getMappedRange())
        for(let j=0;j<muscleCount;j++){
          const old=activation[j],u=status[i].drives[j]
          const tau=(u>old ? .025 : .050)*slow*physical[2]
          const dt=secondsPerTick(physical[0])
          const predicted=old+(u-old)*dt/(tau+dt)
          maxError=Math.max(maxError,Math.abs(actual[j]-predicted))
          largestRise=Math.max(largestRise,actual[j]-old)
          largestFall=Math.max(largestFall,old-actual[j])
          checked++
        }
        copies[i].unmap()
      }
    }
    const copy=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const cmd=device.createCommandEncoder()
    cmd.copyBufferToBuffer(practice,0,copy,0,size)
    device.queue.submit([cmd.finish()])
    await copy.mapAsync(GPUMapMode.READ)
    const tape=new Float32Array(copy.getMappedRange())
    for(const [i,actor] of single.entries()){
      for(let t=1;t<24;t++){
        const offset=i*block+t*width
        const slice=(a,b)=>[...tape.subarray(offset+a,offset+b)]
        if(tape[offset+telemetry]!==t)throw Error('Stale tick '+tape[offset+telemetry]+' expected '+t+' faults '+errors.join(' '))
        history[i].push({stepSeconds:secondsPerTick(actor.condition.physical[0]),
          x:slice(0,features),before:slice(features,actionStart),after:slice(telemetry+11,telemetry+11+cells),
          action:slice(actionStart,telemetry),noise:Array(outputs).fill(0)})
      }
    }
    copy.unmap()
    copy.destroy()
    copies.forEach(c=>c.destroy())
    const recurrentError=Math.max(...history.map(path=>parity([...defaultWeights()],path)))
    const individual=single.map(read)
    single.forEach(a=>batch.release(a.runtime))
    const actors=specs.map(spawn)
    await step(actors)
    const before=actors.map(read)
    const batchError=Math.max(...before.map((v,i)=>delta(v,individual[i])))
    const source=actors[5], saved=batch.bookmark(source.runtime)
    for(const i of [1,2,5]){
      actors[i].condition=saved.restore(actors[i].runtime)
      actors[i].scene=source.scene
    }
    await step(actors)
    const replayError=Math.max(...[1,2].map(i=>delta(read(source),read(actors[i]))))
    saved.close()
    actors.forEach(a=>batch.release(a.runtime))
    const swapped=specs.map(spawn).reverse()
    await step(swapped,24)
    const orderError=Math.max(...swapped.reverse().map((a,i)=>delta(before[i],read(a))))
    swapped.forEach(a=>batch.release(a.runtime))
    await device.queue.onSubmittedWorkDone()
    batch.close()
    practice.destroy()
    device.destroy()
    return {specs,distinct:new Set(before.map(v=>JSON.stringify(v))).size,
      checked,maxError,largestRise,largestFall,maxMassError,recurrentError,batchError,replayError,orderError,errors}
  })
  console.log(JSON.stringify(result))
  assert.deepEqual(result.errors,[])
  assert.equal(result.distinct,6)
  assert.equal(result.checked,6*150*24)
  assert.ok(result.maxError<1e-6&&result.maxMassError<1e-4)
  assert.ok(result.largestRise>0&&result.largestFall>0)
  assert.ok(result.recurrentError<1e-5)
  assert.equal(result.batchError,0)
  assert.equal(result.replayError,0)
  assert.equal(result.orderError,0)
} finally {await browser.close()}
