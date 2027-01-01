import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sources} from '../scripts/ana-hardware-host.mjs'
import {bodies as reference} from '../scripts/ana-cohort.mjs'
import {bodies,passiveModel} from '../scripts/ana-passive.mjs'
import {variants} from '../scripts/ana-passive-study.mjs'

test('passive variants retain mass, timing, joint stops, neutral angles and muscle parameters',()=>{
  const module=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))
  const create=bodies(module)
  const rows=variants()
  const original=reference(module)(rows[0].condition).condition.physical
  const changed=[0,12,6,24,12,54]
  for(const [index,ticket] of rows.entries()){
    const {physical}=create(ticket.condition).condition
    const {spring,damping,region}=ticket.condition.passive
    const expected=original.slice()
    for(let j=0;j<=31;j++){
      const group=j<=2||j>=29?'axial':j>=17?'legs':'arm'
      if(group==='arm'||(region!=='both'&&region!==group))continue
      expected[7920+6*j]*=damping
      expected[7920+6*j+3]*=spring
      expected[8412+j]*=spring
    }
    assert.deepEqual(physical,expected)
    assert.equal(physical.filter((v,i)=>v!==original[i]).length,changed[index])
  }
  const params=rows[0].condition.passive
  for(const bad of [{spring:NaN},{damping:-1},{region:'arm'}])
    assert.throws(()=>passiveModel(original,{...params,...bad}))
})

test('passive trials use a separate recorder identity with the same solver and CTRNN',()=>{
  const ordinary=sources(),study=sources(true)
  assert.notEqual(ordinary.version,study.version)
  assert.ok(!ordinary.files.has('/ana-passive.mjs'))
  assert.match(study.recorder,/import\('\.\/ana-passive\.mjs'\)/)
  for(const [url,bytes] of ordinary.files)assert.deepEqual(study.files.get(url),bytes)
})
