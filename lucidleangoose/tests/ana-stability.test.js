import test from 'node:test'
import assert from 'node:assert/strict'
test('studio, support trials and practice use the same moving masses',async()=>{
  const {studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const runtime={}
  const trial=studioActor(runtime,'walk')
  assert.equal(trial.runtime,runtime)
  assert.deepEqual(trial,{mode:'walk',runtime,palmInertia:true,hand:0,recover:true,elastic:false})
  const settings={hand:2,recover:false,elastic:true}
  assert.deepEqual(studioActor(runtime,'hands',settings),{...settings,runtime,mode:'hands',palmInertia:true})
})

test('standing effort measures four bilateral trunk paths',async()=>{
  const {corePaths}=await import('../src/engine/ana/motor-gpu.js')
  const {person}=await import('../src/engine/characters/muscle-body/model.js')
  const {articulatedPaths}=await import('../src/engine/characters/muscle-body/paths.js')
  const paths=articulatedPaths(person())
  const core=['Rectus abdominis','Longissimus thoracis','External oblique','Internal oblique']
  assert.deepEqual(corePaths.map(i=>paths[i].name),[...core,...core])
  for(const i of corePaths.slice(0,4))assert.equal(paths[i].side,-paths[i+36].side)
})
