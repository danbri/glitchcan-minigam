import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unpack } from '../docs/studies/faces/face.js'
import { orchardFace, removeScanHead } from '../src/engine/orchard-face.js'
import { bough, harvest } from '../src/engine/orchard.js'
import { dressSource } from '../scripts/heath-wardrobe.mjs'

const load = (path) => {
  const data = readFileSync(new URL('../docs/studies/' + path, import.meta.url))
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
}
const create = () => orchardFace(...['face', 'ana'].map((k) => unpack(load('faces/' + k + '.bin'))))
test('A world-space target survives neck motion and each eye converges independently', () => {
  const { face, reflex, neck, observe } = create()
  const h = harvest({ observe })
  let maxError = 0,
    pitchLo = 1,
    pitchHi = -1,
    peak = 0,
    shuts = 0,
    converges = 0
  for (let i = 0; i < 16 * 60; i++) {
    h.advance(1 / 60)
    const [x, y, z] = face.gaze
    const { pitch, yaw, pivot, lift } = neck
    const { cos, sin, hypot } = Math
    const a = cos(pitch) * x - sin(pitch) * (y - pivot)
    const world = [
      cos(yaw) * a - sin(yaw) * z,
      pivot + lift + sin(pitch) * x + cos(pitch) * (y - pivot),
      sin(yaw) * a + cos(yaw) * z,
    ]
    maxError = Math.max(maxError, hypot(...world.map((v, j) => v - h.eye[j])))
    const [left, right] = face.eyes
    // The pupil stands 0.07 rad outward of the line of sight (wanted() in faces/face.js). The lines of sight must meet, not the pupils.
    const [sightL, sightR] = [left, right].map((e, k) => e.yaw - 0.07 * Math.sign(e.at[2] - [right, left][k].at[2]))
    if (sightL > sightR + 0.02) converges++
    if (left.closed && right.closed) shuts++
    pitchLo = Math.min(pitchLo, left.pitch)
    pitchHi = Math.max(pitchHi, left.pitch)
    peak = Math.max(peak, reflex.signal.effort)
  }
  console.log({ maxError, pitchLo, pitchHi, peak, shuts, converges, blinks: reflex.blinks })
  assert.equal(h.count, 6)
  assert.ok(maxError < 1e-12 && pitchHi - pitchLo > 0.4 && peak > 0.24 && shuts > 0 && converges > 880)
})
test('Time links track the same muscle history as live play and resets', () => {
  const run = (chunks) => {
    const a = create(),
      h = harvest({ observe: a.observe })
    for (const dt of chunks) h.advance(dt)
    a.face.pose()
    return [a.neck, a.face.pos, a.face.eyes]
  }
  assert.deepEqual(run([4]), run(Array(240).fill(1 / 60)))
})
test('Cut only the scan face and spare neck, keep curls and textured fringe', () => {
  const source = dressSource(load('picture-house/heath-human-F.bin'), 'F', 'denim', 'ana')
  const { bytes, indices } = removeScanHead(source),
    v = new DataView(bytes.buffer)
  let hair = 0,
    skin = 0
  for (const i of indices) {
    const d = i * 24,
      layer = Math.abs(v.getInt16(d + 6, true)) - 2
    if (v.getInt16(d + 2, true) < 14800) continue
    if (layer === 0 && v.getUint16(d + 12, true) < 0x36e0) hair++
    else if (layer === 0 || (layer - 16) >> 8 === 6) skin++
  }
  assert.ok(hair > 100)
  assert.equal(skin, 0)
  const fromScan = indices.filter((i) => i < source.bytes.length / 24)
  assert.ok(fromScan.length < source.indices.length)
  assert.ok(fromScan.length < indices.length)
})

test('Looking up and smiling requires settled fruit, including after a gust', () => {
  for (const strength of [0, 1]) {
    const a = create()
    const h = harvest({ strength, breeze: 3.5, observe: a.observe })
    let lowered = 0
    for (let j = 0; j < 18 * 60; j++) {
      h.advance(1 / 60)
      if (h.phase === 'lower') {
        const fruit = h.fruit.find((f) => f.state === 'held')
        const gap = Math.hypot(...fruit.p.map((x, i) => x - h.hand[i]))
        assert.ok(gap < 0.0001)
        lowered++
      }
    }
    assert.equal(h.count, 6 * strength)
    assert.equal(lowered > 0, !!strength)
    assert.equal(a.reflex.extra.zygomaticusMajor > 0, !!strength)
    assert.equal(Math.hypot(...h.eye.map((x, i) => x - bough[i])) < 0.001, !!strength)
  }
})
