// Pixelbook hardware study for #1177. Run from lucidleangoose, then open the
// printed localhost address in host Chrome. Each invocation needs a new directory.
// node scripts/ana-holds-gpu.mjs <new-dir> [port=8171] [max-policies=12] [prior-arm-231.json]
// Use a smaller cap for memory pressure. Touch <new-dir>/STOP to stop safely.
// The new directory receives comparison.json, report.md and, only after a
// completed search generation, arm-231.json. Every batch also saves the
// individual scores, policy hashes and maximum activation/readout errors.
// Gate before any ask: both exact starts, holds(980001), 80 blocks. Require
// a > b and no push or quiet falls. Rank measured centres by unpenalised
// training score, earliest on ties. Repeat that one unchanged on both panels.
// No promotion, software fallback or writes to the shared search scripts.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {serveAudit} from './ana-audit-host.mjs'
import {sources,digest} from './ana-hardware-host.mjs'
import {checkWeights} from './ana-step-pair-gpu.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {requestAt} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {comparisonPanel,comparisonScore} from './ana-hold-baseline.mjs'
import {keysFor,gains,holds,judge,brief} from './ana-arm-search.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {bodies} from './ana-cohort.mjs'
import {interval} from './ana-stability.mjs'
import * as cma from './ana-cma.mjs'
import {goalInputs,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

const seed=231,blocks=80,width=6,keys=keysFor('holds'),hours=4
const read=url=>JSON.parse(readFileSync(url))
const starts=['a','b'].map(k=>read(new URL('../docs/people-body/proprioception/cma/start-holds-'+k+'.json',import.meta.url)).gains)
const makeBody=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const hash=x=>digest(JSON.stringify(x))
const commit=()=>execFileSync('git',['rev-parse','HEAD'],{cwd:fileURLToPath(new URL('.',import.meta.url)),encoding:'utf8'}).trim()
const software=[
  // Mesa, 2 January 2027, 12:56 UTC, with the new one-leg score and requests.
  [3.88,1,[.12,.23,5.13,.3,10,10],[0,0,.67,0]],
  [2.86,3,[.18,.33,5.34,.51,2.58,10],[0,0,.8,0]]
]

// As in ana-step-pair-gpu, select the actor by dispatch row. Keep the six
// consecutive lanes of each policy together, including in the last chunk.
function patch(s,a,b){
  assert.equal(s.split(a).length,2,a)
  return s.replace(a,()=>b)
}
export function studySources(){
  const {files,recorder,version}=sources()
  const motor='/src/engine/ana/motor-gpu.js',controller='/src/engine/ana/ctrnn-gpu.js'
  const raw=files.get(controller).toString()
  assert.ok(raw.includes('neural[net+'))
  const shader=raw.replaceAll('neural[net+','neural[(row/6u)*'+L.parameters+'u+')
  let host=patch(files.get(motor).toString(),'size:networks*parameters.byteLength','size:parameters.byteLength*(capacity/6)')
  host=patch(host,'device.queue.writeBuffer(neural,row*parameters.byteLength,checkedMuscles(data))',
    'if(!data.length||6*data.length>capacity)throw Error("Wrong policy count");'+
    'data.forEach((actor,i)=>device.queue.writeBuffer(neural,i*parameters.byteLength,checkedMuscles(actor)))')
  // One body per vector lane in the serial solver stages (lab-speed.md).
  host=patch(host,'lanes = 1,','lanes = 8,')
  files.set(controller,Buffer.from(shader))
  files.set(motor,Buffer.from(host))
  let runner=patch(recorder,'if(bytes.toBase64)return bytes.toBase64()','return bytes.slice()')
  runner=patch(runner,'if(capacity>maxBodies)',`
    if(!hardware || !name || /lavapipe|warp\\b|fallback/i.test(name))throw Error("Hardware required: "+name)
    capacity=Math.min(capacity,6*Math.floor(maxBodies/6))
    if(capacity<6)throw Error("Cannot fit six bodies")
    if(capacity>maxBodies)`)
  runner=patch(runner,'adapter:{name,limit,maxBodies}','adapter:{name,limit,maxBodies,capacity}')
  return {files,version,runner,probe:digest(host+shader+runner)}
}

// Serialized by serveAudit. Mutate each retained goal object on both edges.
// An absent request must never inherit goals from an earlier lane or batch.
export async function capture(token){
  const output=document.querySelector('output'),bar=document.querySelector('progress')
  async function post(path,body){
    const res=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!res.ok)throw Error('Rejected '+path)
    return res
  }
  let device
  try{
    let plan=await (await post('/plan')).json()
    device=await recordingDevice({actor:plan.actors[0],tickets:plan.batches[0].tickets,capacity:plan.capacity,hardware:true})
    await post('/adapter',JSON.stringify(device.adapter))
    for(let n=0;;n++){
      const {actors,batches:[batch]}=plan
      const tickets=batch.tickets.map(t=>({...t,goals:{}}))
      if(tickets.length!==6*actors.length||tickets.length>device.adapter.capacity)throw Error('Bad cohort')
      device.reset({actor:actors,tickets})
      const modes=tickets.map(()=>'balance')
      bar.max=batch.blocks
      let res
      for(let b=0;b<batch.blocks;b++){
        const pushes=tickets.map(({goals,request,shove})=>{
          if(request?.from===b)Object.assign(goals,request.goals)
          if(request?.to===b)for(const k of Object.keys(goals))delete goals[k]
          return shove?.block===b?shove.impulse:[0,0]
        })
        const data=await device.step({modes,pushes})
        res=await post('/block/'+n+'/'+b,data)
        bar.value=b+1
        output.textContent=device.adapter.name+' · '+batch.label+' · '+(b+1)+' / '+batch.blocks
      }
      if(res.headers.get('X-More')!=='1')break
      plan=await (await post('/next')).json()
    }
    output.textContent='Stopped. Check the terminal for results and failures.'
  }catch(e){
    output.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}

function lane(ticket,weights,i,scoreTrial){
  const {physical}=makeBody(ticket.condition).condition
  const path=[]
  let command=0
  return {
    record(data,b){
      const part=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),i,b*interval)
      const cue=goalInputs(requestAt(ticket,b))
      const push=ticket.shove?.block===b?Math.hypot(...ticket.shove.impulse)/interval:0
      command=Math.max(command,checkWeights(weights,part,path.at(-1)))
      for(const s of part){
        assert.ok(s.live&&s.mode===0&&s.hand===0&&s.recover===1&&s.scale===0)
        assert.ok(s.goals.every((v,j)=>v===cue[j]),'Wrong request '+i+' at '+s.tick)
        assert.ok(Math.abs(s.physics.external*physical[1]*physical[2]-push)<1e-5,'Wrong impulse '+i+' at '+s.tick)
        const {body,tick,seconds,live,x,local,physics,command:u}=s
        path.push({body,tick,seconds,live,x,local,physics,command:u})
      }
    },
    finish(){
      assert.equal(path.length,blocks*interval)
      const activation=checkActivation(path,physical).error
      const score=scoreTrial(ticket,path,blocks)
      assert.ok(Number.isFinite(score.task))
      return {id:ticket.id,score,activation,command}
    }
  }
}

export function gate(results){
  assert.equal(results.length,2)
  return results.every(r=>r.rows.length===6&&r.rows[4].id==='push'&&r.rows[5].id==='quiet'&&r.rows[5].score.fall===null)&&
    results[0].rows[4].score.fall===null&&results[0].score>results[1].score
}
function summary(rows,outside){
  assert.equal(rows.length,width)
  const scores=rows.map(r=>r.score)
  const side=i=>(scores[i].lifted+scores[i+2].lifted)/2
  return {outside,...brief(scores),right:side(0),left:side(1),rows}
}
export function population(run){
  const g=run.es.generation,xs=cma.ask(run.es)
  const params=[run.es.mean,...xs].map(x=>gains(x,run.from,run.keys))
  assert.equal(params.length,12)
  return {g,xs,params}
}
const compact=({rows,...rest})=>rest
export function advance(run,{g,xs,params},results,seconds){
  assert.equal(g,run.es.generation)
  const [mean,...trials]=results.map(compact)
  const costs=trials.map(r=>.05*r.outside-r.score)
  assert.ok(costs.length===11&&costs.every(Number.isFinite))
  if(!run.best||mean.score>run.best.mean.score)run.best={generation:g,gains:params[0].g,mean}
  run.es=cma.tell(run.es,xs,costs)
  run.history.push({generation:g,blocks,mean,trials,sigma:run.es.sigma,seconds})
}

function report(dir,meta,baseline,run,status){
  const line=(key,[score,falls,tasks,lifted])=>'| '+[key,score.toFixed(3),falls,tasks.join(', '),lifted.join(', ')].join(' | ')+' |'
  const text=['Codex: '+status,'',meta.adapter.name+' · '+meta.commit,
    '', 'Part A · holds(980001) at 4c6570c57, 80 blocks. Lift times in R, L, R, L order.',
    '', '| Start | Score | Falls | Points | Times (s) |','|---|---:|---:|---|---|']
  baseline.forEach((r,i)=>{
    const key=i?'b':'a'
    text.push(line(key+' software',software[i]),line(key+' hardware',[r.score,r.falls,r.tasks,r.lifted]))
  })
  if(run?.history.length){
    text.push('', 'Seed 231 · six bodies per policy. Each side is the mean of its two trials.',
      '', '| Generation (1-based) | Seconds | Centre | Falls | Left s | Right s |','|---|---:|---:|---:|---:|---:|')
    for(const {generation:g,mean:r,seconds} of run.history){
      if(g===0||(g+1)%5===0||g+1===run.history.length)
        text.push('| '+[g+1,seconds.toFixed(1),r.score.toFixed(3),r.falls,r.left.toFixed(3),r.right.toFixed(3)].join(' | ')+' |')
    }
    text.push('', 'Best measured training centre at generation '+(run.best.generation+1)+'.')
    for(const [key,r] of Object.entries(run.repeats??{}))
      text.push('',key+' · '+r.score.toFixed(3)+' points, '+r.falls+' falls, R/L/R/L seconds '+r.lifted.join(', '))
  }
  atomic(join(dir,'report.md'),text.join('\n')+'\n')
}

export function search(dir,port='8171',maxPolicies=12,previous){
  assert.ok(dir&&Number.isInteger(maxPolicies)&&maxPolicies>=1&&maxPolicies<=12)
  assert.equal(interval,24)
  checkDirectPolicy()
  const study=studySources(),plan={batches:[],capacity:width*maxPolicies}
  const logic=hash(['ana-holds-gpu','ana-hold-baseline','ana-arm-search','ana-cma','ana-feedback-lateral',
    'ana-feedback','ana-feedback-lateral-search','ana-step-pair-gpu'].map(name=>
      digest(readFileSync(new URL('./'+name+'.mjs',import.meta.url)))))
  const meta={commit:commit(),version:study.version,probe:study.probe,logic,starts:hash(starts)}
  const path=name=>join(dir,name)
  let run,phase='A',params=starts.map(g=>({g,outside:0})),condition=980001
  let batch,actors,lanes,round,results=[],cap=1,started,deadline
  const baseline=[]
  function begin(){
    const fresh={seed,keys,from:starts[0],es:cma.create(keys.length,{sigma:.6,lambda:11,seed}),history:[],elapsed:0}
    run=previous?read(previous):fresh
    if(previous){
      for(const k of ['seed','keys','from'])assert.deepEqual(run[k],fresh[k])
      for(const k of ['probe','version','logic','starts'])assert.equal(run.meta[k],meta[k])
      assert.equal(run.meta.adapter.name,meta.adapter.name)
      assert.equal(run.es.seed,seed)
      assert.equal(run.es.lambda,11)
      assert.equal(run.es.generation,run.history.length)
      assert.ok(run.elapsed>=0&&run.elapsed<hours*3600&&run.history.length<=60)
    }
    run.meta=meta
    run.baseline=baseline
    deadline=performance.now()+(hours*3600-run.elapsed)*1000
    cap=meta.adapter.capacity/width
    assert.ok(Number.isInteger(cap)&&cap>=1&&cap<=maxPolicies)
  }
  function prepare(){
    const first=results.length,chunk=params.slice(first,first+cap)
    actors=chunk.map(p=>wire(reference(),p.g))
    const weights=actors.map(a=>checkedMuscles(a))
    const tickets=chunk.flatMap(()=>phase==='A'?comparisonPanel():holds(condition))
    lanes=tickets.map((t,i)=>lane(t,weights[Math.floor(i/width)],i,phase==='A'?comparisonScore:judge))
    const label=phase+' · '+condition+' · policies '+(first+1)+'–'+(first+chunk.length)
    batch={blocks,tickets,label}
    plan.batches.push(batch)
  }
  function next(){
    results=[]
    const estimate=1000*Math.max(...run.history.slice(-3).map(h=>h.seconds),0)
    // Leave time to repeat the selected centre on both development conditions.
    const budget=deadline-performance.now()
    if(existsSync(path('STOP'))||budget<=0)return false
    started=performance.now()
    if(!run.repeats&&run.history.length<60&&budget>estimate*(1.1+2/Math.ceil(12/cap))){
      phase='B'
      round=population(run)
      condition=1000*seed+round.g
      params=round.params
    }else{
      if(!run.best)return false
      phase='repeat'
      run.repeats??={}
      condition=[980002,980003].find(k=>!run.repeats[k])
      if(!condition)return false
      params=[{g:run.best.gains,outside:run.best.mean.outside}]
    }
    prepare()
    return true
  }
  function reduceBlock(n,b,bytes){
    if(phase!=='A'&&(performance.now()>=deadline||existsSync(path('STOP')))){
      report(dir,meta,baseline,run,'Stopped before finishing the current batch. Last complete generation retained.')
      throw Error('STOP or four-hour limit')
    }
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    assert.ok(data.every(Number.isFinite))
    for(const l of lanes)l.record(data,b)
    if(b+1!==blocks)return
    if(!meta.adapter)meta.adapter=JSON.parse(read(path('plan.json')).adapter)
    const rows=lanes.map(l=>l.finish())
    lanes=null
    const record={phase,condition,first:results.length,hashes:actors.map(hash),rows}
    for(let i=0;i<actors.length;i++){
      const number=results.length
      const r=summary(rows.slice(i*width,(i+1)*width),params[number].outside)
      assert.ok([r.score,r.left,r.right,r.outside].every(Number.isFinite))
      results.push(r)
      for(const [j,{score}] of r.rows.slice(0,4).entries()){
        if(score.fall===null&&Math.round(score.lifted*240)>600){
          const event={phase,condition,number,lane:j,side:j%2?'left':'right',score,gains:params[number].g}
          console.log('HOLD > 2.5 s, no fall',JSON.stringify(event))
          atomic(path('hold-'+n+'-'+i+'-'+j+'.json'),event)
        }
      }
    }
    if(results.length<params.length){prepare();return record}
    if(phase==='A'){
      baseline.push(...results)
      const ok=gate(baseline)
      atomic(path('comparison.json'),{meta,condition,blocks,baseline,ok})
      report(dir,meta,baseline,null,ok?'Part A passed.':'Part A failed. Search blocked.')
      console.log(readFileSync(path('report.md'),'utf8'))
      if(!ok){process.exitCode=1;return record}
      begin()
    }else{
      const seconds=(performance.now()-started)/1000
      if(phase==='B')advance(run,round,results,seconds)
      else run.repeats[condition]=compact(results[0])
      run.elapsed=hours*3600-(deadline-performance.now())/1000
      atomic(path('arm-231.json'),run)
      console.log(phase,condition,seconds.toFixed(1)+' s',compact(results[0]))
    }
    const more=next()
    report(dir,meta,baseline,run,more?'In progress.':'Stopped at a checkpoint.')
    return record
  }
  prepare()
  serveAudit({dir,port,plan,actors,capture,...study,reduceBlock,hours:hours+1,
    nextPlan:()=>({actors,batches:[batch]}),sizeAt:()=>batch.tickets.length*muscleBlock})
}
if(import.meta.main)search(process.argv[2],process.argv[3],Number(process.argv[4]??12),process.argv[5])
