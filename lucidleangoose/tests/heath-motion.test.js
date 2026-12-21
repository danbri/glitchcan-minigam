import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {observe,poseEnvelope,safe,identify,reward,fitJudge,trunkMotion} from '../scripts/heath-motion-judge.mjs'
import {tempoCommand} from '../scripts/heath-tempo.mjs'
import {ana,mira2} from '../scripts/heath-presets.mjs'
import {effortSettings} from '../scripts/heath-effort-controls.mjs'

const report=name=>JSON.parse(readFileSync(new URL('../docs/people-body/motion-'+name+'.json',import.meta.url)))
const original=report('search')
const labels=['quiet','hurry']

test('observe each sole once and count only new loads, including ball contacts',()=>{
  const at=(t,i,c)=>{
    if(i===0)return c===0?t/10:c===1?1.2:0
    if(c===9&&i>=11&&i<23)return i===19?(t<2?0:-400):i===22?-500:0
    if(i===19&&c===12)return t*.0002
    return 0
  }
  const x=observe(at,20,10,[1],1000)
  assert.equal(x.landings,1)
  assert.equal(x.speed,1)
  assert.equal(x.peak,.5)
  assert.equal(x.rise,1)
  assert.ok(Math.abs(x.slipMM-.2)<1e-9)
  assert.equal(x.flight,0)
  assert.equal(x.down,false)
})

test('invalid motion never wins and the mechanical observer can abstain',()=>{
  const [q,h]=original.chosen.map(i=>original.pool[i].trace)
  assert.deepEqual(identify(q,h),labels)
  assert.deepEqual(identify(h,q),[...labels].reverse())
  assert.equal(identify(q,q),null)
  assert.equal(identify(q,{...h,rise:q.rise-4}),null)
  for(const fail of [{speed:0},{landings:4},{down:true},{peak:3},{pinMM:1},{slipMM:1},{rise:NaN}]){
    const x={...q,...fail}
    assert.equal(safe(x),false)
    assert.equal(identify(x,h),null)
    for(const label of labels)assert.equal(reward(x,label),-Infinity)
  }
})

test('pose features use only relative pitch and discard order and left/right',()=>{
  const read=(t,i,c)=>{
    assert.equal(c,2)
    assert.ok(i<11&&t>=10)
    return i*t/32
  }
  const mirror=(t,i,c)=>2+read(30-t,i===0?i:i%2?i+1:i-1,c)
  assert.deepEqual(poseEnvelope(read,20,10),poseEnvelope(mirror,20,10))
})

test('frozen angle judge never trains on the first pair of winners',()=>{
  const {train,test}=report('angles')
  const guess=fitJudge(train)
  assert.equal(new Set(train.map(e=>e.index)).size,train.length)
  for(const e of train)assert.ok(!original.chosen.includes(e.index))
  for(const e of test){
    assert.equal(e.index,original.chosen[labels.indexOf(e.label)])
    assert.equal(guess(e.pose),e.prediction)
  }
  assert.throws(()=>fitJudge(train.filter(e=>e.label==='quiet')),/Missing class/)
})

test('blind controls send exact saved actions and respect braking and ablations',()=>{
  const {command}=effortSettings(new URLSearchParams('capture=2'))
  for(const [trial,run] of [['trial',original],['matched',report('matched')]]){
    for(const p of [ana,mira2])for(const [i,label] of labels.entries()){
      const expected=run.pool[run.chosen[i]].action
      const drive=(stop=false,roll='full')=>tempoCommand(p,label,stop,command,roll,trial)
      assert.deepEqual(drive(),{...command,...expected})
      assert.equal(drive(true).stepLength,0)
      assert.equal(drive(false,'calf').toeOff,0)
      assert.equal(drive(false,'shin').heelLead,0)
      assert.equal(drive(false,'knee').flexion,0)
    }
  }
})

test('matched pair meets the speed gate on each fitting body and reports perturbations separately',()=>{
  const {train}=report('angles')
  const guess=fitJudge(train)
  const {pool,chosen,validation}=report('matched')
  assert.notEqual(...chosen)
  for(const i of [0,1]){
    const pair=chosen.map(j=>pool[j].results[i])
    assert.ok(pair.every(r=>safe(r.trace)&&r.trace.flight===0))
    assert.ok(Math.abs(pair[0].trace.speed-pair[1].trace.speed)<=.01)
  }
  for(const r of validation)assert.equal(guess(r.pose),r.prediction)
})

test('temporal observer sees vertical trunk velocity alone and excludes both test actions',()=>{
  const constant=trunkMotion((t,i,c)=>{
    assert.equal(i,0)
    assert.equal(c,5)
    return 2
  },240,120)
  assert.deepEqual(constant,Array(9).fill(0))
  const {train,test}=report('trunk')
  const guess=fitJudge(train,9)
  for(const r of test){
    assert.ok(!train.some(e=>e.index===r.index))
    assert.equal(guess(r.pose),r.prediction)
  }
  assert.throws(()=>guess([NaN]),/Bad query/)
})
