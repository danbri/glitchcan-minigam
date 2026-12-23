import test from 'node:test'
import assert from 'node:assert/strict'
import { needsForm, resolveFigure } from '../src/engine/person-layers.js'

const live = { bones: 'live', joints: 'part' }
const CLOTHES = ['shirt', 'trousers', 'shoes'], PARTS = ['form', 'skin', 'belt', 'bones', ...CLOTHES]
const show = (away, asked = {}) => resolveFigure('ana', { ...Object.fromEntries(away.map((id) => [id, { show: { clear: 0 } }])), ...asked }, { live })
const seen = (list) => new Set(list.filter((l) => l.clear > 0).map((l) => l.id))
const bones = (at) => at.has('bones') && !at.has('skin')

test('no combination of layers leaves a part without its holder', () => {
  for (let n = 0; n < 2 ** PARTS.length; n++) {
    const away = PARTS.filter((_, k) => n & (1 << k)), list = show(away), at = seen(list), name = away.join(' ') || 'nothing', form = needsForm(list, bones(at))
    if (away.includes('trousers')) assert.ok(!at.has('belt'), 'belt without trousers: ' + name)
    if (away.includes('skin')) for (const id of ['hair', 'facehair']) assert.ok(!at.has(id), id + ' without skin: ' + name)
    if (away.includes('skin') && away.includes('bones')) for (const id of ['eyes', 'mouth', 'jewellery']) assert.ok(!at.has(id), id + ' without a head: ' + name)
    if (!away.includes('form')) assert.ok(form || bones(at) || !['skin', ...CLOTHES].some((id) => away.includes(id)), 'nothing holds the parts: ' + name)
    else assert.ok(!form, 'a form that a person switched off stays off: ' + name)
  }
})
test('dressed at the start: no form is drawn', () => assert.equal(needsForm(show([])), false))
test('a part that a person asks for alone stays', () => {
  assert.ok(seen(show(['trousers'], { belt: { show: { clear: 1 } } })).has('belt'))
  assert.ok(seen(show(['skin', 'bones'], { hair: { show: { clear: 0.5 } } })).has('hair'))
})
test('a garment that is partly clear or cut has the form under it', () => {
  assert.ok(needsForm(show([], { shirt: { show: { clear: 0.5 } } })))
  assert.ok(needsForm(show([], { trousers: { cut: { axis: 'height', at: 0.8 } } })))
})
