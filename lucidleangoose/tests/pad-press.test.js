import test from 'node:test'
import assert from 'node:assert/strict'
import { createPadPress } from '../src/engine/characters/pad-press.js'
import { createWholeBody, withAbduction } from '../src/engine/characters/whole-body.js'
import { streetApeBody } from '../src/worlds/crumb-ape-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'

const limb = 'foreL'
const targetN = 100

test('pad press torque is the virtual work of a downward force at the folded sole', () => {
  const body = withAbduction(streetApeBody())
  const pad = body.limbs.find(l => l.name === limb)
  const groundPose = Object.fromEntries(pad.segments.map((s, i) => [limb + i, (s.lo + s.hi) / 2]))
  groundPose.foreLa = 0.32
  const posed = (pose = groundPose) => createCrumbleC({ body, settle: 0, groundPose: pose })
  const sim = posed()
  const arm = sim.limb(limb)
  const torque = {}
  createPadPress(sim, limb, targetN).addTo(torque)

  for (const { name } of [...arm.joints, arm.ab]) {
    const delta = 1e-6
    // Ground pose initializes end at the contact solver's sole point.
    const height = dq => posed({ ...groundPose, [name]: groundPose[name] + dq }).limb(limb).end[1]
    const expected = -targetN * (height(delta) - height(-delta)) / (2 * delta)
    assert.ok(Math.abs(expected) > 0.1, `Fixture exercises ${name}`)
    assert.ok(Math.abs(torque[name] - expected) < 1e-6, `${name}: ${torque[name]} vs ${expected}`)
  }
})

test('only a positive measured normal from a contact reduces the requested force', () => {
  const sim = createCrumbleC({ body: streetApeBody(), settle: 0 })
  const arm = sim.limb(limb)
  const press = createPadPress(sim, limb, targetN)
  for (const [contact, force, request] of [[true, 35, 65], [true, -20, 100], [false, 125, 100], [true, 125, 0]]) {
    arm.contact = contact ? [0, 0] : null
    arm.force[1] = force
    const effort = {}
    press.addTo(effort)
    assert.equal(press.requestN, request)
    assert.equal(Object.keys(effort).length > 0, request > 0)
  }
})

test('whole-body pad press adds muscle effort only for a hold with no reach pending', () => {
  function command(goal, enabled) {
    const sim = createCrumbleC({ body: withAbduction(streetApeBody()), settle: 0 })
    const wb = createWholeBody(sim, { margin: 10 })
    const arm = sim.limb(limb)
    arm.contact = [0, 0]
    arm.force[1] = 35
    const press = createPadPress(sim, limb, targetN)
    const extra = {}
    press.addTo(extra)
    if (enabled) wb.goals.press = press
    if (goal !== 'removed') wb.goals.holds[limb] = [0.33, 0, 0.45]
    if (goal === 'pending') wb.goals.reach[limb] = { point: [0.3, 0.8, 0.9] }

    const effort = Object.freeze({ foreL0: 7, foreRa: -3 })
    const force = Object.freeze([3, 5, 7])
    const loads = Object.freeze([Object.freeze({ force: Object.freeze([1, 2, 3]) })])
    sim.solve.loads = loads
    let torque
    sim.step = (_dt, options) => {
      assert.equal(options.force, force)
      torque = { ...options.drive.torque }
    }
    const state = wb.step(1 / 72, { effort, force })
    if (goal === 'pending') assert.equal(state.going[limb], false)
    assert.equal(sim.solve.loads, loads)
    assert.deepEqual(arm.force, [0, 35, 0])
    assert.ok(sim.joints.every(j => j.external === 0))
    return { torque, request: press.requestN, extra }
  }

  const active = command('hold', true)
  const base = command('hold', false)
  assert.equal(active.request, 65)
  assert.deepEqual(Object.keys(active.torque).sort(), Object.keys(base.torque).sort())
  for (const key in active.torque) {
    assert.ok(Math.abs(active.torque[key] - base.torque[key] - (active.extra[key] ?? 0)) < 1e-9, key)
  }
  for (const goal of ['pending', 'removed']) {
    const suppressed = command(goal, true)
    assert.equal(suppressed.request, 0)
    assert.deepEqual(suppressed.torque, command(goal, false).torque)
  }
})

test('pad press rejects invalid force targets and limbs with multiple sole points', () => {
  const sim = createCrumbleC({ body: streetApeBody(), settle: 0 })
  for (const target of [-1, NaN, Infinity, '100']) {
    assert.throws(() => createPadPress(sim, limb, target), RangeError)
  }
  const arm = sim.limb(limb)
  arm.sole = [...arm.sole, { length: 0.04, offset: 0 }]
  assert.throws(() => createPadPress(sim, limb, targetN), RangeError)
})
