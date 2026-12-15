// The city's Morse key (src/engine/morse.js, a port of drift-city/src/morse.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMorse, morsePlan } from '../src/engine/morse.js'

test("Drift's Morse: marks, gaps and a story's message", () => {
  // A: dot, gap, dash, then the three-unit letter gap
  assert.deepEqual(morsePlan('A').slice(0, 2), [[1, 1], [0, 1]])
  const k = createMorse()
  const keyed = Array.from({ length: 22 }, (_, i) => k.key(i * 0.14 + 0.01)).join('')
  assert.equal(keyed, '1011100011101010000000', 'AD, then the word gap')
  assert.equal(k.state.text, 'AD ASTRA PER ASPERA')
  k.set('sos')
  k.key(0.01)
  assert.equal(k.state.text, 'SOS')
  k.set('')
  k.key(0.01)
  assert.equal(k.state.text, 'AD ASTRA PER ASPERA', 'an empty message brings Drift\'s back')
})
