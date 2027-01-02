// Reject a known incompatible interface before allocating a practice
// browser. This check cannot certify an arbitrary replacement shader.
import assert from 'node:assert/strict'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { directMotorWGSL } from '../src/engine/ana/motor-gpu.js'

export function checkDirectPolicy(controller=directMotorWGSL,mechanics=mechanicsWGSL){
  const shader=controller.replace(/\/\/[^\n]*/g,'')
  assert.doesNotMatch(shader,/\b(?:ask|jointEffector|transferAxis|reflexInput|servo|recruit|digits|movement|shoulderSupport|recovery|tape)\b/)
  assert.deepEqual([...shader.matchAll(/var<storage,read_write> (\w+)/g)].map(m=>m[1]),['history','result'])
  assert.deepEqual([...shader.matchAll(/result\[(.*?)\]\s*=\s*([^;]+);/g)].map(m=>m.slice(1)),
    [['dst+i','u'],['dst+150u','0.'],['dst+151u','0.'],['dst+152u','0.'],['dst+153u','x(77)']])
  assert.match(shader,/let dst=row\*154u;/)
  assert.match(shader,/let k=76320u\+i\*127u;/)
  assert.match(shader,/u=motorNode\(i\)/)
  // All reads, including the actuator time constant, use this body's network.
  assert.match(shader,/net=\(row\*95370u\)%arrayLength\(&neural\);/)
  assert.doesNotMatch(shader,/\bneural\[(?!net\+)/)
  assert.match(shader,/1\.-exp\(-neuralStep\(\)\/neural\[net\+p\+1\]\)/)
  assert.match(shader,/state\[adjust\+i\]=u;/)
  assert.match(shader,/fn neuralStep\(\)->f32\{return dt\*sqrt\(roomSense\(2\)\);\}/)
  assert.deepEqual(mechanics.match(/\bdrives\[.*?\]/g),['drives[(muscleCount+4)*id+i]'])
  assert.match(mechanics,/let act=old\+activationDelta\(u-old,u>old,m\(3\)\);/)
}

if (import.meta.main) checkDirectPolicy()
