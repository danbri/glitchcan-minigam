import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSwingLimit, limitSwing } from '../src/engine/characters/swing-limit.js'
import { createCrumbleC, crumbleBody } from '../src/worlds/crumble-c-body.js'

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0)
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} versus ${expected}`)

// Test the rank-one update against the normal equations in joint space.
function solve(matrix, rhs) {
  const rows = matrix.map((row, i) => [...row, rhs[i]])
  for (let i = 0; i < rows.length; i++) {
    const pivot = rows[i][i]
    assert.ok(Math.abs(pivot) > 1e-12)
    rows[i] = rows[i].map(value => value / pivot)
    for (let j = 0; j < rows.length; j++) {
      if (j === i) continue
      const factor = rows[j][i]
      rows[j] = rows[j].map((value, k) => value - factor * rows[i][k])
    }
  }
  return rows.map(row => row.at(-1))
}

const columns = [[0, -0.4, 0.8], [0, 0.15, 0.5], [0, -0.2, 0.3], [0.9, 0.2, 0]]
const damping = 0.04
const wrist = 2
const centres = [0.2, -0.3, 0.1, 0.05]
const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const taskGram = axes.map((_, i) => axes.map((_, j) =>
  columns.reduce((sum, column) => sum + column[i] * column[j], 0) + (i === j ? damping : 0),
))
// The inverse is symmetric, so the solved columns also give its rows.
const inverse = axes.flatMap(axis => solve(taskGram, axis))

function jointSpace(columns, residual) {
  const gram = columns.map((a, i) => columns.map((b, j) => dot(a, b) + (i === j ? damping : 0)))
  return solve(gram, columns.map(column => dot(column, residual)))
}

function fixture(residual, redistribute = 1) {
  const correction = jointSpace(columns, residual)
  const joints = centres.map((cpg, i) => ({
    lo: -0.3, hi: 0.5, angle: 0.62, rate: 0.2, cpg, stance: cpg + correction[i], ff: i + 0.4,
  }))
  const limit = createSwingLimit({ joint: wrist, margin: 0.1, redistribute }, joints.slice(0, 3))
  return { joints, limit }
}

function objective(joints, residual) {
  const correction = joints.map((j, i) => j.stance - centres[i])
  const error = residual.map((r, k) => r - columns.reduce((sum, col, i) => sum + col[k] * correction[i], 0))
  return dot(error, error) + damping * dot(correction, correction)
}

for (const [side, direction] of [['lower', -1], ['upper', 1]]) {
  test(`${side} wrist bound matches an independent reduced solve`, () => {
    const residual = columns[wrist].map(value => direction * 4 * value)
    const { joints, limit } = fixture(residual)
    const clipping = fixture(residual, 0)
    const before = joints.map(j => ({ ...j }))
    const bound = side === 'lower' ? limit.lo : limit.hi
    assert.ok((joints[wrist].stance - bound) * direction > 0)

    limitSwing(limit, joints, columns, inverse)
    limitSwing(clipping.limit, clipping.joints, columns, inverse)

    assert.equal(limit.request, before[wrist].stance)
    assert.equal(joints[wrist].stance, bound)
    assert.equal(clipping.joints[wrist].stance, bound)
    const correctedResidual = residual.map((r, i) => r - columns[wrist][i] * (bound - centres[wrist]))
    const free = [0, 1, 3]
    const expected = jointSpace(free.map(i => columns[i]), correctedResidual)
    free.forEach((i, k) => {
      near(joints[i].stance, centres[i] + expected[k])
      assert.equal(clipping.joints[i].stance, before[i].stance)
    })
    assert.ok(objective(joints, residual) < objective(clipping.joints, residual))
    assert.deepEqual(joints, before.map((joint, i) => ({ ...joint, stance: joints[i].stance })))
  })
}

test('an inactive bound leaves the unconstrained commands intact', () => {
  const { joints, limit } = fixture([0.1, -0.1, 0.1])
  const before = structuredClone(joints)
  assert.ok(joints[wrist].stance > limit.lo && joints[wrist].stance < limit.hi)
  limitSwing(limit, joints, columns, inverse)
  assert.deepEqual(joints, before)
  assert.equal(limit.request, before[wrist].stance)
})

test('an unusable rank-one update still clips the wrist', () => {
  const c = columns[wrist]
  const square = dot(c, c)
  const singular = c.flatMap(a => c.map(b => a * b / square ** 2))
  for (const badInverse of [singular, Array(9).fill(NaN)]) {
    const { joints, limit } = fixture(c.map(value => 4 * value))
    const before = structuredClone(joints)
    assert.ok(before[wrist].stance > limit.hi)
    limitSwing(limit, joints, columns, badInverse)
    before[wrist].stance = limit.hi
    assert.deepEqual(joints, before)
  }
})

test('invalid swing limit settings fail at setup', () => {
  const { joints } = fixture([0, 0, 0])
  const invalid = [
    { joint: -1 }, { joint: 2.5 }, { joint: 4 },
    { margin: -0.1 }, { margin: 0.4 }, { margin: NaN },
    { redistribute: -1 }, { redistribute: 1.1 }, { redistribute: Infinity },
  ]
  for (const config of invalid) {
    assert.throws(() => createSwingLimit({ joint: wrist, ...config }, joints), RangeError)
  }
  assert.throws(() => createSwingLimit({ joint: 0 }, [{ lo: NaN, hi: 1 }]), RangeError)
})

test('the anatomy step limits a swing command while the wrist can pass its soft stop', () => {
  const body = structuredClone(crumbleBody)
  const spec = body.limbs.find(limb => limb.name === 'foreR')
  spec.swingLimit = { joint: wrist, margin: 1.05 }
  const sim = createCrumbleC({ body, settle: 1 })
  const limb = sim.limbs.find(limb => limb.name === spec.name)
  const joint = limb.joints[wrist]
  const limit = limb.swingLimit
  let holding = false
  let clipped = false
  for (let i = 0; i < 180 && !(holding && clipped); i++) {
    sim.step(1 / 60, { speed: 1.5 })
    if (limb.stanceOn) {
      holding = true
      assert.ok(Number.isNaN(limit.request))
    }
    if (limit.request < limit.lo || limit.request > limit.hi) {
      clipped = true
      assert.equal(joint.stance, limit.request < limit.lo ? limit.lo : limit.hi)
    }
  }
  assert.ok(holding && clipped)
  joint.angle = joint.hi - 1e-5
  joint.rate = 0.5
  sim.step(body.substeps / 10, { speed: 1.5 })
  assert.ok(Number.isFinite(limit.request))
  assert.ok(joint.stance >= limit.lo && joint.stance <= limit.hi)
  assert.ok(joint.angle > joint.hi)
})
