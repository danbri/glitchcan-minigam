// The gateway between Earth and Earth -1 (src/engine/gateway.js), the glitch that runs for a minute after a
// crossing (earth-mirror.js glitchStrength) and the dip that joins a crossing and a righting (createDip keys).
// docs/multiverse-20261215.md section 0h.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GATE_VAR, ENTRY_ROUTE, gateOpen, gatewayCard, isGatewayUnit, otherBody, plateText } from '../src/engine/gateway.js'
import { GLITCH_TIMES, createDip, glitchStrength } from '../src/engine/earth-mirror.js'
import { blendFinish } from '../src/engine/looks.js'
import { STORY_PLACES } from '../src/engine/story-world.js'

test('the glitch holds for 50 s after a crossing, eases out by 60 s, and is gone with no crossing', () => {
  assert.equal(glitchStrength(null), 0)
  assert.equal(glitchStrength(0), 1)
  assert.equal(glitchStrength(5), 1)
  assert.equal(glitchStrength(GLITCH_TIMES.hold_s), 1)
  const mid = glitchStrength(55)
  assert.ok(mid > 0.4 && mid < 0.6, 'half way through the fade: ' + mid)
  let last = 1
  for (let t = 50; t <= 60; t += 0.5) {
    const k = glitchStrength(t)
    assert.ok(k <= last + 1e-12, 'never rises during the fade')
    last = k
  }
  assert.equal(glitchStrength(60), 0)
  assert.equal(glitchStrength(70), 0)
  assert.equal(glitchStrength(3600), 0)
})

test('reduced motion: a short tint only (gone by 6 s), and blendFinish drops the flicker', () => {
  assert.equal(glitchStrength(1, { reduced: true }), 1)
  assert.ok(glitchStrength(4, { reduced: true }) < 1)
  assert.equal(glitchStrength(6, { reduced: true }), 0)
  const a = { curve: 'aces', exposure: 1, gain: [1, 1, 1], scurve: 0, sat: 1, haze: 0, hazeColor: [0, 0, 0], ao: 0, vignette: 0, glitch: { hue: 0.4, chroma: 2, band: 1 } }
  const b = { ...a, glitch: null }
  const still = blendFinish(a, b, 1, { still: true })
  assert.equal(still.glitch.chroma, 0)
  assert.equal(still.glitch.band, 0)
  assert.equal(still.glitch.hue, 0.4)
  const half = blendFinish(a, b, 0.5)
  assert.equal(half.glitch.hue, 0.2)
  assert.equal(half.glitch.chroma, 1)
  assert.equal(blendFinish(a, b, 0), b)
})

test('the gate is open with no story; while a story runs it opens only when the story sets parkie_gate', () => {
  assert.equal(GATE_VAR, 'parkie_gate')
  assert.equal(gateOpen({ story: false }), true)
  assert.equal(gateOpen({ story: true, vars: new Map() }), false)
  assert.equal(gateOpen({ story: true, vars: new Map([[GATE_VAR, false]]) }), false)
  assert.equal(gateOpen({ story: true, vars: new Map([[GATE_VAR, true]]) }), true)
  assert.equal(gateOpen({ story: true, vars: { parkie_gate: true } }), true)
  assert.equal(gateOpen({ story: true, vars: { parkie_gate: 1 } }), false, 'only true opens it')
})

test('the gateway card: cross on Earth, plate and cross back on an unrighted Earth -1, shut line when gated', () => {
  const unit = { number: 17, bodies: { 'earth-1': {} } }
  assert.equal(isGatewayUnit(unit), true)
  assert.equal(isGatewayUnit({ number: 4 }), false)
  assert.equal(gatewayCard({ unit: { number: 4 } }), null)
  assert.equal(otherBody('earth'), 'earth-1')
  assert.equal(otherBody('earth-1'), 'earth')

  const earth = gatewayCard({ unit, body: 'earth', open: true })
  assert.deepEqual(earth.actions.map((a) => a.id), ['cross'])
  assert.equal(earth.actions[0].label, 'Cross to Earth -1')
  assert.equal(earth.actions[0].to, 'earth-1')

  const mirror = gatewayCard({ unit, body: 'earth-1', earth1: {}, open: true })
  assert.deepEqual(mirror.actions.map((a) => a.id), ['plate', 'cross'])
  assert.equal(mirror.actions[1].label, 'Cross back to Earth 1')
  const plate = mirror.lines.find((l) => l.plate)
  assert.equal(plate.text, '17', 'the digits; the card draws them as a mirror image (.nav-card-mirror)')
  assert.equal(plate.mirror, true)

  const righted = gatewayCard({ unit, body: 'earth-1', earth1: { righted: true }, open: true })
  assert.deepEqual(righted.actions.map((a) => a.id), ['cross'])
  assert.equal(righted.lines.some((l) => l.plate), false)

  const shut = gatewayCard({ unit, body: 'earth', open: false })
  assert.deepEqual(shut.actions, [])
  assert.match(shut.lines.at(-1).text, /shut/i)
})

test('the plate reads 17 on Earth and on a righted Earth -1, 71 in the mirror', () => {
  assert.equal(plateText(17), '17')
  assert.equal(plateText(17, { body: 'earth-1' }), '71')
  assert.equal(plateText(17, { body: 'earth-1', righted: true }), '17')
  assert.equal(plateText(5, { body: 'earth-1' }), '50')
})

test('the entry route is Moglob looking at Parkie 17 at the cab rank, the same view as the story place', () => {
  assert.match(ENTRY_ROUTE, /^#moglob\?/)
  const q = new URLSearchParams(ENTRY_ROUTE.split('?')[1])
  // Parkie 17 stands at 0.019606 W 51.504641 N (list_characters, 2026-12-16)
  assert.ok(Math.abs(+q.get('lon') + 0.019606) < 1e-6)
  assert.ok(Math.abs(+q.get('lat') - 51.504641) < 1e-6)
  assert.equal(STORY_PLACES.find((p) => p.id === 'cab-rank').link, ENTRY_ROUTE)
  const m = new URLSearchParams(STORY_PLACES.find((p) => p.id === 'cab-rank-1').link.split('?')[1])
  assert.equal(+m.get('lon'), -q.get('lon'), 'the mirrored rank: the longitude negated')
  assert.equal(+m.get('heading'), 360 - q.get('heading'), 'and the heading mirrored')
})

test('the dip joins a crossing and a righting: each key applied once at the darkest point', () => {
  const dip = createDip({ duration_s: 1 })
  const log = []
  dip.start(() => log.push('body'), 'body')
  dip.start(() => log.push('state'))
  dip.start(() => log.push('body2'), 'body')
  assert.equal(dip.step(0.3) > 0, true)
  assert.deepEqual(log, [])
  dip.step(0.25)
  assert.deepEqual(log.sort(), ['body2', 'state'])
  // a change asked after the darkest point waits for a second dip
  dip.start(() => log.push('late'))
  dip.step(0.5)
  assert.equal(dip.running, true)
  dip.step(0.6)
  assert.ok(log.includes('late'))
  dip.step(1)
  assert.equal(dip.running, false)
})
