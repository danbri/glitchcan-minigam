import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fieldKinds, packField} from '../src/engine/characters/heath-field.js'
import {heathOutfit} from '../src/engine/characters/heath-outfits.js'

const recordFloats = 24
const zero = [0, 0, 0]
const typesByCode = ['ellipsoid', 'taper', 'cone', 'cylinder', 'box', 'torus']
const finishesByCode = [
  'rubber', 'cloth', 'suit', 'suitLeg', 'fitting', 'shell', 'mask',
  'visor', 'lamp', 'paint', 'band', 'cape', 'boot',
]
// Packed channel IDs drive the GPU anchor switch, independently of field traversal order.
const bodyByCode = [
  'root', 'pelvis', 'chest', 'neck', 'head', 'capAt', 'pelvisAt', 'chestAt',
  'waist', 'hem', 'bagAt', 'packAt', 'collarAt', 'beltAt', 'lampAt', 'bandAt', 'capeAt',
]
const limbByCode = [
  'Hip', 'Knee', 'Ankle', 'Heel', 'Toe', 'Shoulder', 'Elbow', 'Wrist',
  'Hand', 'Calf', 'Shin', 'PistonA', 'PistonB', 'ClawA', 'ClawB',
]

function unpackChannel(id) {
  assert.ok(Number.isInteger(id))
  if (Math.abs(id) < 32) return bodyByCode[id]
  const limb = limbByCode[Math.abs(id) - 32]
  assert.ok(limb, `Invalid packed limb channel ${id}`)
  return (id < 0 ? 'l' : 'r') + limb
}

function record(data, index) {
  const start = index * recordFloats
  return Array.from(data.subarray(start, start + recordFloats))
}

function close(actual, expected, label) {
  const tolerance = Math.max(1e-8, 5e-7 * Math.abs(expected))
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: got ${actual}, expected ${expected}`)
}

function closeVector(actual, expected, label) {
  assert.equal(actual.length, expected.length, label)
  actual.forEach((value, index) => close(value, expected[index], `${label}[${index}]`))
}

function verifyEndpoint(packed, endpoint, frame, label) {
  const channel = unpackChannel(packed[3])
  if (typeof endpoint === 'string') {
    assert.equal(channel, endpoint, label)
    assert.deepEqual(packed.slice(0, 3), zero, label)
  } else {
    assert.equal(channel, frame ?? 'root', label)
    closeVector(packed.slice(0, 3), endpoint ?? zero, label)
  }
}

test('Heath packs a complete header and contiguous primitive range for every part and form', () => {
  assert.deepEqual(fieldKinds, ['casual', 'coat', 'loper', 'glider', 'android', 'exo'])
  for (const kind of fieldKinds) {
    for (const form of ['M', 'F']) {
      const groups = heathOutfit(kind, form)
      const data = Float32Array.from(packField(groups, form))
      const shapeCount = groups.reduce((count, group) => count + group.shapes.length, 0)
      assert.equal(data.length, (groups.length + shapeCount) * recordFloats)
      let nextShape = groups.length
      for (const [index, group] of groups.entries()) {
        const label = `${kind} ${form} ${group.part}`
        const [start, count, blend, total, male, ...padding] = record(data, index)
        assert.equal(start, nextShape, label)
        assert.equal(count, group.shapes.length, label)
        close(blend, group.k, label)
        assert.equal(total, groups.length, label)
        assert.equal(male, form === 'M' ? 1 : 0, label)
        assert.deepEqual(padding, Array(19).fill(0), label)
        nextShape += count
      }
      assert.equal(nextShape, data.length / recordFloats)
    }
  }
})

test('Heath packs authored shape parameters and signed joint channels for both forms', () => {
  for (const kind of fieldKinds) {
    for (const form of ['M', 'F']) {
      const groups = heathOutfit(kind, form)
      const data = Float32Array.from(packField(groups, form))
      for (const [index, group] of groups.entries()) {
        const [start] = record(data, index)
        for (const [shapeIndex, shape] of group.shapes.entries()) {
          const label = `${kind} ${form} ${group.part}[${shapeIndex}]`
          const row = record(data, start + shapeIndex)
          verifyEndpoint(row.slice(0, 4), shape.a ?? shape.offset, shape.frame, label + ' start')
          verifyEndpoint(row.slice(4, 8), shape.b, shape.frame, label + ' end')
          closeVector(row.slice(8, 11), shape.radii ?? zero, label + ' radii')
          close(row[11], shape.round, label + ' rounding')
          closeVector(row.slice(12, 15), shape.rgb, label + ' RGB')
          assert.equal(finishesByCode[row[15]], shape.finish, label)
          closeVector(row.slice(16, 19), shape.rotation.map(angle => angle * Math.PI / 180), label + ' radians')
          close(row[19], shape.emit, label + ' emission')
          assert.equal(typesByCode[row[20]], shape.type, label)
          closeVector(row.slice(21, 23), [shape.r1, shape.r2], label + ' radius pair')
          assert.equal(row[23], 0, label)
        }
      }
    }
  }
})
