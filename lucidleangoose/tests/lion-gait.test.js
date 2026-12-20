import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gallop, period, stride, duty, unpackLion } from '../docs/studies/picture-house/lion-gait.js'

const bytes = readFileSync(new URL('../docs/studies/picture-house/lion.bin', import.meta.url))
const { rest, vertices } = unpackLion(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
)
const samples = 500

test('Rotary gallop has two flights, four distinct footfalls and a balanced impulse', () => {
  let flights = 0,
    load = 0,
    previous = true
  let minCurl = Infinity,
    maxCurl = -Infinity
  const strikes = []
  let old
  for (let i = 0; i <= samples; i++) {
    const { feet, matrices } = gallop(rest, (period * i) / samples)
    const supported = feet.some((foot) => foot.t <= duty)
    if (previous && !supported) flights++
    previous = supported
    for (const foot of feet) {
      assert.equal(foot.shortfall, 0)
      if (i < samples) load += foot.force / samples
      if (i > 0 && foot.t <= duty && old.feet.find((f) => f.joint === foot.joint).t > duty)
        strikes.push(foot.joint)
    }
    const curl = Math.atan2(matrices[17], matrices[16]) - Math.atan2(matrices[65], matrices[64])
    minCurl = Math.min(minCurl, curl)
    maxCurl = Math.max(maxCurl, curl)
    // Check phase wrap as well as the airborne to stance transitions.
    if (old)
      for (let j = 0; j < matrices.length; j += 16) {
        const delta = Math.hypot(matrices[j] - old.matrices[j], matrices[j + 1] - old.matrices[j + 1])
        assert.ok((delta * samples) / period < 42, 'Joint ' + j / 16 + ' jumps at ' + i)
      }
    old = { feet, matrices }
  }
  assert.equal(flights, 2)
  assert.deepEqual(strikes, [16, 27, 43, 22])
  assert.ok(Math.abs(load - 1) < 0.0001)
  assert.ok(maxCurl - minCurl > 1)
})

// Read the same packed coordinates, joint slots and weights as WGSL. Evaluate
// all candidate pad vertices for clearance. For slip, follow one fixed piece
// of skin per paw instead of moving to a new minimum at each sample.
function padVertices() {
  const list = [[], [], [], []]
  for (let i = 0; i < vertices.byteLength; i += 32) {
    const at = vertices.byteOffset + i
    const [x, y, z] = Array.from(new Int16Array(vertices.buffer, at, 3), (n) => n / 20000)
    if (y > 0.16) continue
    const ids = new Uint8Array(vertices.buffer, at + 20, 4)
    const weights = Array.from(new Uint16Array(vertices.buffer, at + 24, 4), (n) => n / 65535)
    const leg = x > 0 ? (z > 0 ? 0 : 1) : z < 0 ? 2 : 3
    list[leg].push({ x, y, z, ids, weights })
  }
  return list.map((a) => a.sort((a, b) => a.y - b.y))
}

function component(v, m, axis) {
  let p = 0
  for (let j = 0; j < 4; j++) {
    const k = v.ids[j] * 16 + axis
    p += v.weights[j] * (m[k] * v.x + m[k + 4] * v.y + m[k + 8] * v.z + m[k + 12])
  }
  return p
}

test('Skinned paw surfaces land once each and travel with the floor', (t) => {
  const pads = padVertices(),
    anchors = [],
    plants = [0, 0, 0, 0],
    touching = []
  let slip = 0,
    vertical = 0,
    penetration = 0
  for (let i = 0; i < samples; i++) {
    // Begin in the extended flight to count each touchdown exactly once.
    const phase = i / samples - 0.076
    const { feet, matrices } = gallop(rest, phase * period)
    feet.forEach((foot, k) => {
      const pad = pads[k]
      let bottom = Infinity
      for (const v of pad) bottom = Math.min(bottom, component(v, matrices, 1))
      penetration = Math.max(penetration, -bottom)
      if (!touching[k] && bottom < 0.001) plants[k]++
      touching[k] = bottom < 0.001
      if (foot.t > duty) return
      vertical = Math.max(vertical, Math.abs(bottom))
      const x = component(pad[0], matrices, 0) + stride * phase
      const z = component(pad[0], matrices, 2)
      anchors[k] ??= [x, z]
      slip = Math.max(slip, Math.hypot(x - anchors[k][0], z - anchors[k][1]))
    })
  }
  t.diagnostic(JSON.stringify({ samples, plants, slip, vertical, penetration }))
  assert.deepEqual(plants, [1, 1, 1, 1])
  assert.ok(vertical < 0.0002)
  assert.ok(penetration < 0.0002)
  assert.ok(slip < 0.0001)
})
