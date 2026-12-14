import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Raycaster, Vector3 } from 'three'
import { compileSDF, createSDF, fromLucid } from '../src/engine/sdf.js'
import { createLucidRig } from '../src/engine/physics-lucid.js'
import pip from '../public/lucid/chunky.json' with { type: 'json' }

const v = (...args) => new Vector3(...args)
const sphere = { type: 'sphere', radius: 1 }
const graph = (node, extra = {}) => ({ root: 'root', nodes: { root: node, ...extra } })
const near = (value, target, tolerance = 1e-6) =>
  assert.ok(Math.abs(value - target) < tolerance, `expected ${value} near ${target}`)

test('all primitive surfaces have the expected sign and extent', () => {
  for (const [spec, surface, interior] of [
    [sphere, v(1, 0, 0), v()],
    [{ type: 'box', size: [2, 3, 4], round: 0.2 }, v(0, 1.5, 0), v()],
    [{ type: 'torus', radius: 2, tube: 1 }, v(2, 1, 0), v(2, 0, 0)],
    [{ type: 'ellipsoid', radii: [2, 1, 4] }, v(0, 0, 4), v()],
    [{ type: 'cylinder', radius: 2, height: 6 }, v(0, 3, 0), v()],
    [{ type: 'capsule', radius: 2, height: 6 }, v(0, 5, 0), v()],
  ]) {
    const f = compileSDF(graph(spec))
    near(f.distance(surface), 0)
    assert.ok(f.bounds.containsPoint(surface))
    assert.ok(f.distance(interior) < 0)
    assert.ok(f.distance(v(0, 0, 10)) > 0)
  }
})

test('CSG combines signs, smoothing radii scale with parent', () => {
  const op = (type) =>
    compileSDF(
      graph(
        { type, inputs: ['a', 'b'], scale: 2, k: 0.4 },
        { a: sphere, b: { ...sphere, position: [2, 0, 0] } },
      ),
    ).distance
  near(op('subtract')(v(3, 0, 0)), 1)
  near(op('subtract')(v()), -2)
  near(op('intersect')(v()), 2)
  near(op('union')(v(2, 0, 0)), 0)
  near(op('smoothUnion')(v(2, 0, 0)), -0.2)
})

test('shared subgraphs transform and animate independently without recompiling', () => {
  const f = compileSDF(
    graph(
      { type: 'union', inputs: ['a', 'b'], rotation: [0, 0, Math.PI / 2] },
      {
        a: { type: 'union', inputs: ['bead'], position: [-2, 0, 0] },
        b: { type: 'union', inputs: ['bead'], position: [2, 0, 0] },
        bead: sphere,
      },
    ),
  )
  const storage = f.data
  near(f.distance(v(0, -2, 0)), -1)
  near(f.distance(v(0, 2, 0)), -1)
  f.setNodes({ b: { position: [4, 0, 0] }, bead: { radius: 0.5 } })
  assert.equal(storage, f.data)
  near(f.distance(v(0, -2, 0)), -0.5)
  near(f.distance(v(0, 4, 0)), -0.5)
  near(f.bounds.max.y, 4.5)
  assert.throws(() => f.setNodes({ b: { position: [8, 0, 0] }, bead: { radius: -1 } }), /dimensions/)
  near(f.distance(v(0, 4, 0)), -0.5)
})

test('world distance and picking use the implicit surface, including holes', () => {
  const group = new Group()
  group.position.set(0, 0, 3)
  group.scale.setScalar(2)
  const mesh = createSDF(
    graph(
      { type: 'subtract', inputs: ['a', 'b'] },
      { a: sphere, b: { type: 'cylinder', radius: 0.2, height: 4 } },
    ),
  )
  group.add(mesh)
  near(mesh.distanceAt(v(0, 0, 3)), 0.4)
  const caster = new Raycaster(v(0, 10, 3), v(0, -1, 0))
  assert.equal(caster.intersectObject(mesh).length, 0)
  caster.ray.origin.x = 1
  near(caster.intersectObject(mesh)[0].distance, 10 - Math.sqrt(3), 0.005)
  caster.near = 10
  near(caster.intersectObject(mesh)[0].distance, 10 + Math.sqrt(3), 0.005)
  mesh.setNode('a', { radius: 3 })
  near(mesh.distanceAt(v(0, 0, 9)), 0)
  assert.ok(mesh.geometry.boundingBox.max.z >= 3)
  const saved = mesh.toGraph()
  near(compileSDF(JSON.parse(JSON.stringify(saved))).distance(v(0, 0, 3)), 0)
  saved.nodes.a.radius = 5
  near(mesh.distanceAt(v(0, 0, 9)), 0)
  mesh.dispose()
})

test('Lucid imports degrees, half-extents, parameters, materials and defs', () => {
  const doc = {
    params: { paint: { value: [1, 0, 0] } },
    defs: { block: { type: 'box', params: { size: [1, 2, 3] } } },
    root: {
      type: 'material',
      params: { color: { var: 'paint' } },
      transform: { rotate: [90, 0, 0] },
      child: { type: 'ref', id: 'block' },
    },
  }
  const g = fromLucid(doc, { paint: [0, 1, 0] })
  const f = compileSDF(JSON.parse(JSON.stringify(g)))
  near(f.distance(v(0, 3, 0)), 0)
  assert.deepEqual(Array.from(f.data.slice(12, 15)), [0, 1, 0])
})

test('Pip loads from portable JSON and advances through a real physics step', () => {
  const mesh = createSDF(fromLucid(pip))
  const rig = createLucidRig(pip, mesh)
  const toe = v(-0.5, -1.49, 0.44)
  assert.ok(mesh.distanceLocal(toe) < 0)
  rig.step(0.2)
  rig.step(0.2)
  assert.ok(mesh.distanceLocal(toe) > 0.2)
  mesh.dispose()
})

test('malformed input, recursive defs and invalid edits fail before rendering', () => {
  assert.throws(() => compileSDF(graph({ type: 'union', inputs: ['root'] })), /cycle/)
  assert.throws(() => compileSDF(graph({ type: 'union', inputs: ['a'] })), /missing node/)
  assert.throws(() => compileSDF(graph({ ...sphere, scale: 0 })), /transform/)
  assert.throws(() => compileSDF(graph({ type: 'customExpr' })), /unknown type/)
  assert.throws(() => compileSDF(graph(sphere)).setNodes({ root: { type: 'box' } }), /topology/)
  const ref = { type: 'ref', id: 'loop' }
  assert.throws(() => fromLucid({ root: ref, defs: { loop: ref } }), /Cyclic/)
})
