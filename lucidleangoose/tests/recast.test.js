import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Euler, Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'
import { handFrame, landmarks } from '../scripts/fields/greeting.mjs'
import { portrait } from '../scripts/fields/portrait.mjs'
import { recastField, recastMoment } from '../scripts/fields/recast.mjs'

const moments = [recastMoment('A'), recastMoment('B')]

test('a straight wrist preserves finger spacing even when the arm points sideways', () => {
  for (const axis of [[1, 0, 0], [-0.32, 1, 0.1], [0.25, -0.95, 0.3]]) {
    const point = handFrame([0, 0, 0], 1, true, false, axis)
    const x = new Vector3(...point(1, 0, 0))
    const y = new Vector3(...point(0, 1, 0))
    const z = new Vector3(...point(0, 0, 1))
    assert.ok(y.distanceTo(new Vector3(...axis).normalize()) < 1e-10)
    assert.ok(Math.abs(x.length() - 1) < 1e-10 && Math.abs(x.dot(y)) < 1e-10)
    assert.ok(x.cross(y).distanceTo(z) < 1e-10)
  }
  assert.throws(() => handFrame([0, 0, 0], 1, true, false, [0, 0, 0]), RangeError)
  for (const headScale of [0, -1, NaN]) assert.throws(() => portrait({ profile: { headScale } }), RangeError)
})

test('each recast sitter lifts and rests while keeping their frame, head and stance', () => {
  assert.deepEqual(
    moments.map((pair) => pair.find((sitter) => sitter.raised).name),
    ['A', 'B'],
  )
  for (const [i, first] of moments[0].entries()) {
    const second = moments[1][i]
    const raised = first.raised ? first : second
    const resting = first.raised ? second : first
    assert.notEqual(first.raised, second.raised)
    for (const key of ['name', 'height', 'frame', 'tissue', 'profile']) {
      assert.deepEqual(first[key], second[key])
    }
    assert.deepEqual(first.pose.turn, second.pose.turn)
    const lifted = landmarks(raised),
      down = landmarks(resting)
    assert.ok(lifted.limbs[0].wrist[1] > lifted.limbs[0].shoulder[1])
    assert.ok(down.limbs[0].wrist[1] < down.root[1])
    for (const [side, limb] of lifted.limbs.entries()) {
      for (const key of ['hip', 'knee', 'ankle']) assert.deepEqual(limb[key], down.limbs[side][key])
    }
  }
})

test('the enlarged heads and aligned palms survive field export', () => {
  for (const sitter of moments.flat()) {
    const doc = recastField(sitter)
    const reference = recastField({ ...sitter, profile: { ...sitter.profile, headScale: 1 } })
    const skull = doc.defs[sitter.name + '_Skull'].transform
    const originalSkull = reference.defs[sitter.name + '_Skull'].transform
    assert.equal(skull.scale, sitter.profile.headScale)
    assert.ok(skull.scale > 1)
    assert.ok(skull.translate[1] < originalSkull.translate[1])
    assert.ok(
      Math.abs(skull.translate[1] + skull.scale * 0.061 - originalSkull.translate[1] - 0.061) < 1e-9,
    )

    const program = compileField(doc)
    const { limbs } = landmarks(sitter)
    for (const limb of limbs) {
      const side = limb.s < 0 ? 'R' : 'L'
      const palm = doc.defs[sitter.name + '_Palm' + side]
      const volume = (palm.child ?? palm).children[1]
      const rotation = volume.transform.rotate.map((v) => (v * Math.PI) / 180)
      const palmAxis = new Vector3(0, 1, 0).applyEuler(new Euler(...rotation, 'YXZ'))
      const forearm = new Vector3(...limb.wrist).sub(new Vector3(...limb.elbow)).normalize()
      assert.ok(Math.abs(palmAxis.dot(forearm)) > 0.999)

      const heelZ = -0.013
      const origin = new Vector3(
        sitter.height * (limb.ankle[0] + limb.s * heelZ * 0.13),
        -0.03,
        sitter.height * (limb.ankle[2] + heelZ),
      )
      const hit = intersectField(program, new Ray(origin, new Vector3(0, 1, 0)), { epsilon: 1e-6 })
      assert.ok(hit?.group.shapes[0].layerId.endsWith('_Foot' + side))
      assert.ok(Math.abs(hit.point.y) < 0.001)
    }
  }
})

test('the four projections share the recorded plate size', () => {
  const asset = (name) => new URL('../docs/studies/05-figures/recast-' + name, import.meta.url)
  const data = JSON.parse(readFileSync(asset('plates.json'), 'utf8'))
  assert.deepEqual(data.roles, [
    { raised: 'A', resting: 'B' },
    { raised: 'B', resting: 'A' },
  ])
  assert.ok(data.floorRow < data.height)
  assert.ok(data.pixelsPerMetre > 0)
  for (const view of Object.keys(data.views)) {
    for (const moment of [1, 2]) {
      const png = readFileSync(asset(`${view}-${moment}.png`))
      assert.equal(png.toString('ascii', 12, 16), 'IHDR')
      assert.equal(png.readUInt32BE(16), data.width)
      assert.equal(png.readUInt32BE(20), data.height)
    }
  }
})
