import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApeStance } from '../src/worlds/crumb-ape-reach.js'

const dt = 1 / 60
const supportPads = [['foreR', 0, 0.3], ['hindL', 0.3, -0.3], ['hindR', -0.3, -0.3]]

function reachSetup(support, { plannedShift = 0, padShift = 0 } = {}) {
  const { sim, wb } = createApeStance()
  sim.step = () => {}
  const [x, , z] = wb.centreOfMass()
  for (const [name, dx, dz] of supportPads) {
    const pad = sim.limb(name)
    wb.goals.holds[name] = [x + dx + plannedShift, 0, z + dz]
    pad.end = [x + dx + padShift, 0, z + dz]
    pad.contact = [pad.end[0], pad.end[2]]
    pad.force[1] = wb.weight / 3
  }
  const hand = sim.limb('foreL')
  hand.contact = [x + 0.3, z + 0.3]
  const command = { point: [0.36, 0.6, 0.8], wait: 1 }
  if (support !== undefined) command.support = support
  wb.goals.reach.foreL = command
  return { sim, wb, hand, command, step: () => wb.step(dt).going.foreL }
}

test('reach support modes distinguish planned holds from measured pad positions', () => {
  for (const [mode, plannedOnly, measuredOnly] of [
    [undefined, true, false],
    ['planned', true, false],
    ['measured', false, true],
    ['both', false, false],
  ]) {
    assert.equal(reachSetup(mode, { padShift: 1 }).step(), plannedOnly, `${mode} with planned support only`)
    assert.equal(reachSetup(mode, { plannedShift: 1 }).step(), measuredOnly, `${mode} with measured support only`)
    assert.equal(reachSetup(mode).step(), true, `${mode} with both forms of support`)
  }
  // This shift keeps the COM inside the pad triangle, within 4 cm of its edge.
  assert.equal(reachSetup('measured', { padShift: 0.14 }).step(), false)
})

test('measured reach support requires every supporting pad to have contact and sufficient normal force', () => {
  for (const mode of ['measured', 'both']) {
    const { sim, wb, step } = reachSetup(mode)
    const pad = sim.limb('hindR')
    const contact = pad.contact
    pad.contact = null
    assert.equal(step(), false)
    pad.contact = contact
    pad.force[0] = wb.weight
    pad.force[1] = 0.01 * wb.weight
    assert.equal(step(), false)
    pad.force[1] = 0.0101 * wb.weight
    assert.equal(step(), true)
  }
})

test('measured reach support preserves release for a free hand, absent hold, or expired wait', () => {
  const free = reachSetup('both', { padShift: 1 })
  free.hand.contact = null
  assert.equal(free.step(), true)

  const withoutHold = reachSetup('both', { padShift: 1 })
  delete withoutHold.wb.goals.holds.foreL
  assert.equal(withoutHold.step(), true)

  const waiting = reachSetup('both', { padShift: 1 })
  waiting.command.wait = 2 * dt
  assert.equal(waiting.step(), false)
  assert.equal(waiting.step(), true)
})

test('unknown reach support mode throws', () => {
  assert.throws(reachSetup('invalid').step, RangeError)
})

test('a committed reach stays released only while its command remains active', () => {
  const { sim, wb, command, step } = reachSetup('measured')
  const pad = sim.limb('hindR')
  const contact = pad.contact
  command.commit = true
  assert.equal(step(), true)
  pad.contact = null
  assert.equal(step(), true)
  wb.goals.reach.foreL = { ...command }
  assert.equal(step(), false)
  wb.goals.reach.foreL = command
  assert.equal(step(), false)

  pad.contact = contact
  assert.equal(step(), true)
  delete wb.goals.reach.foreL
  step()
  wb.goals.reach.foreL = command
  pad.contact = null
  assert.equal(step(), false)
})
