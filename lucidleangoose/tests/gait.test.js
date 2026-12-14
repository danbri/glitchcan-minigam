import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { body } from '../scripts/fields/body.mjs'
import { wings } from '../scripts/fields/wings.mjs'
import { compileField } from '../src/engine/field-program.js'
import { gait, restGait, stride } from '../src/worlds/gait.js'

function compile(part) {
  const channels = {
    ...restGait,
    sideX: 1,
    breath: 0,
    alert: 0,
    fire: 0,
    neck: [0, 4, 3.65],
    headTurn: [0, 0, 0],
    wind: 0,
    beat: 0,
    spread: 0.29,
  }
  for (let i = 0; i < 14; i++) channels['tail' + i] = [0, 2.14, -2.6 - 0.68 * i]
  return compileField({ fieldVersion: 1, version: '2.0', ...part, channels })
}

function worldPoint(local, distance, curvature) {
  const theta = distance * curvature
  const point = local.clone().applyAxisAngle(new Vector3(0, 1, 0), theta)
  if (curvature === 0) point.z += distance
  else {
    point.x += (1 - Math.cos(theta)) / curvature
    point.z += Math.sin(theta) / curvature
  }
  return point
}

test('All four SDF paws plant on straight and circular patrols, then lift clear of the floor', () => {
  const program = compile(body())
  // Track a whole row of live claw tips. A fixed paw centre alone would
  // miss a foot sliding sideways or twisting in place on a curved path.
  const tips = program.groups
    .flatMap((g) => g.shapes)
    .filter((s) => s.type === 'taper' && s.size.z <= 0.0021 && s.center.y < 0.1)
  assert.equal(tips.length, 16)
  for (const curvature of [0, 0.08, -0.08]) {
    const last = new Map()
    const rise = new Map()
    for (let frame = 0; frame <= 64; frame++) {
      const distance = (frame / 64) * stride
      program.update(gait(distance, frame / 40, curvature))
      let contacts = 0
      for (const tip of tips) {
        const p = worldPoint(tip.center, distance, curvature)
        rise.set(tip, Math.max(rise.get(tip) ?? 0, p.y))
        const prev = last.get(tip)
        if (prev?.y < 0.081 && p.y < 0.081 && Math.abs(prev.y - p.y) < 1e-9) {
          assert.ok(prev.distanceTo(p) < 1e-8, 'unplanted claw')
          contacts++
        }
        last.set(tip, p)
      }
      if (frame) assert.ok(contacts >= 8)
    }
    assert.ok([...rise.values()].every((y) => y > 0.425))
  }
})

test('Patrol is distance driven, folds the wings and returns to the same rest shape', () => {
  const program = compile(wings())
  const wingWidth = () => Math.max(...program.groups.map((g) => g.bounds.max.x))
  const open = wingWidth()
  program.update(gait(1, 0))
  assert.ok(wingWidth() < 0.7 * open)
  program.update(restGait)
  assert.equal(wingWidth(), open)
  const a = gait(1, 0),
    b = gait(1, 1)
  assert.notEqual(a.wingRock, b.wingRock)
  for (const key of Object.keys(a)) if (key !== 'wingRock') assert.deepEqual(a[key], b[key])
})
