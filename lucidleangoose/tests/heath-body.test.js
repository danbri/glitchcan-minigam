import test from 'node:test'
import {frontalStride,forefootStride,spreadBody} from '../src/engine/characters/avbd-frontal.js'
import {halfStance} from '../src/engine/characters/reflex-lateral.js'
import {stanceSites} from '../scripts/heath-ensemble.mjs'
import {capacity,plaza} from '../src/engine/characters/heath-plaza.js'
import assert from 'node:assert/strict'
import {fitLinks,stanceProfile,initialBody,parts,bodyStride,makeBodyAVBD} from '../src/engine/characters/avbd-body.js'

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

test('the compliant forefoot adds only two contact pairs and needs the walking driver',async()=>{
  assert.equal(forefootStride,frontalStride+4*16)
  await assert.rejects(makeBodyAVBD(null,74,1,{spatial:true,walking:true,tendons:true}),/require a flexible forefoot/)
  await assert.rejects(makeBodyAVBD(null,74,1,{heelResponse:true}),/requires smooth transfer/)
  await assert.rejects(makeBodyAVBD(null,74,1,{smoothTransfer:true}),/requires the long stride controller/)
  await assert.rejects(makeBodyAVBD(null,74,1,{spatial:true,walking:true,forefoot:true,longStride:true}),/requires loading response/)
  await assert.rejects(makeBodyAVBD(null,74,1,{spatial:true,walking:true,loading:true}),/requires a flexible forefoot/)
  await assert.rejects(makeBodyAVBD(null,74,1,{spatial:true,forefoot:true}),/requires walking/)
})

test('spatial stance spreads each socket without moving the neighbouring body or shifting net mass',()=>{
  const rest=new Float32Array(2*frontalStride)
  rest.set(initialBody(),frontalStride)
  spreadBody(rest,frontalStride)
  assert.ok(rest.slice(0,frontalStride).every(x=>x===0))
  assert.equal(frontalStride,16*(parts.length+8))
  let z=0
  for(const [i,link] of parts.entries()){
    const centre=rest[frontalStride+i*16+3]
    z+=link[1]*centre
    if(i>0){
      const span=i>=7?.184:halfStance
      assert.ok(Math.abs(centre-(i%2?span:-span))<1e-7)
    }
  }
  assert.ok(Math.abs(z)<1e-9)
})

test('upper-body dimensions change the pins and inertia without moving the soles',()=>{
  const profile=stanceProfile({kg:74,shape:[-49,.957]})
  const shape=fitLinks(profile)
  const base=initialBody(),next=initialBody(shape)
  assert.equal(profile.massKg,74)
  assert.deepEqual(next.slice(16,112),base.slice(16,112))
  assert.ok(Math.abs(shape[7][6]-.417)<1e-9)
  assert.ok(Math.abs(shape[9][6]+.291*.957)<1e-9)
  assert.ok(shape[7][2]<parts[7][2])
  assert.throws(()=>fitLinks({reach:NaN}),RangeError)
  assert.throws(()=>fitLinks({rise:.5}),RangeError)
})

test('invalid stance inputs cannot allocate WebGPU buffers',async()=>{
  await assert.rejects(makeBodyAVBD(null,74,1,{walking:true}),/requires spatial/)
  for(const [mass,count] of [[0,1],[NaN,1],[77,0],[77,1.5],[77,1025]]){
    await assert.rejects(makeBodyAVBD(null,mass,count),RangeError)
  }
  for(const sweeps of [null,0,12,16.5,65,'auto',[16],[16,NaN],[,16]]){
    await assert.rejects(makeBodyAVBD(null,74,2,{spatial:true,sweeps}),/sweep budget/)
  }
  await assert.rejects(makeBodyAVBD(null,74,2,{sweeps:'adaptive'}),/sweep budget/)
})

test('both standing streets place the cast in separate, normalized frames',()=>{
  for(const titan of [false,true]){
    const data=stanceSites(titan)
    assert.equal(data[3],+titan)
    assert.equal(data.length,plaza.size*4)
    for(let i=0;i<capacity;i++){
      const k=4*(plaza.people+i)
      assert.ok(Math.abs(Math.hypot(data[k+2],data[k+3])-1)<1e-6)
      assert.equal(data[4*(plaza.activity+i)],-1)
      for(let j=0;j<i;j++){
        const p=4*(plaza.people+j)
        assert.ok(Math.hypot(data[k]-data[p],data[k+1]-data[p+1])>=1)
      }
    }
  }
})
