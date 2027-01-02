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
import {traceImpulse} from './ana-recovery.mjs'
import {traceMuscles,muscleBlock,muscleNoise,muscleTape} from './ana-muscle-ppo.mjs'
import {bodies,loadBody} from './ana-cohort.mjs'
import {interval,random} from './ana-stability.mjs'
import {hill,secondsPerTick} from '../src/engine/ana/anatomy-gpu.js'

// The same source changes as the practice page, for modules imported with ?lab.
const patches={'motor-gpu.js':traceMotor,'ctrnn-gpu.js':traceMuscles,'anatomy-gpu.js':traceImpulse}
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
  const gpu=create([]),adapter=await gpu.requestAdapter({powerPreference:'high-performance'})
  held.push(gpu)
  if(!adapter)throw Error('No WebGPU adapter')
  const {maxBufferSize,maxStorageBufferBindingSize}=adapter.limits
  const device=await adapter.requestDevice({requiredLimits:{maxBufferSize,maxStorageBufferBindingSize}})
  const errors=[];device.addEventListener('uncapturederror',e=>errors.push(e.error.message))
  const capacity=+(process.env.BATCH??48),size=4*muscleBlock*capacity
  const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  const make=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))),conditions=new Map()
  function audit(w,frame,ledger){
    const {physical,spec,terrain}=conditions.get(w);let kg=0
    for(let i=0;i<ledger.length;i+=24)kg+=ledger[i]
    if(!(Math.abs(kg-74*physical[1])<.0001)||frame[7]!==Math.fround(spec.strength)||frame[11]!==physical[3]||terrain.some((v,i)=>v!==frame[hill+i]))
      throw Error('Incorrect physical condition at readback')
  }
  audit.lastOnly=true
  const batch=await motorBatch(device,capacity,{practice,audit,networks:capacity,lanes:+(process.env.LANES??8)})
  const queue=[],rows=[],loaded=[];let running=false
  function admit(){
    while(queue.length&&rows.length+queue[0].tickets.length<=capacity){
      const job=queue.shift();job.block=0;job.paths=job.tickets.map(()=>[])
      job.tickets.forEach((ticket,lane)=>{
        const {runtime,condition}=make(ticket.condition),goals={...job.goals(ticket,0)}
        conditions.set(runtime,condition)
        rows.push({...studioActor(runtime,'balance',{scene:{air:ticket.condition.air},goals}),condition,goals,rng:random(ticket.seed),mode:'balance',ticket,job,lane})
      })
    }
    // A row keeps its network while its job stays in place.
    rows.forEach((a,i)=>{if(loaded[i]!==a.job.actor)batch.setWeights(loaded[i]=a.job.actor,i)})
  }
  async function loop(){
    running=true
    try{
      for(admit();rows.length;admit()){
        rows.forEach((a,i)=>{
          const g=a.job.goals(a.ticket,a.job.block)
          for(const k of Object.keys(a.goals))delete a.goals[k]
          Object.assign(a.goals,g)
          loadBody(a,a.job.push(a.ticket,a.job.block))
          device.queue.writeBuffer(practice,i*4*muscleBlock,muscleNoise(a.rng,a.ticket.scale))
        })
        const t0=performance.now()
        await batch.step(rows,interval)
        const bytes=4*muscleBlock*rows.length,cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(practice,0,read,0,bytes);device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,bytes)
        const t1=performance.now();time.gpu+=t1-t0
        if(errors.length)throw Error(errors.join('\n'))
        const data=new Float32Array(read.getMappedRange(0,bytes).slice(0));read.unmap()
        if(!data.every(Number.isFinite))throw Error('Invalid recording')
        rows.forEach((a,i)=>a.job.paths[a.lane].push(...muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),a.ticket.id,a.job.block*interval)))
        for(const job of new Set(rows.map(a=>a.job))){
          if(++job.block<job.blocks&&!job.done?.(job.paths))continue
          for(let i=rows.length-1;i>=0;i--)if(rows[i].job===job){batch.release(rows[i].runtime);conditions.delete(rows[i].runtime);rows.splice(i,1)}
          job.resolve(job.paths)
        }
        time.record+=performance.now()-t1
      }
    }catch(e){for(const j of new Set([...rows.map(a=>a.job),...queue.splice(0)]))j.reject(e);rows.length=0}
    running=false
  }
  return {
    name:[adapter.info.vendor,adapter.info.device,adapter.info.description].join(' ').trim(),
    run:job=>new Promise((resolve,reject)=>{
      if(job.tickets.length>capacity)return reject(RangeError('Too many bodies in one trial'))
      queue.push({...job,resolve,reject});if(!running)queueMicrotask(()=>{if(!running)loop()})
    }),
    close(){batch.close();read.destroy();practice.destroy();device.destroy()}
  }
}
// Milliseconds in the simulation with its readback, and in the recording in JavaScript.
export const time={gpu:0,record:0}
// Dawn stops when its instance is collected, so hold it for the life of the process.
const held=[]
let shared,users=0
export async function fastLab(){users++;const lab=await (shared??=start());return {name:lab.name,run:lab.run,close(){if(--users===0){shared=undefined;lab.close()}}}}
