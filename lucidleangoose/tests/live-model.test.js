import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createModelAPI, sourceNumbers } from '../src/engine/live-model.js'
import { sexprToScene, sceneToSexpr } from '../src/engine/lucid-sexpr.js'
import { createLucid } from '../src/engine/lucid.js'
import { World } from '../src/engine/world.js'
import { openLucid } from '../src/engine/lucid.js'
const scene =
  '(scene "Orbit" (params (radius :value 1 :min 0 :max 3)) (root (sphere :r $radius :translate [0 1 0])))'
const path = '/scene/params/radius/value'
function fixture(initial = scene) {
  let doc = typeof initial === 'string' ? sexprToScene(initial) : initial
  const api = createModelAPI({
    read: () => ({ key: 'demo', version: doc, id: 'demo', name: doc.title, document: () => doc }),
    apply: (next) => {
      createLucid(next).dispose()
      doc = next
    },
  })
  return {
    api,
    rendered: () => doc,
    replace: () => {
      doc = sexprToScene(scene)
    },
  }
}
test('source numbers follow canonical text order, including reordered children and rotate-axis', async () => {
  const { api } = fixture({
    title: '𝄞 123 "45" (sphere :r 1.5)',
    params: { 'tint~/2': { value: [1, 1, 1], min: 0, max: [1, 2, 3], step: 0.05 } },
    root: {
      type: 'round',
      child: { type: 'sphere', params: { r: { expr: 'mul', args: [1, 1e-8] } } },
      transform: { rotateAxis: { angle: 45, axis: [0, 1, -0] } },
      r: 0.02,
      comment: 'No numbers here: 2.5e-8, 45, 0',
    },
  })
  const { source } = await api.request('GET', '/source')
  const numbers = api.sourceNumbers()
  assert.deepEqual(
    numbers.map(({ start, end }) => source.slice(start, end)),
    ['1', '1', '1', '0', '1', '2', '3', '0.05', '0', '1', '-0', '45', '0.02', '1', '1e-8'],
  )
  assert.deepEqual(
    numbers.slice(8).map(({ slot }) => slot.pointer),
    [
      '/root/transform/rotateAxis/axis/0',
      '/root/transform/rotateAxis/axis/1',
      '/root/transform/rotateAxis/axis/2',
      '/root/transform/rotateAxis/angle',
      '/root/r',
      '/root/child/params/r/args/0',
      '/root/child/params/r/args/1',
    ],
  )
  assert.equal(numbers[1].slot.pointer, '/params/tint~0~12/value/1')
  assert.equal(numbers[1].slot.max, 2)
  assert.equal(numbers[1].slot.step, 0.05)
  for (const { slot } of numbers) {
    const { revision, ...actual } = await api.get(slot.path)
    assert.deepEqual(actual, slot)
  }
})
test('source offsets stay committed during drag and update on release, undo and replacement', async () => {
  const { api, replace } = fixture()
  const { revision } = await api.get(path)
  const original = api.sourceNumbers()
  const drag = api.beginScrub(path, revision)
  drag.preview(1.55)
  assert.equal(api.sourceNumbers(), original)
  const edited = drag.commit(1.125)
  const after = api.sourceNumbers()
  assert.equal(after[0].slot.value, 1.125)
  assert.equal(after[1].start, original[1].start + 4)
  await api.request('POST', '/undo', edited)
  assert.deepEqual(api.sourceNumbers(), original)
  api.beginScrub(path, edited.revision + 1).commit(2.35)
  replace()
  assert.deepEqual(api.sourceNumbers(), original)
})
test('standalone drafts bind original token spans and ignore comments and quoted numbers', () => {
  const text = `(scene "√𝄞 21"
    ; ignored 42 and :value 1
    (params (r2 :value +1.2500 :max 2 :desc "text 1234"))
    (root (sphere :r $r2 :rotate-axis [0 1 0 -.5e+1])))`
  const numbers = sourceNumbers(text)
  assert.deepEqual(
    numbers.map(({ start, end }) => text.slice(start, end)),
    ['+1.2500', '2', '0', '1', '0', '-.5e+1'],
  )
  assert.equal(numbers[0].slot.max, 2)
  assert.equal(numbers.at(-1).slot.path, '/scene/root/transform/rotateAxis/angle')
  assert.equal(numbers.at(-1).slot.value, -5)
  assert.deepEqual(numbers, sourceNumbers(text, sexprToScene(text)))
})
test('scrubbing previews without exposing intermediate revisions and has one undo step', async () => {
  const { api, rendered } = fixture()
  const { revision, source } = await api.request('GET', '/source')
  const events = []
  api.subscribe((state) => events.push(state.revision))
  const drag = api.beginScrub(path, revision)
  drag.preview(1.1)
  drag.preview(1.6)
  assert.equal(rendered().params.radius.value, 1.6)
  assert.equal((await api.get(path)).value, 1)
  assert.equal((await api.request('GET', '/source')).source, source)
  assert.equal((await api.request('GET', '/model')).blocked, 'Adjusting a value in Live edit')
  await assert.rejects(api.put(path, 0.5, revision), { status: 423 })
  assert.throws(() => api.beginScrub(path, revision), { status: 423 })
  assert.deepEqual(events, [])
  drag.commit(2.3)
  assert.equal(rendered().params.radius.value, 2.3)
  assert.equal((await api.get(path)).value, 2.3)
  assert.deepEqual(events, [revision + 1])
  const undo = await api.request('POST', '/undo', { revision: revision + 1 })
  assert.equal(undo.canUndo, false)
  assert.equal(rendered().params.radius.value, 1)
  await api.request('POST', '/redo', { revision: undo.revision })
  assert.equal(rendered().params.radius.value, 2.3)
})
test('cancel, no-op release and invalid release preserve the committed scene and redo', async () => {
  const { api, rendered } = fixture()
  const edited = await api.put(path, 2.2, (await api.get(path)).revision)
  const { revision } = await api.request('POST', '/undo', edited)
  for (const release of ['cancel', 'invalid', 'original']) {
    const drag = api.beginScrub(path, revision)
    drag.preview(2)
    assert.throws(() => drag.preview(4), /range/)
    assert.equal(rendered().params.radius.value, 2)
    if (release === 'cancel') drag.cancel()
    else if (release === 'invalid') assert.throws(() => drag.commit(4), /range/)
    else drag.commit(1)
    assert.throws(() => drag.commit(1.2), { status: 409 })
    assert.equal(rendered().params.radius.value, 1)
    const model = await api.request('GET', '/model')
    assert.equal(model.revision, revision)
    assert.equal(model.blocked, null)
    assert.equal(model.canRedo, true)
  }
  await api.request('POST', '/redo', { revision })
  assert.equal(rendered().params.radius.value, 2.2)
})
test('vector axes, parameter metadata and exact numeric paths use the same scrub transaction', async () => {
  const { api, rendered } = fixture(
    scene.replace('(params ', '(params (tint :value [0 0.5 1] :min [0 0 0] :max [1 0.8 1] :step 0.05) '),
  )
  const tint = await api.get('/scene/params/tint/value/item[2]')
  assert.equal(tint.max, 0.8)
  assert.equal(tint.step, 0.05)
  const drag = api.beginScrub(tint.path, tint.revision)
  drag.preview(0.75)
  assert.deepEqual(rendered().params.tint.value, [0, 0.75, 1])
  drag.commit(0.65)
  assert.deepEqual(rendered().params.tint.value, [0, 0.65, 1])
  const max = '/scene/params/tint/max/item[2]'
  const limits = api.beginScrub(max, tint.revision + 1)
  assert.throws(() => limits.preview(0.2), /range/)
  limits.commit(0.9)
  assert.equal((await api.get(tint.path)).max, 0.9)
  const translate = '/scene/root/transform/translate/item[2]'
  api.beginScrub(translate, tint.revision + 2).commit(-2)
  assert.equal((await api.get(translate)).value, -2)
})
test('stale gestures cannot overwrite a newly opened model', async () => {
  const { api, rendered, replace } = fixture()
  const { revision } = await api.get(path)
  assert.throws(() => api.beginScrub('/scene/title', revision), { status: 422 })
  const drag = api.beginScrub(path, revision)
  drag.preview(2)
  replace()
  const current = rendered()
  assert.throws(() => drag.preview(2.5), { status: 409 })
  assert.throws(() => drag.commit(2.8), { status: 409 })
  drag.cancel()
  assert.equal(rendered(), current)
  assert.equal((await api.get(path)).revision, revision + 1)
})
test('a rejected physics edit rolls back a preview that replaced the renderer object', async () => {
  const world = new World()
  openLucid(world, { ...sexprToScene(scene), physics: { enabled: true, iterations: 4 } })
  const api = createModelAPI({
    read() {
      const art = world.objects.get('sdf')
      return { key: art, version: art.editRevision, document: art.toLucid }
    },
    apply: (doc) => world.replaceLucid(doc),
  })
  const iterations = '/scene/physics/iterations'
  const { revision } = await api.get(iterations)
  const drag = api.beginScrub(iterations, revision)
  drag.preview(5)
  const preview = world.objects.get('sdf')
  assert.equal(preview.lucidDocument.physics.iterations, 5)
  assert.equal((await api.get(iterations)).value, 4)
  assert.throws(() => drag.preview(5.1), /whole/)
  assert.equal(world.objects.get('sdf'), preview)
  assert.throws(() => drag.commit(5.5), /whole/)
  assert.equal(world.objects.get('sdf').lucidDocument.physics.iterations, 4)
  assert.equal((await api.get(iterations)).revision, revision)
  await api.put(iterations, 6, revision)
  assert.equal(world.objects.get('sdf').lucidDocument.physics.iterations, 6)
  world.dispose()
})
test('every client observes one revision per atomic model edit, including undo and redo', async () => {
  const { api } = fixture()
  const events = []
  const unsubscribe = api.subscribe((state) => events.push(state.revision))
  const current = await api.get(path)
  assert.equal(current.min, 0)
  assert.equal(current.max, 3)
  const y = '/scene/root/transform/translate/item[2]'
  const edited = await api.patch(
    [
      { path, value: 1.75 },
      { path: y, value: 2 },
    ],
    current.revision,
  )
  assert.equal(edited.revision, current.revision + 1)
  assert.equal((await api.get(y)).value, 2)
  await assert.rejects(api.put(path, 1.2, current.revision), { status: 409 })
  await assert.rejects(api.put(path, 1.2), { status: 428 })
  const undo = await api.request('POST', '/undo', { revision: edited.revision })
  assert.equal((await api.get(y)).value, 1)
  assert.equal((await api.get(path)).value, 1)
  await api.request('POST', '/redo', { revision: undo.revision })
  assert.equal((await api.get(path)).value, 1.75)
  unsubscribe()
  assert.deepEqual(events, [1, 2, 3, 4])
})
test('bad revisions, invalid documents, selectors and ranges cannot partially change a model', async () => {
  const { api, replace } = fixture()
  const { revision, source } = await api.request('GET', '/source')
  for (const changes of [
    [{ path, value: 4 }],
    [
      { path, value: 1.5 },
      { path: '/scene/title', value: 3 },
    ],
    [
      { path, value: 1.5 },
      { path: '/scene/root/type', value: 'unhandled' },
    ],
    [{ path: '//value', value: 1.2 }],
  ]) {
    await assert.rejects(api.patch(changes, revision), { status: 422 })
    assert.equal((await api.request('GET', '/source')).source, source)
    assert.equal((await api.get(path)).revision, revision)
  }
  await assert.rejects(api.request('PUT', '/source', { source: '(scene "oops"', revision }), {
    status: 422,
  })
  await assert.rejects(api.request('POST', '/models/open', { revision, id: 'https://example.org' }), {
    status: 404,
  })
  await api.put(path, 1.25, revision)
  replace()
  await assert.rejects(api.put(path, 1.55, revision + 1), { status: 409 })
  assert.equal((await api.request('GET', '/model')).canUndo, false)
})
test('S-expression and slot pagination preserve exact authored order', async () => {
  const { api } = fixture()
  let source = '',
    offset = 0
  do {
    const p = await api.request('GET', '/source', { limit: 7, offset })
    source += p.source
    offset = p.next
  } while (offset !== null)
  assert.equal(source, sceneToSexpr(sexprToScene(scene)))
  const results = await api.select('//translate/item', { limit: 2 })
  assert.equal(results.total, 3)
  assert.equal(results.next, 2)
  assert.equal((await api.select('//translate/item', { offset: 2 })).slots[0].value, 0)
})
test('structural edits replace the actual scene object and animator without resetting the world', () => {
  const world = new World()
  openLucid(world, sexprToScene(scene))
  const old = world.objects.get('sdf')
  world.step(0.1)
  assert.throws(() => world.replaceLucid({ root: { type: 'missing' } }))
  assert.equal(world.objects.get('sdf'), old)
  world.replaceLucid(sexprToScene(scene.replace('sphere', 'box').replace(':r $radius', ':size [1 1 1]')))
  const current = world.objects.get('sdf')
  assert.equal(old.parent, null)
  assert.equal(current.parent, world.scene)
  assert.deepEqual([...world.layers.get('sdf')], [current])
  world.step(0.2)
  assert.equal(current.lucidState.values.time, 0.2)
  assert.equal(old.lucidState.values.time, 0.1)
  assert.equal(world.time, 0.1 + 0.2)
  world.dispose()
})
