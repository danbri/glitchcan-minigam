import assert from 'node:assert/strict'
import test from 'node:test'
import {reportRoll} from '../src/engine/characters/avbd-frontal.js'

// Chromium accepts some writes to multi-component swizzles. Other
// WebGPU implementations treat the left hand side as a vector value.
test('spatial AVBD publishes balance without assigning to a swizzle',()=>{
  assert.doesNotMatch(reportRoll,/\.(?:[xyzw]{2,4}|[rgba]{2,4})\s*[+*/-]?=(?!=)/)
  assert.match(reportRoll,/s\.sense\s*=\s*vec4f\(s\.sense\.xy,\s*cog\.x,/)
})
