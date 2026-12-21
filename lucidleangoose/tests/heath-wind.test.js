import assert from 'node:assert/strict'
import test from 'node:test'
import {streamer,windState,anchor,markers,airAt} from '../src/engine/characters/vbd-wind.js'
import {faces} from '../scripts/heath-wind-draw.mjs'
import {prepareVolume} from '../src/engine/characters/vbd-mesh.js'

test('Every exposed marker triangle is drawn once with the same diagonal as the volume',()=>{
  const mesh=streamer(),data=prepareVolume(mesh)
  const key=ids=>ids.sort((a,b)=>a-b).join('/')
  const count=new Map()
  for(const ids of mesh.tets)for(let i=0;i<4;i++){
    const face=key(ids.filter((_,j)=>i!==j))
    count.set(face,(count.get(face)??0)+1)
  }
  assert.ok([...count.values()].every(n=>n===1||n===2))
  const boundary=new Set([...count].filter(([,n])=>n===1).map(([id])=>id))
  const surface=faces()
  for(let i=0;i<surface.length;i+=9)
    assert.ok(boundary.delete(key([surface[i],surface[i+3],surface[i+6]])))
  assert.equal(boundary.size,0)
  assert.ok(Math.abs(data.volume-.12*.56*.044)<1e-10)
  assert.ok(Math.abs(mesh.dragArea.reduce((a,b)=>a+b)-.12*.56*.19)<1e-10)
})

test('The same airflow replays from its seed and retains history on reversal',()=>{
  const a=windState(),b=windState()
  for(const goal of [0,4,24,-24,0]){
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const state=a(goal,1/120)
      assert.deepEqual(state,b(goal,1/120))
      assert.equal(state.length,markers)
      if(goal===-24&&i===0&&j===0)assert.ok(state[0].wind[0]>0)
    }
  }
  const p=anchor(0)
  const velocity=airAt(p,10,24)
  assert.notDeepEqual(velocity,airAt(anchor(1),10,24))
  assert.ok(Math.hypot(...airAt(p,10.00001,24).map((v,i)=>v-velocity[i]))<.001)
})
