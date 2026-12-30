import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { tissueSetup } from '../src/engine/characters/tissue.js'

const file=await readHeadSdf(readFileSync(new URL('../public/characters/ana-tissue.bin',import.meta.url)))
const {a,volume}=file
const {tables}=tissueSetup(file,COUNT)

test('The SDF support lengths cover free tissue on both arms without pinning it',()=>{
  const counts=[0,0]
  const lengths=[[],[]]
  const nodalVolume=new Float64Array(tables.N)
  tables.tet.forEach((i,j)=>nodalVolume[i]+=tables.vol[j>>2]/4)
  for(let i=0;i<tables.N;i++){
    const length=tables.support[i]
    const side=+(a.node[3*i+2]<0)
    let share=0
    for(let j=4*i;j<4*i+4;j++){
      const name=volume.bones[a.bone[j]]
      if(/^(humerus|ulna|radius)(\/1)?$/.test(name)){
        if(a.share[j]>.01)assert.equal(+name.endsWith('/1'),side)
        share+=a.share[j]
      }
    }
    assert.ok(Number.isFinite(length) && length>=0)
    assert.equal(length>0,!tables.hold[i] && share>.5)
    if(length>0){
      assert.ok(length+1e-7>=Math.cbrt(.75*nodalVolume[i]/Math.PI))
      assert.ok(tables.far[i]>0)
      counts[side]++
      lengths[side].push(length)
    }
  }
  for(const side of [0,1]){
    assert.ok(counts[side]>200)
    const median=lengths[side].sort((a,b)=>a-b)[counts[side]>>1]
    assert.ok(median>.015 && median<.025)
  }
})

test('Resolving passive support preserves rest masses, attachment locations and the inertial wave field',()=>{
  const {support,...rest}=a
  const ref=tissueSetup({...file,a:rest},COUNT)
  for(const k of ['node','tet','mass','vol','far','depth','limb','hold','bone','share','way','stuff']){
    assert.deepEqual(tables[k],ref.tables[k],k)
  }
  assert.ok(support.some((d,i)=>d>0 && d<.8*tables.depth[i]))
  assert.throws(()=>tissueSetup({...file,a:{...a,support:support.slice(1)}},COUNT),/support cache/)
})
