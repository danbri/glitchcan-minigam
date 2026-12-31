// Which layers go together when a person takes one away (engine/person-layers.js), for all combinations.
import test from 'node:test'
import assert from 'node:assert/strict'
import { planOf, resolveFigure } from '../src/engine/person-layers.js'

const live = { bones: 'live', joints: 'part', skin: 'live', underwear: 'live', fat: 'live', muscles: 'live' }
const CLOTHES = ['shirt', 'trousers', 'shoes'], PARTS = ['skin', 'belt', 'bones', ...CLOTHES]
const show = (away, asked = {}) => resolveFigure('ana', { ...Object.fromEntries(away.map((id) => [id, { show: { clear: 0 } }])), ...asked }, { live, shipped: true })
const seen = (list) => new Set(list.filter((l) => l.clear > 0).map((l) => l.id))

test('no combination of layers leaves a part without its holder', () => {
  for (let n = 0; n < 2 ** PARTS.length; n++) {
    const away = PARTS.filter((_, k) => n & (1 << k)), list = show(away), at = seen(list), name = away.join(' ') || 'nothing', p = planOf(list, { bones: true, muscles: true })
    if (away.includes('trousers')) assert.ok(!at.has('belt'), 'belt without trousers: ' + name)
    if (away.includes('skin')) assert.ok(at.has('hair') && !at.has('facehair'), 'only brows and lashes fade with skin ' + name)
    if (away.includes('skin') && away.includes('bones')) for (const id of ['eyes', 'mouth', 'jewellery']) assert.ok(!at.has(id), id + ' without a head: ' + name)
    if (CLOTHES.some((id) => away.includes(id))) assert.ok(away.includes('skin') ? p.inside || p.fat : p.skin && p.linen && p.shade === 'skin', 'nothing holds the parts: ' + name)
    else assert.ok(!p.skin && !p.linen && !p.fat && !p.shade, 'dressed: her body is not drawn: ' + name)
  }
})
test('a part that a person asks for alone stays', () => {
  assert.ok(seen(show(['trousers'], { belt: { show: { clear: 1 } } })).has('belt'))
  assert.ok(seen(show(['skin', 'bones'], { hair: { show: { clear: 0.5 } } })).has('hair'))
})
test('her own skin is under each garment that is away, clear or cut', () => {
  for (const id of CLOTHES) for (const how of [{ show: { clear: 0 } }, { show: { clear: 0.5 } }, { cut: { axis: 'height', at: 0.8 } }]) {
    const p = planOf(show([], { [id]: how }), { bones: true, muscles: true }); assert.ok(p.skin && p.linen && !p.fat, id + ' ' + JSON.stringify(how))
  }
})
