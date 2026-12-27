import test from 'node:test'
import assert from 'node:assert/strict'
import { withSteps } from '../src/engine/characters/skin-shell.js'
import { faceWGSL } from '../src/engine/ana/skin.js'

// The head field shades after a branch, where WGSL does not allow differences between pixels: each one needs a step from the ray in withSteps().
test('the skin shaders of the face have no difference between pixels left after withSteps', () => {
  const text = withSteps(faceWGSL('', { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1], part: [-0.04, 0.02, 0.01] }))
  for (const name of ['faceFragment', 'smoothFragment']) {
    const from = text.indexOf('fn ' + name + '('), end = text.indexOf('\n}', from), next = text.indexOf('\n@fragment', from), body = text.slice(from, Math.min(...[end, next].filter((x) => x > 0)))
    assert.ok(from > 0 && body.length > 2000, name)
    assert.deepEqual(body.match(/\b(fwidth|dpdx|dpdy|textureSample|textureSampleBias)\([^)]*\)/g) ?? [], [], name)
  }
  assert.doesNotMatch(text.slice(text.indexOf('fn parting('), text.indexOf('\n', text.indexOf('fn parting('))), /fwidth|dpd/)
})
