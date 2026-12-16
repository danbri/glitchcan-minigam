import { test } from 'node:test'
import assert from 'node:assert/strict'
import doc from '../public/wildlife/crumble.json' with { type: 'json' }
import { audit } from '../scripts/crumble-contact.mjs'
import { createCrumbleC, crumbleChannels, crumbleSignals, crumbleWalk, crumbleAuthored, similar } from '../src/worlds/crumble-c-body.js'
import { measureStance } from '../scripts/stance-contact.mjs'

test('Crumble rolls through loaded knuckle contact at both field resolutions', async () => {
  const { hands, plants } = await audit()
  for (const h of hands) {
    assert.ok(h.loaded >= 100, h.side)
    for (const field of [h.near, h.far]) {
      assert.ok(field.minMm >= -25 && field.maxMm <= 8, h.side + ' ' + JSON.stringify(field))
      assert.ok(field.meanAbsMm < 12)
    }
    assert.ok(h.knuckleTravelMmPerFrame.p95 < 3, 'a fixed point on the skin should hold')
    const side = plants.filter(p => p.side === h.side)
    assert.ok(side.length >= 2)
    for (const p of side) {
      assert.equal(p.loadIntervals, 1, 'no loss of force midway through a plant')
      assert.ok(p.peakN < 6e6 && p.first20msNs < 90000, 'no hard impact before the pad compresses')
      assert.ok(p.totalNs > 1e6 && p.totalNs < 2e6, 'the hands still carry the trunk')
    }
  }
})

test('the hand carries the load through a roll at half and fast pace', async () => {
  for (const [pace, limit] of [[0.5, 2], [1.5, 8]]) {
    const { hands, plants, speedMps, ticksPerFrame } = await audit(undefined, pace)
    assert.equal(speedMps, pace * crumbleWalk)
    for (const h of hands) {
      const label = pace + '× ' + h.side
      assert.ok(h.knuckleTravelMmPerFrame.count > 100, label)
      assert.ok(h.knuckleTravelMmPerFrame.p95 < limit, label)
      assert.ok(h.near.meanAbsMm < 12 && h.far.meanAbsMm < 12, label)
      assert.ok(plants.some(p => p.side === h.side), label)
    }
    for (const p of plants) {
      assert.equal(p.loadIntervals, 1)
      assert.equal(p.sliding, p.slides.reduce((sum, s) => sum + s.steps, 0))
      assert.ok(p.slides.reduce((sum, s) => sum + s.impulsePct, 0) < 2, 'slide under load')
      for (const s of p.slides) {
        const at = ([frame, tick]) => frame * ticksPerFrame + tick
        assert.equal(at(s.last) - at(s.first) + 1, s.steps)
        assert.ok(s.peakSpeedMps >= 0 && s.travelMm >= 0)
        assert.ok(Math.abs(s.impulseNs * 100 / p.totalNs - s.impulsePct) < 0.001)
      }
    }
  }
})

test('a pad follows its support and releases without moving the bones', () => {
  const sim = createCrumbleC({ settle: 2, body: doc.physics.anatomy, soft: doc.physics.soft })
  const l = sim.limb('foreL')
  const shape = doc.physics.channels.shapes.find(s => s.id === 'kn2L')
  const at = () => sim.segmentPoint(shape.limb, shape.seg, shape.t, shape.off)
  let compressed = false, free = false
  for (let i = 0; i < 160; i++) {
    sim.step(1 / 60, { speed: crumbleWalk })
    const p = at()
    const knuckle = crumbleChannels(sim, {}, doc.physics.channels.shapes).kn2L_c
    assert.deepEqual(p, at())
    assert.equal(knuckle[0], p[0])
    assert.equal(knuckle[2], p[2])
    const dy = knuckle[1] - p[1]
    if (l.force[1] > 0 && dy > 0.01) compressed = true
    if (!l.contact) {
      assert.equal(dy, 0)
      free = true
    }
    assert.ok(dy >= 0 && dy <= l.padTravel + 1e-9)
    const hand = crumbleSignals(sim).leftHand
    assert.equal(hand[0], l.end[0])
    assert.equal(hand[2], l.end[2])
    assert.notEqual(hand, l.end)
  }
  assert.ok(compressed && free)
  const scaled = similar(crumbleAuthored, 0.5).limbs.find(l => l.fore)
  const fore = crumbleAuthored.limbs.find(l => l.fore)
  assert.equal(scaled.sole[0].length, fore.sole[0].length / 2)
  assert.equal(scaled.sole[0].offset, fore.sole[0].offset)
  assert.equal(scaled.padTravel, fore.padTravel / 2)
})

test('slow and fast approaches keep a single plant after a standing start', () => {
  for (const [speed, hz, settle] of [[0.5, 90, 2], [1, 60, 3], [1.5, 72, 2]]) {
    const sim = createCrumbleC({ settle, body: doc.physics.anatomy, soft: doc.physics.soft })
    const r = measureStance(sim, { speed: speed * crumbleWalk, seconds: 8, dt: 1 / hz })
    assert.equal(r.touchdowns, 1)
    assert.ok(r.slip < 0.05 && r.slipMax < 0.09, JSON.stringify(r))
  }
})
