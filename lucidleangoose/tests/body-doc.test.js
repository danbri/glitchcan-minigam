import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { headData, headTree, useHead } from '../src/engine/ana/head-doc.js'
import { BONE_INDEX } from '../src/engine/characters/skin-shapes.js'
import { FIRST } from '../src/engine/ana/foot-doc.js'
import { COUNT, firstShapes, markOf, poseSuit, posing, reshape } from '../src/engine/ana/suit-body.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import { createNodeEditor } from '../src/engine/node-editor.js'

const head = JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))), data = { ...head, toes: FIRST, body: firstShapes() }, mine = () => useHead(data), { doc } = headTree(data)
const M = new Float64Array(12 * 110); for (let b = 0; b < 110; b++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b)
// The folds of the belly have a height only when she bends forward: the chest is turned 45 degrees here.
const T = Math.SQRT1_2; for (const b of BONE_INDEX.chest) M.set([T, T, 0, 0, -T, T, 0, 0, 0, 0, 1, 0], 12 * b)
const numbers = (body) => { reshape(body); const out = poseSuit(M); reshape(firstShapes()); return out }, first = numbers(firstShapes())
const groups = ['trunk', 'leg', 'arm'], node = (d, id) => groups.flatMap((g) => d.defs[g].children).map((c) => c.child ?? c).find((c) => c.id === id)

test('an unedited body keeps every bit, also through the text form', () => { mine()
  const back = headData(sexprToScene(sceneToSexpr(doc)), data); assert.deepStrictEqual(back.body, data.body); assert.deepStrictEqual(numbers(back.body), first); assert.deepStrictEqual(createNodeEditor(doc).validate(), [])
})
test('each number of each part of the body changes the picture', () => { mine(); let tried = 0
  for (const g of groups) doc.defs[g].children.forEach((c, i) => { const n = c.child ?? c
    for (const [k, v] of Object.entries(n.params)) for (let j = 0; j < (Array.isArray(v) ? v.length : 1); j++) {
      const next = structuredClone(doc), m = next.defs[g].children[i].child ?? next.defs[g].children[i], by = (x) => (k === 'turn' ? x + 0.2 : k === 'at' || k === 'from' || k === 'to' ? x + 3 : k === 'height' ? x + 1 : x * 1.1)
      if (Array.isArray(v)) m.params[k][j] = by(v[j]); else m.params[k] = by(v)
      const now = numbers(headData(next, data).body); assert.ok(now.some((x, q) => x !== first[q]), n.id + ' ' + k + ' ' + j); tried++
    } })
  assert.ok(tried > 700, String(tried)); assert.equal(first.length, 4 * COUNT)
})
test('a wrong number is refused, the stored mark does not follow an edit, and the picture does not keep an old pose', () => { mine()
  const next = structuredClone(doc); node(next, 'acromion').params.radii[0] = 90; assert.throws(() => headData(next, data), /acromion.*outside/)
  const ok = structuredClone(doc); node(ok, 'acromion').params.radii = [24, 18, 24]; const mark = markOf('skin'), pose = posing(), a = new Float32Array(4 * COUNT + 24), b = a.slice(), need = { top: true, legs: true, feet: true }; pose(M, a, need, 0)
  reshape(headData(ok, data).body); assert.equal(markOf('skin'), mark); pose(M, b, need, 0); reshape(firstShapes()); assert.notDeepStrictEqual(a, b)
})
