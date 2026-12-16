// Earth -1's achievements (src/engine/earth-mirror.js): the mirror, the glitch look and the Parkie follow story
// variables, and a change is applied once at the darkest point of a dip. docs/multiverse-20261215.md section 0d.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EARTH1_STEPS, createDip, earth1State, earth1Vars, isEarth1Var, mirroredFor } from '../src/engine/earth-mirror.js'
import { createStoryVars } from '../src/engine/story-vars.js'

test('the Earth -1 steps are story variables; only true earns a step', () => {
  assert.deepEqual(
    EARTH1_STEPS.map((s) => s.name),
    ['earth1_righted', 'earth1_clear', 'earth1_calm'],
  )
  assert.ok(isEarth1Var('earth1_righted') && !isEarth1Var('ready_for_wizards'))
  const vars = createStoryVars()
  assert.deepEqual(earth1State(vars), { righted: false, clear: false, calm: false })
  vars.set('earth1_righted', true)
  vars.set('earth1_calm', 'yes')
  assert.deepEqual(earth1State(vars), { righted: true, clear: false, calm: false })
  assert.deepEqual(earth1State(vars.map), earth1State(vars))
  assert.deepEqual(earth1State({ earth1_clear: true }), { righted: false, clear: true, calm: false })
  assert.deepEqual(earth1Vars({ righted: true, clear: false, calm: true }), { earth1_righted: true, earth1_calm: true })
})

test('only an unrighted Earth -1 is mirrored', () => {
  assert.equal(mirroredFor('earth-1', { righted: false }), true)
  assert.equal(mirroredFor('earth-1', { righted: true }), false)
  assert.equal(mirroredFor('earth', { righted: false }), false)
  assert.equal(mirroredFor('earth-1', undefined), true)
})

test('a dip applies the change once, at its darkest point, and clears again', () => {
  const dip = createDip({ duration_s: 1 })
  assert.equal(dip.step(0.1), 0, 'no dip, no veil')
  let applied = 0
  dip.start(() => applied++)
  const veils = []
  for (let i = 0; i < 12; i++) {
    veils.push(dip.step(0.1))
    if (i === 3) assert.equal(applied, 0, 'not before the darkest point')
  }
  assert.equal(applied, 1)
  assert.equal(Math.max(...veils), 1, 'dark at the middle: the flip is never seen')
  assert.ok(veils[0] > 0 && veils[0] < 0.5, 'fades, no cut')
  assert.equal(veils.at(-1), 0)
  assert.equal(dip.running, false)
})

test('a change during a dip joins it before its darkest point, else takes one more dip', () => {
  const dip = createDip({ duration_s: 1 })
  const log = []
  dip.start(() => log.push('a'))
  dip.step(0.2)
  dip.start(() => log.push('b'))
  for (let i = 0; i < 10; i++) dip.step(0.1)
  assert.deepEqual(log, ['b'], 'the later state wins; applied once')
  dip.start(() => log.push('c'))
  for (let i = 0; i < 6; i++) dip.step(0.1)
  dip.start(() => log.push('d'))
  for (let i = 0; i < 20; i++) dip.step(0.1)
  assert.deepEqual(log, ['b', 'c', 'd'])
})

test('the glitch look holds on Earth -1 until earth1_clear is earned (looks.js LOOK_RULES unless)', async () => {
  const { lookFor } = await import('../src/engine/looks.js')
  assert.equal(lookFor({ body: 'earth-1' }), 'earth-1-glitch')
  assert.equal(lookFor({ body: 'earth-1', vars: earth1Vars({ righted: true }) }), 'earth-1-glitch')
  assert.notEqual(lookFor({ body: 'earth-1', vars: earth1Vars({ clear: true }) }), 'earth-1-glitch')
  assert.equal(lookFor({ body: 'earth', vars: {} }), lookFor({ body: 'earth' }))
})

test("Earth -1's geography is Earth's with the longitude negated: one reflection of the frame, its own inverse", async () => {
  const { bodyMirror, applyAffine } = await import('../src/engine/earth-mirror.js')
  const { DOCKLANDS, localFrame } = await import('../src/engine/geo-frame.js')
  const { Matrix4 } = await import('three')
  const f = localFrame(DOCKLANDS)
  const R = bodyMirror(f)
  // Canary Wharf, Ireland (Dublin), Italy (Rome), and a point at 3 km up
  for (const [lon, lat, h] of [[-0.01965, 51.504534, 5], [-6.26, 53.35, 20], [12.5, 41.9, 30], [-0.1, 51.5, 3000]]) {
    const [lon1, lat1, h1] = f.toGeodetic(applyAffine(R, f.toLocal(lon, lat, h)))
    assert.ok(Math.abs(lon1 + lon) < 1e-9 && Math.abs(lat1 - lat) < 1e-9 && Math.abs(h1 - h) < 1e-5, [lon, lat, lon1, lat1, h1].join(' '))
  }
  const m = new Matrix4().fromArray(R)
  assert.ok(Math.abs(m.determinant() + 1) < 1e-9, 'a reflection: the winding turns over')
  const back = new Matrix4().multiplyMatrices(m, m).toArray()
  back.forEach((v, i) => assert.ok(Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-6, 'its own inverse'))
  // world units: the translation scales with the frame's units, the rotation does not
  const R10 = bodyMirror(f, 0.1)
  assert.ok(Math.abs(R10[12] - R[12] * 0.1) < 1e-9 && R10[0] === R[0])
  // flying east from London on Earth -1 reaches Ireland: Earth -1's lon +6.26 is Dublin's data
  const dublin1 = f.toLocal(6.26, 53.35, 20)
  const data = f.toGeodetic(applyAffine(R, dublin1))
  assert.ok(Math.abs(data[0] + 6.26) < 1e-9)
})
