// Squibb's mass from his tissues (src/worlds/squibb-mass.js) and the model's physics.mass (written by
// scripts/fields/build.mjs): the document must agree with the table and with the skin's volumes; the centre of mass
// must sit ahead of the wing's centre of lift; the flyer reads the model. Docs: docs/squibb-anatomy-20261215.md 9.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ALL_PARTS, TISSUES, MEMBRANE_THICKNESS, FLIGHT_MASS, densityOf, partVolumes } from '../src/worlds/squibb-mass.js'
import { squibbSpec, squibbWingRig, SQUIBB_SHOULDER } from '../src/worlds/squibb-body.js'
import { wingFromModel, createFlyer, stepFlyer, autopilot, steer } from '../src/engine/characters/flyer.js'

const doc = JSON.parse(readFileSync(new URL('../public/dragon/squibb.json', import.meta.url)))
const mass = doc.physics.mass

test('the document carries the table: tissues, densities, shares, masses (rebuild: node scripts/fields/build.mjs)', () => {
  assert.deepEqual(mass.tissues, { ...TISSUES })
  assert.equal(mass.membraneThickness, MEMBRANE_THICKNESS)
  assert.equal(mass.mass, FLIGHT_MASS)
  const rules = Object.fromEntries(ALL_PARTS.map((r) => [r.name, r]))
  let total = 0,
    flight = 0
  for (const p of mass.parts) {
    const rule = rules[p.name]
    assert.ok(rule, 'a part of the table: ' + p.name)
    assert.deepEqual(p.tissue, rule.tissue, p.name)
    assert.ok(Math.abs(p.density - densityOf(rule.tissue)) < 0.06, p.name + ' density')
    assert.ok(Math.abs(p.mass - p.density * p.volume) < 0.002 * p.mass + 1, p.name + ' mass = density x volume')
    total += p.mass
    flight += p.flightMass
  }
  assert.equal(mass.parts.length, ALL_PARTS.length)
  assert.ok(Math.abs(total - mass.tissueMass) < 2, 'the parts sum to the total')
  assert.ok(Math.abs(mass.fiction - FLIGHT_MASS / mass.tissueMass) < 1e-4, 'one fiction factor')
  assert.ok(Math.abs(flight - FLIGHT_MASS) < 1, 'the flying masses sum to 1800 kg')
  // the inertia is symmetric and positive on its diagonal, the triangle inequality holds
  const I = mass.inertia
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.equal(I[i][j], I[j][i])
  assert.ok(I[0][0] < I[1][1] + I[2][2] && I[1][1] < I[0][0] + I[2][2] && I[2][2] < I[0][0] + I[1][1])
})

test('the document agrees with the skin: part volumes resampled on a coarser grid', () => {
  const v = partVolumes(doc, 0.12)
  for (const p of mass.parts) {
    if (p.area) continue
    const tol = p.volume > 1 ? 0.08 : 0.25
    assert.ok(Math.abs(v[p.name] - p.volume) <= tol * p.volume + 0.05, `${p.name}: ${v[p.name].toFixed(2)} m^3 against ${p.volume}`)
  }
})

test('the wing hangs from one shoulder: the skin, the species table and the mass section', () => {
  const rig = squibbWingRig(doc)
  assert.deepEqual(rig.shoulder, [...SQUIBB_SHOULDER])
  assert.deepEqual(squibbSpec().wing.shoulder, [...SQUIBB_SHOULDER])
  assert.deepEqual(doc.physics.anatomy.wing.shoulder, [...SQUIBB_SHOULDER])
  assert.deepEqual(mass.shoulder, [...SQUIBB_SHOULDER])
})

test('the centre of mass sits ahead of the centre of lift (stable gliding and cruise)', () => {
  const { com, lift } = mass
  // the glide planform's quarter chord behind the CoM by 4 to 15 % of the mean chord
  assert.ok(lift.marginMac > 0.04 && lift.marginMac < 0.15, 'static margin ' + lift.marginMac)
  // at cruise power the beat's lift centre is at or behind the CoM, by less than half a metre
  const cruise = lift.beat.find((b) => b.power === 0.6)
  assert.ok(cruise.z <= com[2] && cruise.z > com[2] - 0.6, 'cruise lift centre ' + cruise.z + ' against ' + com[2])
  // the CoM under the trunk, on the midline, below the wing root
  assert.ok(Math.abs(com[0]) < 0.05 && com[1] < SQUIBB_SHOULDER[1])
})

test('the flyer reads the model: its mass, inertia and lift arm pitch it nose down a little at cruise', () => {
  const w = wingFromModel(mass)
  assert.equal(w.mass, FLIGHT_MASS)
  assert.ok(w.liftArm < 0)
  const f = createFlyer(w, [0, 0, 0], [0, 0, 22])
  for (let i = 0; i < 600; i++) stepFlyer(f, 1 / 60, autopilot(f, steer(f, [0, 0, 1], 22)))
  const pitch = ((f.upset[1] + f.trim) * 180) / Math.PI
  assert.ok(pitch < 0 && pitch > -10, 'trim pitch ' + pitch)
  assert.ok(Math.abs(f.air - 22) < 1.5)
})
