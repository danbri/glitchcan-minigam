import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { boneIndex, carry, layerRig } from '../src/engine/characters/layer-rig.js'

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
test('both palms and all phalanges keep the registration supplied by the moving figure', () => {
  const move = layerRig(head.rest, rest), skin = still()
  for (const offset of [0, -.004, -.008]) {
    for (const side of [0, 1]) {
      const palm = boneIndex('palm', side)
      for (let i = 0; i < 16; i++) skin[12 * (palm + i) + 3] = side ? 0 : offset
      const bones = move(skin)
      assert.deepEqual(bones.slice(12 * palm, 12 * (palm + 16)), skin.slice(12 * palm, 12 * (palm + 16)))
    }
  }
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

test('body scale changes the size of every derived bone without changing its rotation', () => {
  const move=layerRig(head.rest,rest), input=still()
  for (const [i,angle] of [[1,.6],[16,-.3],[3,.7],[9,-.8],[10,1.4],[11,-.9],[14,.4]]) {
    const c=Math.cos(angle), s=Math.sin(angle)
    input.set([c,-s,0,.1,s,c,0,-.3,0,0,1,.4],12*i)
  }
  const neutral=move(input).slice()
  for (const scale of [.91,1.08]) {
    const scaled=move(Float32Array.from(input,v=>v*scale))
    scaled.forEach((v,i)=>assert.ok(Math.abs(v-scale*neutral[i])<2e-6,'component '+i))
  }
})
