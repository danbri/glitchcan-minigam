import test from 'node:test'
import assert from 'node:assert/strict'
import { NODE_TYPES, fromShort, lint, normalise, partsOf, plan, presetGraph, setPart, toJsonLd, toShort, withAllParts } from '../src/engine/compositor.js'
import { FIGURES, LAYERS, LAYER_COUNT, PART_OPS, PART_OP_IDS, ROW_FLOATS, isIdle, opFromShort, opToShort, packFigure, resolveFigure } from '../src/engine/person-layers.js'

test('each layer that the owner named has its own number and node', () => {
  const ids = LAYERS.map((l) => l.id)
  for (const k of ['bones', 'joints', 'sinew', 'brain', 'heart', 'lungs', 'liver', 'stomach', 'smallbowel', 'kidneys', 'arteries', 'veins', 'nerves', 'muscles', 'fat', 'skin', 'wounds', 'tattoos', 'facehair', 'hair', 'eyes', 'jewellery', 'underwear', 'shirt', 'trousers', 'outer', 'shoes', 'coat', 'carried']) assert.ok(ids.includes(k), k)
  assert.equal(new Set(LAYERS.map((l) => l.n)).size, LAYERS.length)
  assert.ok(LAYERS.every((l) => l.n > 0 && l.n < LAYER_COUNT))
  const g = withAllParts(presetGraph('default'), 'ana')
  assert.equal(g.nodes.filter((n) => n.type === 'part').length, LAYERS.length)
  assert.deepEqual(lint(g), [], 'nodes that change nothing give no warning')
  assert.equal(normalise(toJsonLd(g)).nodes.length, g.nodes.length)
})

test('every operation goes through the short form', () => {
  for (const op of PART_OP_IDS) {
    const v = Object.fromEntries(Object.entries(PART_OPS[op].params).map(([k, p]) => [k, p.type === 'enum' ? p.values[1] : Math.round((p.min + (p.max - p.min) * 0.3) * p.scale) / p.scale]))
    assert.deepEqual(opFromShort(opToShort(op, v)), [op, v], op)
  }
  const s = 'P.ana.muscles:g100_50.shirt:c0:w60:b6~main@person.finish'
  assert.equal(toShort(fromShort(s)), s)
  assert.deepEqual(partsOf(fromShort(s)).ana.shirt.show, { clear: 0 })
  for (const bad of ['P.nobody.skin:c50~main@person', 'P.ana.tail:c50~main@person', 'P.ana.skin:q1~main@person', 'P.ana.skin:c900~main@person', 'P.ana.skin:c1_2~main@person', 'P.ana.skin:xh~main@person']) assert.throws(() => fromShort(bad), undefined, bad)
})

test('set one operation, change it, take it away', () => {
  let g = setPart(presetGraph('default'), 'ana', 'skin', 'show', { clear: 0.4 })
  g = setPart(g, 'ana', 'skin', 'outline', { width: 2 })
  g = setPart(g, 'ana', 'skin', 'show', { clear: 0.2 })
  assert.equal(plan(g).figures.ana.skin.show.clear, 0.2)
  assert.equal(g.nodes.filter((n) => n.type === 'join').length, 1)
  g = setPart(g, 'ana', 'skin', 'show', null)
  g = setPart(g, 'ana', 'skin', 'outline', null)
  assert.equal(toShort(g), 'main@person.finish')
  assert.throws(() => setPart(g, 'ana', 'skin', 'fly', {}), /Unknown operation/)
  assert.throws(() => setPart(g, 'ana', 'skin', 'show', { clear: 3 }), /must be 0 to 1/)
})

test('sockets: a part goes to operations and a join, a join goes to a camera', () => {
  const end = [{ id: 'c', type: 'camera', in: ['j'] }, { id: 'm', type: 'main', in: ['c'] }]
  const good = { nodes: [{ id: 'p', type: 'part', layer: 'heart' }, { id: 'g', type: 'glow', in: ['p'] }, { id: 'j', type: 'join', in: ['g'] }, ...end] }
  assert.deepEqual(partsOf(normalise(good)).ana.heart, { glow: { amount: 0.6 } })
  assert.throws(() => normalise({ nodes: [{ id: 'p', type: 'part' }, { id: 'c', type: 'camera', in: ['p'] }, { id: 'm', type: 'main', in: ['c'] }] }), /layers node or a join/)
  assert.throws(() => normalise({ nodes: [{ id: 'p', type: 'part' }, { id: 'q', type: 'part' }, { id: 'j', type: 'join', in: ['p', 'q'] }, ...end] }), /has a node already/)
  assert.throws(() => normalise({ nodes: [{ id: 'a', type: 'glow', in: ['b'] }, { id: 'b', type: 'blur', in: ['a'] }, { id: 'j', type: 'join', in: ['a'] }, ...end] }), /cycle/)
  assert.throws(() => normalise({ nodes: [{ id: 'a', type: 'show', in: ['c'] }, { id: 'j', type: 'join', in: ['a'] }, ...end] }), /takes a part/)
  for (const k of PART_OP_IDS) assert.equal(NODE_TYPES[k].kind, 'part-op')
})

test('the rules: dressed at the start, underwear stays with skin or fat, no data is said and not faked', () => {
  const at = (l, id) => l.find((x) => x.id === id)
  const start = resolveFigure('ana')
  for (const k of ['shirt', 'trousers', 'shoes', 'underwear', 'skin']) assert.equal(at(start, k).clear, 1, k)
  assert.equal(at(start, 'coat').clear, 0)
  const bare = { shirt: { show: { clear: 0 } }, underwear: { show: { clear: 0 } } }
  assert.equal(at(resolveFigure('ana', bare), 'underwear').clear, 1)
  assert.equal(at(resolveFigure('ana', { ...bare, skin: { show: { clear: 0 } } }), 'underwear').clear, 1, 'fat is there')
  assert.equal(at(resolveFigure('ana', { ...bare, skin: { show: { clear: 0 } }, fat: { show: { clear: 0 } } }), 'underwear').clear, 0)
  assert.equal(at(resolveFigure('ana', {}, { live: { heart: 'live' } }), 'heart').state, 'live')
  const g = fromShort('P.ana.nerves:g150.underwear:c0~main@person.finish')
  assert.ok(lint(g, { live: { ana: { underwear: 'live' } } }).some((x) => /no data for the layer nerves/.test(x.message)))
  assert.ok(lint(g).some((x) => /Underwear stays/.test(x.message)))
  assert.ok(lint(fromShort('P.character.skin:p10~main@person')).some((x) => /cannot do push/.test(x.message)))
})

test('pictures of their own: only within the budget of the device', () => {
  const g = fromShort('P.ana.heart:w80.lungs:b5.liver:w50:b4~main@person.finish'), live = { ana: { heart: 'live', lungs: 'live', liver: 'live' } }
  assert.deepEqual(lint(g, { live }), [])
  assert.ok(lint(g, { tier: 'phone', live }).some((x) => /3 layers with glow or blur; the phone tier draws 1/.test(x.message)))
  const phone = resolveFigure('ana', partsOf(g).ana, { tier: 'phone' }), used = phone.filter((l) => l.ops.glow || l.ops.blur)
  assert.equal(used.length, 1)
  assert.equal(phone.filter((l) => l.dropped).length, 2)
  assert.equal(resolveFigure('ana', partsOf(g).ana).filter((l) => l.ops.glow || l.ops.blur).length, 3)
})

test('the table for the GPU', () => {
  const t = packFigure(resolveFigure('ana', { skin: { show: { clear: 0.5 }, cut: { axis: 'side', at: 0.1, keep: 'above' }, push: { mm: 20 } } }))
  assert.equal(t.length, ROW_FLOATS * LAYER_COUNT)
  const o = ROW_FLOATS * LAYERS.find((l) => l.id === 'skin').n, near = (i, v) => assert.ok(Math.abs(t[o + i] - v) < 1e-6, i + ' is ' + t[o + i])
  near(0, 0.5); near(7, 0.02); near(10, -1); near(11, -0.1)
  assert.deepEqual([...t.slice(0, 6)], [1, 1, 1, 0, 0, 0], 'layer 0 changes nothing')
  assert.ok(isIdle('grade', { bright: 1, colour: 1, warm: 0, hue: 0 }))
  assert.ok(FIGURES.ana.ops.every((k) => PART_OPS[k]))
})

test('clear skin over the bones: gums and eyes go with the skin, brows too', () => {
  const live = { skin: 'part', bones: 'part', mouth: 'live', eyes: 'live', facehair: 'live' }, at = (parts, id, l = live) => resolveFigure('ana', parts, { live: l }).find((x) => x.id === id).clear
  assert.equal(at({}, 'mouth'), 1)
  assert.equal(at({ skin: { show: { clear: 0.5 } } }, 'mouth'), 0)
  assert.equal(at({ skin: { show: { clear: 0.5 } } }, 'eyes'), 0.5)
  assert.equal(at({ skin: { show: { clear: 0 } } }, 'facehair'), 0)
  assert.equal(at({ skin: { show: { clear: 0.5 } } }, 'mouth', { ...live, bones: 'none' }), 1)
})
