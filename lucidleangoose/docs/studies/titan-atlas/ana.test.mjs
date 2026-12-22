import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { costume, mark } from './ana.js'
import { Pilot } from './pilot.js'
import { materials } from '../../../scripts/heath-cut.mjs'

const scan = await readFile(new URL('../picture-house/heath-human-F.bin', import.meta.url))
const { bytes, indices } = costume(scan.buffer.slice(scan.byteOffset, scan.byteOffset + scan.length))

test('Heath cut contains the original UV portrait and planted flight boots', () => {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  assert.equal(bytes.length / 24, 25017)
  assert.equal(indices.length / 3, 41320)
  let face = 0
  const gear = new Set()
  const soles = [Infinity, Infinity]
  for (const i of new Set(indices)) {
    const offset = 24 * i
    const y = data.getInt16(offset + 2, true) * 0.0001
    const z = data.getInt16(offset + 4, true) * 0.0001
    const layer = Math.abs(data.getInt16(offset + 6, true)) - 2
    if (layer === 0 && y > 1.46) face++
    if (layer >= 16) gear.add(materials[(layer - 16) >> 8])
    if (data.getUint8(offset + 18) === 255) {
      const foot = Number(z > 0)
      soles[foot] = Math.min(soles[foot], y + mark[1])
    }
  }
  assert.ok(face > 200)
  for (const fabric of ['wool', 'metal', 'leather', 'cloth']) assert.ok(gear.has(fabric), fabric)
  for (const h of soles) assert.ok(Math.abs(h) < 1e-6)
})

test('Orbit and terrain sites keep their views, only Orchid Walk has Ana', () => {
  for (const mode of [1, 3, 5, 6]) {
    const pilot = new Pilot({ mode }, { landing: 0, bed: 0 })
    for (const name of ['ana', 'flight']) {
      pilot.jump(name)
      assert.equal(pilot.view, mode === 6 ? name : 'land')
    }
  }
})
