import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import doc from '../public/wildlife/gull.json' with { type: 'json' }
import { compileField } from '../src/engine/field-program.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'
import { gullPose, gullPerchHeight } from '../src/worlds/gull-pose.js'

const rig = () => {
  const p = compileField(doc)
  const shapes = p.groups.flatMap((g) => g.shapes)
  const wings = shapes.filter((o) => o.layerId.startsWith('/Wings/'))
  const width = () =>
    Math.max(...wings.map((o) => o.bounds.max.x)) - Math.min(...wings.map((o) => o.bounds.min.x))
  return { p, width, wings, shapes, pose: (opts) => p.update(gullPose(opts)) }
}
test('Herring gull is portable and the mirrored feather layers have actual SDF surfaces', () => {
  const { p, width } = rig()
  assert.deepEqual(
    sexprToScene(readFileSync(new URL('../public/wildlife/gull.sexpr', import.meta.url), 'utf8')),
    doc,
  )
  assert.ok(p.groups.length <= 40 && width() > 1.47 && width() < 1.55)
  // Neck, keel and rump are a continuous volume in flight.
  for (let i = 0; i < 80; i++) {
    const z = -0.19 + i * 0.005
    assert.ok(sampleField(p, new Vector3(0, 0.012 + Math.max(0, z - 0.08) * 0.35, z)) < 0)
  }
  p.setLayerSolo('/Wings/Wing/Primaries')
  assert.equal(p.visibleGroups.length, 2)
  assert.ok(p.visibleGroups.every((g) => g.shapes.length === 10))
  assert.ok(p.visibleGroups[0].min.x > 0 && p.visibleGroups[1].max.x < 0)
})
test('Wrist flex lags the shoulder and left and right primary tips trim independently in a bank', () => {
  const { pose, wings } = rig()
  const tips = wings.filter((s) => s.layerId.endsWith('/Mirrors'))
  let low = Infinity,
    high = -Infinity
  for (let i = 0; i < 36; i++) {
    pose({ time: i / 60, phase: (2 * Math.PI * i) / 36, power: 1, bank: 0.32 })
    for (const s of tips) {
      low = Math.min(low, s.center.y)
      high = Math.max(high, s.center.y)
    }
  }
  assert.ok(high - low > 0.65)
  pose({ power: 0, bank: 0.7 })
  assert.ok(Math.abs(tips[0].center.y - tips[5].center.y) > 0.06)
  const upper = gullPose({ power: 1, phase: 0 })
  const lag = gullPose({ power: 1, phase: 0.58 })
  assert.ok(upper.portWing[2] > lag.portWing[2] && upper.portHand[2] < lag.portHand[2])
})
test('Folding the wings stows the tips and plants both pink webbed feet on the same plane', () => {
  const { p, pose, width, shapes } = rig()
  const toes = shapes.filter((s) => s.layerId.endsWith('/Palm'))
  for (let i = 0; i <= 32; i++) {
    pose({ fold: i / 32, power: 0.45 })
    for (const o of toes) assert.ok(o.bounds.min.y >= -gullPerchHeight - 0.003)
    if (i === 0) assert.ok(toes.every((s) => s.bounds.min.y > -0.06))
  }
  assert.ok(width() < 0.22)
  for (const side of [1, -1]) {
    const ray = new Ray(new Vector3(side * 0.03, -0.4, 0), new Vector3(0, 1, 0))
    const contact = intersectField(p, ray)
    assert.equal(contact.group.shapes[0].layerId, '/Feet/Palm')
    assert.ok(Math.abs(contact.point.y + gullPerchHeight) < 0.001)
  }
})
