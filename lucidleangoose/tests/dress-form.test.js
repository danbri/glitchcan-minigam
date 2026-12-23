import test from 'node:test'
import assert from 'node:assert/strict'
import { COUNT, formShadowWGSL, formWGSL, poseForm } from '../src/engine/ana/dress-form.js'

const rest = () => { const M = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * i); return M }

test('the form has finite numbers and its box holds it', () => {
  const v = poseForm(rest()); assert.equal(v.length, 4 * COUNT); assert.ok(v.every(Number.isFinite))
  assert.ok(v[1] > -0.03 && v[1] < 0 && v[5] > 1.4 && v[5] < 1.6); assert.ok(Math.abs(v[2] + v[6]) < 1e-5) // from the soles to the root of the neck, the same on both sides
})
test('the form goes with the bones', () => {
  const M = rest(); for (let i = 0; i < 110; i++) M[12 * i + 3] = 2
  const a = poseForm(rest()), b = poseForm(M); assert.ok(Math.abs(b[0] - a[0] - 2) < 1e-5 && Math.abs(b[4] - a[4] - 2) < 1e-5 && Math.abs(b[5] - a[5]) < 1e-5)
})
test('the shaders have no hole, and a garment that is there hides the form', () => {
  for (const t of [formWGSL(''), formShadowWGSL('')]) assert.doesNotMatch(t, /undefined|NaN|\[object/)
  assert.match(formWGSL(''), /worn&&[^;]*\{discard;\}/)
})
