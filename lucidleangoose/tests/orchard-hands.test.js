import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dressSource } from '../scripts/heath-wardrobe.mjs'
import { ana } from '../scripts/heath-presets.mjs'
import { soleDrop } from '../src/engine/characters/reflex-balance.js'
import { RADIUS } from '../src/engine/fruit-contact.js'
import { grasp } from '../src/engine/orchard.js'
import { orchardHands } from '../src/engine/orchard-hands.js'

const study = (file) => readFileSync(new URL('../docs/studies/' + file, import.meta.url))
const body = dressSource(study('picture-house/heath-human-F.bin').buffer, ana.form, 'denim', ana.id)
const hand = study('hands/hand-F.bin')
const { bytes, indices, start, pose } = orchardHands(body, hand.buffer)
const count = hand.readUInt32LE(4)
const side = (i) => Math.sign(hand.readInt16LE(12 + 40 * i + 6))

test('The hand study replaces both palms and joins the original wrist seams', () => {
  assert.equal(start, body.bytes.length / 24)
  assert.equal(bytes.length, body.bytes.length + 24 * count)
  const wrist = new Set()
  const key = (i) => bytes.slice(24 * i, 24 * i + 8).join()
  const open = pose(0)
  for (let i = 0; i < count; i++) {
    if (open[8 * i + 3] === 0) wrist.add(key(start + i))
  }
  const cut = new DataView(bytes.buffer)
  const seams = new Set()
  for (const i of indices) {
    assert.ok(i < start + count)
    if (i >= start || cut.getInt16(24 * i + 2, true) >= 8000 || bytes[24 * i + 20] <= 160) continue
    const layer = cut.getInt16(24 * i + 6, true)
    if (Math.abs(layer) >= 18) continue // cuff
    // Only the old seam vertices may still be in use.
    assert.ok(wrist.has(key(i)))
    seams.add(Math.sign(layer))
  }
  assert.equal(seams.size, 2)
  const faces = hand.readUInt32LE(8)
  for (let i = 0; i < faces; i++)
    assert.equal(indices[indices.length - faces + i], start + hand.readUInt32LE(12 + 40 * count + 4 * i))
})

test('The five pads close around the solved contact point with the thumb opposite the fingers', () => {
  const centre = grasp([0, 0, 0])
  centre[1] -= soleDrop
  const open = pose(0).slice()
  const half = pose(0.5).slice()
  const closed = pose(1)
  assert.equal(closed.length, count * 8)
  const pads = [3, 6, 9, 12, 15].map((bone) => {
    const vertices = []
    for (let i = 0; i < count; i++) {
      if (side(i) > 0 && hand[12 + 40 * i + 32] === bone) vertices.push(8 * i)
    }
    return vertices
  })
  for (const [digit, pad] of pads.entries()) {
    const gap = (p) =>
      Math.min(
        ...pad.map((i) => Math.hypot(p[i] - centre[0], p[i + 1] - centre[1], p[i + 2] - centre[2])),
      )
    assert.ok(gap(open) > gap(half) && gap(half) > gap(closed))
    assert.ok(Math.abs(gap(closed) - RADIUS) < 0.001)
    const z = pad.reduce((sum, i) => sum + closed[i + 2], 0) / pad.length
    assert.ok(digit === 4 ? z < centre[2] : z > centre[2])
  }
  for (let i = 0; i < count; i++) {
    const o = 8 * i
    const length = Math.hypot(closed[o + 4], closed[o + 5], closed[o + 6])
    assert.ok(length > 0.9 && length < 1.01)
    if (side(i) < 0) assert.deepEqual(closed.subarray(o, o + 8), open.subarray(o, o + 8))
  }
  assert.deepEqual(pose(0), open)
})
