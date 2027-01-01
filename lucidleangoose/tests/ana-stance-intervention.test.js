import test from 'node:test'
import assert from 'node:assert/strict'
import {batches,capacity,masks,onset,policy,labSources} from '../scripts/ana-stance-intervention.mjs'
import {replay} from '../scripts/ana-stance-analysis.mjs'
import {interval} from '../scripts/ana-stability.mjs'
import {alignment} from '../scripts/ana-stance-stack.mjs'
import {cells,features,muscleLayout as L,sensors,sensorTau,silentMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {replayMuscles} from '../scripts/ana-muscle-replay.mjs'

test('Stand 3 masks correspond to the verified source and the intended lanes',()=>{
  const {weights:w}=policy()
  for(const [cell,name] of [[67,'vx'],[13,'forward'],[41,'vz'],[53,'side'],[45,'Head gravity X'],
    [85,'J20 Rate'],[38,'J26 Rate'],[51,'roll']]){
    assert.deepEqual(sensors.filter((_,i)=>w[cell*features+i]!==0),[name])
  }
  assert.equal(masks.inertia.x.length,85)
  assert.equal(masks.gravity.x.length,6)
  assert.deepEqual(masks.load.x.map(i=>sensors[i]),['rightLoad','leftLoad','swing'])
  for(const batch of batches)assert.equal(batch.length,capacity)
  assert.equal(batches[0][0].direction,'quiet')
  assert.ok(batches[0].every(l=>l.mask==='live'))
  const {files}=labSources()
  const shader=files.get('/src/engine/ana/ctrnn-gpu.js').toString()
  assert.match(shader,/state\[obs0\+k\]=v;[^]*updateHidden\(lane\);[^]*state\[hidden\+k\]=v;[^]*u=motorNode\(i\)/)
})

function example(){
  const actor=silentMuscles()
  actor.weights[67*features+2]=1
  actor.weights[L.rowStart+67]=1
  const row={body:'test',mode:0,hand:0,recover:0,seconds:1/240,scale:0,live:true,
    local:new Float32Array(4*L.motors),goals:new Float32Array(25)}
  const path=Array.from({length:onset*interval+4},(_,tick)=>{
    const x=new Float32Array(features)
    x[2]=tick>=onset*interval ? .8 : .1
    return {...row,tick,x}
  })
  const held=path.map(s=>({...s,x:path[0].x}))
  for(const p of [path,held])replayMuscles(actor,p).forEach(({h,u},i)=>{
    Object.assign(p[i],{h,command:u,mean:u,raw:u})
  })
  return {actor,path,held}
}

test('quiet substitution preserves tonic drive, isolates the connected path and detects false clamps',()=>{
  const {actor,path,held}=example()
  replay(actor,path,held,masks.live)
  replay(actor,held,held,masks.speed)
  const effect=replay(actor,path,held,masks.speed,false)
  assert.equal(effect.peakPath,0)
  assert.ok(effect.peakDelta<0)
  assert.equal(effect.peakDelta,replay(actor,path,held,{x:[2]},false).peakDelta)
  assert.ok(replay(actor,path,held,masks.head,false).offlineRMS<1e-8)
  assert.throws(()=>replay(actor,path,held,masks.speed))
  assert.throws(()=>replay(actor,path,held,{x:[2]}))
  path.at(-1).command[1]=.1
  assert.throws(()=>replay(actor,path,held,masks.live),/replay error/)
})


test('straight reference skeleton has the expected projected mass centres and rejects clipped tilt',()=>{
  const x=new Float64Array(features),prev={x:x.slice()},seconds=1/240
  const frame={x,seconds,physics:{up:1}}
  const alpha=-Math.expm1(-seconds/sensorTau)
  x[sensors.indexOf('Pelvis gravity Y')]=-alpha
  const {thorax,head}=alignment(frame,prev)
  assert.ok(Math.hypot(thorax[0]-9.09243,thorax[1])<.001)
  assert.ok(Math.hypot(head[0]-17,head[1]+9.53596)<.001)
  x[sensors.indexOf('Pelvis gravity X')]=alpha
  assert.throws(()=>alignment(frame,prev),/Clipped/)
})
