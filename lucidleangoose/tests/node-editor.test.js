import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { createNodeEditor, nodePalette, sphereDocument } from '../src/engine/node-editor.js'
import { createLucid } from '../src/engine/lucid.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'

const load = (path) =>
  JSON.parse(readFileSync(new URL('../public/lucid/scenes/' + path, import.meta.url)))
const reopen = (g) => createNodeEditor(sexprToScene(sceneToSexpr(g.toDocument())))
const input = (g, id, name) => g.nodes.get(id).ports.find((p) => p.name === name)
test('An untouched graph preserves all 72 originals, including binding scopes and simulation loops', () => {
  for (const { path } of catalog) {
    const original = load(path)
    const graph = createNodeEditor(original)
    assert.deepEqual(graph.toDocument(), original, path)
    graph.move(graph.root, { x: 40, y: -60 })
    const second = reopen(graph)
    assert.deepEqual(second.nodes.get(second.root).position, { x: 40, y: -60 }, path)
    assert.deepEqual(second.toDocument(), graph.toDocument(), path)
  }
})

test('All palette items produce compilable fields, modifiers or expression inputs', () => {
  for (const { op } of nodePalette) {
    const g = createNodeEditor()
    const id = g.add(op)
    const n = g.nodes.get(id)
    if (n.output === 'field') {
      for (const p of n.ports) if (p.type === 'field' && p.required) g.connect(g.root, id, p.name)
      g.setRoot(id)
    } else g.connect(id, g.root, n.output === 'scalar' ? 'params.r' : 'params.color')
    assert.deepEqual(g.validate(), [], op)
    const saved = g.toDocument()
    assert.deepEqual(reopen(g).toDocument(), saved, op)
  }
})

test('Connect, replace and disconnect typed wires, with undo and redo through incomplete work', () => {
  const g = createNodeEditor()
  const initial = g.root
  const sum = g.add('add')
  const time = g.add('time')
  const wave = g.add('sin')
  g.connect(time, wave, 'args[0]')
  g.connect(wave, sum, 'args[1]')
  g.set(sum, 'args[0]', 1.3)
  assert.equal(g.canConnect(sum, wave, 'args[0]'), false)
  assert.throws(() => g.connect(sum, wave, 'args[0]'), /cycle/)
  assert.throws(() => g.connect('/params/color', sum, 'args[0]'), /scalar/)
  assert.throws(() => g.connect(initial, initial, 'params.r'), /scalar/)
  assert.throws(() => g.setRoot(time), /field/)
  g.connect(sum, initial, 'params.r')
  assert.equal(input(g, initial, 'params.r').from, sum)
  assert.equal(g.nodes.get('/params/radius').outputs.length, 0)
  assert.deepEqual(g.toDocument().root.params.r, {
    expr: 'add',
    args: [1.3, { expr: 'sin', args: [{ var: 'time' }] }],
  })
  const mesh = createLucid(g.toDocument())
  assert.equal(mesh.lucidState.animated, true)
  mesh.dispose()
  g.disconnect(initial, 'params.r')
  g.set(initial, 'params.r', 0.65)
  assert.equal(g.toDocument().root.params.r, 0.65)
  g.undo()
  g.undo()
  assert.equal(input(g, initial, 'params.r').from, sum)
  g.redo()
  assert.equal(input(g, initial, 'params.r').from, null)
  g.set(initial, 'params.r', 0.4)
  assert.equal(g.canRedo, false)
  const shell = g.add('shell')
  assert.deepEqual(g.validate(), [])
  g.setRoot(shell)
  assert.match(g.validate().join(''), /child/)
  g.connect(initial, shell, 'child')
  assert.deepEqual(g.validate(), [])
  g.remove(initial)
  assert.throws(() => g.toDocument(), /child/)
  g.undo()
  assert.equal(g.toDocument().root.child.params.r, 0.4)
  g.remove(shell)
  assert.match(g.validate().join(''), /output/)
  g.setRoot(initial)
  assert.equal(g.toDocument().root.type, 'sphere')
})

test('Ordered CSG, component math, position, labels, shared expressions and dangling drafts survive interchange', () => {
  const g = createNodeEditor()
  const sphere = g.root,
    box = g.add('box'),
    combine = g.add('smoothSubtract'),
    draft = g.add('repeat')
  const wave = g.add('sin'),
    time = g.add('time'),
    vector = g.add('vector')
  g.connect(time, wave, 'args[0]')
  g.connect(wave, box, 'transform.translate[1]')
  g.set(box, 'transform.translate[2]', 0.7)
  g.set(box, 'params.size', [0.5, 0.6, 0.7])
  g.set(box, 'params.color', [0.8, 0.2, 0.1])
  g.connect(wave, sphere, 'transform.rotate[0]')
  g.set(vector, 'value', [0.1, 0.2, 0.3])
  g.connect(vector, sphere, 'transform.translate')
  g.connect(sphere, combine, 'children[0]')
  g.connect(box, combine, 'children[1]')
  g.connect(sphere, combine, 'children[2]')
  g.rename(box, 'Cutout')
  g.set(combine, 'k', 0.15)
  g.setRoot(combine)
  g.moveMany(
    new Map([
      [box, { x: 10, y: 20 }],
      [draft, { x: -15, y: 900 }],
    ]),
  )
  const doc = g.toDocument()
  assert.deepEqual(
    doc.root.children.map((x) => x.type),
    ['sphere', 'box', 'sphere'],
  )
  assert.deepEqual(doc.root.children[1].transform.translate, [
    0,
    { expr: 'sin', args: [{ var: 'time' }] },
    0.7,
  ])
  assert.deepEqual(doc.root.children[1].params, { size: [0.5, 0.6, 0.7], color: [0.8, 0.2, 0.1] })
  const again = reopen(g)
  assert.equal(again.root, combine)
  assert.deepEqual(again.toDocument(), doc)
  assert.deepEqual(again.nodes.get(draft).position, { x: -15, y: 900 })
  assert.equal(again.nodes.get(box).name, 'Cutout')
  assert.equal(again.nodes.get(wave).outputs.length, 2)
  assert.equal(again.nodes.get(sphere).outputs.length, 2)
  again.connect(vector, box, 'transform.translate')
  assert.deepEqual(again.toDocument().root.children[1].transform.translate, {
    var: again.nodes.get(vector).name,
  })
})

test('References reuse named definitions, and duplicate call sites edit independently', () => {
  const g = createNodeEditor()
  const shape = g.root,
    first = g.add('ref')
  g.rename(shape, 'bead')
  g.connect(shape, first, 'definition')
  const second = g.duplicate(first)
  g.set(second, 'transform.translate', [1, 0, 0])
  const union = g.add('union')
  g.connect(first, union, 'children[0]')
  g.connect(second, union, 'children[1]')
  g.setRoot(union)
  assert.throws(() => g.connect(union, first, 'definition'), /cycle/)
  const doc = g.toDocument()
  assert.deepEqual(Object.keys(doc.defs), ['bead'])
  assert.deepEqual(
    doc.root.children.map((n) => n.id),
    ['bead', 'bead'],
  )
  assert.equal(doc.root.children[0].transform, undefined)
  const graph = reopen(g)
  assert.deepEqual(graph.toDocument(), doc)
  assert.equal(graph.nodes.get(shape).outputs.length, 2)
  graph.set('/params/radius', 'value', 0.2)
  assert.equal(graph.toDocument().params.radius.value, 0.2)
})

test('Changing output retains disconnected override arguments and repeat-cell variables', () => {
  for (const path of ['csg/chunky-parametric.json', 'nature/flower-meadow.json']) {
    const doc = load(path)
    const graph = createNodeEditor(doc)
    graph.setRoot(graph.add('sphere'))
    const saved = graph.toDocument()
    const restored = reopen(graph)
    assert.deepEqual(restored.toDocument(), saved)
    restored.setRoot('/root')
    assert.deepEqual(restored.toDocument().root, doc.root)
    assert.deepEqual(restored.toDocument().defs, doc.defs)
  }
})

test('Unfinished reference branches do not block a separate output', () => {
  const g = createNodeEditor()
  const mirror = g.add('mirror')
  const ref = g.add('ref')
  g.connect(mirror, ref, 'definition')
  const again = reopen(g)
  assert.deepEqual(again.toDocument().root, sphereDocument().root)
  again.setRoot(ref)
  assert.throws(() => again.toDocument(), /child/)
  again.connect('/root', mirror, 'child')
  assert.equal(again.toDocument().defs.mirror.child.type, 'sphere')
})

test('Animated displacement adds an implicit clock link and keeps the idle clock on disconnect', () => {
  const g = createNodeEditor()
  const effect = g.add('displace')
  g.connect(g.root, effect, 'child')
  g.setRoot(effect)
  g.set(effect, 'animate', true)
  assert.equal(input(g, effect, 'time').from, '@time')
  assert.deepEqual(reopen(g).toDocument(), g.toDocument())
  g.set(effect, 'animate', false)
  assert.equal(input(g, effect, 'time'), undefined)
  assert.equal(reopen(g).nodes.get('@time').outputs.length, 0)
})

test('Named inputs and derived rig terms remain live without changing unrelated parameters or physics', () => {
  const doc = load('physics/chunky-walk.json')
  doc.params.signal = { value: 0.5, min: 0, max: 1 }
  doc.params.temper = { value: 1, min: 0, max: 2 }
  doc.rig.derived = { fury: { expr: 'mul', args: [{ var: 'signal' }, { var: 'temper' }] } }
  const g = createNodeEditor(doc)
  const gain = g.add('parameter', null, { name: 'gain', value: 1.5 })
  g.connect(gain, '/rig/derived/fury', 'args[1]')
  g.rename(gain, 'control')
  g.set('/params/signal', 'value', 0.8)
  g.connect('/rig/derived/fury', g.root, 'transform.rotate[2]')
  assert.throws(() => g.connect('/rig/derived/fury', '/rig/derived/fury', 'args[0]'), /cycle/)
  assert.throws(() => g.rename(gain, 'constructor'))
  assert.throws(() => g.set(gain, 'value', Infinity))
  const next = reopen(g).toDocument()
  assert.deepEqual(next.physics, doc.physics)
  assert.deepEqual(next.rig.phase, doc.rig.phase)
  assert.deepEqual(next.rig.derived.fury.args, [{ var: 'signal' }, { var: 'control' }])
  const mesh = createLucid(next)
  assert.ok(Math.abs(mesh.lucidState.values.fury - 1.2) < 1e-9)
  mesh.dispose()
  assert.equal(doc.params.signal.value, 0.5)
})

test('Editing and exporting do not mutate the source or share mutable arrays', () => {
  const doc = sphereDocument()
  const graph = createNodeEditor(doc)
  graph.set('/params/color', 'value', [1, 0, 0])
  const output = graph.toDocument()
  output.params.color.value[0] = 0
  assert.deepEqual(doc, sphereDocument())
  assert.deepEqual(graph.toDocument().params.color.value, [1, 0, 0])
})

test('Scalar and component previews are transient and leave undo, redo and the graph intact', () => {
  const g = createNodeEditor()
  const radius = '/params/radius'
  const original = g.toDocument()
  const nodes = g.nodes
  for (const value of [1.2, 1.3, 1.4]) {
    assert.equal(g.previewValue(radius, 'value', value).params.radius.value, value)
    assert.equal(input(g, radius, 'value').value, 1)
  }
  assert.equal(g.nodes, nodes)
  assert.equal(g.canUndo, false)
  assert.deepEqual(g.toDocument(), original)
  g.set(radius, 'value', 1.4)
  assert.equal(g.toDocument().params.radius.value, 1.4)
  assert.ok(g.undo())
  assert.equal(g.canUndo, false)
  assert.deepEqual(
    g.previewValue(g.root, 'transform.translate[1]', -0.85).root.transform.translate,
    [0, -0.85, 0],
  )
  const color = [0.34, 0.46, 0.78]
  assert.deepEqual(g.previewValue('/params/color', 'value', color).params.color.value, color)
  assert.equal(g.previewValue(radius, 'min', -1).params.radius.min, -1)
  assert.throws(() => g.previewValue(radius, 'min', 2.5), /Minimum/)
  assert.throws(() => g.previewValue(g.root, 'params.r', 1), /Disconnect/)
  assert.throws(() => g.previewValue(radius, 'value', NaN), /finite number/)
  assert.deepEqual(g.toDocument(), original)
  assert.ok(g.redo())
  assert.equal(g.toDocument().params.radius.value, 1.4)
})

test('Source literals update a shared producer from its later occurrence and preserve drafts', () => {
  const g = createNodeEditor()
  const wave = g.add('add', { x: 0, y: -10 })
  const box = g.add('box', { x: 15, y: 60 })
  const shell = g.add('shell')
  g.rename(box, 'Draft model')
  g.connect(wave, g.root, 'params.r')
  g.connect(wave, g.root, 'transform.translate[1]')
  g.connect(box, shell, 'child')
  const original = g.toDocument()
  const edges = g.edges.slice()
  const ids = [...g.nodes.keys()]
  const candidate = g.previewLiteral('/root/transform/translate/1/args/0', 0.75)
  assert.equal(candidate.root.params.r.args[0], 0.75)
  assert.equal(candidate.root.transform.translate[1].args[0], 0.75)
  assert.deepEqual(g.toDocument(), original)
  g.setLiteral('/root/transform/translate/1/args/0', 0.75)
  const adjusted = g.toDocument()
  assert.equal(adjusted.root.params.r.args[0], 0.75)
  assert.equal(adjusted.root.transform.translate[1].args[0], 0.75)
  assert.equal(input(g, wave, 'args[0]').value, 0.75)
  assert.deepEqual(g.edges, edges)
  assert.deepEqual([...g.nodes.keys()], ids)
  assert.deepEqual(adjusted.meridianLayout, original.meridianLayout)
  assert.ok(g.undo())
  assert.deepEqual(g.toDocument(), original)
  assert.ok(g.redo())
  assert.deepEqual(g.toDocument(), adjusted)
  g.setLiteral('/meridianLayout/drafts/0/data/params/size/0', 1.65)
  g.setLiteral('/meridianLayout/positions/' + box.replaceAll('/', '~1') + '/x', -25)
  assert.equal(g.nodes.get(box).data.params.size[0], 1.65)
  assert.deepEqual(g.nodes.get(box).position, { x: -25, y: 60 })
  assert.equal(input(g, shell, 'child').from, box)
  assert.deepEqual(reopen(g).toDocument(), g.toDocument())
})

test('Source camera and fixed records round-trip with graph edits, undo and redo', () => {
  const doc = sphereDocument()
  doc.physics = { enabled: true, iterations: 4 }
  doc.params['blue~/green'] = { value: [0, 0.2, 1] }
  const g = createNodeEditor(doc)
  g.setLiteral('/camera/distance', 6.5)
  g.setLiteral('/physics/iterations', 5)
  g.setLiteral('/params/blue~0~1green/value/1', 0.4)
  g.set('/params/radius', 'value', 1.4)
  const result = g.toDocument()
  assert.equal(result.camera.distance, 6.5)
  assert.equal(result.physics.iterations, 5)
  assert.deepEqual(result.params['blue~/green'].value, [0, 0.4, 1])
  assert.equal(result.params.radius.value, 1.4)
  assert.deepEqual(reopen(g).toDocument(), result)
  for (let i = 0; i < 4; i++) assert.ok(g.undo())
  assert.deepEqual(g.toDocument(), doc)
  assert.equal(g.canUndo, false)
  for (let i = 0; i < 4; i++) assert.ok(g.redo())
  assert.deepEqual(g.toDocument(), result)
})

test('Rejected source edits cannot mutate an existing graph, cache or redo stack', () => {
  const doc = sphereDocument()
  doc.physics = { enabled: true, iterations: 4 }
  const g = createNodeEditor(doc)
  g.setLiteral('/params/radius/value', 1.5)
  g.undo()
  const nodes = g.nodes
  g.setLiteral('/params/radius/value', 1)
  for (const [pointer, value] of [
    ['/camera/distance', NaN],
    ['/camera/target/length', 1],
    ['/physics/iterations', 1.5],
    ['/params/radius/min', 3],
    ['/params/radius/value', 10],
    ['/root/type', 1],
    ['/constructor/prototype/x', 1],
    ['/params/radius/notHere', 1],
  ]) {
    assert.throws(() => g.setLiteral(pointer, value))
    assert.equal(g.nodes, nodes)
    assert.deepEqual(g.toDocument(), doc)
    assert.equal(g.canUndo, false)
    assert.equal(g.canRedo, true)
  }
  g.redo()
  assert.equal(g.toDocument().params.radius.value, 1.5)
})

test('Source edits keep fixed channel rows consistent without changing field version', () => {
  const doc = {
    fieldVersion: 1,
    channels: { tip: [0, 1, 2] },
    root: { type: 'sphere', params: { r: 1 }, transform: { translate: { var: 'tip' } } },
  }
  const g = createNodeEditor(doc)
  assert.throws(() => g.setLiteral('/fieldVersion', 2), /read-only/)
  g.setLiteral('/channels/tip/1', 1.2)
  assert.deepEqual(g.nodes.get('/channels/tip').data, [0, 1.2, 2])
  assert.deepEqual(g.toDocument().channels.tip, [0, 1.2, 2])
  assert.equal(input(g, g.root, 'transform.translate').from, '/channels/tip')
  assert.ok(g.undo())
  assert.deepEqual(g.toDocument(), doc)
  assert.deepEqual(g.nodes.get('/channels/tip').data, doc.channels.tip)
})
