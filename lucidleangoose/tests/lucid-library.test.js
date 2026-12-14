import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { openFile } from '../src/engine/import.js'
import { World } from '../src/engine/world.js'
import toc from '../public/lucid/scenes/toc.json' with { type: 'json' }

const library = new URL('../public/lucid/scenes/', import.meta.url)
const read = (path) => readFileSync(new URL(path, library))
const source = (path) => JSON.parse(read(path))
const file = (path, data = read(path)) => new File([data], path, { type: 'application/json' })
const paths = new Set(toc.categories.flatMap((category) => category.scenes.map((scene) => scene.path)))

function makeWorld(t) {
  const world = new World()
  t.after(() => world.dispose())
  return world
}

// Exercise the same File entry point as drag and drop. Browser tests separately
// compile and draw the generated GLSL on an actual WebGL2 context.
test('all 72 unique Lucid catalogue files import and advance', async (t) => {
  assert.equal(paths.size, 72)
  for (const path of paths) {
    await t.test(path, async (t) => {
      const world = makeWorld(t)
      const view = await openFile(world, file(path))
      assert.ok(view.near > 0 && view.far > view.near)
      assert.ok([...view.camera, ...view.target].every(Number.isFinite))
      assert.notDeepEqual(view.camera, view.target)
      const mesh = world.objects.get('sdf')
      assert.ok(mesh.isMesh && mesh.material.depthWrite)
      assert.match(mesh.material.fragmentShader, /gl_FragDepth/)
      assert.doesNotMatch(mesh.material.fragmentShader, /\b(?:undefined|NaN|Infinity)\b/)
      world.step(0)
      for (const dt of [1 / 90, 1 / 30, 1 / 6]) world.step(dt)
      for (const [key, value] of Object.entries(mesh.lucidState.values)) {
        assert.ok([value].flat().every(Number.isFinite), key)
      }
      // Saving preserves expressions, definitions and local parameter overrides.
      assert.deepEqual(mesh.toLucid(), source(path))
    })
  }
})

test('catalogue parameter bounds and vector edits yield finite poses and shader inputs', async () => {
  for (const path of paths) {
    const world = new World()
    try {
      await openFile(world, file(path))
      const mesh = world.objects.get('sdf')
      const state = mesh.lucidState
      for (const [name, p] of Object.entries(source(path).params ?? {})) {
        if (p?.value === undefined) continue
        const edits = Array.isArray(p.value)
          ? [p.value.map((n) => n * 0.6 + 0.13)]
          : [p.min ?? p.value - 0.05, p.max ?? p.value + 0.05]
        for (const value of edits) {
          state.set(name, value)
          world.step(1 / 30)
          assert.deepEqual(state.params[name], value, path + ' ' + name)
          for (const [key, v] of Object.entries(state.values)) {
            assert.ok([v].flat().every(Number.isFinite), path + ' ' + name + ' produces invalid ' + key)
          }
          state.reset()
        }
      }
    } finally {
      world.dispose()
    }
  }
})

test('switching away from a Lucid scene releases its geometry and material once', async () => {
  const world = new World()
  await openFile(world, file('prim/capsule.json'))
  const mesh = world.objects.get('sdf')
  let geometry = 0,
    material = 0
  mesh.geometry.addEventListener('dispose', () => geometry++)
  mesh.material.addEventListener('dispose', () => material++)
  world.dispose()
  assert.equal(geometry, 1)
  assert.equal(material, 1)
  assert.equal(world.systems.length, 0)
})

test('editing a static Lucid field updates uniforms and round-trips an independent document', async (t) => {
  const path = 'prim/ellipsoid.json'
  const world = makeWorld(t)
  await openFile(world, file(path))
  const mesh = world.objects.get('sdf')
  const initial = JSON.stringify(mesh.material.uniforms)
  const saved = mesh.toLucid()
  const rgb = [0.65, 0.18, 0.32]
  mesh.lucidState.set('stretchFactor', 1.25)
  const resized = JSON.stringify(mesh.material.uniforms)
  assert.notEqual(resized, initial)
  mesh.lucidState.set('color1', rgb)
  assert.notEqual(JSON.stringify(mesh.material.uniforms), resized)
  const edited = mesh.toLucid()
  assert.equal(saved.params.stretchFactor.value, 0.8)
  assert.equal(edited.params.stretchFactor.value, 1.25)
  assert.deepEqual(edited.params.color1.value, rgb)
  mesh.lucidState.reset()
  assert.equal(JSON.stringify(mesh.material.uniforms), initial)
  const second = makeWorld(t)
  await openFile(second, file('edited.json', JSON.stringify(edited)))
  const { values } = second.objects.get('sdf').lucidState
  assert.equal(values.stretchFactor, 1.25)
  assert.deepEqual(values.color1, rgb)
})

test('both Lucid body formats animate while the exported document keeps its starting pose', async (t) => {
  for (const [path, key] of [
    ['physics/bouncing-balls.json', 'ball1Pos'],
    ['physics/chunky-walk.json', 'phys_body'],
  ]) {
    const world = makeWorld(t)
    await openFile(world, file(path))
    const mesh = world.objects.get('sdf')
    const y = mesh.lucidState.values[key][1]
    const original = mesh.toLucid()
    for (let i = 0; i < 12; i++) world.step(1 / 60)
    assert.notEqual(mesh.lucidState.values[key][1], y, path)
    assert.deepEqual(mesh.toLucid(), original)
    mesh.lucidState.reset()
    assert.equal(mesh.lucidState.values[key][1], y)
  }
})

test('Chunky Walk exports an independent static SDF pose alongside its animated Lucid source', async (t) => {
  const world = makeWorld(t)
  await openFile(world, file('physics/chunky-walk.json'))
  const mesh = world.objects.get('sdf')
  world.step(0.15)
  const frozen = mesh.toGraph()
  const before = frozen.nodes.phys_body.position.slice()
  assert.deepEqual(before, mesh.lucidState.values.phys_body)
  world.step(0.15)
  assert.notDeepEqual(mesh.lucidState.values.phys_body, before)
  assert.deepEqual(frozen.nodes.phys_body.position, before)
  const replay = makeWorld(t)
  await openFile(replay, file('pose.json', JSON.stringify(frozen)))
  replay.step(0.2)
  assert.deepEqual(replay.objects.get('sdf').toGraph().nodes.phys_body.position, before)
})

test('two Lucid instances in a Meridian hierarchy animate and edit independently', async (t) => {
  const world = makeWorld(t)
  const document = source('anim/pulsing-sphere.json')
  const graph = {
    version: 1,
    templates: { pulse: { type: 'lucid', document, params: { baseRadius: { $: 'radius' } } } },
    nodes: [
      { id: 'left', template: 'pulse', args: { radius: 1.4 }, parent: 'pair', position: [-2, 0, 0] },
      { id: 'right', template: 'pulse', args: { radius: 0.6 }, parent: 'pair', position: [2, 0, 0] },
      { id: 'pair', type: 'group', spin: [0, 1, 0] },
    ],
  }
  const original = structuredClone(graph)
  await world.load(graph)
  const a = world.objects.get('left'),
    b = world.objects.get('right')
  assert.equal(a.parent, world.objects.get('pair'))
  assert.equal(a.lucidState.values.baseRadius, 1.4)
  a.lucidState.set('baseRadius', 1.8)
  assert.equal(b.lucidState.values.baseRadius, 0.6)
  const before = JSON.stringify(a.material.uniforms)
  const shader = a.material.fragmentShader
  for (let i = 0; i < 30; i++) world.step(1 / 60)
  assert.notEqual(JSON.stringify(a.material.uniforms), before)
  assert.equal(a.material.fragmentShader, shader)
  assert.ok(Math.abs(a.parent.rotation.y - 0.5) < 1e-6)
  assert.deepEqual(graph, original)
})

test('malformed Lucid graphs and arbitrary shader statements fail before rendering', async (t) => {
  const loop = { type: 'ref', id: 'loop' }
  const encoded = btoa('vec4(1.0,0.2,0.3,0.4);discard;')
  for (const [doc, message] of [
    [{ root: loop, defs: { loop } }, /cyclic definition/i],
    [{ root: { type: 'unknownShape' } }, /unsupported node/i],
    [{ root: { type: 'sphere' }, params: { ['__proto__']: { value: 1 } } }, /invalid Lucid key/i],
    [{ root: { type: 'sphere', params: { r: { var: 'missing' } } } }, /unknown variable/i],
    [{ root: { type: 'customExpr', glsl: encoded } }, /unsupported custom expression/i],
  ]) {
    const world = makeWorld(t)
    await assert.rejects(openFile(world, file('invalid.json', JSON.stringify(doc))), message)
    assert.equal(world.objects.has('sdf'), false)
  }
})

test('gallery and regression suite share one scene list and complete thumbnail set', async () => {
  const { catalog, byHash } = await import('../src/catalog.js')
  const { adjustment, fitted } = await import('../src/gallery-variants.js')
  assert.equal(catalog.length, 72)
  assert.deepEqual(new Set(catalog.map((x) => x.path)), paths)
  const adjusted = catalog.filter(adjustment)
  assert.equal(adjusted.length, 6)
  for (const entry of catalog) {
    assert.equal(byHash.get('#lucid/' + entry.slug), entry)
    const cover = read('../previews/' + entry.slug.replace('/', '-') + '.webp')
    assert.equal(cover.toString('ascii', 8, 12), 'WEBP')
    if (!adjustment(entry)) continue
    const doc = source(entry.path)
    const variant = fitted(entry, doc)
    assert.deepEqual(doc, source(entry.path))
    assert.notDeepEqual(doc, variant)
    const world = new World()
    try {
      await openFile(world, file(entry.path, JSON.stringify(variant)))
      world.step(0.1)
      assert.deepEqual(world.objects.get('sdf').toLucid(), variant)
    } finally {
      world.dispose()
    }
  }
})
