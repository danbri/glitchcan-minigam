import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import { indexSlots } from '../src/engine/lucid-slots.js'
import { squibb } from '../src/worlds/dragon.js'

function walkScene() {
  return sexprToScene(
    readFileSync(new URL('../lucid-sexpr/physics/chunky-walk.sexpr', import.meta.url), 'utf8'),
  )
}

test('all gallery scenes retain their scalar paths, types and values after S-expression interchange', () => {
  for (const { path } of catalog) {
    const doc = JSON.parse(readFileSync(new URL('../public/lucid/scenes/' + path, import.meta.url)))
    const index = indexSlots(doc)
    const text = sceneToSexpr(doc)
    const roundTrip = indexSlots(sexprToScene(text))
    assert.equal(roundTrip.slots.length, index.slots.length, path)
    for (const slot of index.slots) assert.deepEqual(roundTrip.select(slot.path), [slot], path)
    assert.deepEqual(index.patch(index.slots), doc, path)
  }
})

test('the authored graph exposes one shared definition and each call, including physics, expressions and vectors', () => {
  const { select, slots, patch } = indexSlots(walkScene())
  assert.equal(select(), slots)
  assert.deepEqual(select('//*//*'), slots)
  assert.deepEqual(
    select('/scene/params/*/value').map((x) => x.value),
    [2, 0.3],
  )
  assert.deepEqual(select('/scene/params/bodyColor/value/item[2]'), [
    {
      path: '/scene/params/bodyColor/value/item[2]',
      pointer: '/params/bodyColor/value/1',
      type: 'number',
      value: 0.55,
    },
  ])
  assert.deepEqual(
    select('/scene/rig//driver/args/item[2]').map((x) => x.value),
    ['walkSpeed'],
  )
  assert.deepEqual(
    select('//item[name="footFL"]/pos/item').map((x) => x.value),
    [0.4, -0.8, 0.5],
  )
  assert.deepEqual(
    select('//item[2][name="footFL"]/mass').map((x) => x.value),
    [0.5],
  )
  assert.deepEqual(
    select('//*[type="sphere"]/params/r').map((x) => x.path),
    ['/scene/defs/foot/child/params/r'],
  )
  assert.equal(select("//*[type='ref'][id='foot']/id").length, 4)
  assert.deepEqual(select('/scene/root/children/item[99]/type'), [])
  const next = patch([
    { path: '/scene/params/walkSpeed/value', value: 1.5 },
    { path: '/scene/physics/bodies/item[2]/pos/item[2]', value: -0.75 },
    { path: '/scene/physics/enabled', value: false },
    { path: '/scene/title', value: 'Edited walk' },
  ])
  assert.equal(next.params.walkSpeed.value, 1.5)
  assert.deepEqual(next.physics.bodies[1].pos, [0.4, -0.75, 0.5])
  assert.equal(next.physics.enabled, false)
  assert.equal(next.title, 'Edited walk')
  assert.deepEqual(sexprToScene(sceneToSexpr(next)), next)
  assert.equal(select('/scene/params/walkSpeed/value')[0].value, 2)
})

test('selecting Squibb does not expand shared templates or change mirrored call sites', () => {
  const { select, patch } = indexSlots(squibb)
  const calls = '//*[type="ref"][id="GreatHorn"]/id'
  assert.ok(select(calls).length)
  const edited = patch([{ path: '/scene/params/hornLength/value', value: 1.2 }])
  assert.equal(edited.params.hornLength.value, 1.2)
  assert.deepEqual(indexSlots(edited).select(calls), select(calls))
  assert.deepEqual(edited.defs, squibb.defs)
  assert.equal(squibb.params.hornLength.value, 1)
})

test('arbitrary S-expression keys have unique addresses even when they contain XPath syntax or both quotes', () => {
  const keys = [
    '',
    'field',
    'item',
    'item[1]',
    '*',
    'unusual name',
    'a/b~1~0',
    '☄',
    'a\'b"c',
    '\nline',
    `x']//*["abc`,
  ]
  const params = Object.fromEntries(keys.map((key, i) => [key, { value: i }]))
  const scene = sexprToScene(sceneToSexpr({ params, root: { type: 'sphere' } }))
  const index = indexSlots(scene)
  const found = index.select('/scene/params/*/value')
  assert.equal(new Set(found.map((slot) => slot.path)).size, keys.length)
  for (const { path, pointer, value } of found) {
    const key = keys[value]
    const expected = { ...params, [key]: { value: -1 } }
    assert.deepEqual(index.patch([{ path, value: -1 }]).params, expected)
    assert.deepEqual(
      index.select(path.replace('/scene/params/', '/scene/*/')).map((x) => x.value),
      [value],
    )
    if (key === 'a/b~1~0') assert.equal(pointer, '/params/a~1b~01~00/value')
    if (key === 'unusual name') assert.equal(path, "/scene/params/field[@name='unusual name']/value")
  }
})

test('patches apply to a private snapshot and split repeated JS object identities by authored path', () => {
  const shared = { type: 'sphere', params: { r: 1 } }
  const root = { type: 'union', children: [shared, shared] }
  const index = indexSlots({ root, notes: [null, -0, true, 'named'] })
  shared.params.r = 8
  const path = '/scene/root/children/item[1]/params/r'
  const next = index.patch([
    { path, value: 3 },
    { path: '/scene/notes/item[1]', value: null },
  ])
  assert.deepEqual(
    next.root.children.map((x) => x.params.r),
    [3, 1],
  )
  assert.deepEqual(next.notes, [null, -0, true, 'named'])
  assert.equal(shared.params.r, 8)
  next.root.children[0].params.r = 7
  assert.equal(index.select(path)[0].value, 1)
  assert.throws(() => {
    index.slots[0].path = 'altered'
  }, TypeError)
})

test('selectors and writes reject ambiguous, unsafe, oversized and mistyped inputs atomically', () => {
  const { select, patch } = indexSlots(walkScene())
  const path = '/scene/params/walkSpeed/value'
  const valid = { path, value: 3 }
  for (const bad of [
    null,
    '',
    '/',
    '//',
    '//*[]',
    '/scene/../root',
    '//item[0]',
    '//item[-1]',
    '//item[1][2]',
    '/scene//constructor',
    '//*[__proto__="X"]',
    '//item[process.exit()]',
    '//item | //type',
    '//*'.repeat(150),
    '/'.repeat(9000),
  ])
    assert.throws(() => select(bad), /XPath/)
  for (const bad of [
    '//value',
    '/scene/params/*/value',
    '/scene/params',
    '/scene/params/new/value',
    '/scene/params/__proto__',
  ])
    assert.throws(() => patch([valid, { path: bad, value: 4 }]), /canonical/)
  for (const value of [null, undefined, NaN, Infinity, '3', true, {}, []])
    assert.throws(
      () => patch([valid, { path: '/scene/params/stepHeight/value', value }]),
      /finite number/,
    )
  assert.throws(() => patch([valid, valid]), /Duplicate/)
  assert.throws(() => patch([]), /array/)
  assert.equal(select(path)[0].value, 2)
  assert.equal(Object.prototype.polluted, undefined)
})

test('unsafe keys, unsupported values, cycles and oversized source trees are rejected', () => {
  const cycle = {}
  cycle.loop = cycle
  for (const bad of [
    JSON.parse('{"__proto__":{"polluted":1}}'),
    { constructor: 5 },
    { prototype: 4 },
    new Array(4),
    NaN,
    Infinity,
    1n,
    undefined,
    () => 0,
    new Date(),
    {
      get value() {
        throw Error('Getter was executed')
      },
    },
    cycle,
    'x'.repeat(2 ** 21),
  ])
    assert.throws(() => indexSlots({ root: { type: 'sphere' }, bad }), /Lucid/)
})
