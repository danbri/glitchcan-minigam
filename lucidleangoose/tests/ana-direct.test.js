import test from 'node:test'
import assert from 'node:assert/strict'
import { cells, features, defaultWeights, checkedWeights, checkedMuscles, silentMuscles,
  muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'
import { motions, directMotorWGSL, motorWGSL } from '../src/engine/ana/motor-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { muscleCount } from '../src/engine/ana/anatomy-gpu.js'
import { checkPolicy } from '../scripts/ana-check-policy.mjs'

test('direct checkpoint rows agree with Lean addresses and cannot load legacy coefficients',()=>{
  assert.equal(L.motors,muscleCount)
  assert.equal(L.intents,motions.length)
  assert.equal(L.cues,motions.length+4+1)
  assert.equal(L.cueStart,cells*(features+cells+2))
  assert.equal(L.rowStart,L.cueStart+cells*L.cues)
  assert.deepEqual([L.rowStart,L.rowWidth,L.motors,L.parameters],[450,13,150,2400])
  assert.equal(L.brainWords,features+cells+muscleCount+8)
  assert.throws(()=>checkedMuscles(defaultWeights()))
  assert.throws(()=>checkedWeights(silentMuscles()))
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

function audit(controller,mechanics){
  const shader=controller.replace(/\/\/[^\n]*/g,'')
  assert.doesNotMatch(shader,/\b(?:ask|jointEffector|transferAxis|reflexInput|servo|recruit|digits|movement|shoulderSupport|recovery|tape)\b/)
  assert.deepEqual([...shader.matchAll(/var<storage,read_write> (\w+)/g)].map(m=>m[1]),['history','result'])
  assert.deepEqual([...shader.matchAll(/result\[(.*?)\]\s*=\s*([^;]+);/g)].map(m=>m.slice(1)),
    [['dst+i','u'],['dst+150u','0.'],['dst+151u','0.'],['dst+152u','0.'],['dst+153u','x(77)']])
  assert.match(shader,/let dst=row\*154u;/)
  assert.match(shader,/let k=450u\+i\*13u;/)
  assert.match(shader,/u=motorNode\(i\)/)
  assert.match(shader,/1\.-exp\(-neuralStep\(\)\/neural\[p\+1\]\)/)
  assert.match(shader,/state\[adjust\+i\]=u;/)
  assert.match(shader,/fn neuralStep\(\)->f32\{return dt\*sqrt\(roomSense\(2\)\);\}/)
  assert.deepEqual(mechanics.match(/\bdrives\[.*?\]/g),['drives[(muscleCount+4)*id+i]'])
  assert.match(mechanics,/let act=old\+activationDelta\(u-old,u>old,m\(3\)\);/)
}

test('direct shader has one indexed command per muscle and no scripted joint stage',()=>{
  audit(directMotorWGSL,mechanicsWGSL)
  assert.throws(()=>audit(motorWGSL,mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL+'ask[0]=1.;',mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL.replace('dst+i','dst+i+1'),mechanicsWGSL))
  assert.throws(()=>audit(directMotorWGSL,mechanicsWGSL+'torque+=drives[0];'))
  assert.throws(()=>checkPolicy(),/Training stopped/)
  assert.throws(()=>checkPolicy(directMotorWGSL),/Audit the new interface/)
})
