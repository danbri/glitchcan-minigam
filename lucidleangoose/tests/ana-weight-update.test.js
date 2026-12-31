import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../scripts/ana-ctrnn.mjs'
import { cohort } from '../scripts/ana-cohort.mjs'
import { improvement } from '../scripts/ana-weight-update.mjs'

function fixture() {
  const snapshot=initial(), base=snapshot.actor.slice()
  snapshot.actor[0]+=.001
  const reference={stage:'reference',id:0,seed:2,updates:0,samples:0,impact:6,
    level:0,conditions:cohort(2,0,true),push:Array.from({length:6},()=>[1,2]),objects:Array(6).fill(0),
    stats:Array.from({length:6},(_,i)=>({ticks:2159,grounded:i>=3,riseTicks:100,
      reward:1,fall:0,down:0,headN:0,selfHeadN:0,fingerHold:0,speed:.1,rms:.1,
      peak:.5,slip:0,steady:1,satAt:500,recovered:false}))}
  const candidate=structuredClone(reference)
  candidate.stage='candidate'
  candidate.stats[3].reward+=.00001
  return {base,snapshot,reference,candidate}
}
test('one small matched gain can ship before a complete rise',()=>{
  const p=fixture()
  assert.equal(improvement(p),true)
  p.candidate.stats[3].reward=1
  assert.equal(improvement(p),false)
})
test('a gain cannot hide a fall, overload, lost milestone or unchanged weights',()=>{
  for(const change of [p=>p.candidate.stats[0].fall=1,p=>p.candidate.stats[3].fingerHold=24,
    p=>p.candidate.stats[4].selfHeadN=2,p=>p.candidate.stats[5].satAt=null,
    p=>p.snapshot.actor=p.base.slice()]){
    const pair=fixture()
    change(pair)
    assert.equal(improvement(pair),false)
  }
})
test('a higher transfer reward cannot conceal worse pelvic unloading',()=>{
  const p=fixture()
  p.reference.stats[5].lightestSeat=.266
  p.candidate.stats[5].transferredAt=430
  p.candidate.stats[5].lightestSeat=.349
  assert.equal(improvement(p),false)
  p.candidate.stats[5].lightestSeat=.265
  assert.equal(improvement(p),true)
})
test('reject stale, corrupted, unmatched and partial pairs',()=>{
  for(const change of [p=>p.base[0]+=1,p=>p.candidate.stats[4].reward=null,p=>p.snapshot.actor[0]=NaN,
    p=>p.candidate.push[2][0]=4,p=>p.candidate.stats[3].ticks--,p=>p.candidate.seed++,p=>p.candidate.conditions[1].strength+=.01]){
    const pair=fixture()
    change(pair)
    assert.throws(()=>improvement(pair))
  }
})
