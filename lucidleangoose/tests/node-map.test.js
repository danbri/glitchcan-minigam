import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createNodeEditor } from '../src/engine/node-editor.js'
import { nodeTree, nodeLabel, searchTree, trailNames } from '../src/node-map.js'
import { branch, flowArrow } from '../src/node-ui-layout.js'
import { squibb } from '../src/worlds/dragon.js'

test('Map traces the entire creature, with an address for every node and one subtree per shared input', () => {
  const editor = createNodeEditor(squibb)
  const tree = nodeTree(editor.nodes, editor.root)
  assert.equal(tree.locations.size, editor.nodes.size)
  assert.equal(tree.roots[0].node.id, editor.root)
  assert.deepEqual(tree.roots[0].children.map(nodeLabel), ['Transform Skull', 'Carapace', 'Wings'])
  assert.deepEqual(trailNames(tree.locations.get('/defs/Cranium')), [
    'Output',
    'Transform Skull',
    'Skull',
    'Cranium',
  ])
  assert.equal(searchTree(tree, 'great horn')[0].node.id, '/defs/GreatHorn')
  assert.equal(searchTree(tree, 'Output')[0].node.id, editor.root)
  assert.equal(searchTree(tree, 'temper')[0].node.id, '/params/temper')
  let edges = 0,
    jumps = 0
  for (const entry of tree.locations.values()) {
    for (const child of entry.children) {
      edges++
      if (child.shared) {
        jumps++
        assert.equal(child.shared, tree.locations.get(child.node.id))
        assert.equal(child.children.length, 0)
      }
    }
  }
  assert.equal(edges, editor.edges.length)
  assert.ok(jumps > 0)
})

test('Map includes disconnected edits on a simple document', () => {
  const editor = createNodeEditor()
  const extra = editor.add('time')
  const tree = nodeTree(editor.nodes, editor.root)
  assert.ok(tree.roots.some((r) => r.node.id === extra))
  assert.equal(searchTree(tree, 'Time')[0].node.id, extra)
})

test('All direct inputs and consumers in Squibb fit on a single graph page', () => {
  const editor = createNodeEditor(squibb)
  for (const n of editor.nodes.values()) {
    const { ids, pages } = branch(editor.nodes, n.id, 0, [], false)
    assert.equal(pages, 1)
    for (const edge of n.inputs) assert.ok(ids.has(edge.from))
    for (const edge of n.outputs) assert.ok(ids.has(edge.to))
  }
})

test('Wire arrows follow the actual direction of flow after dragging a source', () => {
  const left = { x: 0, y: 15 }
  const right = { x: 100, y: 15 }
  assert.equal(flowArrow(left, right), 'translate(50 15) rotate(0)')
  assert.equal(flowArrow(right, left), 'translate(50 15) rotate(180)')
})
