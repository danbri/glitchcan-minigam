// The skin of Ana is one material with a short text for each part that calls it. node --test tests/skin-material.test.js
// The numbers at the joins: scripts/check-skin-joins.mjs. Lessons: skill faces, "Skin of the whole body".
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SKIN_OF, WORN, skinMaterialWGSL } from '../src/engine/ana/skin-material.js'

const tone = [0.55, 0.345, 0.255], of = Object.fromEntries(Object.keys(SKIN_OF).map((k) => [k, skinMaterialWGSL({ tone, of: k })])), src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')

test('no part throws a picture point away, reads a picture or needs a binding', () => {
  for (const [k, text] of Object.entries(of)) assert.doesNotMatch(text, /discard|@group|textureSample|texture_/, k)
})
test('neck and hand do not pay for the rest of the body', () => {
  assert.ok(of.neck.length < 0.8 * of.body.length && of.hand.length < 0.9 * of.body.length, `${of.neck.length} ${of.hand.length} ${of.body.length}`)
  for (const k of ['neck', 'hand']) assert.doesNotMatch(of[k], /fn skinForm/, k)
  assert.match(of.body, /fn skinForm/); assert.match(src('engine/ana/suit-body.js'), /skinForm\(rest\)/)
})
test('a red place that a part leaves out has ended before the join', () => {
  const nearest = (w, y) => Math.exp(-(((w.at[1] - y) / w.r) ** 2)) * w.red // sm_at() is a bell with this radius, and the place beside it only makes it less
  for (const w of WORN) { if (!SKIN_OF.neck.includes(w.of)) assert.ok(nearest(w, 1430) < 0.002, w.n + ' at the neck')
    if (!SKIN_OF.hand.includes(w.of) && w.of === 'arm') assert.ok(nearest(w, 930) < 0.002, w.n + ' at the forearm')
    if (!SKIN_OF.body.includes(w.of)) assert.ok(nearest(w, 900) < 0.002, w.n + ' at the forearm') }
})
