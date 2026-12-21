import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compileNote,firstNote,writer,stageSites} from '../scripts/heath-director.mjs'
import {ana,mira2} from '../scripts/heath-presets.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'

test('One note covers the cast and a named exception inherits the cue',()=>{
  const names=['Ana','Mira2']
  assert.deepEqual([...compileNote({...firstNote,parts:[{person:'Ana',action:'hold'}]},names)],[0,1,1,1,2,1,1,1])
  for(const note of [{action:'teleport'},{targetX:6},{parts:[{person:'Mira'}]},
    {parts:[{person:'Ana'},{person:'Ana'}]},{focus:'unseen'},{expression:Infinity}]){
    assert.throws(()=>compileNote(note,names),RangeError)
  }
})
test('A single scene writer cannot overwrite a newer human revision',async()=>{
  const applied=[]
  const director=writer([ana,mira2],a=>applied.push([...a]),()=>{})
  let finish
  director.setWriter(async({observations,revision})=>{
    assert.equal(observations.length,2)
    assert.equal(revision,1)
    return new Promise(resolve=>{finish=resolve})
  })
  director.revise(firstNote)
  const pending=director.consult({observations:[{},{}]})
  director.revise({action:'hold'})
  finish({action:'walk'})
  await pending
  assert.equal(applied.length,2)
  assert.equal(applied[1][0],0)
  director.setWriter(()=>({action:'walk'}))
  await director.consult({})
  assert.equal(applied[2][4],1)
})
test('Stage directions preserve the lane anchors and separate their centre lines',()=>{
  const a=stageSites(new Float32Array(4*plaza.size))
  for(let i=0;i<16;i++){
    const [x,z,dx,dz]=a.slice(4*(plaza.people+i),4*(plaza.people+i+1))
    assert.ok(Math.abs(Math.hypot(dx,dz)-1)<1e-6)
    if(i<8){
      const [rear,rz,rx,ry]=a.slice(4*(plaza.people+i+8))
      assert.deepEqual([rz,rx,ry],[z,dx,dz])
      assert.ok((x-rear)*dx>2)
    }
  }
})
