import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { World, resolveGraph, Resolution } from '../src/engine/index.js'
import { SIZES } from '../src/engine/pace-plan.js'
import graph from '../public/mobile.json' with { type: 'json' }

test('Resolve forward parent references and typed arguments without mutating the source', () => {
  const original = structuredClone(graph)
  const nodes = resolveGraph(graph)
  assert.equal(nodes[0].id, 'carousel')
  assert.equal(nodes[1].id, 'craft')
  const moon = nodes.find((n) => n.id === 'moon')
  assert.equal(moon.body.mass, 0.25)
  assert.equal(moon.graph.nodes.marble.color, '#eee5ff')
  assert.deepEqual(graph, original)
})
test('Reject broken links, cycles, invalid transforms, missing parameters and duplicate identifiers', () => {
  const parse = (nodes) => resolveGraph({ version: 1, nodes })
  assert.throws(() => parse([{ id: 'a', parent: 'b' }]), /Missing node/)
  assert.throws(() => parse([{ id: 'a', parent: 'a' }]), /cycle/)
  assert.throws(() => parse([{ id: 'a', rotation: [0, 0] }]), /Invalid rotation/)
  assert.throws(() => parse([{ id: 'a' }, { id: 'a' }]), /duplicate/)
  assert.throws(() => resolveGraph({ ...graph, nodes: [{ id: 'a', template: 'orb' }] }), /parameter/)
})
test('Plugins, template instantiation, SDF, splats, labels, transforms, simulation and disposal work together', async () => {
  const w = new World({ plugins: { model: () => new Group() } })
  await w.load(graph)
  const moon = w.objects.get('moon')
  const position = moon.position.clone()
  assert.equal(w.pins[0].object, moon)
  assert.equal(w.objects.get('glow').splatCount, 1)
  assert.equal(w.objects.get('glow').parent, w.objects.get('sun'))
  assert.equal(w.physics.world.constraints.length, 2)
  for (let i = 0; i < 90; i++) w.step(1 / 90)
  assert.ok(moon.position.distanceTo(position) > 0.1)
  assert.ok(moon.distanceAt(moon.getWorldPosition(new Vector3())) < 0)
  assert.ok(Math.abs(w.objects.get('carousel').rotation.y - 0.65) < 0.001)
  w.show('halo', false)
  assert.equal(w.objects.get('halo').visible, false)
  assert.throws(() => w.step(-1))
  w.dispose()
  assert.equal(w.objects.size, 0)
  assert.equal(w.scene.children.length, 0)
  assert.equal(w.physics.world.bodies.length, 0)
})
test('Adaptive resolution contracts within bounds and recovers with headroom', () => {
  const r = new Resolution(60)
  for (let i = 0; i < 240; i++) r.sample(1 / 5)
  assert.equal(r.scale, SIZES.at(-1)) // the smallest level; on a phone the same picture as before the levels: 1.1 * 0.38
  assert.ok(Math.abs(r.ratio({ width: 390, height: 780, dpr: 3 }) - 1.1 * 0.38) < 0.002)
  for (let i = 0; i < 3200; i++) r.sample(1 / 120)
  assert.equal(r.scale, 1)
})
