import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dancingFace } from '../src/engine/ana/dance-face.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
import { RESTING } from '../docs/studies/faces/expressions.js'
import { Face, unpack } from '../docs/studies/faces/face.js'

const file = (f) => { const b = readFileSync(new URL('../docs/studies/faces/' + f, import.meta.url)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }

// Her face in the dance (src/engine/ana/dance-face.js), 3 minutes with a sure beat and a new phrase each 8 s.
test('the face of the dance: corners of the mouth up, never the same for long, looks round, blinks', () => {
  let r = 11; const random = () => (r = (r * 16807) % 2147483647) / 2147483647
  const common = file('face.bin'), f = Object.assign(new Face(common, file('ana.bin'), { age: 0.1 }), { openLook: true }), reflex = new Reflexes(f, 33), own = dancingFace(RESTING.Ana, random)
  const eye = [0, 1, 2].map((k) => (f.eyes[0].at[k] + f.eyes[1].at[k]) / 2), corners = [common.marks.corner, common.a.mirror[common.marks.corner]], [up, low] = f.pair[9], y = (i) => 1000 * f.pos[3 * i + 1]
  const seen = [], sizes = []; let looks = 0, was = null, blinks = 0, blink
  for (let i = 0; i < 180 * 30; i++) {
    own.step(1 / 30, { sure: 1, loud: 0.8, heard: true, style: String(Math.floor(i / 240)) })
    if (own.look && !was) looks++; was = own.look
    const g = own.look ?? [0, 0.12]; reflex.resting = own.resting; Object.assign(reflex.signal, own.mood, { free: !own.look, gaze: [eye[0] + 0.7 * Math.cos(g[0]), eye[1] - 0.7 * Math.sin(g[1]), eye[2] + 0.7 * Math.sin(g[0])] })
    reflex.step(1 / 60); reflex.step(1 / 60); f.step(1 / 60); f.step(1 / 60)
    if (reflex.blinks.at(-1) !== blink) { blink = reflex.blinks.at(-1); blinks++ }
    if (i > 150 && i % 15 === 0) { f.pose(); const middle = (y(up) + y(low)) / 2; seen.push(Math.min(...corners.map((c) => y(c) - middle))); sizes.push(own.resting.levatorAnguli[0]) }
  }
  const lowest = seen.slice().sort((a, b) => a - b)
  assert.ok(lowest[Math.floor(0.02 * lowest.length)] > 0, 'the lower corner against the middle of the lips, mm: ' + lowest[0])
  assert.ok(lowest.at(-1) < 4, 'not a grin, mm: ' + lowest.at(-1))
  for (let i = 0; i + 12 < sizes.length; i++) { const part = sizes.slice(i, i + 13); assert.ok(Math.max(...part) - Math.min(...part) > 0.01, 'the same smile for 6 s') }
  assert.ok(looks >= 6 && looks <= 12, 'looks round in 3 minutes: ' + looks); assert.ok(blinks > 25 && blinks < 75, 'blinks in 3 minutes: ' + blinks)
  console.log(`lower corner over the middle of the lips: least ${lowest[0].toFixed(1)}, middle ${lowest[lowest.length >> 1].toFixed(1)}, most ${lowest.at(-1).toFixed(1)} mm; looks round ${looks}, blinks ${blinks} in 3 minutes`)
})
