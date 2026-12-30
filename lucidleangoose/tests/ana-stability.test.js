import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actions, fresh, inputs, trainingMotor, update } from '../scripts/ana-stability.mjs'

test('studio, support trials and practice use the same moving masses',async()=>{
  const {studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const runtime={}
  const trial=studioActor(runtime,'walk')
  assert.equal(trial.runtime,runtime)
  assert.deepEqual(trial,{mode:'walk',runtime,palmInertia:true,hand:0,recover:true,elastic:false})
  const settings={hand:2,recover:false,elastic:true}
  assert.deepEqual(studioActor(runtime,'hands',settings),{...settings,runtime,mode:'hands',palmInertia:true})
})

test('the practice shader only changes requests before muscle recruitment',()=>{
  const code=trainingMotor(readFileSync(new URL('../src/engine/ana/motor-gpu.js',import.meta.url),'utf8'))
  const a=code.indexOf('digits(mode,t,down);stability(group.x,down);')
  assert.ok(a>0 && a<code.indexOf('if(live){recruit(lane);}'))
  assert.throws(()=>trainingMotor(code),/interface/)
})

test('PPO learns a rewarded direction, ignores protective actions and bootstraps only cutoffs',()=>{
  const s=(sign,active=true)=>({
    action:[sign*.25,...Array(actions-1).fill(0)],noise:[sign*.25,...Array(actions-1).fill(0)],
    obs:[1,...Array(inputs-1).fill(0)],next:[1,...Array(inputs-1).fill(0)],
    reward:sign,terminal:true,active
  })
  const m=fresh()
  m.critic[0]=2
  const end=s(-1),cutoff=s(1)
  cutoff.terminal=false
  update(m,[[end],[cutoff],[s(-1,false)]])
  assert.equal(end.target,-1)
  assert.equal(cutoff.target,2.96)
  assert.ok(m.actor[0]>0 && m.actor[0]<=.02)
  assert.ok(m.actor.slice(1).every(x=>x===0))
  assert.equal(m.samples,2)
  assert.equal(m.updates,1)
  update(m,[[s(1,false)]])
  assert.equal(m.updates,1)
})

test('head impacts include intermediate steps and veto recovery regressions', async ()=>{
  const {trainingContacts,screen}=await import('../scripts/ana-stability.mjs')
  const code=trainingContacts(readFileSync(new URL('../src/engine/ana/contacts-gpu.js',import.meta.url),'utf8'))
  assert.match(code,/write\(4095,max\(previous,headLoad/)
  const base=Array.from({length:3},()=>({stable:82,longest:76,down:0,headN:0,speed:1,reward:1}))
  base[2].headN=326
  const trial=structuredClone(base)
  trial[2].headN=4993
  trial[2].reward=999
  assert.deepEqual(screen(base,trial),['fall head load increased','no sustained stand after fall'])
  trial[2].headN=305
  trial[2].stoodAfterFall=true
  assert.deepEqual(screen(base,trial),[])
  trial[0].stable--
  assert.deepEqual(screen(base,trial),['quiet lost stability'])
})
