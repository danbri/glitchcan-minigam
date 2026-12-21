import {test} from 'node:test'
import assert from 'node:assert/strict'
import {yard,yardWGSL} from '../src/engine/characters/avbd-yard.js'
import {yardDrawing} from '../scripts/heath-yard.mjs'
import {ana,mira2,streetCast} from '../scripts/heath-presets.mjs'
import {habit,fitStaff} from '../scripts/heath-habits.mjs'
import {salience,encounters,suggestion,prepareAudience} from '../scripts/heath-attention.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'

test('Earth and Titan can run identical layouts with different external forces',()=>{
  for(const seed of [0,1,41,902,65535]){
    const a=yard(seed),b=yard(seed,'titan')
    assert.deepEqual(a,yard(seed))
    assert.deepEqual(a.tops,b.tops)
    assert.ok(a.g>b.g&&a.rho<b.rho&&a.kit<b.kit)
    assert.ok(a.rise>=.012&&a.rise<=.069&&a.rough>0)
    for(const key of ['yaw','top'])assert.equal(new Set(a.tops.map(t=>t[key])).size,5)
    for(const seated of [false,true])assert.ok(yardDrawing(a,seated).startsWith(yardWGSL(b,seated)))
  }
  assert.notDeepEqual(yard(41).tops,yard(902).tops)
  for(const seed of [-1,.1,65536,NaN,'1'])assert.throws(()=>yard(seed),RangeError)
  assert.throws(()=>yard(4,'constructor'),RangeError)
})

test('Varied effort belongs to the person independently of their build',()=>{
  const cast=streetCast.map(p=>p.id==='nell'?mira2:p.id==='robin'?ana:fitStaff(p))
  const plans=cast.map(habit)
  assert.equal(new Set(plans.map(h=>h.profile[0])).size,16)
  assert.ok(new Set(plans.map(h=>h.command.ankleLimits[0])).size>5)
  for(const [i,p] of cast.entries()){
    assert.deepEqual(plans[i],habit({...p,kg:125,form:'F'}))
    assert.ok(Number.isFinite(plans[i].command.armSwing))
  }
})

test('Familiarity and danger change attention priors. The host can only propose visible targets.',()=>{
  const {gull,dragon,drone}=encounters
  assert.ok(salience('wharf',gull)<salience('titan',gull))
  assert.ok(salience('titan',drone)<salience('wharf',drone))
  for(const k of ['span','sudden','threat','mythical']){
    assert.ok(salience('wharf',gull)<salience('wharf',{...gull,[k]:dragon[k]}))
  }
  const start=prepareAudience(new Float32Array(4*plaza.size),'wharf','gull',true)
  for(let i=0;i<16;i++)assert.equal(start[4*(plaza.report+i)],-1)
  const input={prefer:'Mira2',seconds:15}
  assert.equal(suggestion(input,['Ana']),null)
  assert.equal(suggestion({...input,seconds:Infinity},['Mira2']),null)
  assert.deepEqual(suggestion(input,['Mira2']),{prefer:'Mira2',seconds:2})
})

test('A delayed attention reply cannot change a new scene or invent a visible person',async t=>{
  const {audience}=await import('../scripts/heath-attention.mjs')
  const prev={...Object.fromEntries(['window','document','GPUBufferUsage','GPUMapMode','Option'].map(k=>[k,globalThis[k]]))}
  t.after(()=>{for(const [k,v] of Object.entries(prev))if(v===undefined)delete globalThis[k];else globalThis[k]=v})
  const list={add(){},value:'0'}
  Object.assign(globalThis,{window:{},GPUBufferUsage:{},GPUMapMode:{},Option:class {},document:{getElementById:()=>list}})
  const data=prepareAudience(new Float32Array(plaza.size*4),'wharf','gull',true)
  data[4*plaza.agendas+2]=2
  data[4*plaza.time+1]=3
  const changes=[]
  const device={
    createBuffer:()=>({mapAsync:async()=>{},getMappedRange:()=>data.buffer}),
    createComputePipelineAsync:async()=>({getBindGroupLayout(){}}),createBindGroup(){},
    queue:{writeBuffer:(b,off,a)=>{if(a.length===2)changes.push([off,...a])}}
  }
  const cast=[mira2,ana]
  const pass=await audience(device,{size:data.byteLength},{},cast,async()=>{},()=>({place:'wharf',kind:'gull'}),assert.fail)
  const run=async()=>{
    const callback=pass.sample({copyBufferToBuffer(){}},0,true,true)
    await callback()
    await new Promise(resolve=>setImmediate(resolve))
  }
  const api=window.lucidAttention
  const pick={person:'Mira2',prefer:'Ana',seconds:8}
  let late
  api.setPolicy(()=>new Promise(resolve=>{late=resolve}))
  await run()
  pass.reset()
  late([pick])
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(changes,[])
  api.setPolicy(({observations})=>{
    assert.deepEqual(observations[0].visible,['Ana'])
    observations[1].visible.push('Mira2')
    return [pick,{person:'Ana',prefer:'Mira2',seconds:1}]
  })
  await run()
  assert.deepEqual(changes,[[0,1,5]])
  api.setPolicy(null)
})

test('A flyby cannot add a cable ramp or change the position of a real one',()=>{
  const data=new Float32Array(plaza.size*4)
  const strip=data.subarray(4*plaza.strip,4*plaza.strip+4)
  for(const setup of [[0,0,0,0],[1,2,0,1]]){
    strip.set(setup)
    for(const [kind,e] of Object.entries(encounters)){
      prepareAudience(data,'wharf',kind,true)
      assert.deepEqual([...strip],setup)
      assert.equal(data[4*plaza.flight+3],Math.fround(e.span))
    }
  }
})
