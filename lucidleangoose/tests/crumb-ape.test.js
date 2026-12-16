import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { apeField } from '../scripts/fields/crumb-ape.mjs'
import { transition } from '../scripts/ape-bench.mjs'
import { apeMass, apePace, streetApeBody } from '../src/worlds/crumb-ape-body.js'
import { crumbleBody, createCrumbleC, crumbleChannels } from '../src/worlds/crumble-c-body.js'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'

function baked() {
  return JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape.json', import.meta.url)))
}

test('street study owns its gait and persists the same anatomy as the solver', () => {
  const doc = baked()
  assert.deepEqual(doc, JSON.parse(JSON.stringify(apeField())))
  const a = streetApeBody()
  assert.deepEqual(a, doc.physics.anatomy)
  apePace(a.gait, 3.1)
  assert.notEqual(a.gait.stride, doc.physics.anatomy.gait.stride)
  assert.equal(a.trunk.mass, apeMass)
  assert.notEqual(a.trunk.mass, crumbleBody.trunk.mass)
  const { anatomy, soft, channels: { shapes } } = doc.physics
  const sim = createCrumbleC({ body: anatomy, soft })
  assert.deepEqual(crumbleChannels(sim, {}, shapes), doc.channels)
  assert.ok(sim.fat.every(f => Math.abs(f.home[1] - f.p[1]) < 0.04))
  const program = compileField(doc)
  for (const g of program.groups) for (const shape of g.shapes) {
    assert.ok(shape.center.toArray().every(Number.isFinite), shape.id)
  }
})

test('the central knuckles and heels approach the support plane in the settled field', () => {
  const doc = baked(), program = compileField(doc)
  const shapes = new Map(program.visibleGroups.flatMap(g => g.shapes.map(s => [s.id, s])))
  for (const s of ['L', 'R']) {
    for (const part of ['kn1', 'kn2', 'kn3', 'heel']) {
      const { x, z } = shapes.get(part + s).center
      const h = intersectField(program, new Ray(new Vector3(x, -0.08, z), new Vector3(0, 1, 0)))
      assert.ok(h && Math.abs(h.point.y) < 0.003, part + s)
      assert.equal(h.group.shapes[0].layerId, (part === 'heel' ? '/Foot' : '/Palm') + s)
    }
  }
})

test('a street ape accelerates, turns and stops without losing trunk height', () => {
  const result = transition(72, 3.1, 0.5)
  assert.ok(result.minY > 0.9 && result.maxY < 1.1)
  assert.ok(result.meanBW > 0.98 && result.meanBW < 1.02)
  assert.ok(result.below2PctMs < 100)
  assert.ok(Math.abs(result.yaw - 1) < 1e-6)
})
