import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createNodeEditor } from '../src/engine/node-editor.js'
import { createLucidFlow } from '../src/engine/lucid-flow.js'
import { compileField } from '../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }

const v = (name) => ({ var: name })
const ref = (id, params) => ({ type: 'ref', id, params })
const sample = {
  title: 'Paired horns',
  fieldVersion: 1,
  channels: { tip: [0, 2, 1], t: 0.5 },
  params: { size: { type: 'scalar', value: 1.2 }, metal: { type: 'color3', value: [0.95, 0.4, 0.01] } },
  defs: {
    Tip: {
      type: 'taper',
      params: { start: [0, 0, 0], end: v('to'), r1: 0.12, r2: v('radius') },
      material: { color: v('metal'), finish: 'horn', emit: v('t') },
    },
    Pair: {
      type: 'mirror',
      axis: 'x',
      child: ref('Tip', { to: { expr: 'mul', args: [v('dest'), v('size')] }, radius: v('width') }),
    },
  },
  root: {
    type: 'union',
    children: [
      ref('Pair', { dest: v('tip'), width: 0.1 }),
      ref('Pair', { dest: [0, 2, 2], width: 0.08 }),
    ],
  },
}
const again = (g) => createNodeEditor(sexprToScene(sceneToSexpr(g.toDocument())))
const socket = (g, id, key) => g.nodes.get(id).ports.find((p) => p.name === key)

test('Nested template calls retain argument identity, scalar and vector sockets and immutable channels', () => {
  const flow = createLucidFlow(sample)
  assert.equal(flow.nodes.get('@input/Pair/dest').inputs.length, 2)
  const g = createNodeEditor(sample)
  assert.deepEqual(g.toDocument(), sample)
  const pair = '/root/children/0'
  assert.equal(g.nodes.get('/channels/tip').locked, true)
  assert.equal(g.nodes.get('/channels/tip').output, 'vector')
  assert.equal(socket(g, pair, 'params.dest').from, '/channels/tip')
  assert.equal(socket(g, pair, 'params.dest').type, 'vector')
  assert.equal(socket(g, '/defs/Pair/child', 'params.to').type, 'vector')
  assert.equal(g.nodes.get('@input/Tip/to').output, 'vector')
  assert.equal(socket(g, '/defs/Tip', 'params.r2').from, '@input/Tip/radius')
  assert.ok(!g.canConnect('/channels/tip', pair, 'params.width'))
  g.set(pair, 'params.width', 0.072)
  g.set('/defs/Tip', 'material.finish', 'gem')
  g.connect('/channels/t', '/root/children/1', 'params.dest[0]')
  const doc = again(g).toDocument()
  assert.deepEqual(doc.root.children[0].params, { dest: v('tip'), width: 0.072 })
  assert.deepEqual(doc.root.children[1].params, { dest: [v('t'), 2, 2], width: 0.08 })
  assert.equal(doc.defs.Tip.material.finish, 'gem')
  assert.deepEqual(doc.defs.Pair, sample.defs.Pair)
  const program = compileField(doc)
  assert.equal(program.count, 4)
  assert.equal(program.groups[0].shapes[0].size.z, 0.072)
  assert.equal(program.groups[3].shapes[0].size.z, 0.08)
  assert.equal(sample.root.children[0].params.width, 0.1)
  program.update({ tip: [2, 0, 0] })
  assert.equal(program.groups[0].shapes[0].center.x, 1.2)
  assert.equal(program.groups[1].shapes[0].center.x, -1.2)
})

test('New field instances can be wired from a definition or selected by name, then overridden and undone', () => {
  const g = createNodeEditor(sample)
  // A call copied into the scene must not depend on the source caller's
  // argument names. Resolve the exemplar at rest before making the new ref.
  const direct = g.add('ref', null, { template: 'Tip' })
  assert.deepEqual(g.nodes.get(direct).data.params, { to: [0, 2.4, 1.2], radius: 0.1 })
  g.undo()
  const explicit = g.add('ref', null, { template: 'Pair' })
  const wired = g.add('ref')
  g.connect('/defs/Pair', wired, 'definition')
  assert.equal(socket(g, explicit, 'definition').from, '/defs/Pair')
  assert.equal(socket(g, wired, 'params.width').editable, true)
  g.connect(explicit, g.root, 'children[2]')
  g.connect(wired, g.root, 'children[3]')
  g.connect('/params/size', explicit, 'params.width')
  g.set(wired, 'params.width', 0.06)
  const edited = g.toDocument()
  assert.equal(compileField(edited).count, 8)
  assert.deepEqual(edited.root.children[2].params.width, v('size'))
  assert.equal(edited.root.children[3].params.width, 0.06)
  assert.deepEqual(edited.defs, sample.defs)
  assert.deepEqual(again(g).toDocument(), edited)
  g.undo()
  assert.notEqual(g.toDocument().root.children[3].params.width, 0.06)
  g.redo()
  assert.deepEqual(g.toDocument(), edited)
  assert.throws(() => g.add('ref', null, { template: 'missing' }), /Unknown template/)
  g.rename('/defs/Pair', 'Twin')
  const renamed = g.add('ref', null, { template: 'Twin' })
  assert.equal(socket(g, renamed, 'params.width').editable, true)
  assert.equal(again(g).toDocument().root.children[0].id, 'Twin')
})

test('Field palette generates typed membranes, taper and material controls', () => {
  const g = createNodeEditor(sample)
  assert.ok(g.palette.some((item) => item.op === 'taper'))
  assert.ok(g.palette.some((item) => item.op === 'membrane'))
  assert.ok(!g.palette.some((item) => item.op === 'displace'))
  assert.throws(() => g.add('displace'), /operator/)
  const web = g.add('membrane')
  g.set(web, 'material.finish', 'wing')
  g.set(web, 'params.thickness', 0.024)
  g.connect('/channels/tip', web, 'params.c')
  g.connect('/params/metal', web, 'material.color')
  g.setRoot(web)
  const doc = again(g).toDocument()
  assert.equal(doc.root.material.finish, 'wing')
  assert.deepEqual(doc.root.material.color, v('metal'))
  assert.deepEqual(doc.root.params.c, v('tip'))
  assert.equal(compileField(doc).groups[0].shapes[0].size.x, 0.024)
})

test('The field palette wires a sweep profile, tip color and live blend through Lucid text', () => {
  const g = createNodeEditor(sample)
  assert.ok(g.palette.some((item) => item.group === 'Shapes' && item.op === 'sweep'))
  const sweep = g.add('sweep')
  for (const name of ['start', 'control', 'end', 'radii'])
    assert.equal(socket(g, sweep, 'params.' + name).type, 'vector')
  assert.equal(socket(g, sweep, 'params.radii[1]').type, 'scalar')
  assert.equal(socket(g, sweep, 'material.endColor').type, 'color')
  assert.ok(!g.canConnect('/channels/tip', sweep, 'params.radii[1]'))
  g.set(sweep, 'params.start', [0.25, -1, 0])
  g.set(sweep, 'params.end', [0.25, 1, 0])
  g.set(sweep, 'params.radii', [0.2, 0.3, 0.1])
  g.set(sweep, 'material.color', [0.08, 0.12, 0.2])
  g.set(sweep, 'material.finish', 'horn')
  g.connect('/channels/tip', sweep, 'params.control')
  g.connect('/channels/t', sweep, 'params.radii[1]')
  g.connect('/params/metal', sweep, 'material.endColor')
  const mirror = g.add('mirror')
  const blend = g.add('smoothUnion')
  g.connect(sweep, mirror, 'child')
  g.connect(mirror, blend, 'children[0]')
  g.connect('/channels/t', blend, 'k')
  g.setRoot(blend)

  const restored = again(g)
  const doc = restored.toDocument()
  assert.deepEqual(doc, g.toDocument())
  assert.equal(socket(restored, sweep, 'params.control').from, '/channels/tip')
  assert.equal(socket(restored, sweep, 'params.radii[1]').from, '/channels/t')
  assert.equal(socket(restored, sweep, 'material.endColor').from, '/params/metal')
  assert.equal(socket(restored, blend, 'k').from, '/channels/t')
  const part = doc.root.children[0].child
  assert.equal(part.type, 'sweep')
  assert.deepEqual(part.params.radii, [0.2, v('t'), 0.1])
  assert.deepEqual(part.material.endColor, v('metal'))
  assert.equal(part.material.finish, 'horn')

  const program = compileField(doc)
  assert.equal(program.groups.length, 1)
  const region = program.groups[0]
  assert.equal(region.op, 'smoothUnion')
  assert.equal(region.shapes.length, 2)
  const [right, left] = region.shapes
  assert.deepEqual(right.color.toArray(), [0.08, 0.12, 0.2])
  assert.deepEqual(right.endColor.toArray(), sample.params.metal.value)
  program.update({ tip: [1, 0, 0.5], t: 0.4, metal: [0.4, 0.3, 0.2] })
  assert.equal(region.k, 0.4)
  assert.deepEqual(right.b.toArray(), [1, 0, 0.5])
  assert.deepEqual(left.b.toArray(), [-1, 0, 0.5])
  assert.deepEqual(left.size.toArray(), [0.2, 0.4, 0.1])
  assert.deepEqual(left.endColor.toArray(), [0.4, 0.3, 0.2])
})

test('Squibb preserves all templates, expressions, motion inputs and edits in Lucid text', () => {
  const g = createNodeEditor(squibb)
  assert.deepEqual(g.toDocument(), squibb)
  const count = compileField(squibb).count
  const defs = [...g.nodes.values()].filter((n) => n.kind === 'Definition')
  assert.equal(defs.length, Object.keys(squibb.defs).length)
  for (const n of g.nodes.values()) {
    if (n.op === 'ref') {
      assert.equal(socket(g, n.id, 'definition').from, '/defs/' + n.data.id)
      for (const k of Object.keys(n.data.params ?? {}))
        assert.ok(socket(g, n.id, 'params.' + k)?.connectable)
    }
    if (n.kind === 'Channel') assert.ok(n.locked)
  }
  const call = g.add('ref', null, { template: 'CrownQuill' })
  g.set(call, 'params.rise', 1.22)
  g.set(call, 'transform.translate', [1, 0, 0])
  g.connect(call, g.root, 'children[' + squibb.root.children.length + ']')
  const doc = g.toDocument()
  assert.ok(compileField(doc).count > count)
  assert.equal(doc.root.children.at(-1).params.rise, 1.22)
  assert.deepEqual(again(g).toDocument(), doc)
})

test('Field scrubbing previews templates, expanded components and expressions before one undoable edit', () => {
  const g = createNodeEditor(sample)
  const id = '/root/children/1'
  const before = g.toDocument()
  for (const width of [0.1, 0.13, 0.21]) {
    const frame = g.previewValue(id, 'params.width', width)
    assert.equal(frame.root.children[1].params.width, width)
    assert.equal(frame.root.children[0].params.width, sample.root.children[0].params.width)
    assert.equal(compileField(frame).groups[2].shapes[0].size.z, width)
  }
  assert.deepEqual(g.previewValue(id, 'params.dest[2]', -1).root.children[1].params.dest, [0, 2, -1])
  assert.deepEqual(
    g.previewValue('/defs/Tip', 'params.start', [1, 2, 3]).defs.Tip.params.start,
    [1, 2, 3],
  )
  assert.equal(g.previewValue('/params/size', 'value', 1.5).params.size.value, 1.5)
  assert.equal(g.canUndo, false)
  assert.deepEqual(g.toDocument(), before)
  g.set(id, 'params.width', 0.21)
  assert.equal(g.toDocument().root.children[1].params.width, 0.21)
  assert.ok(g.undo())
  assert.equal(g.canUndo, false)
  assert.deepEqual(g.toDocument(), before)
})
