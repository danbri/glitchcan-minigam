// All tasks stay in balance mode, even after impact. No recovery cue and no
// intervention beyond one measured impulse per push test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {reference,quiet,record,version} from './ana-feedback-trials.mjs'
import {wire,describe} from './ana-feedback.mjs'
import {status,atomic} from './ana-feedback-search.mjs'
import {digest} from './ana-hardware-host.mjs'
import {interval,random} from './ana-stability.mjs'
import {stanceScore,summary,improves} from './ana-stance-results.mjs'
import {evaluateMotion} from './ana-recovery.mjs'
import {wire as lateral} from './ana-feedback-lateral.mjs'
import {policyRound,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

// bb3f25656 changed stance scoring in ana-recovery.mjs, which is part of
// the recording fingerprint. The mechanics, direct ABI and wiring did not
// change. Rebuild weights only and require fresh recordings for evaluation.
const beforeContinuity='21ba3fc670ff18ed17557c8cd8ce27c6f90593cf86e298ffee4161d30db7dfcb'
const continuity='62d9b214af682678ac28579b28b2b1ebcb48d7fa4b487de81f593659354f4bce'
// 2 January 2027: the contact and joint-stop rows skip their zero entries, and a
// batch can hold one network for each body. Same equations and same row order;
// sums run in another order, so the last bits differ. Paired recordings of the
// old and new sources: docs/people-body/proprioception/lab-speed.md
const sparseRows='9310150cd0962612126fbab3db5ae15f5bee909dee387af59b2ff932453e65b8'
// 2 January 2027, second change: a foot in the air no longer moves the middle of
// the stance in the sensors `forward` and `side`. Paired recordings:
// docs/people-body/proprioception/one-leg-sensor.md
const stanceFoot='62b592ba6dcee67333f9f53dbdc1324b6df30c30e79a207e32925ffa923f39e7'
// Third change: each solver round reads a contact row twice and not four times, with the
// product of its own components stored. Same equations. Paired recordings: lab-speed.md
const twoPass='a386775396cba4ca382704b9e5d4327da66c74ac4d851e797d266db4b4cc5292'
// Fourth change: rows are packed and read four entries at a time, in the same order.
const packed='7dcb0b6ed52ab06f3867433d545f44937d7088523424805fbd7efd39d9cd64f5'
export function materialize(state){
  const source=reference()
  const compatible=state.version===version||(version===packed&&[beforeContinuity,continuity,sparseRows,stanceFoot,twoPass].includes(state.version))
  if(state.source!==digest(JSON.stringify(source))||!compatible||state.round!==policyRound)
    throw Error('Different source policy or recorder')
  // Recipes with lean and yaw gains name their own wiring.
  if(![undefined,'lateral'].includes(state.wiring))throw Error('Unknown wiring')
  const actor=(state.wiring?lateral:wire)(source,state.gains)
  const hash=digest(JSON.stringify(actor))
  if(hash!==state.actor)throw Error('Candidate does not match evaluated weights')
  return actor
}

export function freeze(dir){
  const state=JSON.parse(readFileSync(join(dir,'search.json')))
  if(state.version!==version)throw Error('Different search recorder')
  const source=reference(),actor=wire(source,state.gains)
  const result={source:state.source,version:state.version,round:state.round,experiment:state.experiment,
    count:state.count,id:state.id,gains:state.gains,actor:digest(JSON.stringify(actor))}
  materialize(result)
  return result
}

export function pushTrials(seed){
  const r=random(seed)
  return quiet(seed,7).map((t,i)=>{
    const angle=(i+r()*.5)*Math.PI/3
    const magnitude=4+r()*5
    return {...t,shove:{block:3+Math.floor(4*r()),impulse:[Math.cos(angle)*magnitude,Math.sin(angle)*magnitude]}}
  })
}

export function evaluationSets(){
  const referenceBody=quiet()[0]
  const paired=[[0,0],[-6,0],[6,0],[0,-6],[0,6]].map((impulse,i)=>({
    ...referenceBody,id:'matched-'+i,...(i?{shove:{block:2,impulse}}:{})}))
  return {
    selection:{tickets:quiet(),blocks:14},
    extended:{tickets:quiet(1638503,8),blocks:31},
    matched:{tickets:paired,blocks:26},
    unseen:{tickets:pushTrials(3549281),blocks:26},
  }
}

function afterPush(path,block){
  const start=block*interval,end=start+interval,dt=path[0].seconds
  const before=evaluateMotion(path.slice(0,start+1),'balance').report
  const tail=path.slice(end).map((row,tick)=>({...row,tick}))
  const after=evaluateMotion(tail,'balance').report
  return {start:start*dt,end:end*dt,prior:before.longest.stand,groundedEarly:before.groundedAt!==null,
    hold:after.longest.stand,standing:after.standing}
}

export function sensitivity(rows){
  // Paired copies of the *same* body. Include one pre-shove sample as
  // a negative control, then measure the motor divergence every tick.
  const [quiet,...pushed]=rows
  return pushed.map(({ticket,path})=>{
    const start=ticket.shove.block*interval
    for(let i=0;i<start;i++){
      assert.deepEqual(path[i].physics,quiet.path[i].physics)
      assert.deepEqual(path[i].command,quiet.path[i].command)
    }
    function rms(t,field){
      const x=path[t][field],y=quiet.path[t][field]
      return Math.sqrt(x.reduce((sum,v,k)=>sum+(v-y[k])**2,0)/x.length)
    }
    const tick=start+2*interval
    const samples=path.slice(start,tick+1).map(s=>rms(s.tick,'command'))
    return {id:ticket.id,seconds:2*interval*path[0].seconds,
      before:rms(start-1,'command'),at200ms:rms(tick,'command'),peak:Math.max(...samples),
      central:rms(tick,'h'),sensors:rms(tick,'x')}
  })
}

export async function measure(dir,name,actor,set){
  const {tickets,blocks}=set
  const {rows,meta}=await record(dir,actor,tickets,blocks,name)
  const stats=rows.map(({ticket,path})=>({
    id:ticket.id,...describe(path),...(ticket.shove?{shove:afterPush(path,ticket.shove.block)}:{})
  }))
  const result={meta,actor:digest(JSON.stringify(actor)),blocks,tickets,stats,metrics:status(stats),
    maxActivationError:Math.max(...rows.map(r=>r.activation.error))}
  if(name.startsWith('matched-'))result.sensitivity=sensitivity(rows)
  if(name.startsWith('selection-')){
    result.aggregate=summary(stats)
    result.stanceScore=stanceScore(result.aggregate)
  }
  return result
}

// Compare against the actual bytes available in the preview menu. Keep
// the original 980 reference in every pair, including catalogue comparisons.
export function catalogue(round,root=new URL('../../ana-preview/holosuite/weights/',import.meta.url)){
  const {rounds}=JSON.parse(readFileSync(new URL('index.json',root)))
  if(!Number.isSafeInteger(round)||!Object.hasOwn(rounds,round))throw Error('Unknown catalogue round')
  const bytes=readFileSync(new URL(round+'.bin',root))
  const sha=digest(bytes)
  if(sha!==rounds[round])throw Error('Catalogue digest mismatch')
  const weights=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  const actor={kind:reference().kind,weights:Array.from(weights)}
  checkedMuscles(actor)
  return {actor,snapshot:{round,catalogueSha:sha,actor:digest(JSON.stringify(actor))}}
}

export function compare(dir,snapshot,output){
  return compareActor(dir,{actor:materialize(snapshot),snapshot},output)
}

async function compareActor(dir,{actor,snapshot},output){
  checkedMuscles(actor)
  const report={snapshot,sets:{}}
  for(const [name,set] of Object.entries(evaluationSets())){
    const pair=report.sets[name]={}
    for(const [label,policy] of [['baseline',reference()],['candidate',actor]]){
      const result=await measure(dir,name+'-'+label,policy,set)
      pair[label]=result
      console.log(name,label,JSON.stringify(result.metrics))
    }
    if(name==='selection')pair.improves=improves(pair.candidate.aggregate,pair.baseline.aggregate)
    atomic(output,report)
  }
  return report
}

if(import.meta.main){
  const [, ,dir,output,file]=process.argv
  if(!dir||!output)throw Error('Expected run directory, report path and optional frozen recipe')
  const options=process.argv.slice(5)
  if(file==='--catalogue'){
    assert.equal(options.length,1)
    await compareActor(dir,catalogue(Number(options[0])),output)
  }else{
    const recipe=file?JSON.parse(readFileSync(file)):freeze(dir)
    if(!options.length)await compare(dir,recipe,output)
    else{
      const {overlay}=await import('./ana-cue-check.mjs')
      assert.ok(options.every(s=>['--neck','--arm','--feet','--centred'].includes(s)))
      const edits={neck:options.includes('--neck'),arm:options.includes('--arm'),
        feet:options.includes('--feet'),centred:options.includes('--centred')}
      assert.ok(!edits.centred||edits.feet,'Use --centred with --feet')
      const actor=overlay(materialize(recipe),edits)
      const snapshot={recipe,edits,actor:digest(JSON.stringify(actor))}
      await compareActor(dir,{actor,snapshot},output)
    }
  }
}
