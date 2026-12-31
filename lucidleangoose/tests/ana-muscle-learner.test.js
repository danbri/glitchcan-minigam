// Synthetic arithmetic fixtures only. No body simulator, practice job,
// live deployment weights or persistent experiment directory.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cells as H, features as F, muscleLayout as L, silentMuscles, checkedMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { replayMuscles } from '../scripts/ana-muscle-replay.mjs'
import { practiceBlocks } from '../scripts/ana-recovery.mjs'
import { random, normal, interval } from '../scripts/ana-stability.mjs'
import { fastTau } from '../scripts/ana-muscle-ppo.mjs'
import { newLearner, encodeLearner, decodeLearner, saveLearner, estimate, pairedPlan, recordingPlan, inspectRecordings, propose, resumeStance } from '../scripts/ana-muscle-learner.mjs'

const config={seed:471,revision:'a'.repeat(40)}
const row=i=>L.rowStart+i*L.rowWidth
const vector=(n,f)=>Float64Array.from({length:n},(_,i)=>f(i))
function fixture(lesson='mixed'){
  const p=silentMuscles()
  p.weights[L.cueStart]=.25
  p.weights[F*H]=.15
  for(let i=0;i<L.motors;i++){
    p.weights[row(i)]=.17
    p.weights.set([.2,.04,.25,.05],row(i)+H)
  }
  return newLearner(p,{...config,lesson})
}

function samples(state,control=false){
  const {actor,tickets}=recordingPlan(state)
  return tickets.map(ticket=>{
    if(control)ticket={...ticket,id:'control/'+ticket.id,scale:0}
    const rng=random(ticket.seed)
    let prev
    const path=Array.from({length:state.lesson==='stance'?practiceBlocks(state)*interval:10+ticket.slot},(_,tick)=>{
      const down=ticket.task==='recovery'&&tick>0
      const s={body:ticket.id,tick,live:true,seconds:(1+ticket.slot*.01)/240,
        mode:down?4:0,hand:0,recover:1,scale:ticket.scale,
        x:vector(F,()=>.1),local:vector(4*L.motors,()=>.15),
        physics:{floor:0,hip:down ? .16 : .94,com:down ? .27 : .95,up:down ? .25 : .99,
          speed:.07,spin:.2,offset:.05,slip:.05,right:down ? .03 : .5,left:down ? .03 : .5,
          other:down ? .94 : 0,seat:down ? .6 : 0,palms:0,digits:0,head:0,selfHead:0,energy:.05,external:0,copX:0,copZ:0,vx:0,vz:0,kneeR:.14,kneeL:.14,headPitch:0}}
      const [next]=replayMuscles(actor,[s],prev)
      s.h=next.h
      s.mean=next.u
      const f=1-Math.exp(-s.seconds/fastTau)
      s.raw=vector(L.motors,i=>s.mean[i]+f*s.scale*Math.fround(normal(rng)))
      s.command=vector(L.motors,i=>{
        const lo=(prev?.u[i]??0)*(1-f)
        return Math.min(lo+f,Math.max(lo,s.raw[i]))
      })
      prev={...next,u:s.command}
      return s
    })
    return {ticket,path,terminal:state.lesson==='stance'||ticket.slot===1}
  })
}

test('one pooled proposal is independent of completion order and leaves the base untouched',()=>{
  const base=fixture(),before=encodeLearner(base)
  const recordings=samples(base)
  const result=propose(base,recordings)
  assert.deepEqual(propose(base,recordings.toReversed()),result)
  assert.equal(encodeLearner(base),before)
  const {state,metrics}=result
  assert.equal(state.round,1)
  assert.equal(state.decisions,recordings.reduce((n,r)=>n+r.path.length-1,0)-3)
  assert.ok(metrics.after>metrics.before)
  assert.ok(metrics.criticAfter<metrics.criticBefore)
  assert.ok(metrics.kl>0&&metrics.kl<=.01)
  for(const m of [state.actorAdam,state.criticAdam])assert.ok(m.step>0&&m.step<=2)
  checkedMuscles(state.actor)
  // Time constants use log seconds, so a .0003 step changes a .04 s
  // motor filter by about 12 microseconds.
  for(const i of [L.tau,row(0)+H+1,row(149)+H+1]){
    const diff=Math.abs(Math.log(state.actor.weights[i]/base.actor.weights[i]))
    assert.ok(diff>0&&diff<.0007)
  }
  assert.throws(()=>propose(state,recordings),/Stale/)
})

test('immutable checkpoint resumes the identical next proposal, including optimizer and ticket streams',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ana-learner-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const start=fixture()
  const {state}=propose(start,samples(start))
  const file=saveLearner(dir,state)
  assert.equal(saveLearner(dir,state),file)
  const copy=decodeLearner(readFileSync(file,'utf8'),config.revision)
  assert.deepEqual(recordingPlan(copy),recordingPlan(state))
  assert.deepEqual(propose(copy,samples(copy)),propose(state,samples(state)))
  copy.critic[0]+=.1
  assert.throws(()=>saveLearner(dir,copy),/Conflicting/)
  assert.equal(readFileSync(file,'utf8'),encodeLearner(state))
})

test('critic cannot read the current random draw or resulting command',()=>{
  const base=fixture(),s=samples(base)[0].path[0]
  const w=base.critic.map(()=>.2)
  const original=estimate(w,s,'balance')
  s.raw.fill(999);s.command.fill(1);s.mean.fill(1)
  assert.equal(estimate(w,s,'balance'),original)
  assert.notEqual(estimate(w,s,'recovery'),original)
})

test('uphill critic momentum cannot freeze the value learner across accepted actor steps',()=>{
  const base=fixture('stance')
  base.round=50
  base.criticAdam.step=83
  base.criticAdam.second.fill(.1)
  // An overpredicting intercept needs a negative update. Its stored
  // first moment insists on moving in the opposite direction.
  base.critic[base.critic.length-1]=1
  base.criticAdam.first[base.critic.length-1]=100
  const old='fac6a534336e21c51e406bc54ac1ef454d951ebe'
  const saved=encodeLearner({...base,revision:old})
  const migrated=resumeStance(saved,config.revision)
  assert.deepEqual(migrated,{...base,criticContinuation:JSON.parse(saved).id})
  const {state,metrics}=propose(migrated,samples(migrated),samples(migrated,true))
  assert.ok(metrics.criticRestarts>0)
  assert.ok(metrics.criticAfter<metrics.criticBefore)
  assert.ok(state.criticAdam.step>83)
  assert.ok(state.criticAdam.second.every(x=>x>=.099))
  assert.equal(migrated.criticAdam.first.at(-1),100)
})

test('reject incompatible, corrupt or silent checkpoints and invalid recording sets',()=>{
  const state=fixture(),before=encodeLearner(state),data=samples(state)
  assert.throws(()=>newLearner(silentMuscles(),config),/Silent/)
  assert.throws(()=>newLearner(Array(462).fill(0),config))
  assert.throws(()=>decodeLearner(before,'b'.repeat(40)),/Stale/)
  const corrupt=JSON.parse(before)
  corrupt.state.actor.weights[0]=.75
  assert.throws(()=>decodeLearner(JSON.stringify(corrupt),config.revision),/damaged/)
  for(const bad of [null,NaN,-1]){
    const copy=structuredClone(state)
    copy.actorAdam.second[0]=bad
    assert.throws(()=>encodeLearner(copy))
  }
  assert.throws(()=>propose(state,data.slice(1)),/six-body/)
  assert.throws(()=>propose(state,[...data.slice(1),data[1]]),/duplicate/)
  const swapped=structuredClone(data)
  swapped[0].path=swapped[2].path
  assert.throws(()=>propose(state,swapped),/identity/)
  const mismatch=structuredClone(data)
  mismatch[0].ticket.condition.strength+=.01
  assert.throws(()=>propose(state,mismatch),/mismatched/)
  const wrongStream=structuredClone(data)
  const last=wrongStream[2].path.at(-1)
  last.raw[3]+=.0005
  last.command[3]+=.0005
  assert.throws(()=>propose(state,wrongStream),/exploration stream/)
  data[1].path[0].mean[22]+=.05
  assert.throws(()=>propose(state,data),/Inconsistent/)
  assert.equal(encodeLearner(state),before)
})

test('inspection replays six recordings in ticket order without changing the learner',()=>{
  const state=fixture(),before=structuredClone(state)
  const recordings=samples(state)
  const reports=inspectRecordings(state,recordings.slice().reverse())
  assert.deepEqual(state,before)
  for(const [i,r] of recordings.entries()){
    const {report,active,begin}=reports[i]
    assert.equal(report.task,r.ticket.task)
    assert.equal(begin,r.ticket.task==='balance'?0:1)
    assert.equal(active,r.path.length-1-begin)
  }
  recordings[1].path[0].command[0]=1
  assert.throws(()=>inspectRecordings(state,recordings),/capture/)
  assert.deepEqual(state,before)
})

test('quiet lesson accepts six standing trajectories without a fall and preserves old mixed plans',()=>{
  const state=newLearner(fixture().actor,config)
  const {tickets}=recordingPlan(state)
  assert.equal(state.lesson,'quiet')
  assert.ok(tickets.every(t=>t.task==='balance'&&t.condition.course===0&&t.condition.air.every(x=>x===0)))
  assert.equal(new Set(tickets.map(t=>t.condition.strength)).size,6)
  const data=samples(state)
  const trials=inspectRecordings(state,data)
  assert.ok(trials.every(t=>t.begin===0&&t.report.groundedAt===null))
  assert.deepEqual(decodeLearner(encodeLearner(state),config.revision),state)
  assert.throws(()=>newLearner(state.actor,{...config,lesson:'unknown'}))
  const old=structuredClone(state)
  delete old.lesson
  const encoded=encodeLearner(old)
  const restored=decodeLearner(encoded,config.revision)
  assert.equal(encodeLearner(restored),encoded)
  assert.equal(recordingPlan(restored).tickets.filter(t=>t.task==='recovery').length,3)
  assert.throws(()=>inspectRecordings(restored,data),/Stale/)
})

test('quiet trials reject disturbances, changed intent, disabled muscles or terrain at any point',()=>{
  const state=fixture('quiet'),data=samples(state)
  for(const change of [{mode:4},{live:false},{hand:1},{recover:0},{goals:Array(25).fill(.1)},{physics:{external:1,floor:0}},{physics:{external:0,floor:.01}}]){
    const copy=structuredClone(data)
    Object.assign(copy[1].path.at(-1),change)
    assert.throws(()=>inspectRecordings(state,copy),/quiet stance/)
  }
})

test('a stance migration preserves all muscle weights and both optimizers and cannot be repeated',()=>{
  const old=fixture('stance')
  old.revision='c9a3335339865cf4b4fa3b231a66ac7ba1cd5245'
  old.actorAdam.first[42]=.02
  old.criticAdam.second[5]=.04
  const source=encodeLearner(old)
  const current=resumeStance(source,config.revision)
  assert.deepEqual(current,{...old,revision:config.revision,foundationFrom:JSON.parse(source).id})
  assert.deepEqual(resumeStance(encodeLearner(current),config.revision),current)
  assert.throws(()=>resumeStance(encodeLearner(current),'b'.repeat(40)),/Stale/)
  assert.throws(()=>resumeStance(source.replace('"level":0','"level":1'),config.revision),/damaged/)
})


test('stance advances on sustained bilateral support and excludes control actions from the batch',()=>{
  const base=fixture('stance')
  base.round=1
  const data=samples(base),controls=samples(base,true)
  assert.throws(()=>propose(base,data),/deterministic stance control/)
  const pass=propose(base,data,controls)
  assert.equal(pass.state.level,1)
  assert.equal(pass.state.decisions,6*71)
  controls[0].path.at(-1).physics.right=0
  assert.equal(propose(base,data,controls).state.level,0)
  controls[0].ticket.condition.strength+=.01
  assert.throws(()=>propose(base,data,controls),/incompatible/)
})

test('one foundation rollout in four includes landing without changing the short promotion window',()=>{
  const base=fixture('stance')
  base.round=332
  assert.deepEqual([332,333,334,335,336].map(round=>practiceBlocks({...base,round})),[14,3,3,3,14])
  assert.equal(practiceBlocks({...base,level:3}),3)
  const data=samples(base),controls=samples(base,true)
  for(const row of [...data,...controls]){
    for(const s of row.path.slice(72))s.physics.right=0
  }
  const pass=propose(base,data,controls)
  assert.equal(pass.state.level,1)
  assert.equal(pass.state.decisions,6*335)
  data[0].path.length=72
  assert.throws(()=>propose(base,data,controls),/stance horizon/)
})

test('the twelve-lane recorder preserves the six training streams and uses distinct control identities',()=>{
  const previous=fixture('stance')
  previous.revision='15d2f6042bc633ef1353f1334213147c4dc729dc'
  const saved=encodeLearner(previous)
  const state=resumeStance(saved,config.revision)
  assert.deepEqual(state,{...previous,revision:config.revision,pairedFrom:JSON.parse(saved).id})
  assert.deepEqual(resumeStance(encodeLearner(state),config.revision),state)
  const {tickets}=pairedPlan(state)
  assert.equal(tickets.length,12)
  assert.equal(new Set(tickets.map(t=>t.id)).size,12)
  assert.deepEqual(tickets.slice(0,6),recordingPlan(state).tickets)
  for(const t of tickets.slice(0,6)){
    assert.deepEqual(tickets[t.slot+6],{...t,id:'control/'+t.id,scale:0})
  }
  const data=samples(state),controls=samples(state,true)
  assert.throws(()=>inspectRecordings(state,data,controls.reverse()),/incompatible/)
  assert.throws(()=>inspectRecordings(state,[...data,...controls]),/six-body/)
})

test('updating passive mechanics preserves the paired stance learner',()=>{
  const previous=fixture('stance')
  previous.revision='9d2bda76186dabfb86b393925b9b5977c03fa511'
  const saved=encodeLearner(previous)
  const state=resumeStance(saved,config.revision)
  assert.deepEqual(state,{...previous,revision:config.revision,mechanicsFrom:JSON.parse(saved).id})
  assert.deepEqual(resumeStance(encodeLearner(state),config.revision),state)
})
