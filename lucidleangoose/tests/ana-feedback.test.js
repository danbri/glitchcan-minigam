import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {features,cells,goalCell,sensors,muscleLayout as L} from '../src/engine/ana/ctrnn-gpu.js'
import {replayMuscles} from '../scripts/ana-muscle-replay.mjs'
import {muscleBlock} from '../scripts/ana-muscle-ppo.mjs'
import {wire,afferents,routes} from '../scripts/ana-feedback.mjs'
import {reference,challenges,request,decode,version,quiet,stanceRecorder,readPractice} from '../scripts/ana-feedback-trials.mjs'
import {initial,conditions,propose,objective} from '../scripts/ana-feedback-search.mjs'
import {digest,sources} from '../scripts/ana-hardware-host.mjs'
import {strengthTrials} from '../scripts/ana-strength.mjs'
import {halfDrive} from '../scripts/ana-strength-transfer.mjs'
import {candidate,holdout,labCommands,outcomes} from '../scripts/ana-strength-pairs.mjs'
import {secondsPerTick} from '../src/engine/ana/anatomy-gpu.js'
import {compareCredit,variationCost} from '../scripts/ana-host-credit.mjs'

test('paired credit compares discounted future rewards and ignores the final unsolved command',()=>{
  const sample={rewards:[1,-4],advantages:[1,-2],discount:.5}
  const control={rewards:[0,0],advantages:[0,0],discount:.5}
  const delta=compareCredit(sample,control)
  assert.equal(delta.opposite,1)
  assert.equal(delta.actual,-1)
  assert.equal(delta.product,7)
  assert.throws(()=>compareCredit(sample,{...control,discount:1}),/Unmatched/)
  const path=[[.1,.1],[.5,.5],[1,0]].map(command=>({command}))
  assert.ok(Math.abs(variationCost(path,.5)-.006)<1e-10)
})

const base=reference()
test('inspection of a missing practice tape never queues work for the live learner',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ana-credit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  assert.throws(()=>readPractice(dir,base,quiet(),6,'absent'),{code:'ENOENT'})
  assert.deepEqual(readdirSync(dir),[])
})
test('host stance practice rejects missing partners, reordered exploration and duplicate ids before recording',async()=>{
  const controls=quiet()
  const explorers=controls.map(t=>({...t,id:'explore-'+t.id,scale:.02}))
  const recorder=stanceRecorder()
  for(const tickets of [explorers,[...controls,...explorers],[...explorers,...explorers],
    [...explorers,...controls.slice(1)],controls.map(t=>({...t,shove:{block:1}}))]){
    await assert.rejects(recorder.record({actor:base,tickets},{blocks:6}),/Expected six quiet/)
  }
})

test('strength sweep holds the body, inputs and random stream fixed',()=>{
  const tickets=strengthTrials()
  assert.deepEqual(tickets.map(t=>t.condition.strength),[.9,1,1.05,1.1,1.15,1.3])
  assert.equal(new Set(tickets.map(t=>t.id)).size,tickets.length)
  const [quiet]=challenges()
  for(const {id,condition,...other} of tickets){
    assert.deepEqual({...other,id:quiet.id,condition:{...condition,strength:1}},quiet)
  }
})
const row=i=>L.rowStart+i*L.rowWidth
test('paired probes mirror only the specified lateral readouts before scaling',()=>{
  for(const [i,ids] of [[1,[32,33]],[2,[32,33]],[3,[28,29]],[4,[28,29]]]){
    const normal=candidate(base,1,i)
    const strong=candidate(base,2,i)
    const delta=new Set(ids.flatMap(id=>[row(id)+41,row(id+36)+41]))
    for(const [j,v] of normal.weights.entries()){
      if(v!==base.weights[j])assert.ok(delta.delete(j))
    }
    assert.equal(delta.size,0)
    for(const id of ids){
      const right=row(id)+41,left=row(id+36)+41
      assert.ok(Math.abs(normal.weights[right]-base.weights[right]+normal.weights[left]-base.weights[left])<1e-6)
      assert.equal(strong.weights[right],normal.weights[right]/2)
    }
  }
  assert.throws(()=>candidate(base,1,5))
  assert.throws(()=>candidate(base,3,0))
  const rows=holdout()
  assert.equal(rows.filter(t=>t.shove).length,4)
  assert.equal(rows.length,6)
  const stats=[{held:1},{held:1,shove:{hold:.25}},{held:.9,shove:{hold:.75}}]
  assert.deepEqual(outcomes({stats}),{quiet:1,pushed:.5,score:.75})
  assert.throws(()=>outcomes({stats:stats.slice(1)}))
})
test('double-strength transfer halves unsaturated commands on matched sensory histories',()=>{
  const actor=structuredClone(base)
  for(let i=0;i<L.motors;i++){
    actor.weights.fill(.0005,row(i),row(i)+cells)
    actor.weights.splice(row(i)+cells,7,.3,.025,.1,.08,.03,.12,-.03)
  }
  const saved=structuredClone(actor)
  const adapted=halfDrive(actor)
  assert.deepEqual(actor,saved)
  const simulate=(policy,factor)=>replayMuscles(policy,Array.from({length:8},(_,tick)=>({
    tick,body:'test',mode:0,hand:0,recover:0,live:true,seconds:secondsPerTick(1),
    x:new Float32Array(features).fill(.1),
    local:Float32Array.from({length:4*L.motors},(_,i)=>[.2*factor,.15*factor,.12,.22][i%4])
  })))
  const normal=simulate(actor,1),strong=simulate(adapted,.5)
  for(const [t,state] of normal.entries()){
    assert.deepEqual(strong[t].h,state.h)
    assert.ok(state.u.every((v,i)=>v>0&&v===2*strong[t].u[i]))
  }
})
test('feedback edits only coefficients of the dense actor and preserve intent cells and all motor dynamics',()=>{
  const old=structuredClone(base)
  const next=wire(base,initial)
  assert.deepEqual(base,old)
  assert.equal(next.kind,base.kind)
  assert.equal(next.weights.length,L.parameters)
  const ids=new Set(afferents.map(([i])=>i))
  assert.equal(ids.size,afferents.length)
  for(const [id,name] of afferents){
    assert.ok(id<goalCell)
    assert.ok(sensors.includes(name))
  }
  for(let c=0;c<cells;c++)if(!ids.has(c)){
    assert.deepEqual(next.weights.slice(c*features,(c+1)*features),old.weights.slice(c*features,(c+1)*features))
    assert.equal(next.weights[L.tau+c],old.weights[L.tau+c])
  }
  for(let m=0;m<L.motors;m++){
    for(let j=0;j<L.rowWidth;j++)if(!ids.has(j))
      assert.equal(next.weights[row(m)+j],old.weights[row(m)+j])
  }
  assert.doesNotThrow(()=>wire(base,{sway:.8,roll:1,shift:-1}))
  for(const bad of [{joint:1},{knee:Infinity},{sway:1.01},{shift:-1.01}])assert.throws(()=>wire(base,bad))
})

test('opposing velocity signals change the intended muscle commands on both sides before activation',()=>{
  const off=wire(base,{}),on=wire(base,{brake:-.25})
  const drive=(actor,v)=>{
    const x=new Float32Array(features)
    x[sensors.indexOf('vx')]=v
    return replayMuscles(actor,[{tick:0,body:0,seconds:1/240,x,local:new Float32Array(600),
      mode:0,hand:0,recover:1,live:true}])[0].u
  }
  for(const v of [-.4,.4]){
    const a=drive(on,v),b=drive(off,v)
    for(let i=0;i<L.motors;i++){
      const j=i%36
      if(i>=72||j<24||j>27)assert.equal(a[i],b[i])
      else assert.ok((a[i]-b[i])*v*(j===27?-1:1)>0)
    }
  }
})

test('matched trials have no advance intent and proposals replay deterministically',()=>{
  const t=conditions(2)
  assert.equal(t.length,6)
  assert.equal(new Set(t.map(a=>a.id)).size,6)
  assert.ok(t.every(a=>!a.goals&&!a.scale&&!a.condition.air.some(Boolean)))
  assert.deepEqual(t[1].condition,t[2].condition)
  assert.equal(t[1].shove.block,t[2].shove.block)
  assert.equal(t[1].shove.impulse[0],-t[2].shove.impulse[0])
  const varied=new Set()
  for(let i=0;i<Object.keys(routes).length*2;i++){
    const a=propose({},1,i)
    assert.deepEqual(a,propose({},1,i))
    varied.add(Object.keys(a)[0])
  }
  assert.equal(varied.size,Object.keys(routes).length)
  assert.throws(()=>objective([{}]))
})

test('the hardware recorder rejects stale labels, damaged bytes, and fake live recordings',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ana-feedback-test-'))
  try{
    const job=request(dir,base,challenges(),1,'test')
    assert.equal(job.id,digest(readFileSync(job.base+'.job')))
    assert.equal(version,sources().version)
    const b=Buffer.alloc(3*muscleBlock*4)
    writeFileSync(job.base+'.json',JSON.stringify({id:job.id,sha:digest(b),version}))
    writeFileSync(job.base+'.bin',b)
    assert.throws(()=>decode(job),/Stale muscle tape/)
    b[0]=1
    writeFileSync(job.base+'.bin',b)
    assert.throws(()=>decode(job),/Unmatched capture/)
    job.plan.label='wrong'
    assert.throws(()=>decode(job),/Unmatched capture/)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('held-out comparisons use a frozen recipe, no look-ahead cues or training tickets',async()=>{
  const {materialize,evaluationSets}=await import('../scripts/ana-feedback-evaluate.mjs')
  const {policyRound}=await import('../src/engine/ana/ctrnn-gpu.js')
  const actor=wire(base,initial)
  const recipe={round:policyRound,version,source:digest(JSON.stringify(base)),gains:initial,
    actor:digest(JSON.stringify(actor))}
  assert.deepEqual(materialize(recipe),actor)
  assert.throws(()=>materialize({...recipe,version:'unknown'}),/recorder/)
  assert.throws(()=>materialize({...recipe,source:'stale'}))
  assert.throws(()=>materialize({...recipe,gains:{...initial,brake:0}}))
  const {matched,unseen}=evaluationSets()
  assert.ok(matched.tickets.every(t=>t.condition===matched.tickets[0].condition))
  for(const t of unseen.tickets){
    assert.equal(t.task,'balance')
    assert.equal(t.goals,undefined)
    assert.ok(t.shove.block>0&&t.shove.block<unseen.blocks-1)
  }
  assert.notDeepEqual(unseen.tickets,conditions(1))
})

test('the continuity reward revision preserves the verified round 980 lab recipes',async()=>{
  const {materialize,freeze}=await import('../scripts/ana-feedback-evaluate.mjs')
  const {policyRound}=await import('../src/engine/ana/ctrnn-gpu.js')
  for(const id of [31,201,280]){
    const file=new URL('../docs/people-body/proprioception/feedback-'+id+'.json',import.meta.url)
    const snapshot=JSON.parse(readFileSync(file))
    if(policyRound===snapshot.round){
      assert.equal(digest(JSON.stringify(materialize(snapshot))),snapshot.actor)
      assert.throws(()=>materialize({...snapshot,actor:'bad'}),/evaluated weights/)
    }else assert.throws(()=>materialize(snapshot),/source policy/)
    if(snapshot.version!==version){
      const dir=mkdtempSync(join(tmpdir(),'ana-recipe-'))
      try{
        writeFileSync(join(dir,'search.json'),JSON.stringify(snapshot))
        assert.throws(()=>freeze(dir),/search recorder/)
      }finally{rmSync(dir,{recursive:true,force:true})}
    }
  }
})

import {armCommands} from '../scripts/ana-arm-primitive.mjs'
test('elbow experiment uses only central readouts and matched intent trials',()=>{
  const commands=armCommands()
  assert.deepEqual(commands[0],['edit',{reset:true}])
  const edits=commands.slice(1,5).flatMap(([,args])=>args.parameters)
  assert.equal(new Set(edits.map(e=>e.id+'-'+e.from)).size,80)
  for(const e of edits){
    assert.equal(e.target,'muscle')
    assert.equal(e.field,'central')
    assert.ok(e.id%36>=8&&e.id%36<=12&&e.id<72)
    assert.ok(e.from>=0&&e.from<cells&&Number.isFinite(e.value))
  }
  assert.ok(commands.every(([,args])=>!args.clamps))
  const trials=commands.filter(([,args])=>args.action==='restart')
  assert.deepEqual(trials.map(([,args])=>args.cues),[{},{guard:1},{reach:1}])
  assert.ok(trials.every(([,args])=>args.strengthPercent===100&&!args.limp))
})

import {angle,response,overlay} from '../scripts/ana-cue-check.mjs'
import {sensorTau,sensorFeedback} from '../src/engine/ana/ctrnn-gpu.js'

test('cue checks reconstruct unclipped readings and require persistent bilateral changes',()=>{
  const dt=1/240,a=1-Math.exp(-dt/sensorTau)
  const path=(right,left)=>{
    const rows=[]
    for(let i=0;i<=24;i++){
      const x=new Float32Array(features)
      for(const [id,change] of [[6,right],[16,left]]){
        const j=sensors.indexOf('J'+id+' Angle'),old=rows.at(-1)?.x[j]??0
        const raw=(32+(i>=8?change:0))/180
        x[j]=old+a*(raw+sensorFeedback*old-old)
      }
      rows.push({x,seconds:dt})
    }
    return rows
  }
  const quiet=path(0,0),guard=path(15,20)
  assert.ok(Math.abs(angle(guard,8,16)-52)<1e-4)
  assert.equal(response(guard,quiet,1),8*dt)
  assert.equal(response(guard.slice(0,17),quiet,1),null)
  assert.equal(response(path(15,0),quiet,1),null)
  assert.equal(response(guard,quiet,-1),null)
  guard[8].x[sensors.indexOf('J6 Angle')]=1
  assert.throws(()=>angle(guard,8,6),/Clipped/)
})

test('the head and arm WebMCP coefficients compose without pins or base mutation',()=>{
  const original=structuredClone(base)
  const head=overlay(base,{head:true})
  const combined=overlay(base,{head:true,arm:true})
  const count=w=>w.weights.filter((v,i)=>v!==base.weights[i]).length
  assert.deepEqual(original,base)
  assert.equal(count(head),16)
  assert.equal(count(combined),96)
  assert.deepEqual(overlay(head,{arm:true}),combined)
})

import {compileLab,labRecipe} from '../scripts/ana-feedback-lab.mjs'
test('a single lab edit reproduces the frozen stance actor and optionally adds the arm readout',()=>{
  const root=new URL('../../ana-preview/holosuite/',import.meta.url)
  const file=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  const snapshot=JSON.parse(readFileSync(file))
  const {actor,input}=labRecipe(file,root)
  assert.equal(input.isolate.length,10)
  assert.equal(input.parameters.length,155)
  assert.equal(digest(JSON.stringify(actor)),snapshot.actor)
  assert.deepEqual(labRecipe(file,root,true).actor,overlay(actor,{arm:true}))
  const neck=labRecipe(file,root,false,true)
  assert.equal(digest(JSON.stringify(neck.actor)),"0929ea18a06b67e048cc3fc46d7f7832c642b87fbd6d92b9119b44edddcb629d")
  assert.deepEqual(labRecipe(file,root,true,true).actor,overlay(neck.actor,{arm:true}))
  assert.throws(()=>compileLab(snapshot,actor),/Wrong lab base/)
})

test('catalogue comparisons use authenticated menu bytes and reject unknown entries',async()=>{
  const {catalogue}=await import('../scripts/ana-feedback-evaluate.mjs')
  const {actor,snapshot}=catalogue(980)
  assert.equal(snapshot.round,980)
  assert.equal(snapshot.actor,digest(JSON.stringify(actor)))
  assert.equal(snapshot.catalogueSha,'2541cc4a4bb0698f041b37ad2685b87fa9e1459564bf3ec8085c8cb8b6867e93')
  assert.throws(()=>catalogue(-1),/Unknown catalogue/)
  assert.throws(()=>catalogue('980'),/Unknown catalogue/)
})

import {pressureParameters,pressureResponse,share} from '../scripts/ana-foot-pressure.mjs'
test('lateral intent decoder changes only bilateral hip readouts and biases',()=>{
  const changes=pressureParameters(base)
  assert.equal(changes.length,12)
  for(const p of changes){
    assert.equal(p.target,'muscle')
    assert.ok([15,16,51,52].includes(p.id))
    assert.ok(p.field==='bias'||p.field==='central'&&[111,112].includes(p.from))
  }
  assert.throws(()=>pressureParameters(base,NaN))
})

test('pressure responses need two loaded feet and ten consecutive directed changes',()=>{
  const sample=(right,left)=>({physics:{right,left,other:0,speed:0,up:1},seconds:1/240})
  const baseline=Array(12).fill(sample(.5,.5))
  const right=baseline.map((s,i)=>i>=2?sample(.6,.4):s)
  assert.equal(pressureResponse(right,baseline,1),2/240)
  assert.equal(pressureResponse(right,baseline,-1),null)
  assert.equal(pressureResponse(right.slice(0,11),baseline,1),null)
  assert.equal(share(sample(.9,.04).physics),null)
  right[7]=sample(.99,.01)
  assert.equal(pressureResponse(right,baseline,1),null)
})

test('both hip decoders reproduce the recorded actors inside a reversible 201 lab session',async()=>{
  const {interventions}=await import('../src/holosuite/interventions.js')
  const root=new URL('../../ana-preview/holosuite/',import.meta.url)
  const file=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  const {input,actor}=labRecipe(file,root,true,true)
  const lab=interventions(base)
  const sink={setWeights(){},setClamps(){}}
  lab.edit(sink,input)
  for(const [centred,count,hash] of [
    [false,250,'a23796fb9ef1d35efad6d785bf6342b7763bedbfd4dae04f69913ce5856de54b'],
    [true,254,'e6fc8c87d8a8026c2dac096901e227c3c08b03ebbbedaaf272a790777d2e8a54'],
  ]){
    lab.edit(sink,{parameters:pressureParameters(actor,centred)})
    assert.equal(lab.snapshot.weights.size,count)
    assert.equal(lab.snapshot.pins.size,0)
    assert.equal(digest(JSON.stringify(lab.policy)),hash)
    assert.deepEqual(lab.policy,overlay(actor,{feet:true,centred}))
  }
  lab.edit(sink,{reset:true})
  assert.equal(lab.modified,false)
  assert.deepEqual(lab.policy,base)
})

test('guard readout fits the lab budget and reproduces the paired test weights',async()=>{
  const {interventions}=await import('../src/holosuite/interventions.js')
  const {hipEdits}=await import('../scripts/ana-foot-pressure.mjs')
  const {guardActors}=await import('../scripts/ana-cue-check.mjs')
  const source=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  const root=new URL('../../ana-preview/holosuite/',import.meta.url)
  const {input,actor}=labRecipe(source,root,true,true)
  const lab=interventions(base)
  const sink={setWeights(){},setClamps(){}}
  lab.edit(sink,input)
  for(const edit of hipEdits(actor,true,.008))lab.edit(sink,edit)
  assert.equal(lab.snapshot.weights.size,256)
  assert.equal(lab.snapshot.pins.size,0)
  assert.equal(digest(JSON.stringify(lab.policy)),'4c50cf94f69883be80efd2e0d4960e2ce050aadf091342388ce16e048950457a')
  assert.deepEqual(lab.policy,guardActors(labRecipe(source,root).actor,.008).adjusted)
  assert.throws(()=>hipEdits(actor,false,.008),/centred/)
  const start=lab.policy
  for(const strength of [2,1])for(const index of [1,3,2,4,0]){
    const [[,edit],[,restart]]=labCommands(start,strength,index)
    lab.edit(sink,edit)
    assert.equal(restart.strengthPercent,100*strength)
    assert.deepEqual(Array.from(lab.policy.weights),candidate(start,strength,index).weights)
    assert.equal(lab.snapshot.pins.size,0)
  }
  lab.edit(sink,{reset:true})
  assert.deepEqual(lab.policy,base)
})
