// The hair's pattern stays on the skin (field-rest.js; docs/sdf-materials-20261215.md section 8): Crumble's arms
// once turned their hair like drills as he walked, because each taper's frame was the shortest arc from +y, whose
// roll about a limb that hangs down swings through a full turn, and every part of a limb took the first
// primitive's frame (a muscle belly that lags).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { createCrumbleC, crumbleChannels, crumbleM } from '../src/worlds/crumble-c-body.js'
import { compileField } from '../src/engine/field-program.js'
import { boneQuat, hairFrameAt } from '../src/engine/field-rest.js'

const doc = JSON.parse(readFileSync(new URL('../public/wildlife/crumble.json', import.meta.url), 'utf8'))

test('boneQuat: y along the axis, x in the plane of the axis and the actor x, no flip as a hanging limb swings', () => {
  const q = new Quaternion()
  let last = null
  for (let a = -0.6; a <= 0.6; a += 0.05) {
    // a limb hanging down, swinging fore and aft through the vertical, with a little splay
    const d = new Vector3(0.05, -Math.cos(a), Math.sin(a)).normalize()
    boneQuat(q, d.x, d.y, d.z)
    const y = new Vector3(0, 1, 0).applyQuaternion(q)
    const x = new Vector3(1, 0, 0).applyQuaternion(q)
    assert.ok(y.distanceTo(d) < 1e-6)
    assert.ok(x.x > 0.99, 'x stays lateral: ' + x.x)
    if (last) assert.ok(x.angleTo(last) < 0.02, 'no jump in roll')
    last = x
  }
})

test('a skin point fixed on each limb segment keeps its pattern coordinate while Crumble walks', () => {
  const sim = createCrumbleC({ settle: 2, soft: doc.physics.soft })
  const program = compileField(doc)
  const channels = {}
  const region = (id) => program.groups.find((g) => g.shapes.some((s) => s.id === id))
  const points = [
    ['foreL', 0, 'foreL', [0.9, 0, 0.9]],
    ['foreL', 1, 'foreL', [0.8, 0, 0.6]],
    ['foreL', 2, 'foreL', [0.6, 0, 0.9]],
    ['hindL', 0, 'shinL', [0.8, 0, 0.6]],
    ['hindL', 1, 'shinL', [0.55, 0, 0.5]],
  ]
  const q = new Vector3(),
    turn = new Quaternion(),
    first = [],
    worst = points.map(() => 0)
  for (let f = 0; f <= 150; f++) {
    sim.step(1 / 60, { speed: 3.1 })
    if (f % 5) continue
    program.update(crumbleChannels(sim, channels, doc.physics.channels.shapes))
    points.forEach(([limb, seg, id, off], i) => {
      const p = new Vector3(...sim.segmentPoint(limb, seg, 0.5, crumbleM(off)))
      hairFrameAt(region(id), p, q, turn)
      if (!first[i]) first[i] = q.clone()
      worst[i] = Math.max(worst[i], q.distanceTo(first[i]))
    })
  }
  // the locks are 0.14 m across, the stripes 0.9 m; before the fix the drift was 0.18 to 3.2 m
  for (const w of worst) assert.ok(w < 0.08, 'pattern drift ' + w.toFixed(3) + ' m')
})

test('a one-primitive region keeps its own frame; the first part of any region gives its local point', () => {
  const program = compileField(doc)
  const q = new Vector3(),
    turn = new Quaternion(),
    rest = new Vector3()
  for (const g of program.groups) {
    const s = g.shapes[0]
    if (s.type !== 'ellipsoid' || g.shapes.length !== 1) continue
    const p = s.center.clone().add(new Vector3(0.1, 0.2, -0.05))
    hairFrameAt(g, p, q, turn, rest)
    const local = p.clone().sub(s.center).applyQuaternion(s.quat.clone().invert())
    assert.ok(q.distanceTo(local) < 1e-5)
    assert.ok(Math.abs(Math.abs(turn.dot(s.quat)) - 1) < 1e-6)
    // at the rest pose the rest point is the point itself
    assert.ok(rest.distanceTo(p) < 1e-5)
  }
})

test('Paint on a rigid pack or collar follows the fitting as it swings and turns', () => {
  for (const [type, params, point] of [
    ['box', { size: [0.16, 0.2, 0.075], round: 0.04 }, [0.05, 0.07, -0.075]],
    ['torus', { major: 0.12, minor: 0.02 }, [0.12, 0.02, 0]],
  ]) {
    const program = compileField({
      fieldVersion: 1,
      channels: { center: [0, 1.3, -0.15], turn: [8, 0, 0] },
      root: { type, params, transform: { translate: 'center', rotate: 'turn' } },
    })
    const g = program.groups[0], shape = g.shapes[0]
    const local = new Vector3(...point)
    const fixed = local.clone().applyQuaternion(shape.quat).add(shape.center)
    for (const yaw of [0, 45, 90, 180, -130]) {
      program.update({ center: [0.2, 1.4, 0.25], turn: [24, yaw, 0] })
      const q = new Vector3(), rot = new Quaternion(), rest = new Vector3()
      hairFrameAt(g, local.clone().applyQuaternion(shape.quat).add(shape.center), q, rot, rest)
      assert.ok(q.distanceTo(local) < 1e-6, type + ' local paint')
      assert.ok(rest.distanceTo(fixed) < 1e-6, type + ' rest paint')
      assert.ok(Math.abs(Math.abs(rot.dot(shape.quat)) - 1) < 1e-6)
    }
  }
})
