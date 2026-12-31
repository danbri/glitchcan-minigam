import test from 'node:test'
import assert from 'node:assert/strict'
import {run,policy} from '../scripts/ana-walk.mjs'

test('Anatomical walking advances both feet on alternating unloaded swings',()=>{
  const r=run(policy,{seconds:45,stop:30})
  assert.ok(r.up && r.steps>=30 && r.travel>2,JSON.stringify(r))
  assert.ok(r.side<0.18 && r.slip<r.travel*0.2,JSON.stringify(r))
})
test('The same body stops walking and balances under independent pushes',()=>{
  assert.ok(run(policy,{stop:4}).up)
  for(const push of [[0,0],[8,0],[-8,0],[0,8],[0,-8]]){
    const r=run(policy,{walk:false,push,seconds:6})
    assert.ok(r.up && Math.abs(r.travel)<0.05 && r.side<0.05,JSON.stringify(r))
  }
})
test('The walker cannot stay up with its muscles switched off',()=>{
  assert.equal(run(policy,{limp:true,seconds:4}).up,false)
})
