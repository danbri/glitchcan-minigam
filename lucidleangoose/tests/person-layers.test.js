import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NODE_TYPES, fromShort, lint, normalise, partsOf, plan, presetGraph, setPart, toJsonLd, toShort, withAllParts } from '../src/engine/compositor.js'
import { FIGURES, LAYERS, LAYER_COUNT, LAYER_IDS, LAYER_PARTS, PART_OPS, PART_OP_IDS, RETIRED, ROW_FLOATS, clearOf, isIdle, numbersOf, opFromShort, opToShort, packFigure, planOf, resolveFigure } from '../src/engine/person-layers.js'
import { peel, visibleLayers } from '../src/engine/characters/body-layers.js'
import { SHAPE_PARTS } from '../src/engine/ana/shape-parts.js'
import { readShipped } from '../src/engine/shipped.js'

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

test('the rules: dressed at the start, independent clothing, no data is said and not faked', () => {
  const at = (l, id) => l.find((x) => x.id === id)
  const start = resolveFigure('ana')
  for (const k of ['shirt', 'trousers', 'shoes', 'underwear', 'skin']) assert.equal(at(start, k).clear, 1, k)
  assert.equal(at(start, 'coat').clear, 0)
  const bare = { shirt: { show: { clear: 0 } }, underwear: { show: { clear: 0 } } }
  assert.equal(at(resolveFigure('ana', bare, { shipped: true }), 'underwear').clear, 0)
  assert.equal(at(resolveFigure('ana', { ...bare, skin: { show: { clear: 0 } } }, { shipped: true }), 'underwear').clear, 0, 'isolated fat')
  assert.equal(at(resolveFigure('ana', { ...bare, skin: { show: { clear: 0 } }, fat: { show: { clear: 0 } } }, { shipped: true }), 'underwear').clear, 0)
  assert.equal(at(resolveFigure('ana', bare, { shipped: false }), 'underwear').clear, 0, 'in development it is a layer as any other')
  assert.equal(at(resolveFigure('ana', {}, { shipped: false }), 'shirt').clear, 1, 'dressed at the start in development too')
  assert.deepEqual(['1', 'true', 1, true, '', '0', undefined].map(readShipped), [true, true, true, true, false, false, false])
  assert.equal(at(resolveFigure('ana', {}, { live: { heart: 'live' } }), 'heart').state, 'live')
  const g = fromShort('P.ana.nerves:g150.underwear:c0~main@person.finish')
  assert.ok(lint(g, { live: { ana: { underwear: 'live' } } }).some((x) => /no data for the layer nerves/.test(x.message)))
  assert.equal(lint(g).some((x) => /Underwear stays/.test(x.message)), false)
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

test('parts of a layer: like the parent until a node for the part says something else', () => {
  const row = (parts, id) => { const n = [...LAYERS, ...LAYER_PARTS].find((l) => l.id === id).n; return [...packFigure(resolveFigure('ana', parts)).slice(ROW_FLOATS * n, ROW_FLOATS * (n + 1))] }
  const numbers = [...LAYERS, ...LAYER_PARTS].map((l) => l.n)
  assert.equal(new Set(numbers).size, numbers.length)
  assert.equal(Math.max(...numbers) + 1, LAYER_COUNT)
  assert.ok(LAYER_PARTS.every((p) => /^[a-z]+$/.test(p.id) && LAYERS.some((l) => l.id === p.parent)))
  assert.equal(LAYER_IDS.length, LAYERS.length + LAYER_PARTS.length)
  // no node of its own: the row of the parent, and the list is as before
  const parent = { muscles: { show: { clear: 0.4 }, grade: { bright: 1.5 }, outline: { width: 2 } } }
  assert.equal(resolveFigure('ana', parent).length, LAYERS.length)
  assert.deepEqual(row(parent, 'muscleneck'), row(parent, 'muscles'))
  // one operation of its own: only that one changes
  const own = { ...parent, muscleneck: { grade: { bright: 0.5 } } }, a = row(own, 'muscleneck'), b = row(own, 'muscles')
  assert.equal(a[1], 0.5); a[1] = b[1]; assert.deepEqual(a, b)
  // the parent is away: so is the part, but it can say that it stays
  const away = { muscles: { show: { clear: 0 } }, musclechest: { grade: { bright: 2 } }, musclecalf: { show: { clear: 1 } } }, on = clearOf(resolveFigure('ana', away))
  assert.deepEqual([on.muscleneck, on.musclechest, on.musclecalf], [0, 0, 1])
  // an operation that changes nothing takes the one of the parent away
  assert.equal(row({ ...parent, musclefoot: { outline: { width: 0 } } }, 'musclefoot')[12], 0)
  // no data on the parent is no data on the part
  assert.equal(resolveFigure('ana', { muscleneck: { show: { clear: 1 } } }).at(-1).state, 'none')
  assert.equal(resolveFigure('ana', { muscleneck: { show: { clear: 1 } } }, { live: { muscles: 'part' } }).at(-1).state, 'part')
})

test('parts of a layer: the picture of the parent has its parts, a part can have its own', () => {
  const parts = { muscles: { blur: { radius: 6 } }, muscleneck: { glow: { amount: 1 } }, musclefoot: { grade: { bright: 2 } } }, list = resolveFigure('ana', parts), at = (id) => list.find((l) => l.id === id)
  assert.equal(at('muscleneck').ops.blur, undefined)
  assert.deepEqual(numbersOf(at('muscles'), list), [22, ...LAYER_PARTS.filter((p) => p.parent === 'muscles' && p.n !== 41).map((p) => p.n)])
  assert.deepEqual(numbersOf(at('muscleneck'), list), [41])
  assert.deepEqual(resolveFigure('ana', parts, { tier: 'phone' }).find((l) => l.id === 'muscleneck').dropped, ['glow'])
})

test('short links: a part goes there and back, an old link gives the same rows', () => {
  const s = 'P.ana.muscles:c40.muscleneck:g50~main@person.finish'
  assert.equal(toShort(fromShort(s)), s)
  assert.deepEqual(partsOf(fromShort(s)).ana.muscleneck, { grade: { bright: 0.5, colour: 1, warm: 0, hue: 0 } })
  const old = fromShort('P.ana.shirt:c0.skin:c35:l120_40~main@person.finish'), t = packFigure(resolveFigure('ana', partsOf(old).ana))
  assert.ok(Math.abs(t[ROW_FLOATS * 24] - 0.35) < 1e-6); assert.equal(t[ROW_FLOATS * 33], 0); assert.equal(resolveFigure('ana', partsOf(old).ana).length, LAYERS.length)
})

test('anatomical views clear the garment when skin is hidden', () => {
  const live = { skin: 'live', fat: 'part', underwear: 'live', muscles: 'part' }, away = (...k) => Object.fromEntries(k.map((id) => [id, { show: { clear: 0 } }])), at = (parts, shipped) => clearOf(resolveFigure('ana', parts, { live, shipped })).underwear
  assert.equal(at(away('skin', 'underwear'), true), 0); assert.equal(at(away('skin', 'underwear'), false), 0); assert.equal(at(away('skin', 'fat'), true), 0); assert.equal(at(away('fat', 'underwear'), true), 0)
})

test('the garment has independent opacity and does not reset other layers', () => {
  const live = Object.fromEntries(LAYERS.map(l => [l.id, 'live']))
  for (const clear of [0, 0.25, 1]) {
    const list = resolveFigure('ana', {
      shirt: { show: { clear: 0 } }, trousers: { show: { clear: 0 } },
      underwear: { show: { clear }, grade: { warm: .3 } },
      skin: { push: { mm: 5 } }
    }, { live })
    const plan = planOf(list)
    assert.equal(plan.on.underwear, clear)
    assert.equal(!!plan.linen, clear > 0)
    assert.equal(plan.on.skin, 1)
    assert.equal(list.find(l => l.id === 'skin').ops.push.mm, 5)
    assert.equal(packFigure(list)[32 * ROW_FLOATS], clear)
  }
})

test('a cut takes skin, fat and garment in one plane', () => {
  const code = readFileSync(new URL('../src/engine/ana/suit-body.js', import.meta.url), 'utf8')
  assert.match(code, /fn bared\(p:vec3f\)->bool\{ return \(K\[\$\{N\.skin\}\]\[0\]\.x>0\.\|\|K\[\$\{N\.fat\}\]\[0\]\.x>0\.\)&&!stays\(\$\{N\.skin\},p\)&&!stays\(\$\{N\.fat\},p\); \}/) // the garment goes only where both are cut
  assert.match(code, /underwear: 'covered\(rest\)<=0\.\|\|[^']*\|\|bared\(rest\)'/)
})

test('missing skin keeps the clothes on, missing clothing does not block anatomy', () => {
  const all = Object.fromEntries(LAYERS.map((l) => [l.id, 'live'])), gone = (...k) => Object.fromEntries(k.map((id) => [id, { show: { clear: 0 } }]))
  for (const [live, shipped] of [[{ ...all, underwear: 'none' }, true], [{ ...all, body: 'none' }, true], [{ ...all, body: 'none' }, false]]) for (const parts of [gone('shirt', 'trousers', 'shoes'), gone('shirt', 'trousers', 'belt', 'shoes', 'skin'), gone('shirt'), { shirt: { cut: {} }, trousers: { show: { clear: 0.3 } } }, { ...gone('trousers'), skin: { cut: {} } }, { ...gone('trousers', 'shirt', 'shoes', 'skin'), fat: { cut: {} } }, {}]) for (const loaded of [{}, { bones: true, muscles: true }]) {
    const l = resolveFigure('ana', parts, { live, shipped }), p = planOf(l, loaded)
    if (live.underwear === 'none') { assert.ok(!p.linen); assert.ok(!l.some(x => x.stuck)); continue }
    assert.ok(!p.skin && !p.fat && !p.linen && !p.shade, JSON.stringify(parts))
    for (const id of ['shirt', 'trousers', 'belt', 'shoes']) { const x = l.find((y) => y.id === id); assert.ok(x.clear === 1 && x.stuck && !x.ops.cut, id) }
  }
  const p = planOf(resolveFigure('ana', gone('shirt', 'trousers', 'shoes'), { live: { ...all, underwear: 'none' }, shipped: false })); assert.ok(p.skin && !p.linen)
  const b = resolveFigure('ana', gone('shirt', 'trousers', 'shoes', 'skin', 'fat'), { live: { ...all, underwear: 'none' }, shipped: true }); assert.ok(b.find((x) => x.id === 'shirt').clear === 0 && planOf(b, { bones: true }).inside)
})

test('the quick views: "Skin" is her skin, with optional clothing; "Dressed" is the start', () => {
  const live = Object.fromEntries(LAYERS.map((l) => [l.id, 'live'])), panel = readFileSync(new URL('../src/person-panel.js', import.meta.url), 'utf8'), worn = panel.match(/const WORN = (\[[^\]]*\])/)[1].replaceAll("'", '"')
  const at = (l, id) => l.find((x) => x.id === id).clear, l = resolveFigure('ana', Object.fromEntries(JSON.parse(worn).map((id) => [id, { show: { clear: 0 } }])), { live, shipped: true }), p = planOf(l, { bones: true, muscles: true })
  assert.deepEqual([at(l, 'skin'), at(l, 'underwear'), !!p.skin, !!p.linen, p.shade], [1, 0, true, false, 'skin'])
  const dev = resolveFigure('ana', Object.fromEntries(JSON.parse(worn).map((id) => [id, { show: { clear: 0 } }])), { live, shipped: false }), q = planOf(dev, { bones: true, muscles: true })
  assert.deepEqual([at(dev, 'skin'), at(dev, 'underwear'), !!q.skin, !!q.linen, q.shade], [1, 0, true, false, 'skin'], 'in development: real clothes, or none')
  assert.match(panel, /\n  Dressed: \[\],/); const d = planOf(resolveFigure('ana', {}, { live, shipped: true })); assert.ok(!d.skin && !d.linen && !d.fat && !d.shade)
})

test('the plain suit is gone: old addresses and saved looks that name it open without it', () => {
  assert.ok(!LAYERS.some((l) => RETIRED.includes(l.id) || l.n === 40))
  for (const [old, now] of [['P.ana.form:c100~main@person', null], ['P.ana.form:c0.shirt:c0~main@person', 'shirt'], ['P.ana.shirt:c0.form:c100:qs50~main@person', 'shirt']]) { const g = fromShort(old), l = g.nodes.filter((n) => n.type === 'part'); assert.deepEqual(l.map((n) => n.layer), now ? [now] : []) }
  const g = fromShort('P.ana.shirt:c0~main@person'), join = g.nodes.find((n) => n.type === 'join'); g.nodes.push({ id: 'old', type: 'part', figure: 'ana', layer: 'form', in: [] }, { id: 'old-q', type: 'slice', in: ['old'], axis: 'side', at: 0.5 }); join.in.push('old-q')
  assert.deepEqual(partsOf(normalise(g)), partsOf(fromShort('P.ana.shirt:c0~main@person')))
  const alone = { nodes: [{ id: 'scene', type: 'layers', in: [] }, { id: 'old', type: 'part', figure: 'ana', layer: 'form', in: [] }, { id: 'people', type: 'join', in: ['old'] }, { id: 'cam', type: 'camera', camera: 'person', in: ['scene', 'people'] }, { id: 'out', type: 'main', in: ['cam'] }] }
  assert.deepEqual(partsOf(normalise(alone)), {}); assert.ok(!lint(alone).some((x) => x.level === 'error'))
  for (const f of ['src/engine/ana/person.js', 'src/engine/ana/actor.js', 'src/worlds/ana.js', 'src/person-panel.js']) assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /ana-suit|suitFile|'suit'|plain suit/i, f)
})
test('a plane through her body takes the garment away in front of it, and the locked garment stays behind it', () => {
  const live = Object.fromEntries(LAYERS.map((l) => [l.id, 'live'])), l = resolveFigure('ana', { shirt: { show: { clear: 0 } }, trousers: { show: { clear: 0 } }, skin: { slice: { axis: 'side' } } }, { live, shipped: true }), p = planOf(l); assert.equal(p.skin.slice.axis, 'side'); assert.equal(p.linen, p.skin)
  const code = readFileSync(new URL('../src/engine/ana/suit-body.js', import.meta.url), 'utf8'); assert.match(code, /kind === 'underwear' \? '\|\|cut\|\|inside' : ''/)
})

test('whole-body anatomy keeps the eyes with tissue and clears them for a skull', () => {
  const live = Object.fromEntries(LAYERS.map(l => [l.id, 'live']))
  const hide = { show: { clear: 0 } }
  const parts = { shirt: hide, trousers: hide, shoes: hide, skin: hide, eyes: { show: { clear: 1 } } }
  for (const view of ['fat', 'muscles', 'bones']) {
    const list = resolveFigure('ana', parts, { live, shipped: true })
    const { on, linen, fat } = planOf(list, { bones: true, muscles: true })
    assert.equal(on.eyes, Number(view !== 'bones'))
    assert.equal(linen, null)
    assert.equal(!!fat, view === 'fat')
    parts[view] = hide
  }
})

test('finger bones stay enclosed while any overlying hand surface is opaque and uncut', () => {
  const live = Object.fromEntries(LAYERS.map(l => [l.id, 'live']))
  const parts = {}
  const closed = () => planOf(resolveFigure('ana', parts, { live, shipped: true }), { bones: true, muscles: true }).closedHands
  for (const id of ['skin', 'fat']) {
    assert.equal(closed(), true)
    parts[id] = { cut: { axis: 'height', at: .8 } }
    assert.equal(closed(), id !== 'fat')
    parts[id] = { show: { clear: .5 } }
    assert.equal(closed(), id !== 'fat')
    parts[id] = { show: { clear: 0 } }
  }
  // Separate intrinsic muscles expose the hand skeleton through the gaps.
  assert.equal(closed(), false)
})

test('skin opacity leaves scalp hair and eyes over solid tissue unchanged through zero', () => {
  const live = Object.fromEntries(LAYERS.map(l => [l.id, 'live']))
  for (const clear of [1, .35, .15, .05, 0, .05]) {
    const { on, closedHands } = planOf(resolveFigure('ana', { skin: { show: { clear } } }, { live }))
    assert.deepEqual([on.hair, on.eyes, on.facehair, on.fat, on.underwear, closedHands], [1, 1, clear, 1, clear, true])
  }
})

test('the body editor and legacy layer presets use the same independent wardrobe', () => {
  const editor = SHAPE_PARTS.find(part => part.id === 'body')
  assert.ok(editor.off.includes('*worn'))
  assert.ok(!editor.keep?.includes('underwear'))
  for (const [depth, visible] of ['clothes', 'skin', 'fat', 'muscle', 'bone'].entries()) {
    const state = visibleLayers(peel(depth))
    assert.equal(state[visible], 1)
    assert.equal(state.underwear, Number(depth === 0))
    assert.equal(visibleLayers({ ...peel(depth), underwear: .5 }).underwear, .5)
  }
})
