import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { ANA_FACE } from '../scripts/layers/ana-face.mjs'
import { changedPoints, skinWatch, spareTime } from '../src/engine/ana/face-buffers.js'
import { changesPicture, layered } from '../src/engine/ana/look.js'
import { bodyWGSL } from '../src/engine/ana/skin.js'
import { DYE } from '../docs/studies/faces/skin.js'
import { SMALL_TIERS, TIERS } from '../src/engine/governor.js'
import { LAYERS, ORGANS, changedFigures, planOf, resolveFigure, sameAsStart } from '../src/engine/person-layers.js'
const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')
const live = { ...Object.fromEntries(LAYERS.map((l) => [l.id, 'none'])), ...Object.fromEntries(['eyes', 'mouth', 'facehair', 'hair', 'shirt', 'trousers', 'belt', 'shoes', 'jewellery', 'form', 'bones', ...ORGANS].map((k) => [k, 'live'])), skin: 'part', muscles: 'part' }
const all = (clear) => Object.fromEntries(Object.entries(clear).map(([k, v]) => [k, { show: { clear: v } }]))

test('Muscles, then Dressed: no layered picture', () => {
  const muscles = all({ shirt: 0, trousers: 0, shoes: 0, skin: 0, hair: 0 })
  assert.ok(changesPicture(resolveFigure('ana', muscles, { live })))
  assert.deepEqual(Object.keys(changedFigures({ ana: muscles })), ['ana'])
  // What the quick view leaves in the graph: each layer with the value of the start, organs with 0.
  const dressed = all(Object.fromEntries(LAYERS.map((l) => [l.id, resolveFigure('ana').find((x) => x.id === l.id).clear])))
  assert.equal(dressed.heart.show.clear, 0)
  assert.ok(!changesPicture(resolveFigure('ana', dressed, { live })))
  assert.deepEqual(changedFigures({ ana: dressed }), {})
  assert.ok(!changesPicture(resolveFigure('ana', {}, { live })), 'nor at the start')
  assert.ok(changesPicture(resolveFigure('ana', all({ heart: 1 }), { live })), 'an organ that shows does')
})

test('a node that changes a colour, a part or a shape is a change', () => {
  for (const parts of [{ shirt: { grade: { bright: 1.5 } } }, { muscleneck: { show: { clear: 0 } } }, { skin: { form: { analytic: 1 } } }]) assert.ok(!sameAsStart('ana', parts), JSON.stringify(parts))
  for (const parts of [{}, { shirt: {} }, { skin: { form: { analytic: 0 } } }, { muscleneck: { show: { clear: 1 } } }]) assert.ok(sameAsStart('ana', parts), JSON.stringify(parts))
})

test('one list of small tiers, with the iPad', () => {
  assert.ok(SMALL_TIERS.includes('ios-tablet')); assert.ok(SMALL_TIERS.every((t) => TIERS[t])); assert.ok(!SMALL_TIERS.includes('desktop'))
  for (const f of ['worlds/ana.js', 'compositor-view.js']) assert.ok(!/'ios-phone', 'phone-low'/.test(src(f)), f)
})

test('the list opens without building anything; the suit waits for a garment', () => {
  const panel = src('person-panel.js'), show = panel.slice(panel.indexOf('function show()'), panel.indexOf('function close()'))
  assert.ok(!show.includes('warmPerson')); assert.match(panel, /pointerdown[^\n]*warmPerson/)
  const person = src('engine/ana/person.js'), paint = person.slice(person.indexOf('async paintWith('), person.indexOf('shadowLayered('))
  assert.ok(!paint.includes('createSuitBody(')); assert.match(src('engine/ana/actor.js'), /const p = plan\(list, body\); await Promise\.all\([^\n]*person\.bodyForm\(kind, own\)/)
  assert.ok(!/createRenderPipeline\(/.test(src('engine/ana/ring.js')))
})

test('dressed: no form of her body loads, runs or gives a shadow', () => {
  const live = Object.fromEntries(['bones', 'joints', 'sinew', 'muscles', 'fat', 'skin', 'underwear', 'form', 'shirt', 'trousers', 'belt', 'shoes', ...ORGANS].map((k) => [k, 'live'])), away = (...ids) => Object.fromEntries(ids.map((id) => [id, { show: { clear: 0 } }])), all = { bones: true, muscles: true }
  const forms = (parts, loaded = all) => { const p = planOf(resolveFigure('ana', parts, { live }), loaded); return ['under', 'skin', 'fat', 'linen', 'shade', 'inside'].filter((k) => p[k]).map((k) => (k === 'shade' ? 'shade ' + p.shade : k)).join() }
  for (const loaded of [{}, { bones: true }, all]) for (const parts of [{}, { shirt: { grade: { bright: 1.5 } } }, { hair: { show: { clear: 0 } } }, { heart: { show: { clear: 1 } } }, { skin: { grade: { warm: 0.2 } } }, { bones: { outline: {} } }]) assert.equal(forms(parts, loaded), '', JSON.stringify(parts))
  // And each form comes only with the garment or the skin that is away.
  const clothes = ['shirt', 'trousers', 'shoes']
  assert.equal(forms(away(...clothes, 'form')), 'skin,linen,shade skin')
  assert.ok(!forms(away(...clothes, 'form')).includes('fat'), 'fat only where the skin is open')
  assert.ok(forms({ ...away(...clothes, 'form'), skin: { cut: {} } }).includes('fat'))
  assert.ok(!forms({ ...away(...clothes, 'form', 'fat'), skin: { cut: {} } }).includes('fat'))
  assert.equal(forms(away(...clothes, 'form', 'skin', 'fat', 'muscles', 'sinew', 'hair')), 'inside')
  assert.match(src('engine/ana/suit-body.js'), /if \(!need && !shade\) return/)
})

test('dressed: the shader of her skin throws no point away, and her neck has its form also when she is dressed', () => {
  // A discard in the usual picture stops the early depth test of a phone, for a skin that nobody sees.
  const skin = (out) => { const t = bodyWGSL('', DYE.Ana, [0.5, 0.4, 0.3], out); return t.slice(t.indexOf('fn skinFragment'), t.length) }
  assert.ok(!skin(undefined).includes('discard')); assert.match(skin(layered(3)), /if\(P\.whole\.x>\.5&&i\.flesh\.y>912\.\)\{discard;\}/)
  assert.match(src('engine/ana/skin.js'), /if\(skin&&body\.y<1512\.\)\{ let g=skinRelief/) // the form of her neck shows above the collar, as in the live app
})

test('spare time: not at once, not after a slow picture', () => {
  let t = 0; const s = spareTime({ clock: () => t }), run = (ms, step) => { for (const end = t + ms; t < end;) { t += step; s.picture() } }
  run(3000, 16); assert.ok(!s.now); run(4000, 16); assert.ok(s.now)
  run(100, 100); assert.ok(!s.now); run(2100, 16); assert.ok(s.now)
  t += 500; assert.ok(!s.now, 'no pictures now')
  t = 0; const slow = spareTime({ clock: () => t }); for (; t < 20000; t += 60) slow.picture(); assert.ok(!slow.now)
})

test('the points of the face go to the GPU only when they moved', () => {
  const get = (f) => { const b = readFileSync(new URL('../docs/studies/faces/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }
  const face = new Face(unpack(get('face.bin')), unpack(get('ana.bin')), ANA_FACE); face.openLook = true
  for (let i = 0; i < 120; i++) face.step(1 / 60)
  const moved = skinWatch(face), lists = [[face.pos, 3, 1e-5], [face.nor, 3, 1e-3], [face.fold, 2, 1e-3]], gpu = lists.map(([d]) => new Float32Array(d.length)), find = lists.map(([d, wide, least]) => changedPoints(d, wide, least))
  let calls = 0; const send = () => 4 * lists.reduce((s, [d], i) => s + find[i]((from, count) => { calls++; gpu[i].set(d.subarray(from, from + count), from) }), 0)
  assert.ok(moved()); face.pose(); const whole = send(); assert.equal(whole, 4 * (face.pos.length + face.nor.length + face.fold.length))
  assert.ok(!moved()); assert.equal(send(), 0, 'nothing moved')
  // The eyes follow a viewer a little to the side: no new skin.
  for (const e of face.eyes) e.yaw += 0.05
  assert.ok(!moved())
  // A small move of the lids: a small part of the points, and what the GPU has is right.
  for (const e of face.eyes) { e.up += 0.05; e.low += 0.02 }
  assert.ok(moved()); face.pose(); calls = 0; const lids = send()
  console.log('bytes: whole face ' + whole + ', lids ' + lids + ' in ' + calls + ' calls')
  assert.ok(lids > 0 && lids < whole / 2, lids + ' of ' + whole); assert.ok(calls <= 60, calls + ' calls')
  lists.forEach(([d, , least], i) => { let most = 0; d.forEach((v, k) => { most = Math.max(most, Math.abs(v - gpu[i][k])) }); assert.ok(most <= least * 1.001, most + '') })
})

test('the bone of the belt goes to the GPU with the elbows', () => {
  const person = src('engine/ana/person.js')
  assert.match(person, /beltBone\(matrices\(/); assert.match(person, /elbows = new Float32Array\(12 \* \(BELT \+ 1 - OWN\)\)/); assert.match(person, /i < elbows\.length; i\+\+\) elbows\[i\] = M\[12 \* OWN \+ i\]/)
})
