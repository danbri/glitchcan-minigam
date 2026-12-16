// The rooftop stand (worlds/rooftop-stand-sim.js): Crumble keeps his balance on One Canada Square's pyramid through
// 120 s of attacks, Squibb never flies into the building, swats sometimes connect and sometimes miss; the roof from
// the extract's rows, the flyer's physics, the flock, the heights in the contact layer, the whole-body controller.
// docs/rooftop-stand-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRooftopStand } from '../src/worlds/rooftop-stand-sim.js'
import { OCS_ROOF, OCS_ROWS, roofDistance, roofHeight, roofHolds } from '../src/worlds/ocs-roof.js'
import { createFlyer, autopilot, stepFlyer, steer, stallSpeed, hitFlyer } from '../src/engine/characters/flyer.js'
import { createFlock } from '../src/engine/flock.js'
import { createContactWorld } from '../src/engine/contact.js'
import { createAnatomy } from '../src/engine/characters/anatomy.js'
import { withAbduction, createWholeBody } from '../src/engine/characters/whole-body.js'
import { crumbleBody } from '../src/worlds/crumble-c-body.js'

const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url)))

test('The roof is One Canada Square as the extract has it: a 25 m pyramid on the 210 m tier', () => {
  const rows = map.buildings.filter((r) => r[3] === 'spire')
  assert.equal(rows.length, 1)
  assert.deepEqual(rows[0], OCS_ROWS.spire, 'the spire row')
  assert.ok(map.buildings.some((r) => JSON.stringify(r) === JSON.stringify(OCS_ROWS.tier)), 'the tier row')
  const r = OCS_ROOF
  assert.equal(r.apex, 238.8)
  assert.equal(r.base, 213.8)
  assert.ok(r.half[0] > 18 && r.half[0] < 20 && r.half[1] > 18 && r.half[1] < 20, 'about 38 by 37 m at its foot')
  assert.ok(Math.abs(roofHeight(r, r.centre[0], r.centre[1]) - 238.8) < 1e-9)
  assert.ok(roofDistance(r, r.centre[0], 230, r.centre[1]) < 0, 'inside the pyramid')
  assert.ok(roofDistance(r, r.centre[0], 245, r.centre[1]) > 3, 'over the apex')
  const holds = roofHolds(r)
  assert.ok(holds.length > 100 && holds.every((h) => Math.abs(roofHeight(r, h.p[0], h.p[2]) - h.p[1]) < 0.05), 'holds on the faces')
})

test('A flyer holds its height at cruise, stalls about 17 m/s, turns by banking, and tumbles when hit', () => {
  assert.ok(Math.abs(stallSpeed() - 17.5) < 1)
  const f = createFlyer(undefined, [0, 250, 0], [0, 0, 25])
  for (let i = 0; i < 300; i++) stepFlyer(f, 1 / 60, autopilot(f, steer(f, [0, 0.04 * (250 - f.p[1]), 1], 25)))
  assert.ok(Math.abs(f.p[1] - 250) < 3, 'level: ' + f.p[1])
  let maxBank = 0
  for (let i = 0; i < 180; i++) {
    stepFlyer(f, 1 / 60, autopilot(f, steer(f, [1, 0.04 * (250 - f.p[1]), 0], 25)))
    maxBank = Math.max(maxBank, Math.abs(f.bank))
  }
  assert.ok(maxBank > 0.8, 'banks to turn: ' + maxBank)
  assert.ok(f.v[0] > 15, 'now flying east: ' + f.v)
  hitFlyer(f, [0, 10, 0], [6, 2], 1.2)
  stepFlyer(f, 0.5, { bank: 0, cl: 1, power: 1 })
  assert.ok(f.stunned > 0 && Math.abs(f.upset[0]) > 0.5, 'upset by the blow')
})

test('Contact bodies at different heights pass; at the same height they meet', () => {
  const w = createContactWorld({ nearRadius: 1e6 })
  const a = w.add({ id: 'a', kind: 'body', mass: 10, parts: [[0, 0, 1, -1, 1]], y: 240, statics: false })
  const b = w.add({ id: 'b', kind: 'body', mass: 10, parts: [[0, 0, 1, -1, 1]], y: 250, x: 0.5, vx: -5, statics: false })
  assert.equal(w.step(1 / 60).length, 0, 'ten metres apart in height')
  b.y = 240.5
  b.x = 0.5
  assert.ok(w.step(1 / 60).length > 0 && a.x < 0, 'they meet')
})

test('The flock circles, scatters at a startle and regroups', () => {
  const f = createFlock({ count: 20, at: [0, 250, 0], spread: 15, goal: { centre: [0, 250, 0], radius: 40, height: 10 } })
  for (let i = 0; i < 600; i++) f.step(1 / 60)
  const before = f.shape()
  f.startle(before.centre, 80, 1)
  let widest = 0
  for (let i = 0; i < 300; i++) {
    f.step(1 / 60)
    widest = Math.max(widest, f.shape().spread)
  }
  assert.ok(f.shape().alarm > 0.1 || widest > before.spread, 'scattered')
  for (let i = 0; i < 1800; i++) f.step(1 / 60)
  assert.ok(f.shape().alarm < 0.05, 'calm again: ' + f.shape().alarm)
})

test('Whole-body control: a reach lifts the hand by muscles after the weight has shifted, and he stays up', () => {
  const sim = createAnatomy(withAbduction(crumbleBody))
  const wb = createWholeBody(sim)
  wb.goals.holds = { hindL: [2.5, 0, -3], hindR: [-2.5, 0, -3], foreL: [4.3, 0, 4.4], foreR: [-4.3, 0, 4.4] }
  wb.settle(3)
  assert.ok(sim.limbs.every((l) => l.contact), 'four holds')
  wb.goals.reach.foreL = { point: [9, 12, 6], time: 0.5 }
  let top = 0
  for (let i = 0; i < 120; i++) {
    wb.step(1 / 60)
    top = Math.max(top, wb.endOf('foreL')[1])
  }
  assert.ok(top > 8, 'the hand went up: ' + top)
  assert.ok(sim.trunk.y > 7, 'the trunk stayed up: ' + sim.trunk.y)
})

const tallies = []
for (const seed of [1, 4]) {
  test('Rooftop stand, seed ' + seed + ': 120 s of attacks', () => {
    const scene = createRooftopStand({ seed, aggression: 0.9, gulls: 16 })
    const tally = {}
    scene.onEvent((e) => (tally[e.kind] = (tally[e.kind] ?? 0) + 1))
    let minY = Infinity,
      maxY = 0,
      maxXZ = 0,
      noHold = 0,
      longestNoHold = 0,
      minClear = Infinity
    for (let i = 0; i < 60 * 120; i++) {
      scene.step(1 / 60)
      const a = scene.ape
      const t = a.toFrame([a.sim.trunk.x, a.sim.trunk.y, a.sim.trunk.z])
      // the trunk against the apex (frame metres): height over it, distance from its axis
      minY = Math.min(minY, t[1] - OCS_ROOF.apex)
      maxY = Math.max(maxY, t[1] - OCS_ROOF.apex)
      maxXZ = Math.max(maxXZ, Math.hypot(t[0] - OCS_ROOF.centre[0], t[2] - OCS_ROOF.centre[1]))
      noHold = scene.ape.sim.limbs.some((l) => l.contact) ? 0 : noHold + 1 / 60
      longestNoHold = Math.max(longestNoHold, noHold)
      minClear = Math.min(minClear, roofDistance(OCS_ROOF, ...scene.squibb.p))
    }
    // balance: crouched on a face behind the apex - his trunk between 5 m under and 2 m over the apex, within 10 m
    // of its axis (he sits 4.5 m behind it; a swing or a regrip moves him), never long with no hold
    assert.ok(minY > -5 && maxY < 2, 'trunk height over the apex ' + minY + '..' + maxY)
    assert.ok(maxXZ < 10, 'trunk near the apex: ' + maxXZ)
    assert.ok(longestNoHold < 0.5, 'never off the roof: ' + longestNoHold)
    // Squibb: never inside the building (the hard constraint is the last guard; the look-ahead keeps him off)
    assert.ok(minClear > 0, 'never inside: ' + minClear)
    assert.ok((tally.swat ?? 0) + (tally.grab ?? 0) >= 2, 'he strikes: ' + JSON.stringify(tally))
    tallies.push(tally)
  })
}

test('Swats connect sometimes and miss sometimes (over the seeds)', () => {
  const all = tallies
  assert.equal(all.length, 2)
  assert.ok(all.some((t) => (t.hit ?? 0) + (t.grab ?? 0) > 0), 'a hit or a grab: ' + JSON.stringify(all))
  assert.ok(all.some((t) => (t.miss ?? 0) > 0), 'a miss: ' + JSON.stringify(all))
})
