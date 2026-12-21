import test from 'node:test'
import assert from 'node:assert/strict'
import {initialBody,parts,bodyStride,makeBodyAVBD} from '../src/engine/characters/avbd-body.js'

test('the two stance chains start joined, at rest and with unit total mass',()=>{
  const state=initialBody()
  assert.equal(state.length,bodyStride)
  assert.equal(parts.length,11)
  assert.ok(Math.abs(parts.reduce((total,p)=>total+p[1],0)-1)<1e-12)
  for(const [i,[parent,mass,radius,x,y,ax,ay]] of parts.entries()){
    assert.ok(mass>0&&radius>0)
    assert.ok(state.subarray(16*i+2,16*i+16).every(v=>v===0))
    if(!i)continue
    assert.ok(parent<i)
    for(const [axis,near,far] of [[0,x,ax],[1,y,ay]]){
      const origin=state[16*i+axis]-near
      const anchor=state[16*parent+axis]-parts[parent][3+axis]+far
      assert.ok(Math.abs(origin-anchor)<1e-6)
    }
    if(i%2===0)assert.deepEqual(state.slice(16*i,16*i+2),state.slice(16*(i-1),16*(i-1)+2))
  }
})

test('invalid stance inputs cannot allocate WebGPU buffers',async()=>{
  for(const [mass,count] of [[0,1],[NaN,1],[77,0],[77,1.5],[77,1025]]){
    await assert.rejects(makeBodyAVBD(null,mass,count),RangeError)
  }
})
