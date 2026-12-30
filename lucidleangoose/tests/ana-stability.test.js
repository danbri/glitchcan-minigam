import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actions, fresh, inputs, trainingMotor, update } from '../scripts/ana-stability.mjs'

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
