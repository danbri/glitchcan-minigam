import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Ray, Vector3 } from 'three'
import { adults, greeting, landmarks } from '../scripts/fields/greeting.mjs'
import { bipedLengths } from '../src/engine/characters/biped.js'
import { compileField } from '../src/engine/field-program.js'
import { intersectField, primitiveDistance, sampleField } from '../src/engine/field-sample.js'

const views = ['surface', 'fat', 'muscle', 'skeleton']
const worldPoint = (adult, point) => new Vector3(...point).multiplyScalar(adult.height).add(new Vector3(adult.x, 0, 0))

test('both greeting figures use the biped limb lengths', () => {
  assert.equal(adults.length, 2)
  const bones = [
    ['hip', 'knee', 'thigh'],
    ['knee', 'ankle', 'shin'],
    ['shoulder', 'elbow', 'upperArm'],
    ['elbow', 'wrist', 'foreArm'],
  ]
  for (const adult of adults) {
    const lengths = bipedLengths(adult.height, adult.build)
    const { limbs } = landmarks(adult)
    assert.deepEqual(limbs.map(limb => limb.s).sort(), [-1, 1])
    for (const limb of limbs) {
      for (const [start, end, bone] of bones) {
        const distance = worldPoint(adult, limb[start]).distanceTo(worldPoint(adult, limb[end]))
        assert.ok(Math.abs(distance - lengths[bone]) < 1e-6, `${adult.name} side ${limb.s} ${bone}: ${distance} m`)
      }
    }
  }
})

test('the right hand greets and the rest figure shifts onto the left foot', () => {
  const saluting = adults.find(adult => adult.raised)
  const resting = adults.find(adult => !adult.raised)
  assert.ok(saluting && resting)
  for (const adult of [saluting, resting]) {
    for (const limb of landmarks(adult).limbs) {
      const raised = adult === saluting && limb.s === -1
      const free = adult === resting && limb.s === -1
      assert.equal(limb.up, raised)
      assert.equal(limb.free, free)
      const wristRise = limb.wrist[1] - limb.shoulder[1]
      assert.ok(raised ? wristRise > 0.03 : wristRise < -0.15, `${adult.name} side ${limb.s} wrist height`)
      const ankleRise = limb.ankle[1] - bipedLengths(1, adult.build).ankle
      assert.ok(free ? ankleRise > 0.005 : Math.abs(ankleRise) < 0.005, `${adult.name} side ${limb.s} ankle height`)
    }
  }
})

test('both extensor attachments meet each patella without a step along its front', () => {
  const muscle = compileField(greeting('muscle'))
  const skeleton = compileField(greeting('skeleton'))
  for (const adult of adults) for (const { knee, s } of landmarks(adult).limbs) {
    const origin = worldPoint(adult, knee)
    const label = adult.name + ' side ' + s
    const runs = []
    let last = null
    for (let mm = 50; mm >= -50; mm--) {
      const ray = new Ray(origin.clone().add(new Vector3(0, mm / 1000, 0.25)), new Vector3(0, 0, -1))
      const hit = intersectField(muscle, ray)
      assert.ok(hit, label)
      if (last !== null) assert.ok(Math.abs(hit.distance - last) < 0.003, label + ' at ' + mm + ' mm')
      last = hit.distance
      // Same nearest primitive used by the chalk plate. The patella is
      // an ellipsoid and the two tendinous structures are tapered strokes.
      let best = Infinity, shape
      for (const part of hit.group.shapes) {
        const d = primitiveDistance(part, hit.point)
        if (d < best) { best = d; shape = part }
      }
      if (!runs.length || runs.at(-1) !== shape) runs.push(shape)
      if (mm === 0) {
        const bone = intersectField(skeleton, ray)
        assert.ok(bone && Math.abs(bone.distance - hit.distance) < 0.001, label + ' patella registration')
      }
    }
    assert.equal(runs.length, 3, label)
    assert.equal(runs[1].type, 'ellipsoid')
    assert.ok(runs[0].a && runs[2].a && runs[0].color.equals(runs[2].color), label)
  }
})

for (const view of views) {
  test(`${view} field has adult-scale bounds and a raised free heel`, () => {
    const field = compileField(greeting(view))
    const bounds = new Box3()
    for (const { min, max } of field.groups) {
      assert.ok([...min.toArray(), ...max.toArray()].every(Number.isFinite))
      assert.ok(max.x > min.x && max.y > min.y && max.z > min.z)
      bounds.union(new Box3(min, max))
    }
    const height = Math.max(...adults.map(adult => adult.height))
    const size = bounds.getSize(new Vector3())
    assert.ok(Math.abs(bounds.min.y) < 0.025, 'field reaches the floor')
    assert.ok(Math.abs(bounds.max.y - height) < 0.1 * height, 'field reaches adult stature')
    assert.ok(size.x > 0.55 * height && size.x < 1.15 * height, 'pair width')
    assert.ok(size.z > 0.12 * height && size.z < 0.5 * height, 'pair depth')
    for (const adult of adults) {
      for (const limb of landmarks(adult).limbs) {
        const origin = worldPoint(adult, limb.ankle)
        origin.y = -0.1
        origin.z -= 0.01 * adult.height
        const heel = intersectField(field, new Ray(origin, new Vector3(0, 1, 0)))
        const label = `${adult.name} side ${limb.s}`
        assert.ok(heel, `${label} heel is present`)
        assert.ok(limb.free ? heel.point.y > 0.012 : Math.abs(heel.point.y) < 0.008, `${label} heel height`)
      }
    }
  })

  test(`${view} raised hand has four separated fingers above the palm`, () => {
    const field = compileField(greeting(view))
    const adult = adults.find(adult => adult.raised)
    const { wrist } = landmarks(adult).limbs.find(limb => limb.up)
    // Scan across the fingers at several heights, projecting through the hand's depth.
    // Count solid runs with air between them and at both ends of the scan.
    const separatedRows = [0.066, 0.07, 0.074, 0.078, 0.082].filter(y => {
      let fingers = 0
      let wasSolid = false
      for (let column = -45; column <= 45; column++) {
        const solid = [0, 0.002, 0.004, 0.006, 0.008, 0.01, 0.012, 0.014].some(z =>
          sampleField(field, worldPoint(adult, [wrist[0] + column * 0.001, wrist[1] + y, wrist[2] + z])) < -0.0005)
        if (column === -45 && solid) return false
        if (solid && !wasSolid) fingers++
        wasSolid = solid
      }
      return fingers === 4 && !wasSolid
    })
    assert.ok(separatedRows.length >= 2, 'four fingers with visible air gaps across more than one slice')
  })
}
