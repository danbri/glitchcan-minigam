import test from 'node:test'
import assert from 'node:assert/strict'
import { compileField } from '../src/engine/field-program.js'
import { CLAUDIO, createClaudioBody } from '../src/worlds/claudio-body.js'

test('Claudio stands on four loaded pads with the elbow back and the stifle forward', () => {
  const { sim, signals } = createClaudioBody()
  for (const rate of [60, 72, 90]) {
    for (let i = 0; i < rate; i++) {
      sim.step(1 / rate, {free:true})
      assert.ok(Math.abs(sim.trunk.y - sim.body.trunk.height) < 0.003)
      assert.ok(Math.abs(sim.trunk.pitch) + Math.abs(sim.trunk.roll) < 0.01)
      let normal = 0
      for (const limb of sim.limbs) {
        assert.ok(limb.contact && limb.force[1] > 0, limb.name)
        normal += limb.force[1]
      }
      assert.ok(Math.abs(normal / (CLAUDIO.mass * 9.81) - 1) < 0.001)
    }
  }
  const p = signals()
  assert.ok(p.leftElbow[2] < p.leftShoulder[2] && p.leftKnee[2] > p.leftHip[2])
  for (const j of sim.joints) assert.ok(j.lo < j.angle && j.angle < j.hi, j.name)
  for (const m of sim.muscles) assert.ok(Number.isFinite(m.force) && m.a >= 0 && m.a <= 1, m.name)
})

test('each internal hinge drives opposing Hill muscles from the change in tendon length', () => {
  const { sim } = createClaudioBody()
  for (const limb of sim.limbs) for (const j of limb.joints.slice(1)) {
    const pair = sim.muscles.filter(m => m.j === j)
    assert.equal(pair.length, 2)
    assert.ok(pair[0].arm * pair[1].arm < 0)
    const h = 1e-6
    let torque = 0
    for (const m of pair) {
      const { path, angle } = m.route
      const q = m.route.proximalAngle
      const arm = (path.solve(angle - h,q).length - path.solve(angle + h,q).length) / (2 * h)
      assert.ok(Math.abs(arm - m.arm) < 1e-8 && arm * m.sign > 0, m.name)
      torque += arm * m.force
    }
    for (const m of sim.muscles.filter(m=>m.route?.proximal === j)) {
      const {path, angle, proximalAngle:q, proximalArm} = m.route
      const arm=(path.solve(angle,q-h).length-path.solve(angle,q+h).length)/(2*h)
      assert.ok(Math.abs(arm-proximalArm)<1e-8 && arm<0)
      torque+=arm*m.force
    }
    assert.ok(Math.abs(torque - j.torque) < 1e-6, j.name)
  }
})

test('the near and far coat follow the same pose with all four visible paws at ground level', () => {
  const { sim, channels, field, far } = createClaudioBody()
  const docs = [field, far].map(doc => compileField(doc))
  assert.ok(docs[0].count > docs[1].count)
  for (let i = 0; i < 30; i++) sim.step(1 / 60, { free:true, look: 0.4 })
  const pose = channels()
  for (const [key, value] of Object.entries(pose)) assert.ok([value].flat().every(Number.isFinite), key)
  assert.ok(pose.nose_c[0] > 0.02)
  for (const doc of docs) {
    doc.update(pose)
    const shapes = new Map(doc.groups.flatMap(g => g.shapes.map(s => [s.id, s])))
    assert.ok(Math.abs(shapes.get('nose').center.x - pose.nose_c[0]) < 1e-6)
    for (const id of ['handL', 'handR', 'footL', 'footR']) assert.ok(Math.abs(shapes.get(id).bounds.min.y) < 0.0005, id)
    for (const { bounds } of doc.groups)
      for (const x of [...bounds.min.toArray(), ...bounds.max.toArray()]) assert.ok(Math.abs(x) < 0.7)
  }
})
