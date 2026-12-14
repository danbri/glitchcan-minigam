import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }
import { compileField } from '../src/engine/field-program.js'
import { gait } from '../src/worlds/gait.js'
import { applyFlightPose } from '../src/worlds/flight-pose.js'

const pose = { tail: Array(14) }
function rig() {
  const field = compileField(squibb)
  const shapes = field.groups.flatMap((g) => g.shapes)
  const wings = shapes.filter((s) => s.layerId.startsWith('/Wings/'))
  const claws = shapes.filter((s) => s.layerId.endsWith('/Talon') && s.size.z < 0.0021)
  const at = (f) => {
    const s = { ...squibb.channels, ...gait(0.7) }
    applyFlightPose(s, pose, f)
    field.update(s)
    return s
  }
  return { wings, claws, at }
}
const end = (shape, k = 1) =>
  new Vector3(0, shape.size.y * k, 0).applyQuaternion(shape.quat).add(shape.center)
const key = (p) =>
  p
    .toArray()
    .map((v) => Math.round(v * 1e5))
    .join('/')

test('The SDF fan opens around each wrist and its skin stays sewn to every digit through a full stroke', () => {
  const { wings, at } = rig()
  const skin = wings.filter((s) => s.type === 'membrane')
  const struts = wings.filter((s) => s.layerId.endsWith('/WingDigit'))
  const tips = wings.filter((s) => s.layerId.endsWith('/WingClaw'))
  assert.equal(struts.length, 64)
  assert.equal(tips.length, 24)
  const width = () =>
    Math.max(...wings.map((s) => s.bounds.max.x)) - Math.min(...wings.map((s) => s.bounds.min.x))
  at({ weight: 0 })
  assert.ok(width() < 12)
  at({ air: 1, power: 0 })
  assert.ok(width() > 21)
  let low = Infinity,
    high = -Infinity
  for (let i = 0; i <= 36; i++) {
    const air = Math.min(i / 12, 1)
    const flap = (i * Math.PI) / 12
    at({ air, power: 1, flap, time: i / 24 })
    const vertices = new Set()
    for (const { a, b, c } of skin) {
      assert.ok(a.clone().sub(b).cross(c.clone().sub(b)).length() > 0.001, 'collapsed membrane')
      for (const v of [a, b, c]) vertices.add(key(v))
    }
    for (const strut of struts)
      for (const side of [-1, 1]) {
        assert.ok(vertices.has(key(end(strut, side))), 'detached rib')
      }
    if (air === 1) {
      low = Math.min(low, tips[2].center.y)
      high = Math.max(high, tips[2].center.y)
    }
    if (air <= 0.6) assert.ok(wings.every((s) => s.bounds.min.y > 0))
  }
  assert.ok(high - low > 12)
  at({ air: 1, power: 0.9, bank: 0.5, flap: Math.PI / 2 })
  assert.ok(Math.abs(tips[2].center.y - tips[14].center.y) > 0.5)
})

test('Landing compression and summit display keep all sixteen talons planted while the throat rises', () => {
  const { claws, at, wings } = rig()
  assert.equal(claws.length, 16)
  const crouch = at({ crouch: 1 })
  const contacts = claws.map((s) => end(s))
  assert.ok(contacts.every((p) => p.y >= 0 && p.y < 0.02))
  const threat = at({ display: 1, time: 1 })
  assert.ok(threat.head[1] > crouch.head[1] + 2)
  assert.ok(threat.headTurn[0] < -20 && Math.abs(threat.headTurn[1]) <= 25)
  assert.equal(threat.jaw, 1)
  assert.ok(Math.max(...wings.map((s) => s.bounds.max.x)) > 8.2)
  assert.ok(wings.every((s) => s.bounds.min.y > 0))
  for (const [i, s] of claws.entries()) assert.ok(end(s).distanceTo(contacts[i]) < 1e-7)
  at({ air: 1, power: 1, flap: Math.PI / 4, time: 1 })
  assert.ok(claws.every((s) => end(s).y > 0.35))
})

test('Walk and flight mix without shortening tail links or feeding the pose back into the saved graph', () => {
  const saved = structuredClone(squibb.channels)
  const idle = { ...squibb.channels, ...gait(1) }
  const values = structuredClone(idle)
  applyFlightPose(idle, pose, { weight: 0, air: 1 })
  assert.deepEqual(idle, values)
  for (let i = 1; i <= 50; i++) {
    const s = { ...squibb.channels, ...gait(1) }
    applyFlightPose(s, pose, {
      weight: i / 50,
      air: i / 50,
      flap: i * 0.2,
      pitch: 0.45,
      bank: -0.51,
      power: 0.9,
      time: i / 25,
    })
    for (let j = 1; j < 14; j++) {
      const a = new Vector3(...s['tail' + (j - 1)]),
        b = new Vector3(...s['tail' + j])
      assert.ok(Math.abs(a.distanceTo(b) - 0.68) < 1e-7)
    }
  }
  assert.deepEqual(squibb.channels, saved)
})

test('The flight hand retains its local bindings when instanced separately in the editor', () => {
  // The editor captures literal parameters from a live call. A reference
  // to an outer caller would leave the independent instance unbound.
  const samples = new Map()
  const field = compileField(squibb, { samples })
  const signals = { ...squibb.channels, ...gait(0.7) }
  applyFlightPose(signals, pose, { air: 1, power: 1, flap: Math.PI / 3 })
  field.update(signals)
  const params = samples.get('WingForearm')()
  const root = { type: 'ref', id: 'WingForearm', params }
  const arm = compileField({ ...squibb, root })
  assert.ok(arm.groups.some((g) => g.shapes.some((s) => s.type === 'membrane')))
})
