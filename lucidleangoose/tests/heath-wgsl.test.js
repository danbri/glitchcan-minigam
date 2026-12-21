import assert from 'node:assert/strict'
import test from 'node:test'
import {stepCode} from '../src/engine/characters/avbd-step.js'
import {frontal,reportRoll} from '../src/engine/characters/avbd-frontal.js'

// Chromium accepts some writes to multi-component swizzles. Other
// WebGPU implementations treat the left hand side as a vector value.
test('spatial AVBD publishes balance without assigning to a swizzle',()=>{
  assert.doesNotMatch(reportRoll,/\.(?:[xyzw]{2,4}|[rgba]{2,4})\s*[+*/-]?=(?!=)/)
  assert.match(reportRoll,/s\.sense\s*=\s*vec4f\(s\.sense\.xy,\s*cog\.x,/)
})

test('the short walk keeps its constant balance law when the longer reach is available',()=>{
  const short=stepCode(true,true),long=stepCode(true,true,true)
  const smooth=stepCode(true,true,true,true)
  const heel=stepCode(true,true,true,true,true)
  assert.ok(!smooth.includes('heelMoment'))
  assert.doesNotMatch(heel,/\.(?:[xyzw]{2,4}|[rgba]{2,4})\s*[+*/-]?=(?!=)/)
  // lambda is warm-started in parallel with stepDrive. Sample on lane
  // zero before that barrier so the two corners refer to the same tick.
  assert.ok(heel.includes('heelMoment[j]=max(0.,t0+t1)'))
  assert.ok(heel.indexOf('heelMoment[j]=')<heel.indexOf('let intent=stepping'))
  assert.ok(!long.includes('lateralTarget'))
  assert.ok(smooth.includes('lateralTarget=mix(WIDTH,.039,release)'))
  assert.doesNotMatch(smooth,/\.(?:[xyzw]{2,4}|[rgba]{2,4})\s*[+*/-]?=(?!=)/)
  assert.ok(short.includes('dt*mix(1.25,.315,smoothstep('))
  assert.ok(!short.includes('let arriving='))
  assert.ok(long.includes('let arriving='))
  assert.doesNotMatch(long,/\.(?:[xyzw]{2,4}|[rgba]{2,4})\s*[+*/-]?=(?!=)/)
})

test('ankle targets and initial lengths are frozen before the first spatial sweep',()=>{
  const heel=frontal(true,true,true,true,true,true,true)
  const tendon=frontal(true,true,true,true,true,true,true,true)
  assert.ok(!heel.includes('ankleLengths'))
  const goal=tendon.indexOf('goal[i]=stepDrive(i,mass)')
  const snapshot=tendon.indexOf('ankleLengths[i-5u]=vec4f(lengthsAt(goal[i]),lengthsAt(theta))')
  const barrier=tendon.indexOf('workgroupBarrier()',goal)
  const solve=tendon.indexOf('solve(i,',goal)
  assert.ok(goal>0&&goal<snapshot&&snapshot<barrier&&barrier<solve)
})
