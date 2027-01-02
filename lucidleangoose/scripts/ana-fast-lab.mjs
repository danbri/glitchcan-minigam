// The direct-muscle recorder without a browser: Node, Dawn and one batch of bodies.
// Every body has its own controller, and a new trial enters as soon as another ends.
//   npm i webgpu            (in a scratch folder; not a dependency of this package)
//   apt-get install mesa-vulkan-drivers
//   VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/lvp_icd.json DAWN=<scratch>/node_modules/webgpu/index.js \
//     node scripts/<any search or test that uses openLab>.mjs
// With DAWN set, openLab() in ana-feedback-cma.mjs returns a handle of this lab.
// BATCH bodies (48), LANES bodies per vector (8 for Mesa, try 16 or 32 on a real GPU).
// Speed and the check against the browser: docs/people-body/proprioception/lab-speed.md
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {traceMotor} from './ana-practice-page.mjs'
import {traceImpulse,measures} from './ana-recovery.mjs'
import {traceMuscles,muscleBlock,muscleNoise} from './ana-muscle-ppo.mjs'
import {bodies,loadBody} from './ana-cohort.mjs'
import {interval,random} from './ana-stability.mjs'
import {rollouts} from './ana-rollout.mjs'
import {hill,secondsPerTick} from '../src/engine/ana/anatomy-gpu.js'
import {cells,features,goals as intents,muscleLayout} from '../src/engine/ana/ctrnn-gpu.js'

// The tape of ana-muscle-ppo.mjs, without the fields that only PPO needs. Each new
// block gets the same checks as muscleTape and checkActivation at once, so that the
// large fields need no memory for the whole trial.
const M=muscleLayout.motors,at={x:7,local:7+features+cells,command:7+features+cells+6*M,physical:7+features+cells+7*M}
at.goals=at.physical+measures.length
const width=at.goals+intents.length
if(width*interval!==muscleBlock)throw Error('The tape layout has changed')
export const verified=new WeakSet()
// The physical values by name, read from the recording: one object with 27 numbers for each tick filled the memory.
class Physics{constructor(values){this.values=values}}
measures.forEach((name,i)=>Object.defineProperty(Physics.prototype,name,{get(){return this.values[i]}}))
function decode(data,start,body,first,physical,state){
  // One array for the block, with views for each tick: a new array for each field of each tick cost a fifth of the run in memory clean-up.
  const kept=new Float32Array(interval*(features+5*M+intents.length+measures.length));let end=0
  const keep=(from,n)=>{kept.set(data.subarray(from,from+n),end);end+=n;return kept.subarray(end-n,end)}
  const out=Array(interval),dt=secondsPerTick(physical[0]),slow=physical[2]*physical[3]
  for(let j=0;j<interval;j++){
    const k=start+j*width,tick=first+j
    if(data[k]!==tick||(data[k+2]!==0&&data[k+2]!==1))throw Error('Stale muscle tape')
    if(secondsPerTick(data[k+1])!==dt)throw Error('Inconsistent activation clock or history')
    const a=k+at.local,command=keep(k+at.command,M)
    if(tick)for(let i=0;i<M;i++){
      const old=state.activation[i],u=state.command[i],tau=(u>old?.025:.05)*slow
      if(!(Math.abs(data[a+4*i]-(old+(u-old)*dt/(tau+dt)))<1e-6))throw Error('Unexpected activation after tick '+(tick-1)+' at muscle '+i)
    }
    // The first tick starts from rest.
    for(let i=0;i<M;i++)state.activation[i]=tick?data[a+4*i]:0
    state.command=command
    out[j]={body,tick,seconds:dt,live:!!data[k+2],mode:data[k+3],hand:data[k+4],recover:data[k+5],scale:data[k+6],
      goals:keep(k+at.goals,intents.length),x:keep(k+at.x,features),local:keep(k+at.local,4*M),command,physics:new Physics(keep(k+at.physical,measures.length))}
  }
  return out
}
const finite=data=>{let z=0;for(let i=0;i<data.length;i++)z+=data[i]*0;return z===0}
const still=muscleNoise(null,0) // no exploration noise: the same block for every body

// The same source changes as the practice page, for modules imported with ?lab.
// SHARED=1: the solver velocity in workgroup memory in place of thread-private memory. An experiment.
const shareVelocity=t=>process.env.SHARED!=='1'?t:t.replace('var<private> velocity:array<f32,nd>;','var<workgroup> velocity:array<f32,nd*lanes>;var<private> own:u32;')
  .replace(/velocity\[u32\((\w)\.(\w)\)\]/g,'velocity[own+u32($1.$2)]').replace('{velocity[j]=','{velocity[own+j]=').replace('var v=velocity[i]','var v=velocity[own+i]')
  .replace(/(fn integrate\([^{]*\{)/,'$1own=nd*lane;')
// ana-rollout.mjs drives the buffers and pipelines of the batch itself.
const expose=t=>{const from='  return {\n    // One shared policy per cohort.';if(t.split(from).length!==2)throw Error('Check the motor batch')
  return t.replace(from,()=>'  return {\n    parts:{models,poses,scene,neural,history,input,ledger,display,pipelines,dynamics,motor,wide,entries,motions,memory,words,ledgerWords,netBytes:parameters.byteLength},\n    // One shared policy per cohort.')}
const patches={'contacts-gpu.js':shareVelocity,'motor-gpu.js':t=>expose(traceMotor(t)),'ctrnn-gpu.js':traceMuscles,'anatomy-gpu.js':traceImpulse}
registerHooks({
  resolve(s,c,next){const r=next(s,c);return c.parentURL?.endsWith('?lab')&&/\/src\/engine\/ana\/[a-z-]+\.js$/.test(r.url)?{...r,url:r.url+'?lab'}:r},
  load(u,c,next){
    if(!u.endsWith('?lab'))return next(u,c)
    const file=new URL(u.slice(0,-4)),name=file.pathname.split('/').at(-1),text=readFileSync(file,'utf8')
    return {format:'module',source:patches[name]?patches[name](text):text,shortCircuit:true}
  }
})
async function start(){
  const {create,globals}=await import(pathToFileURL(process.env.DAWN).href)
  for(const [k,v] of Object.entries(globals))globalThis[k]??=v
  const {motorBatch,studioActor}=await import('../src/engine/ana/motor-gpu.js?lab')
  const gpu=create((process.env.TOGGLES??'').split(',').filter(Boolean).map(t=>'enable-dawn-features='+t)),adapter=await gpu.requestAdapter({powerPreference:'high-performance'})
  held.push(gpu)
  if(!adapter)throw Error('No WebGPU adapter')
  const {maxBufferSize,maxStorageBufferBindingSize,maxComputeWorkgroupStorageSize}=adapter.limits
  const device=await adapter.requestDevice({requiredLimits:{maxBufferSize,maxStorageBufferBindingSize,maxComputeWorkgroupStorageSize},...(process.env.STAGES?{requiredFeatures:['timestamp-query']}:{})})
  if(process.env.STAGES)(await import('./ana-stage-times.mjs')).timeStages(device)
  const errors=[];device.addEventListener('uncapturederror',e=>errors.push(e.error.message))
  const capacity=+(process.env.BATCH??48),size=4*muscleBlock*capacity
  const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  const wasm=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))),build=bodies(wasm),conditions=new Map()
  // A new body takes 8 ms to build, and many trials use the same one. So keep the memory of
  // each prepared body and copy it into an instance that an earlier trial released. Body
  // variants differ from the first one in about 28 KB, so only those pieces are kept.
  const images=new Map(),idle=[],piece=1024;let first
  function make(spec){
    const key=JSON.stringify(spec);let kept=images.get(key)
    if(!kept){
      const {runtime,condition}=build(spec)
      const all=new Uint8Array(runtime.memory.buffer).slice(),parts=[];idle.push(runtime);first??=all
      if(all.length!==first.length)first=all // kept bodies hold their own base
      const same=new Uint32Array(all.buffer),base=new Uint32Array(first.buffer),n=piece/4
      for(let at=0;at<same.length;at+=n)for(let k=at;k<at+n;k++)if(same[k]!==base[k]){parts.push([4*at,all.slice(4*at,4*(at+n))]);break}
      kept={condition,base:first,parts}
      if(images.size>=4096)images.delete(images.keys().next().value)
    }
    images.delete(key);images.set(key,kept)
    const runtime=idle.pop()??new WebAssembly.Instance(wasm,{}).exports,more=kept.base.length-runtime.memory.buffer.byteLength
    if(more>0)runtime.memory.grow(more/65536)
    const all=new Uint8Array(runtime.memory.buffer);all.set(kept.base);all.fill(0,kept.base.length);for(const [at,part] of kept.parts)all.set(part,at)
    return {runtime,condition:kept.condition}
  }
  function audit(w,frame,ledger){
    const {physical,spec,terrain}=conditions.get(w);let kg=0
    for(let i=0;i<ledger.length;i+=24)kg+=ledger[i]
    if(!(Math.abs(kg-74*physical[1])<.0001)||frame[7]!==Math.fround(spec.strength)||frame[11]!==physical[3]||terrain.some((v,i)=>v!==frame[hill+i]))
      throw Error('Incorrect physical condition at readback')
  }
  audit.lastOnly=true
  const batch=await motorBatch(device,capacity,{practice,audit,networks:capacity,lanes:+(process.env.LANES??8)})
  const tape=new Float32Array(size/4),whole=await rollouts({device,parts:batch.parts,capacity,practice,build,lanes:+(process.env.LANES??8),layout:{width,at,M},still}),briefs=[];let clean=false
  const queue=[],rows=[],loaded=[];let running=false,closing=false
  const release=()=>{whole.close();batch.close();read.destroy();practice.destroy();device.destroy()}
  function admit(){
    while(queue.length&&rows.length+queue[0].tickets.length<=capacity){
      const job=queue.shift();job.block=0;job.paths=job.tickets.map(()=>[]);job.state=job.tickets.map(()=>({activation:new Float64Array(M),command:null}))
      job.tickets.forEach((ticket,lane)=>{
        const {runtime,condition}=make(ticket.condition),goals={...job.goals(ticket,0)}
        conditions.set(runtime,condition)
        rows.push({...studioActor(runtime,'balance',{scene:{air:ticket.condition.air},goals}),condition,goals,rng:random(ticket.seed),mode:'balance',ticket,job,lane})
      })
    }
    // A row keeps its network while its job stays in place.
    rows.forEach((a,i)=>{if(loaded[i]!==a.job.actor)batch.setWeights(loaded[i]=a.job.actor,i)})
  }
  // Short trials of equal length fill the batch together.
  async function runBriefs(){
    while(briefs.length){
      const blocks=briefs[0].blocks,jobs=[];let n=0
      for(let i=0;i<briefs.length;)if(briefs[i].blocks===blocks&&n+briefs[i].tickets.length<=capacity){n+=briefs[i].tickets.length;jobs.push(...briefs.splice(i,1))}else i++
      const t=performance.now();if(!clean){whole.clean();clean=true}
      try{await whole.run(jobs,blocks,errors)}catch(e){clean=false;jobs.forEach(j=>j.reject(e))}
      loaded.length=0;time.gpu+=performance.now()-t
    }
  }
  async function loop(){
    running=true
    await runBriefs()
    try{
      for(admit();rows.length;admit()){
        const t3=performance.now();clean=false
        rows.forEach((a,i)=>{
          const g=a.job.goals(a.ticket,a.job.block)
          for(const k of Object.keys(a.goals))delete a.goals[k]
          Object.assign(a.goals,g)
          loadBody(a,a.job.push(a.ticket,a.job.block))
          device.queue.writeBuffer(practice,i*4*muscleBlock,a.ticket.scale?muscleNoise(a.rng,a.ticket.scale):still)
        })
        const t0=performance.now();time.load+=t0-t3
        await batch.step(rows,interval)
        const bytes=4*muscleBlock*rows.length,cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(practice,0,read,0,bytes);device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,bytes)
        const t1=performance.now();time.gpu+=t1-t0
        if(errors.length)throw Error(errors.join('\n'))
        const data=tape.subarray(0,bytes/4);data.set(new Float32Array(read.getMappedRange(0,bytes)));read.unmap();const t2=performance.now();time.map+=t2-t1
        if(!finite(data))throw Error('Invalid recording')
        rows.forEach((a,i)=>a.job.paths[a.lane].push(...decode(data,i*muscleBlock,a.ticket.id,a.job.block*interval,a.condition.physical,a.job.state[a.lane])))
        for(const job of new Set(rows.map(a=>a.job))){
          if(++job.block<job.blocks&&!job.done?.(job.paths))continue
          for(let i=rows.length-1;i>=0;i--)if(rows[i].job===job){batch.release(rows[i].runtime);idle.push(rows[i].runtime);conditions.delete(rows[i].runtime);rows.splice(i,1)}
          job.paths.forEach(p=>verified.add(p))
          job.resolve(job.paths)
        }
        time.record+=performance.now()-t2
      }
    }catch(e){for(const j of new Set([...rows.map(a=>a.job),...queue.splice(0)]))j.reject(e);rows.length=0}
    running=false
    if(briefs.length||queue.length)return loop()
    if(closing)release()
  }
  return {
    name:[adapter.info.vendor,adapter.info.device,adapter.info.description].join(' ').trim(),
    run:job=>new Promise((resolve,reject)=>{
      if(job.tickets.length>capacity)return reject(RangeError('Too many bodies in one trial'))
      queue.push({...job,resolve,reject});if(!running)queueMicrotask(()=>{if(!running)loop()})
    }),
    // A trial without JavaScript between its blocks: fewer named values, see ana-rollout.mjs.
    brief:job=>new Promise((resolve,reject)=>{
      if(job.tickets.length>capacity)return reject(RangeError('Too many bodies in one trial'))
      if(job.tickets.some(t=>t.scale))return reject(Error('A short trial has no exploration noise'))
      briefs.push({...job,resolve,reject});if(!running)setTimeout(()=>{if(!running)loop()})
    }),
    // After a fault a batch can still run: release when it ends, so that the first error stays visible.
    close(){closing=true;for(const j of [...queue.splice(0),...briefs.splice(0)])j.reject(Error('Lab closed'));if(!running)release()}
  }
}
// Milliseconds in the simulation with its readback, and in the recording in JavaScript.
export const time={gpu:0,map:0,record:0,load:0}
// Dawn stops when its instance is collected, so hold it for the life of the process.
const held=[]
let shared,users=0
export async function fastLab(){users++;const lab=await (shared??=start());return {name:lab.name,run:lab.run,brief:lab.brief,close(){if(--users===0){shared=undefined;lab.close()}}}}
