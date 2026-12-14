import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scrubScale } from '../src/scalar-scrub.js'
import { syntaxTokens } from '../src/sexpr-view.js'
import { sourceNumbers } from '../src/engine/live-model.js'
import { sceneToSexpr } from '../src/engine/lucid-sexpr.js'
import { catalog } from '../src/catalog.js'
import { createNodeEditor } from '../src/engine/node-editor.js'
const load = (name) => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)))

test('Scrubbing starts at the authored value, clamps to bounds, and steps from the minimum', () => {
  const wing = scrubScale(1, { min: 0.83, max: 1.16, step: 'any' })
  assert.equal(wing.vertical(0), 1)
  assert.equal(wing.vertical(0.1), 1.033)
  assert.equal(wing.vertical(-3), 0.83)
  assert.equal(wing.vertical(3), 1.16)
  const stepped = scrubScale(-0.45, { min: -0.95, max: 0.55, step: 0.1 })
  assert.equal(stepped.vertical(0.1), -0.25)
  assert.equal(stepped.horizontal(-0.2), -0.95)
  assert.equal(stepped.horizontal(1.1), 0.55)
  assert.equal(stepped.vertical(-0.22), -0.75)
})

test('Broad integer counts, tiny lengths and unbounded values have usable local scales', () => {
  const copies = scrubScale(1, { min: 1, max: 4096, span: 20, step: 1 })
  assert.equal(copies.vertical(0.05), 2)
  assert.equal(copies.vertical(-1), 1)
  assert.equal(scrubScale(0.001).vertical(0.25), 0.002)
  assert.equal(scrubScale(-10).vertical(0.25), -5)
  assert.equal(scrubScale(0, { label: 'Rotate Z' }).vertical(-0.5), -90)
  assert.equal(scrubScale(0).vertical(-0.5), -1)
})

test('Syntax colours and links cover parsed numbers in every original gallery document and character', () => {
  const paths = catalog.map((e) => 'lucid/scenes/' + e.path)
  paths.push(
    'wildlife/gull.json',
    'wildlife/fox.json',
    'wildlife/crumble.json',
    'dragon/bramble.json',
    'dragon/squibb.json',
  )
  for (const path of paths) {
    const doc = load(path)
    const text = sceneToSexpr(doc)
    const numbers = sourceNumbers(text, doc)
    const tokens = [...syntaxTokens(text, numbers)]
    const numeric = tokens.filter((t) => t.kind === 'number')
    assert.equal(numeric.length, numbers.length, path)
    for (const [i, t] of numeric.entries()) {
      assert.equal(i, t.literal)
      assert.equal(Number(text.slice(t.start, t.end)), numbers[i].slot.value, path)
    }
    assert.ok(
      tokens.some((t) => t.anchor?.join('/') === 'Scene/root'),
      path,
    )
  }
})

test('Quoted numerals, comments and spaces in names stay distinct from draggable literals', () => {
  const text =
    '(scene "2 (test)" ; 15\n (params ("offset slot" :value -0.3e+1)) (defs ("leg 1" (sphere :r 1.1))) (root (ref "leg 1" :translate [$"offset slot" 0 0])))'
  const tokens = Array.from(syntaxTokens(text, sourceNumbers(text)))
  assert.deepEqual(
    tokens.filter((t) => t.kind === 'number').map((t) => text.slice(t.start, t.end)),
    ['-0.3e+1', '1.1', '0', '0'],
  )
  assert.deepEqual(
    tokens.filter((t) => t.target).map((t) => t.target),
    [
      ['Definitions', 'leg 1'],
      ['Parameters', 'offset slot'],
    ],
  )
})

test('The quadruped outline lists six instances of one template and edits stay scoped', () => {
  const doc = load('lucid/scenes/csg/chunky-parametric.json')
  const text = sceneToSexpr(doc)
  const tokens = Array.from(syntaxTokens(text, sourceNumbers(text, doc)))
  const calls = tokens.filter((t) => t.target?.[1] === 'quadruped')
  assert.equal(calls.length, 6)
  assert.equal(new Set(calls.map((t) => t.anchor.join('/'))).size, 6)
  assert.equal(calls[2].caption, 'DOG/WOLF · quadruped')
  assert.equal(tokens.filter((t) => t.anchor?.join('/') === 'Definitions/quadruped').length, 1)
  const editor = createNodeEditor(doc)
  const original = editor.toDocument()
  editor.setLiteral('/root/children/2/child/params/bodyRadii/1', 0.51)
  const result = editor.toDocument()
  assert.deepEqual(
    result.root.children.map((x) => x.child.params.bodyRadii[1]),
    [1.1, 0.85, 0.51, 0.9, 0.6, 0.3],
  )
  assert.deepEqual(result.defs, original.defs)
  editor.undo()
  assert.deepEqual(editor.toDocument(), original)
})
