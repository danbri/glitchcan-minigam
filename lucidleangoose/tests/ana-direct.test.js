import test from 'node:test'
import assert from 'node:assert/strict'
import { cells, features, defaultWeights, checkedMuscles, silentMuscles, goalInputs, goals,
  muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'
import { motions, directMotorWGSL } from '../src/engine/ana/motor-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { muscleCount } from '../src/engine/ana/anatomy-gpu.js'
import { checkDirectPolicy as audit } from '../scripts/ana-check-policy.mjs'

test('internal muscle effort enters the joint rows and propagates through the articulated solve',()=>{
  const check=source=>{
    const code=source.replace(/\/\/[^\n]*/g,'').replace(/\s/g,'')
    for(const step of [
      'fneffort(j:u32,t:f32){work[id].rhs[j+6]+=t;}',
      'effort(j,next*r);',
      'work[id].matrix[nd*j+k]=pairing(axisOf(k),f);',
      'work[id].rhs[j]-=x*work[id].rhs[i];',
      // Contact impulse to joint speeds: all four entries of each packed group.
      'velocity[u32(a.w)]+=dot(a.xyz,f);velocity[u32(b.w)]+=dot(b.xyz,f);velocity[u32(c.w)]+=dot(c.xyz,f);velocity[u32(d.w)]+=dot(d.xyz,f);',
      // Joint stop impulse to joint speeds.
      'velocity[u32(a.y)]+=a.x*(next-old);velocity[u32(b.y)]+=b.x*(next-old);velocity[u32(c.y)]+=c.x*(next-old);velocity[u32(d.y)]+=d.x*(next-old);',
      'save(velIndex(i),v);',
    ])assert.ok(code.includes(step),step)
  }
  check(mechanicsWGSL)
  assert.throws(()=>check(mechanicsWGSL.replace('rhs[j+6]+=t','rhs[j]+=t')),assert.AssertionError)
  assert.throws(()=>check(mechanicsWGSL.replace('rhs[j]-=x','rhs[j]-=0.')),assert.AssertionError)
  assert.throws(()=>check(mechanicsWGSL.replace('velocity[u32(a.w)]+=dot(a.xyz,f)','velocity[u32(a.w)]+=0.')),assert.AssertionError)
})

test('independent intentions can be mixed, released and never name actuators',()=>{
  assert.equal(new Set(goals).size,25)
  const request={walk:.8,slow:.3,left:.15,careful:1}
  const mixed=goalInputs(request)
  assert.deepEqual([...mixed],goals.map(k=>Math.fround(request[k]??0)))
  assert.ok(goalInputs().every(v=>v===0))
  for(const bad of [{torque:.5},{left:-1},{walk:Infinity},{fast:1.1},{run:'1'},{stand:NaN},null,[]])
    assert.throws(()=>goalInputs(bad))
})

test('direct checkpoint rows agree with Lean addresses and cannot load legacy coefficients',()=>{
  assert.equal(L.motors,muscleCount)
  assert.equal(L.intents,motions.length)
  assert.equal(L.cues,motions.length+4+1)
  assert.equal(L.cueStart,cells*(features+cells+2))
  assert.equal(L.rowStart,L.cueStart+cells*L.cues)
  assert.deepEqual([L.rowStart,L.rowWidth,L.motors,L.parameters],[76320,127,150,95370])
  assert.equal(L.brainWords,features+cells+muscleCount+8)
  assert.doesNotThrow(()=>checkedMuscles(defaultWeights()))
  assert.throws(()=>checkedMuscles({...defaultWeights(),kind:'ana-ctrnn-v3'}))
  const p=silentMuscles()
  assert.deepEqual(checkedMuscles(JSON.parse(JSON.stringify({...p,weights:[...p.weights]}))),p.weights)
  assert.throws(()=>checkedMuscles({...p,kind:'future'}))
  assert.throws(()=>checkedMuscles({...p,weights:p.weights.slice(1)}))
  for(const [i,x] of [[0,NaN],[L.tau,0],[L.rowStart,-10],[L.parameters-L.rowWidth+cells+1,0]]){
    const invalid=silentMuscles()
    invalid.weights[i]=x
    assert.throws(()=>checkedMuscles(invalid))
  }
})

test('direct shader has one indexed command per muscle and no scripted joint stage',()=>{
  audit(directMotorWGSL,mechanicsWGSL)
  for(const token of ['jointEffector','transferAxis','reflexInput','servo','recruit'])
    assert.throws(()=>audit(directMotorWGSL+token+'[0]=1.;',mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL+'ask[0]=1.;',mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL.replace('dst+i','dst+i+1'),mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL,mechanicsWGSL+'torque+=drives[0];'))
})
