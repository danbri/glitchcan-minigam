import assert from 'node:assert/strict'
import test from 'node:test'
import {intervention,startup,swing,series} from '../scripts/ana-step-interventions.mjs'
import {policy} from '../scripts/ana-foot-record.mjs'
import {schedule} from '../scripts/ana-intel-study.mjs'
import {cells as H,features as F,muscleLayout as L} from '../src/engine/ana/ctrnn-gpu.js'

test('untouched recipe and variant dimensions',()=>{
  assert.deepEqual(intervention(),policy('step'))
  for(const variants of [startup,swing]){
    const {actors,batches}=series(variants)
    assert.equal(actors.length,batches.length)
    assert.ok(batches.every(b=>b.tickets.length===6&&b.blocks===80))
  }
})
test('reference offsets cancel only the startup constants at reset',()=>{
  const w=intervention(startup.referenceCells).weights
  const v=intervention(startup.bothRamps).weights
  const side=H*F+53*H,bias=L.tau-H+53
  assert.equal(v[side+7],w[side+7])
  assert.ok(Math.abs(v[bias]-.5-w[bias])<1e-6)
  assert.ok(Math.abs(v[bias]-v[side+79]-w[bias])<1e-6)
  for(let i=0;i<150;i++){
    const k=L.rowStart+i*L.rowWidth
    assert.ok(Math.abs(v[k+H]-v[k+73]-w[k+H])<1e-6)
    assert.equal(v[k+37],w[k+37])
    assert.equal(v[k+40],w[k+40])
  }
})
test('steady wind and transfer cue boundaries',()=>{
  const wind={wind:{block:20,force:[2,-5]}}
  assert.deepEqual(schedule(wind,19,24).push,[0,0])
  assert.deepEqual(schedule(wind,20,24).push,[.2,-.5])
  const t={request:{side:'left',amount:1,ramp:true}}
  assert.deepEqual([19,20,21,22,23,56,57,58,59,60].map(i=>schedule(t,i,24).goals.left??0),
    [0,.25,.5,.75,1,1,.75,.5,.25,0])
})
