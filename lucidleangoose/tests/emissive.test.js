// The exposure model of the emitters (src/engine/emissive.js; docs/compositor-20261215.md, section 14).
import test from 'node:test'
import assert from 'node:assert/strict'
import { EMITTERS, emitterLevel, emitterTable, exposureOf, whiteLinear, whiteNits } from '../src/engine/emissive.js'

const light = { key: [3, 3, 3], up: [0.6, 0.7, 0.9], down: [0.3, 0.3, 0.3] }
const earth = (deg) => {
  const sunUp = Math.sin((deg * Math.PI) / 180)
  return { body: 'earth', sunUp, white: whiteLinear({ ...light, sunUp, instant: true }), nightWhite: whiteLinear({ ...light, sunUp: -1, instant: true }) }
}

test('every kind has nits and one level rule, and is 1 at night', () => {
  for (const [k, e] of Object.entries(EMITTERS)) {
    assert.ok(e.nits > 0, k)
    assert.ok(!!e.drift !== !!e.glow, k)
    assert.ok(Math.abs(emitterLevel(k, -1) - 1) < 1e-9, k)
  }
})

test('an emitter is faint by day and bright at night; the exposure never falls as the sun sets', () => {
  let last = 0
  for (const deg of [60, 30, 10, 5, 0, -3, -6, -12, -18]) {
    const e = exposureOf(earth(deg))
    assert.ok(e >= last * 0.999, 'exposure at ' + deg + ' degrees')
    last = e
  }
  const day = emitterTable(earth(45)),
    night = emitterTable(earth(-18))
  assert.ok(day.window < 0.01 && night.window > 0.5)
  assert.ok(night.lamp > 1, 'a lamp passes 1 at night, so the glow sees it')
})

test('Titan holds a fixed exposure from its noon white (Drift: a stall lamp beside a lit white)', () => {
  const dayWhite = 0.5
  assert.equal(whiteNits('titan', 1, { white: dayWhite, dayWhite }), 600)
  const t = emitterTable({ body: 'titan', sunUp: 1, white: dayWhite, dayWhite })
  // Drift by day: stall lamp 0.4 + 2 x 0.35 = 1.1 against a sunlit white of about 1.9 x 0.8; here 900 nits x level
  assert.ok(t['stall-lamp'] / dayWhite > 0.3 && t['stall-lamp'] / dayWhite < 1.5)
})
