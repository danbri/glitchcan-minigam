// Several independent, synchronized CMA populations on one hardware adapter.
// node scripts/ana-step-cohorts.mjs <new directory> <port> <minutes> [checkpoint directory] [legacy]
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {serveAudit} from './ana-audit-host.mjs'
import {digest} from './ana-hardware-host.mjs'
import {pairedSources,checkWeights} from './ana-step-pair-gpu.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {bodies,gains,keys,judge,brief,begin} from './ana-step-search.mjs'
import {readerFor} from './ana-step-trial.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {bodies as factory} from './ana-cohort.mjs'
import {interval} from './ana-stability.mjs'
import * as cma from './ana-cma.mjs'
import {secondsPerTick} from '../src/engine/ana/anatomy-gpu.js'
import {goalInputs,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

const create=factory(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const blocks=60
const initial=new URL('../docs/people-body/proprioception/cma/',import.meta.url)
const from=JSON.parse(readFileSync(new URL('start-twin.json',initial))).gains
// Keep the earlier 20-parameter search reproducible after cd85531b3.
const originalKeys=keys.slice(0,20)
const wideKeys=keys.slice(0,22)
assert.deepEqual(wideKeys.slice(-3),['liftAbduct','stepWide','liftAdduct'])
const file=seed=>'step-'+seed+'.json'
export const searchKeys=seed=>seed<=122?originalKeys:wideKeys
export function restore(seed,previous){
  const names=searchKeys(seed)
  assert.equal(names.length,seed<=122?20:22)
  const save=previous?join(previous,file(seed)):new URL(file(seed),initial)
  const run=existsSync(save)?JSON.parse(readFileSync(save)):{seed,keys:names,from,es:cma.create(names.length,{sigma:.5,lambda:12,seed}),history:[]}
  assert.equal(run.seed,seed)
  assert.deepEqual(run.keys,names)
  assert.deepEqual(run.from,from)
  assert.equal(run.es.lambda,12)
  assert.equal(run.es.generation,run.history.length)
  return run
}
export function population(run){
  const g=run.es.generation,xs=cma.ask(run.es),control=g%4===0
  const params=(control?[run.es.mean,...xs]:xs).map(x=>gains(x,run.from,run.keys))
  const actors=params.map(p=>wire(reference(),p.g))
  const onset=run.seed<=122?5:begin
  const tickets=params.flatMap(()=>bodies(1000*run.seed+g,onset,2))
  return {run,xs,params,actors,tickets,g,control}
}
export function advance({run,params,xs,g,control},rows,seconds){
  assert.equal(rows.length,params.length*2)
  const out=params.map(({outside},i)=>({outside,...brief(rows.slice(2*i,2*i+2).map(r=>r.score))}))
  const trials=out.slice(+control)
  const costs=trials.map(o=>.05*o.outside-o.score)
  assert.ok(costs.every(Number.isFinite))
  run.es=cma.tell(run.es,xs,costs)
  run.history.push({generation:g,blocks,...(control?{mean:out[0]}:{}),trials,sigma:run.es.sigma,seconds})
  return {seed:run.seed,g,mean:control?out[0].score:null,best:Math.max(...trials.map(x=>x.score)),falls:trials.reduce((s,x)=>s+x.falls,0)}
}
async function capture(token){
  const output=document.querySelector('output'),bar=document.querySelector('progress')
  const post=async(path,body)=>{
    const res=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!res.ok)throw Error('Rejected '+path)
    return res
  }
  let device
  try{
    let plan=await (await post('/plan')).json()
    device=await recordingDevice({actor:plan.actors[0],tickets:plan.batches[0].tickets,capacity:plan.capacity,hardware:true})
    await post('/adapter',device.adapter.name)
    for(let n=0;;n++){
      const {actors,batches:[batch]}=plan
      const tickets=batch.tickets.map(t=>({...t,goals:{}}))
      device.reset({actor:actors,tickets})
      bar.max=batch.blocks
      let response
      for(let b=0;b<batch.blocks;b++){
        for(const t of tickets)if(b===t.request.from)Object.assign(t.goals,t.request.goals)
        const data=await device.step({modes:tickets.map(()=>'balance'),pushes:tickets.map(()=>[0,0])})
        response=await post('/block/'+n+'/'+b,data)
        bar.value=b+1
        output.textContent=device.adapter.name+' · '+batch.label+' · '+(b+1)+' / '+batch.blocks
      }
      if(response.headers.get('X-More')!=='1')break
      plan=await (await post('/next')).json()
    }
    output.textContent='Search stopped at a checkpoint. You can close this tab.'
  }catch(e){
    output.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}
function lane(ticket,actor,i){
  const {physical:m}=create(ticket.condition).condition
  const weights=checkedMuscles(actor)
  const dt=secondsPerTick(m[0]),slow=m[2]*m[3]
  let prior,command=0,activation=0
  const path=[]
  return {
    record(data,b){
      const part=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),i,b*interval)
      const cue=goalInputs(b>=ticket.request.from?ticket.request.goals:{})
      command=Math.max(command,checkWeights(weights,part,prior))
      for(const s of part){
        assert.ok(s.seconds===dt&&s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1&&s.physics.external===0)
        assert.ok(s.goals.every((v,j)=>v===cue[j]))
        if(prior)for(let j=0;j<s.command.length;j++){
          const a=prior.local[4*j],u=prior.command[j],tau=(u>a ? .025 : .05)*slow
          activation=Math.max(activation,Math.abs(s.local[4*j]-(a+(u-a)*dt/(dt+tau))))
        }
        prior=s
        const {x,physics,seconds,body,tick}=s
        path.push({x,physics,seconds,body,tick})
      }
    },
    finish(){
      assert.ok(activation<1e-6&&path.length===blocks*interval)
      return {command,activation,score:judge(path,blocks,ticket.request.from*interval,readerFor(ticket))}
    }
  }
}
function search(dir,port,minutes,previous,legacy){
  checkDirectPolicy()
  assert.ok(minutes>=5&&minutes<=540)
  const until=Date.now()+minutes*60000
  assert.equal(begin,10)
  const runs=(legacy?[121,122]:[123,124]).map(seed=>restore(seed,previous))
  assert.ok(runs.every(r=>r.es.generation<200))
  const plan={batches:[],capacity:26*runs.length}
  let populations,actors,lanes,batch,started
  function prepare(){
    populations=runs.map(population)
    actors=populations.flatMap(p=>p.actors)
    const tickets=populations.flatMap(p=>p.tickets)
    lanes=tickets.map((t,i)=>lane(t,actors[i>>1],i))
    batch={blocks,tickets,label:populations.map(p=>p.run.seed+' gen '+p.g).join(' · ')}
    plan.batches.push(batch)
  }
  prepare()
  function reduceBlock(n,b,bytes){
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    assert.ok(data.every(Number.isFinite))
    for(const l of lanes)l.record(data,b)
    if(b!==blocks-1)return
    const rows=lanes.map(l=>l.finish())
    const hashes=actors.map(a=>digest(JSON.stringify(a)))
    const seconds=(Date.now()-started)/1000
    let first=0
    const summary=populations.map(p=>{
      const count=p.tickets.length
      first+=count
      return advance(p,rows.slice(first-count,first),seconds)
    })
    for(const run of runs)atomic(join(dir,file(run.seed)),run)
    const stop=existsSync(join(dir,'STOP'))||runs.some(r=>r.es.generation>=200)||
      Date.now()+1100*seconds>until||(n===1&&seconds/runs.length>=150)
    console.log({seconds,summary,stop})
    lanes=null
    if(!stop){started=Date.now();prepare()}
    return {seconds,summary,stop,hashes,rows}
  }
  serveAudit({dir,port,...pairedSources(),actors,plan,capture,reduceBlock,
    nextPlan:()=>({actors,batches:[batch]}),sizeAt:()=>batch.tickets.length*muscleBlock,
    hours:minutes/60+.5,onAdapter:()=>{started=Date.now()}})
}
if(import.meta.main)search(process.argv[2],process.argv[3]??'8164',Number(process.argv[4]),process.argv[5],process.argv[6]==='legacy')
