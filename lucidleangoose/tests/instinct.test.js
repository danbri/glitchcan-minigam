import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createNodeEditor } from '../src/engine/node-editor.js'
import { branch, instinctIds, layout } from '../src/node-ui-layout.js'
import { squibb } from '../src/worlds/dragon.js'
import { dragonMind } from '../src/worlds/dragonMind.js'

const view = (editor) => branch(editor.nodes, '/params/temper', 0, new Set(), true)

test('Instinct includes the live sensor inputs and both wing and fire outputs in one editable graph', () => {
  const editor = createNodeEditor(squibb)
  const { ids, pages } = view(editor)
  assert.equal(pages, 1)
  assert.equal(ids.size, 9)
  assert.deepEqual(ids, new Set(instinctIds))
  const visible = new Map()
  for (const id of ids) {
    const n = editor.nodes.get(id)
    assert.equal(n.locked, false)
    assert.ok(n.inputs.every((e) => ids.has(e.from)))
    visible.set(id, { ...n, outputs: n.outputs.filter((e) => ids.has(e.to)) })
  }
  const positions = layout({ nodes: visible, root: '/params/temper' })
  for (const [id, n] of visible) {
    for (const edge of n.inputs) assert.ok(positions.get(id).x > positions.get(edge.from).x)
  }
  editor.set('/params/intensity', 'value', 0.37)
  editor.set('/params/wings', 'value', 0.54)
  const mind = dragonMind(editor.toDocument())
  mind.launch(new Vector3(3, 0, 6.6))
  for (let i = 0; i < 80; i++) mind.advance(1 / 60)
  for (const id of ids) assert.ok(Number.isFinite(mind.signals[editor.nodes.get(id).name]))
  const { fury, display, flame } = mind.signals
  assert.ok(fury > 0.6)
  assert.equal(display, fury * 0.54)
  assert.equal(flame, fury * 0.37)
})

test('Instinct follows rewired expression inputs without expanding the SDF anatomy', () => {
  const editor = createNodeEditor(squibb)
  const extra = editor.add('mul')
  editor.connect('/params/temper', extra, 'args[0]')
  editor.connect(extra, '/rig/derived/flame', 'args[1]')
  const { ids } = view(editor)
  assert.equal(ids.size, 10)
  assert.ok(ids.has(extra))
  assert.ok(ids.has('/params/intensity'))
  assert.ok(!ids.has(editor.root))
  editor.undo()
  assert.deepEqual(view(editor).ids, new Set(instinctIds))
})
