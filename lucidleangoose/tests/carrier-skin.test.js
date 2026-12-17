import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { bindFigure } from '../scripts/carriers/skin.mjs'
import { trial } from '../scripts/carriers/stride.mjs'
import { J } from '../src/engine/characters/gait.js'

const walk = new URL('../docs/studies/05-figures/walk/', import.meta.url)
const cast = JSON.parse(readFileSync(new URL('cast.json', walk)))
const boneCount = 14
const landmarks = ['hip', 'knee', 'ankle', 'shoulder', 'elbow', 'wrist']
const vec = (values) => new Vector3().fromArray(values)

function nearVector(actual, expected, label) {
  assert.ok(actual.distanceTo(expected) < 1e-6, `${label}: ${actual.toArray()} vs ${expected.toArray()}`)
}

test('all twelve carrier surfaces have valid headers, skin weights and triangle indices', () => {
  assert.equal(cast.length, 12)
  assert.equal(new Set(cast.map((profile) => profile.name)).size, cast.length)
  for (const profile of cast) {
    const { name, height, root, neck, limbs } = profile
    assert.ok(Number.isFinite(height) && height > 0, name)
    assert.deepEqual(limbs.map((limb) => limb.s).sort(), [-1, 1], name)
    for (const point of [root, neck, ...limbs.flatMap((limb) => landmarks.map((key) => limb[key]))]) {
      assert.ok(point.length === 3 && point.every(Number.isFinite), name)
    }
    for (const limb of limbs) assert.ok(Math.abs(limb.shoulder[1] - neck[1] + 0.02) < 1e-12, name)

    const bytes = readFileSync(new URL(`${name}.bin`, walk))
    assert.equal(bytes.toString('ascii', 0, 4), 'LGW1', name)
    const vertices = bytes.readUInt32LE(4)
    assert.ok(vertices > 0 && vertices <= 65535, name)
    const indexOffset = 8 + vertices * 12
    const indexBytes = bytes.length - indexOffset
    assert.ok(indexBytes > 0 && indexBytes % 6 === 0, name)
    const bones = new Set()
    for (let i = 8; i < indexOffset; i += 12) {
      const a = bytes[i + 9],
        b = bytes[i + 10],
        weight = bytes[i + 11]
      assert.ok(a < boneCount && b < boneCount, `${name} bone index`)
      if (weight < 255) bones.add(a)
      if (weight > 0) bones.add(b)
      const normal = Math.hypot(bytes.readInt8(i + 6), bytes.readInt8(i + 7), bytes.readInt8(i + 8))
      assert.ok(Math.abs(normal / 127 - 1) < 0.02, `${name} quantized normal`)
    }
    assert.equal(bones.size, boneCount, `${name} active bones`)
    const referenced = new Set()
    for (let i = indexOffset; i < bytes.length; i += 6) {
      const a = bytes.readUInt16LE(i),
        b = bytes.readUInt16LE(i + 2),
        c = bytes.readUInt16LE(i + 4)
      assert.ok(a < vertices && b < vertices && c < vertices, `${name} triangle index`)
      assert.ok(a !== b && b !== c && c !== a, `${name} repeated triangle index`)
      referenced.add(a).add(b).add(c)
    }
    assert.equal(referenced.size, vertices, `${name} referenced vertices`)
  }
})

test('skin pivots track the recorded joints and palm axes follow the load tips', () => {
  for (const profile of [cast[0], cast.at(-1)]) {
    const bind = bindFigure(profile),
      probes = []
    for (const [kg, strength] of [
      [0, 1],
      [8, 1],
      [8, 0.5],
    ]) {
      const { series } = trial(profile, { kg, strength, record: true })
      const middle = Math.floor(series.length / 2)
      probes.push(vec(series[middle].tips[0]))
      for (const index of [0, middle, series.length - 1]) {
        const frame = series[index],
          bones = bind(frame)
        assert.equal(bones.length, boneCount * 16)
        assert.ok(bones.every(Number.isFinite))
        const pos = (side, part) =>
          new Vector3().fromArray(frame.joints, 3 * J[side + part]).divideScalar(profile.height)
        const centres = []
        for (const limb of profile.limbs) {
          const left = limb.s > 0,
            side = left ? 'l' : 'r',
            offset = left ? 2 : 8
          const parts = ['Hip', 'Knee', 'Ankle', 'Shoulder', 'Elbow', 'Wrist']
          landmarks.forEach((key, i) => {
            const matrix = new Matrix4().fromArray(bones, (offset + i) * 16)
            const pivot = vec(limb[key]).applyMatrix4(matrix)
            nearVector(pivot, pos(side, parts[i]), `${profile.name} ${side}${parts[i]}`)
            if (key === 'shoulder') centres.push(pivot)
            if (key === 'wrist') {
              const axis = vec(limb.wrist).sub(vec(limb.elbow)).transformDirection(matrix)
              const liveAxis = vec(frame.tips[left ? 0 : 1])
                .divideScalar(profile.height)
                .sub(pos(side, 'Wrist'))
                .normalize()
              nearVector(axis, liveAxis, `${profile.name} ${side} palm axis`)
            }
          })
        }
        nearVector(
          centres[0].add(centres[1]).multiplyScalar(0.5),
          pos('l', 'Shoulder').add(pos('r', 'Shoulder')).multiplyScalar(0.5),
          `${profile.name} shoulder centre`,
        )
        if (kg === 0) {
          const span = pos('l', 'Wrist').x - pos('r', 'Wrist').x
          assert.ok(Math.abs(span - 0.46) < 0.01, `${profile.name} unloaded carry span`)
        }
      }
    }
    assert.ok(probes[0].distanceTo(probes[1]) > 1e-4, `${profile.name} loading changes the tip`)
    assert.ok(probes[1].distanceTo(probes[2]) > 1e-4, `${profile.name} capacity changes the loaded tip`)
  }
})
