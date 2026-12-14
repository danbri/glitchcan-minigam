import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { adjustment, fitted } from '../src/gallery-variants.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'

function roundTrip(doc, label) {
  const text = sceneToSexpr(doc)
  assert.doesNotMatch(text, /\{\s*"type"\s*:/)
  const parsed = sexprToScene(text)
  assert.deepEqual(parsed, doc, label)
  assert.equal(sceneToSexpr(parsed), text, label)
  return text
}

test('Lucid S-expressions preserve every field in the 72 originals and six fitted scenes', () => {
  let variants = 0
  assert.equal(catalog.length, 72)
  for (const entry of catalog) {
    const doc = JSON.parse(
      readFileSync(new URL('../public/lucid/scenes/' + entry.path, import.meta.url)),
    )
    const text = roundTrip(doc, entry.path)
    if (doc.rig) assert.match(text, /\(rig\s/)
    if (doc.physics) assert.match(text, /\(physics\s/)
    if (adjustment(entry)) {
      roundTrip(fitted(entry, doc), entry.path + ' (fitted)')
      variants++
    }
  }
  assert.equal(variants, 6)
})

test('Lucid common forms accept legacy raw nodes, semicolon comments and both rotation layouts', () => {
  const doc = sexprToScene(`(scene "Wolf"
    :subtitle "wolf ; cub" :version "1.0"
    ; Comments can include [ ] (
    (params (height :type scalar :value 1.2 :min -2 :max 3 :desc "Leg"))
    (camera :distance 8 :target [0 .6 -2e-2])
    (defs (leg (cylinder :r 0.1 :h $height)))
    (root (smoothUnion :k .1
       (material {"type":"material","params":{"color":[1,0,1]},"comment":"} (","child":{"type":"sphere"}})
       (ref "leg" :r (mul $height .4) :rotate-axis [[0 1 0] (sin $time)])
       (box :rotate-axis [1 0 0 45] :size [1 1 1] :rotate-q [0 0 0 1])))) ; done`)
  assert.equal(doc.subtitle, 'wolf ; cub')
  assert.deepEqual(doc.params.height, {
    type: 'scalar',
    value: 1.2,
    min: -2,
    max: 3,
    description: 'Leg',
  })
  assert.deepEqual(doc.camera.target, [0, 0.6, -0.02])
  assert.deepEqual(doc.defs.leg.params.h, { var: 'height' })
  const [painted, leg, box] = doc.root.children
  assert.equal(painted.comment, '} (')
  assert.deepEqual(painted.child, { type: 'sphere' })
  assert.deepEqual(leg.params.r, { expr: 'mul', args: [{ var: 'height' }, 0.4] })
  assert.equal(leg.id, 'leg')
  assert.deepEqual(leg.transform.rotateAxis, {
    axis: [0, 1, 0],
    angle: { expr: 'sin', args: [{ var: 'time' }] },
  })
  assert.deepEqual(box.transform.rotateAxis, { axis: [1, 0, 0], angle: 45 })
  assert.deepEqual(box.transform.rotateQ, [0, 0, 0, 1])
  roundTrip(doc)
})

test('quoted literals, full precision, empty groups and extension records stay distinct', () => {
  roundTrip({
    title: '☄\n\t"$speed" \\',
    notes: ['nil', 'false', 'true', '001', ':a', '$a', null, true, false],
    'arbitrary field': { nested: [-0, Math.PI, Number.MIN_VALUE, Number.MAX_VALUE], '': [] },
    defs: {},
    params: { 'long name': { type: 'scalar', value: 1, units: 'm' }, _comment: 'documentation' },
    root: {
      type: 'round',
      r: 0.07,
      comment: '𝄞',
      transform: { scale: [0.7, 1, 1] },
      child: {
        type: 'displace',
        amount: 0.2,
        scale: 2,
        animate: true,
        transform: { scale: 2 },
        child: { type: 'sphere', params: { r: 0.2, comment: 'inner' }, transform: {}, comment: 'outer' },
      },
    },
  })
})

test('malformed, oversized or unsafe text is rejected without evaluating it', () => {
  for (const text of [
    '(scene (root (sphere))) trailing',
    '(scene "unterminated)',
    '(scene (root (sphere :r 1e999)))',
    '(scene (root (sphere :r 2 :r 3)))',
    '(scene (root (sphere :r [1 2))))',
    '(scene (root (sphere :r 1)',
    '(scene (root (sphere :r 2z)))',
    '(scene (root (sphere :r 1 :node.__proto__ 2)))',
    '(scene (root (sphere :r (map :prototype true))))',
    '(scene (root (material {"type":"material","constructor":0})))',
    '(scene (root (sphere {"type":"box"})))',
    '(scene (params (__proto__ :value 1)) (root (sphere)))',
    '(scene (root (sphere :r ' + '['.repeat(150) + '0' + ']'.repeat(150) + ')))',
    '(scene (root (sphere :r [1 2 3])))' + ' '.repeat(2 ** 21),
  ])
    assert.throws(() => sexprToScene(text), /Lucid/)
  assert.throws(() => sceneToSexpr({ root: { type: 'sphere', params: { r: Infinity } } }), /finite/)
  const root = { type: 'transform' }
  root.child = root
  assert.throws(() => sceneToSexpr({ root }), /limit/)
  assert.throws(() => sexprToScene('(scene\n  (root (sphere :r 1]\n))'), /at 2:/)
})
