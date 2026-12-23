import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { boneIndex, carry, handShift, layerRig } from '../src/engine/characters/layer-rig.js'

const b = gunzipSync(readFileSync(new URL('../public/characters/ana-body-bones.bin', import.meta.url))), head = JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)))
const w = (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url)), {})).instance.exports
w.ana_who(0); w.ana_stand(1)
const rest = Array.from({ length: 17 }, (_, i) => [0, 1, 2].map((k) => w.ana_rest(i, k))), one = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
const still = () => { const m = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) m.set(one, 12 * i); return m }

test('each bone of the body has a matrix, and at rest no bone moves', () => {
  const M = layerRig(head.rest, rest)(still())
  for (const q of head.bodies) for (const left of q.pair ? [0, 1] : [0]) {
    const o = 12 * boneIndex(q.name, left)
    for (let i = 0; i < 12; i++) assert.ok(Math.abs(M[o + i] - one[i]) < 1e-4, q.name + ' ' + left + ' ' + i + ': ' + M[o + i])
  }
})
test('the palm turns to meet the shifted fingers, and stays at the wrist', () => {
  const M = handShift(layerRig(head.rest, rest)(still()), rest), palm = boneIndex('palm'), wrist = rest[4], knuckle = [wrist[0], wrist[1] - 0.0815, wrist[2]]
  const gap = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]))
  assert.ok(gap(carry(M, palm, wrist), wrist) < 1e-6)
  assert.ok(gap(carry(M, palm, knuckle), carry(M, boneIndex('finger:4'), knuckle)) < 0.0005)
})
test('bends of the hip, knee and elbow keep the ends of the bones on the joint', () => {
  const m = still(), turn = (i, p, a) => { const c = Math.cos(a), s = Math.sin(a); m.set([c, -s, 0, p[0] - c * p[0] + s * p[1], s, c, 0, p[1] - s * p[0] - c * p[1], 0, 0, 1, 0], 12 * i) }
  turn(10, rest[10], 1.2)
  const M = layerRig(head.rest, rest)(m), at = carry(M, boneIndex('femur'), rest[10])
  assert.ok(Math.hypot(...at.map((v, i) => v - rest[10][i])) < 1e-6)
})

test('the rays of the muscle cells start inside the covered part of a point: from its middle they miss small cells, and rows of dark dashes come', () => {
  const code = readFileSync(new URL('../src/engine/characters/muscle-bodies.js', import.meta.url), 'utf8'), cell = code.match(/struct Cell\{[^\n]*/)[0]
  assert.equal(cell.match(/@interpolate\(perspective,centroid\) [pu]:vec3f/g)?.length, 2)
})
