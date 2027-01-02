// One CMA-ES generation on desktop Chrome. Same ask, scoring and tell as ana-step-search.
// node scripts/ana-step-pair-gpu.mjs <new directory> [port] [previous step-121.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {serveAudit} from './ana-audit-host.mjs'
import {sources,digest} from './ana-hardware-host.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {bodies,gains,keys as available,judge,brief} from './ana-step-search.mjs'
import {readerFor} from './ana-step-trial.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {bodies as factory} from './ana-cohort.mjs'
import {interval} from './ana-stability.mjs'
import * as cma from './ana-cma.mjs'
import {goalInputs,cells as H,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

const create=factory(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const seed=121,blocks=60
const keys=available.slice(0,20) // seed 121 predates stepWide and liftAdduct
function replace(s,a,b){
  assert.equal(s.split(a).length,2,a)
  return s.replace(a,()=>b)
}
export function pairedSources(){
  const {files,version,recorder}=sources()
  const motor='/src/engine/ana/motor-gpu.js',controller='/src/engine/ana/ctrnn-gpu.js'
  const shader=files.get(controller).toString().replaceAll('neural[net+','neural[(row/2u)*'+L.parameters+'u+')
  let host=replace(files.get(motor).toString(),'size:networks*parameters.byteLength','size:parameters.byteLength*(capacity/2)')
  host=replace(host,'device.queue.writeBuffer(neural,row*parameters.byteLength,checkedMuscles(data))',
    'if(2*data.length>capacity)throw Error("Missing actor");'+
    'data.forEach((actor,i)=>device.queue.writeBuffer(neural,i*parameters.byteLength,checkedMuscles(actor)))')
  files.set(controller,Buffer.from(shader))
  files.set(motor,Buffer.from(host))
  const runner=replace(recorder,'if(bytes.toBase64)return bytes.toBase64()','return bytes.slice()')
  return {files,version,runner,probe:digest(host+shader+runner)}
}
export async function capture(token){
  const output=document.querySelector('output'),bar=document.querySelector('progress')
  const post=async(path,body)=>{
    const res=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!res.ok)throw Error('Rejected '+path)
    return res
  }
  let device
  try{
    const {actors,batches:[batch]}=await (await post('/plan')).json()
    const tickets=batch.tickets.map(t=>({...t,goals:{}}))
    device=await recordingDevice({actor:actors[0],tickets,capacity:tickets.length,hardware:true})
    device.reset({actor:actors,tickets})
    bar.max=batch.blocks
    await post('/adapter',device.adapter.name)
    for(let b=0;b<batch.blocks;b++){
      for(const t of tickets)if(b===t.request.from)Object.assign(t.goals,t.request.goals)
      const data=await device.step({modes:tickets.map(()=>'balance'),pushes:tickets.map(()=>[0,0])})
      await post('/block/0/'+b,data)
      bar.value=b+1
      output.textContent=device.adapter.name+' · '+actors.length+' policies × 2 bodies · '+(b+1)+' / '+batch.blocks
    }
    output.textContent='Generation recorded. You can close this tab.'
  }catch(e){
    output.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}

// Given each measured hidden state and local history, check that every motor
// actually followed its assigned policy. No accumulation of oscillator drift.
export function checkReadout(actor,path){
  return checkWeights(checkedMuscles(actor),path)
}
export function checkWeights(w,path,prior){
  const dt=path[0].seconds
  const rate=Array.from({length:L.motors},(_,i)=>-Math.expm1(-dt/w[L.rowStart+i*L.rowWidth+H+1]))
  let error=0
  for(const [t,s] of path.entries())for(let i=0;i<L.motors;i++){
    const k=L.rowStart+i*L.rowWidth,p=k+H,u=t?path[t-1].command[i]:prior?.command[i]??0
    let z=w[p]+w[p+2]*u
    for(let j=0;j<H;j++)z+=w[k+j]*s.h[j]
    for(let j=0;j<4;j++)z+=w[p+3+j]*s.local[4*i+j]
    const v=u+rate[i]*(Math.max(0,Math.min(1,z))-u)
    error=Math.max(error,Math.abs(s.command[i]-v),Math.abs(s.mean[i]-v),Math.abs(s.raw[i]-v))
  }
  assert.ok(error<2e-6,'Wrong muscle readout '+error)
  return error
}
export function generation(dir,port,file){
  checkDirectPolicy()
  const from=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-twin.json',import.meta.url))).gains
  const run=file?JSON.parse(readFileSync(file)):{seed,keys,from,es:cma.create(keys.length,{sigma:.5,lambda:12,seed}),history:[]}
  assert.deepEqual(run.keys,keys)
  assert.deepEqual(run.from,from)
  assert.equal(run.seed,seed)
  const g=run.es.generation,xs=cma.ask(run.es),controls=g%4?[]:[run.es.mean]
  const params=[...controls,...xs].map(x=>gains(x,from,keys))
  const actors=params.map(p=>wire(reference(),p.g))
  const tickets=params.flatMap(()=>bodies(1000*seed+g,5,2))
  const paths=tickets.map(()=>[]),begin=performance.now()
  let first
  const reduceBlock=(_,b,bytes)=>{
    if(!b)first=performance.now()
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    assert.ok(data.every(Number.isFinite))
    for(const [i,t] of tickets.entries()){
      const a=i*muscleBlock,part=muscleTape(data.subarray(a,a+muscleBlock),i,b*interval)
      const cue=goalInputs(b>=5?{step:1}:{})
      for(const s of part){
        assert.ok(s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1&&s.physics.external===0)
        assert.ok(s.goals.every((v,j)=>v===cue[j]))
      }
      paths[i].push(...part)
    }
    if(b+1!==blocks)return
    const last=performance.now()
    const rows=paths.map((path,i)=>{
      const ticket=tickets[i],{physical}=create(ticket.condition).condition
      const activation=checkActivation(path,physical).error
      const command=checkReadout(actors[i>>1],path)
      const score=judge(path,blocks,120,readerFor(ticket))
      assert.ok(Number.isFinite(score.task))
      return {score,activation,command}
    })
    const out=params.map(({outside},i)=>({outside,...brief(rows.slice(2*i,2*i+2).map(r=>r.score))}))
    const trials=out.slice(controls.length)
    run.es=cma.tell(run.es,xs,trials.map(o=>.05*o.outside-o.score))
    const seconds=(performance.now()-started)/1000
    run.history.push({generation:g,blocks,...(controls.length?{mean:out[0]}:{}),trials,sigma:run.es.sigma,seconds})
    const timing={seconds,betweenFirstAndLast:(last-first)/1000,withSetup:(performance.now()-begin)/1000}
    console.log(timing)
    atomic(join(dir,'step-'+seed+'.json'),run)
    return {timing,rows}
  }
  const study=pairedSources()
  const plan={batches:[{tickets,blocks}],g,seed}
  let started
  serveAudit({dir,port,actors,plan,capture,...study,sizeAt:()=>muscleBlock*tickets.length,
    reduceBlock,onAdapter:()=>{started=performance.now()}})
}
if(import.meta.main)generation(process.argv[2],process.argv[3]??'8161',process.argv[4])
