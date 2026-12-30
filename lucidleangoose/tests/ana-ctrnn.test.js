import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, validate, parity, fit, replay, policy, compare, traceMotor, traceBrain } from '../scripts/ana-ctrnn.mjs'
import { fresh, random } from '../scripts/ana-stability.mjs'
import { checkedWeights, parameterCount, cells, features, outputs } from '../src/engine/ana/ctrnn-gpu.js'

function fixture(){
  const m=initial(),r=random(31),samples=n=>Array.from({length:n},()=>r()-.5)
  const path=Array.from({length:18},(_,t)=>({
    before:samples(cells),x:samples(features),noise:samples(outputs),
    active:t!==6,advantage:r()-.5,reward:r(),terminal:t===17
  }))
  for(const {s,h,prev,mu} of replay(m.actor,path)){
    s.before=prev;s.after=h;s.action=mu.map((v,i)=>v+s.noise[i])
  }
  return {m,path}
}

test('recurrent PPO gradient matches central differences for all 384 weights, including log time',()=>{
  const {m,path}=fixture()
  const {grad}=policy(m.actor,[path]), tau=cells*(features+cells+1)
  assert.equal(grad.length,parameterCount)
  for(let i=0;i<grad.length;i++){
    const perturbed=delta=>{
      const w=m.actor.slice()
      w[i]=i>=tau&&i<tau+cells?w[i]*Math.exp(delta):w[i]+delta
      return policy(w,[path]).objective
    }
    const d=(perturbed(1e-5)-perturbed(-1e-5))/2e-5
    assert.ok(Math.abs(d-grad[i])<1e-7,'bad gradient '+i)
  }
})

test('PPO updates recurrent parameters, resumes and refuses stale or unrelated data',()=>{
  const {m,path}=fixture()
  assert.throws(()=>validate(fresh()),/checkpoint/)
  assert.equal(parity(m.actor,path),0)
  const saved=m.actor.slice()
  fit(m,[path])
  const restored=validate(JSON.parse(JSON.stringify(m)))
  assert.equal(restored.samples,17)
  assert.equal(restored.updates,1)
  assert.deepEqual([...checkedWeights(restored.actor)],m.actor)
  for(const [lo,hi] of [[0,264],[264,300],[300,306],[306,312],[312,384]])
    assert.notDeepEqual(m.actor.slice(lo,hi),saved.slice(lo,hi))
  assert.throws(()=>fit(m,[path]),/mismatch/)
  const stale=fixture()
  stale.path[4].after[0]+=.02
  assert.throws(()=>fit(stale.m,[stale.path]),/mismatch/)
  assert.deepEqual(stale.m,initial())
})

test('tape uses the live recurrent path upstream of recruitment and stays out of production',async()=>{
  const source=name=>readFileSync(new URL('../src/engine/ana/'+name+'-gpu.js',import.meta.url),'utf8')
  const patched=traceBrain(source('ctrnn'))
  assert.match(patched,/z\+=tape/)
  assert.match(patched,/x\(\$\{drives\}u\+5\*k\)/)
  assert.match(traceMotor(source('motor')),/trainWeights/)
  const {motorWGSL}=await import('../src/engine/ana/motor-gpu.js')
  assert.doesNotMatch(motorWGSL,/tape\[/)
})

test('effort, falling and foot slip each veto a reward increase',()=>{
  const base=Array.from({length:3},()=>({ticks:719,fall:0,steady:.9,down:0,headN:0,speed:.1,rms:.1,peak:.4,slip:.02,reward:.5}))
  const trial=structuredClone(base)
  trial[1].reward+=.05
  assert.deepEqual(compare(base,trial),[])
  trial[0].peak=.7;trial[1].slip=.04;trial[2].fall=1
  assert.deepEqual(compare(base,trial),['quiet effort','right motion','left stability'])
  assert.throws(()=>compare(base,[]),/Incomplete/)
})

test('two consecutive screens advance a bounded, resumable nudge curriculum',async()=>{
  const {advance}=await import('../scripts/ana-ctrnn.mjs')
  const m=initial()
  advance(m,[]);advance(m,['quiet effort']);advance(m,[])
  assert.equal(m.level,0)
  const restored=validate(JSON.parse(JSON.stringify(m)))
  advance(restored,[])
  assert.equal(restored.level,1)
  for(let i=0;i<20;i++)advance(restored,[])
  assert.equal(restored.level,8)
  assert.throws(()=>validate({...restored,level:9}),/curriculum/)
})
