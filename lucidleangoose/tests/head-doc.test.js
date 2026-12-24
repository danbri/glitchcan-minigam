import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pack } from '../src/engine/ana/analytic-head-data.js'
import { headData, headTree, useHead } from '../src/engine/ana/head-doc.js'
import { createModelAPI } from '../src/engine/live-model.js'
import { createNodeEditor } from '../src/engine/node-editor.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'

const data = JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url)))
const mine = () => useHead(data) // each test sets it again: npm test runs all files in one process, and foot-live.test.js registers a document with toes
const { doc, places } = headTree(data), find = (d, id) => Object.values(d.defs).flatMap((g) => g.children).map((c) => c.child ?? c).find((c) => c.id === id)

test('document, text and numbers: nothing is lost, and a head without an edit is the same to the last bit', () => { mine();
  const back = headData(doc, data); assert.deepStrictEqual(back, data)
  const text = sceneToSexpr(doc), again = headData(sexprToScene(text), data); assert.deepStrictEqual(again, data); assert.deepStrictEqual(sexprToScene(text), doc)
  assert.deepStrictEqual(new Uint32Array(pack(again).values.buffer), new Uint32Array(pack(data).values.buffer))
})
test('each number of the document that changes changes the numbers of the picture', () => { mine();
  const was = pack(data).values, editor = createNodeEditor(doc); let tried = 0
  for (const n of editor.nodes.values()) for (const p of n.ports) if (p.type === 'scalar' && p.editable) {
    const next = structuredClone(doc); let at = next; const path = (n.id.slice(1) + '/' + p.name.replaceAll('.', '/')).split('/'); const last = path.pop(); for (const k of path) at = at[k]
    assert.equal(at[last], p.value); at[last] += 0.5; const values = pack(headData(next, data)).values; assert.ok(values.some((v, i) => v !== was[i]), n.name + ' ' + p.name); tried++
  }
  assert.ok(tried > 60)
})
test('the shared editor and the live model edit the head, with undo, redo and a clear refusal', async () => { mine();
  const editor = createNodeEditor(doc); assert.deepStrictEqual(editor.validate(), []); assert.deepStrictEqual(editor.toDocument(), doc)
  const nose = [...editor.nodes.values()].find((n) => n.name === 'nose tip'); editor.set(nose.id, 'params.radii', [16, 9, 10]); assert.deepStrictEqual(find(editor.toDocument(), 'nose tip').params.radii, [16, 9, 10])
  editor.set(nose.id, 'params.k', -3); assert.match(editor.validate()[0], /nose tip.*outside/); editor.undo(); editor.undo(); assert.deepStrictEqual(editor.toDocument(), doc); assert.equal(nose.removable, false)
  assert.ok(places.has(nose.id))
  let shown = data, live = doc
  const api = createModelAPI({ read: () => ({ key: 1, version: live, id: 'ana', name: 'Ana', document: () => structuredClone(live) }), apply(next) { shown = headData(next, data); live = next } })
  const { slots, revision } = await api.request('GET', '/slots', { search: '/defs/nose/children/item[2]/params/radii', limit: 5 }); assert.ok(slots.length)
  await api.put(slots[0].path, slots[0].value + 2, revision); assert.notDeepStrictEqual(shown, data); const edited = shown
  await api.request('POST', '/undo', { revision: revision + 1 }); assert.deepStrictEqual(shown, data); await api.request('POST', '/redo', { revision: revision + 2 }); assert.deepStrictEqual(shown, edited)
  await assert.rejects(api.put(slots[0].path, 9999, revision + 3), /outside/); assert.deepStrictEqual(shown, edited)
  const names = await api.request('GET', '/slots', { search: 'nose tip', limit: 5 }); await assert.rejects(api.put(names.slots[0].path, 'beak', revision + 3), /cannot change/)
})
test('a shape cannot be added, taken away or moved in the order', () => { mine();
  const less = structuredClone(doc); less.defs.nose.children.pop(); assert.throws(() => headData(less, data), /missing/)
  const more = structuredClone(doc); more.defs.nose.children.push(structuredClone(more.defs.nose.children[0])); assert.throws(() => headData(more, data), /not part/)
  const order = structuredClone(doc); order.defs.nose.children[0].step = 1; assert.throws(() => headData(order, data), /order/)
})
