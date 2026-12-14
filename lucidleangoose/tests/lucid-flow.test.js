import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { adjustment, fitted } from '../src/gallery-variants.js'
import { createLucidFlow, createLucid, sceneToSexpr, openFile, World } from '../src/engine/index.js'

const source = (path) =>
  JSON.parse(readFileSync(new URL('../public/lucid/scenes/' + path, import.meta.url)))
test('Flow links preserve the gait, constraint, body, ordered transforms and shared foot', () => {
  const doc = source('physics/chunky-walk.json')
  const { nodes, root } = createLucidFlow(doc)
  const path = [
    '/params/walkSpeed',
    '/rig/phase/gait/driver',
    '/rig/phase/gait',
    '/rig/phase/gait/followers/footFL_lift',
    '/physics/positionConstraints/0',
    '/physics/bodies/1',
    '/root/children/1',
    root,
  ]
  for (const [i, id] of path.entries()) {
    if (i)
      assert.ok(
        nodes.get(id).inputs.some((e) => e.from === path[i - 1]),
        id,
      )
  }
  assert.deepEqual(
    nodes.get('/rig/phase/gait/driver').inputs.map((e) => [e.from, e.port]),
    [
      ['@time', 'args[0]'],
      ['/params/walkSpeed', 'args[1]'],
    ],
  )
  assert.equal(nodes.get('/defs/foot').outputs.length, 4)
  assert.equal(
    nodes.get('/defs/foot').outputs.every((e) => nodes.get(e.to).op === 'ref'),
    true,
  )
  assert.deepEqual(
    nodes.get(root).inputs.map((x) => x.port),
    Array.from({ length: 5 }, (_, i) => 'children[' + i + ']'),
  )
  const mesh = createLucid(doc)
  mesh.lucidState.set('walkSpeed', 4.5)
  const flow = mesh.toFlow()
  assert.equal(flow.nodes.get('/params/walkSpeed').data.value, 4.5)
  flow.nodes.get('/params/walkSpeed').data.value = 1
  assert.equal(flow.document.params.walkSpeed.value, 1)
  assert.equal(mesh.lucidState.params.walkSpeed, 4.5)
  assert.equal(doc.params.walkSpeed.value, 2)
  mesh.dispose()
})
test('Scoped overrides remain distinct on calls to a single shared template', () => {
  const { nodes } = createLucidFlow(source('csg/chunky-parametric.json'))
  const input = nodes.get('@input/quadruped/bodyRadii')
  assert.equal(input.inputs.length, 6)
  assert.equal(new Set(input.inputs.map((e) => e.from)).size, 6)
  assert.ok(input.outputs.some((e) => e.port === 'params.radii'))
  assert.equal(nodes.get('/defs/quadruped').outputs.length, 6)
})
test('S-expression files retain all Flow edges, shader output and stepped values on 72 originals and 6 variants', async () => {
  for (const entry of catalog) {
    const original = source(entry.path)
    for (const doc of adjustment(entry) ? [original, fitted(entry, original)] : [original]) {
      const world = new World(),
        mesh = createLucid(doc)
      try {
        const file = new File([sceneToSexpr(doc)], 'scene.sexpr')
        await openFile(world, file)
        const next = world.objects.get('sdf')
        mesh.lucidState.step(0.125)
        world.step(0.125)
        const flow = next.toFlow()
        assert.deepEqual(flow.document, doc, entry.path)
        assert.deepEqual(flow.edges, mesh.toFlow().edges, entry.path)
        for (const e of flow.edges) {
          assert.ok(flow.nodes.get(e.from).outputs.includes(e), entry.path)
          assert.ok(flow.nodes.get(e.to).inputs.includes(e), entry.path)
        }
        assert.deepEqual(next.lucidState.values, mesh.lucidState.values, entry.path)
        assert.equal(next.material.fragmentShader, mesh.material.fragmentShader, entry.path)
      } finally {
        world.dispose()
        mesh.dispose()
      }
    }
  }
})
