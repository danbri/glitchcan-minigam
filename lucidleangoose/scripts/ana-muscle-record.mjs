// A single WebGPU batch with one fixed direct checkpoint. Tickets travel
// with their bodies. The recorder has no access to optimizer state.
import { practicePage } from './ana-practice-page.mjs'
import { interval } from './ana-stability.mjs'
import { muscleBlock, muscleTape, traceMuscles } from './ana-muscle-ppo.mjs'
import { evaluateMotion, traceImpulse } from './ana-recovery.mjs'
import { checkDirectPolicy } from './ana-check-policy.mjs'
import { checkedMuscles, goalInputs } from '../src/engine/ana/ctrnn-gpu.js'
import { fibres, secondsPerTick, muscleCount } from '../src/engine/ana/anatomy-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { motions, directMotorWGSL } from '../src/engine/ana/motor-gpu.js'

// The next pre-action observation carries the committed activation from
// this step. gpu_stand starts with zero activation. Check every transition
// with a successor, including the ones spanning two GPU submissions.
export function checkActivation(path,physical){
  const dt=secondsPerTick(physical[0]),slow=physical[2]*physical[3]
  let updates=0,error=0,rise=0,release=0
  if(path.length<2||path[0].tick!==0)throw Error('Expected a recording from reset')
  for(let t=0;t<path.length-1;t++){
    const s=path[t],next=path[t+1]
    if(s.seconds!==dt||next.seconds!==dt||next.tick!==t+1||next.body!==s.body)
      throw Error('Inconsistent activation clock or history')
    for(let i=0;i<muscleCount;i++){
      const old=t?s.local[4*i]:0,u=s.command[i],actual=next.local[4*i]
      const tau=(u>old ? .025 : .050)*slow
      const expected=old+(u-old)*dt/(tau+dt)
      const diff=Math.abs(actual-expected)
      if(!(diff<1e-6))throw Error('Unexpected activation after tick '+t+' at muscle '+i)
      error=Math.max(error,diff)
      rise=Math.max(rise,actual-old)
      release=Math.max(release,old-actual)
      updates++
    }
  }
  return {updates,error,rise,release}
}

function validatePlan(plan,capacity){
  const {tickets}=plan
  if(!Number.isSafeInteger(capacity)||capacity<1||!tickets.length||tickets.length>capacity||
    new Set(tickets.map(t=>t.id)).size!==tickets.length)throw Error('Expected distinct tickets within recorder capacity')
  checkedMuscles(plan.actor)
}

// Compile once per browser. Reset all physical and neural histories
// between rollouts, even when measuring the same checkpoint twice.
export async function openRecorder(page,initial,{capacity=6,hardware=false}={}){
  validatePlan(initial,capacity)
  checkDirectPolicy()
  await practicePage(page,{training:'muscles'})
  // Compare the actual modules served to Chromium with the instrumented
  // direct shader and mechanical shader with the impulse monitor before requesting a GPU.
  const {controller,mechanics}=await page.evaluate(async ()=>{
    const {directMotorWGSL:controller}=await import('./src/engine/ana/motor-gpu.js')
    const {mechanicsWGSL:mechanics}=await import('./src/engine/ana/mechanics-gpu.js')
    return {controller,mechanics}
  })
  const expected=traceMuscles(directMotorWGSL).replace('${drives}',String(fibres))
  if(controller!==expected||mechanics!==traceImpulse(mechanicsWGSL))throw Error('Unexpected recording shaders')
  const runner=await page.evaluateHandle(async ({actor,tickets,hardware,capacity})=>{
    const {bodies,loadBody}=await import('./ana-cohort.mjs')
    const {random,interval}=await import('./ana-stability.mjs')
    const {muscleBlock,muscleNoise}=await import('./ana-muscle-ppo.mjs')
    const {hill,secondsPerTick}=await import('./src/engine/ana/anatomy-gpu.js')
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const {scratchWords}=await import('./src/engine/ana/mechanics-gpu.js')
    const adapter=await navigator.gpu.requestAdapter(hardware?{powerPreference:'high-performance'}:{})
    if(!adapter)throw Error('No WebGPU adapter')
    const info=adapter.info
    const name=[info.vendor,info.architecture,info.device,info.description].join(' ').trim()
    if(hardware&&(info.isFallbackAdapter||/swiftshader|llvmpipe|software/i.test(name)))
      throw Error('Hardware adapter required, found '+name)
    const device=await adapter.requestDevice(),errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const limit=Math.min(device.limits.maxBufferSize,device.limits.maxStorageBufferBindingSize)
    const maxBodies=Math.min(device.limits.maxComputeWorkgroupsPerDimension,
      Math.floor(limit/(4*Math.max(scratchWords,muscleBlock))))
    if(capacity>maxBodies)throw Error('Binding limit permits at most '+maxBodies+' bodies')
    const size=4*muscleBlock*capacity
    const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const create=bodies(module)
    let group=[]
    const conditions=new Map()
    function audit(w,frame,ledger){
      const {physical,spec,terrain}=conditions.get(w)
      let kg=0
      for(let i=0;i<ledger.length;i+=24)kg+=ledger[i]
      if(!(Math.abs(kg-74*physical[1])<.0001)||frame[7]!==Math.fround(spec.strength)||
        frame[11]!==physical[3]||terrain.some((v,i)=>v!==frame[hill+i]))
        throw Error('Incorrect physical condition at readback')
    }
    audit.lastOnly=true
    const batch=await motorBatch(device,capacity,{practice,weights:actor,audit})
    return {
      adapter:{name,limit,maxBodies},
      reset(plan){
        for(const a of group)batch.release(a.runtime)
        conditions.clear()
        tickets=plan.tickets
        batch.setWeights(plan.actor)
        group=tickets.map(ticket=>{
          const {runtime,condition}=create(ticket.condition)
          conditions.set(runtime,condition)
          const a=studioActor(runtime,'balance',{scene:{air:ticket.condition.air},goals:ticket.goals})
          return {...a,condition,rng:random(ticket.seed)}
        })
        return group.map(a=>secondsPerTick(a.condition.physical[0]))
      },
      async step({modes,pushes}){
        for(const [i,a] of group.entries()){
          a.mode=modes[i]
          loadBody(a,pushes[i])
          device.queue.writeBuffer(practice,i*4*muscleBlock,muscleNoise(a.rng,tickets[i].scale))
        }
        await batch.step(group,interval)
        const cmd=device.createCommandEncoder()
        // Held-out evaluations use only six lanes of the twelve-body allocation.
        const bytesUsed=4*muscleBlock*tickets.length
        cmd.copyBufferToBuffer(practice,0,read,0,bytesUsed)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,bytesUsed)
        try{
          if(errors.length)throw Error(errors.join('\n'))
          // Preserve all float32 bits without serializing each sample as JSON.
          const bytes=new Uint8Array(read.getMappedRange(0,bytesUsed))
          if(bytes.toBase64)return bytes.toBase64()
          let text=''
          for(let i=0;i<bytesUsed;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
          return btoa(text)
        }finally{read.unmap()}
      },
      close(){
        for(const a of group)batch.release(a.runtime)
        batch.close()
        read.destroy()
        practice.destroy()
        device.destroy()
      }
    }
  },{...initial,hardware,capacity})
  async function record(plan,{blocks=26,progress=()=>{}}={}){
    if(!Number.isSafeInteger(blocks)||blocks<1)throw Error('Invalid recording duration')
    validatePlan(plan,capacity)
    const {tickets}=plan
    const seconds=await runner.evaluate((r,plan)=>r.reset(plan),plan)
    const modes=tickets.map(t=>t.task==='recovery'?'fall':'balance')
    const recordings=tickets.map(ticket=>({ticket,path:[],terminal:false}))
    for(let j=0;j<blocks;j++){
      // A held-out surprise trial receives no advance intent change.
      // Cancel any pending shove if the body has already gone down.
      const pushes=tickets.map((t,i)=>t.task==='surprise'&&modes[i]==='balance'&&t.shove?.block===j
        ? t.shove.impulse : [0,0])
      const bytes=Buffer.from(await runner.evaluate((r,m)=>r.step(m),{modes,pushes}),'base64')
      if(bytes.length!==4*muscleBlock*tickets.length)throw Error('Invalid recording size')
      const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
      for(const [i,{ticket,path}] of recordings.entries()){
        const rows=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),ticket.id,j*interval)
        const expected=goalInputs(ticket.goals)
        if(rows.some(s=>s.seconds!==seconds[i]||s.mode!==motions.indexOf(modes[i])||
          s.goals.some((v,k)=>v!==expected[k])))
          throw Error('Incorrect body clock or intent')
        path.push(...rows)
        // Only change the intent after measured ground contact. Preserve
        // recurrent history, contact history and the entire descent.
        if(ticket.task!=='balance'&&modes[i]!=='rise'&&evaluateMotion(path).begin!==null)modes[i]='rise'
      }
      progress(j+1,blocks)
    }
    return recordings
  }
  async function close(){
    await runner.evaluate(r=>r.close())
    await runner.dispose()
  }
  return {record,close,adapter:await runner.evaluate(r=>r.adapter)}
}

export async function recordMuscles(page,plan,options){
  const session=await openRecorder(page,plan)
  try{return await session.record(plan,options)}
  finally{await session.close()}
}
