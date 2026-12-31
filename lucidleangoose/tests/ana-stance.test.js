import test from 'node:test'
import assert from 'node:assert/strict'
import { improves,summary } from '../scripts/ana-stance-results.mjs'
import { balanceQuality } from '../scripts/ana-recovery.mjs'
import { readFileSync } from 'node:fs'
import { decodeLearner,encodeLearner,resumeStance } from '../scripts/ana-muscle-learner.mjs'
import { restartStance } from '../scripts/ana-stance-restart.mjs'
import { defaultWeights, policyRound } from '../src/engine/ana/ctrnn-gpu.js'

test('the deployed policy has its own complete resumable checkpoint',()=>{
  const text=readFileSync(new URL('../docs/people-body/proprioception/deployed.json',import.meta.url),'utf8')
  const state=decodeLearner(text,JSON.parse(text).state.revision)
  const {kind,weights}=defaultWeights()
  assert.equal(state.round,policyRound)
  assert.deepEqual(state.actor,{kind,weights:Array.from(weights)})
})

test('a deliberate restart keeps the entire winning learner and advances the recording stream',()=>{
  const text=readFileSync(new URL('../docs/people-body/proprioception/deployed.json',import.meta.url),'utf8')
  const revision=readFileSync(new URL('../../.github/workflows/ana-direct.yml',import.meta.url),'utf8')
    .match(/TRAINER: ([0-9a-f]{40})/)[1]
  const parent=resumeStance(text,revision),latest=structuredClone(parent)
  latest.round+=4
  latest.decisions+=1704
  latest.critic[0]+=1
  latest.actorAdam.first[0]+=1
  const before=encodeLearner(latest)
  const copy=restartStance(before,text,revision)
  const {round,decisions,restart,...state}=decodeLearner(copy,revision)
  // A promoted learner can already have a restart record. Its digest
  // links to that history while the new record describes this handoff.
  const {restart:prior,...expected}=parent
  assert.deepEqual({...state,round:parent.round,decisions:parent.decisions},expected)
  assert.equal(restart.previous,JSON.parse(before).id)
  assert.equal(restart.parent,JSON.parse(text).id)
  assert.equal(round,latest.round)
  assert.equal(decisions,latest.decisions)
  assert.throws(()=>restartStance(copy,text,revision),/Incompatible/)
})

test('quiet feedback distinguishes rotation, slipping, unloading and other support',()=>{
  const p={left:.5,right:.5,up:1,com:1,hip:.9,other:0,speed:0,spin:0,slip:0,offset:0}
  assert.equal(balanceQuality(p),1)
  for(const change of [{left:0},{right:0},{spin:.5},{speed:.18},{slip:.2},{other:.1},{up:.8},{hip:.65}]){
    assert.ok(balanceQuality({...p,...change})<1)
  }
})
test('even six falls can improve. Avoid independent vetoes for small secondary changes',()=>{
  const terms={pressure:.5,bend:.3,head:.6,calfCost:.02,neckCost:.1,bonus:.2058}
  const row={opening:terms,stance:terms,standing:false,grounded:1,early:.5,quality:.2,held:.06,head:0,digits:.3,effort:.1,variation:.2}
  const base=summary(Array(6).fill(row))
  assert.ok(improves({...base,opening:{...terms,pressure:.501,bonus:.20602}},base))
  assert.throws(()=>summary(Array(6).fill({...row,opening:null})))
  const better={...base,quality:base.quality+.000001}
  assert.ok(improves(better,base))
  assert.ok(improves({...base,held:base.held+.001,digits:.301,variation:.201},base))
  assert.ok(improves({...base,early:.51,quality:.199},base))
  assert.ok(!improves({...base,effort:0,grounded:1.1},base))
  assert.ok(!improves({...base,early:.7,digits:.7},base))
  assert.ok(!improves({...base,quality:.4,head:.1},base))
  assert.ok(!improves({...base,quality:.4},{...base,standing:1,falls:5}))
  assert.ok(!improves(base,base))
  for(const change of [{grounded:.9},{held:.05},{head:.01},{digits:.4},{early:.4},{variation:.21}])
    assert.ok(!improves({...better,...change},base))
  assert.throws(()=>summary(Array(6).fill({...row,quality:NaN})))
})
