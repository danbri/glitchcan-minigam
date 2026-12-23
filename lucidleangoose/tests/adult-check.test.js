import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mayBeUnclothed, WOMEN } from '../src/engine/characters/adult-check.js'
import { markOf } from '../src/engine/ana/suit-body.js'

const ana = JSON.parse(readFileSync(new URL('../src/engine/characters/ana-measures.json', import.meta.url))), mark = markOf(), change = (m, o = {}) => ({ ...ana, ...o, measures: { ...ana.measures, ...m } })
test('the measured body of Ana is that of an adult', () => { assert.equal(ana.mark, mark, 'run scripts/sdf-body/measures.mjs'); assert.deepEqual(mayBeUnclothed(ana, mark), { ok: true, why: [] }) })
test('age alone is not enough, and proportions alone are not enough', () => {
  for (const age of [undefined, NaN, 0, 12, 17, 24.9]) assert.equal(mayBeUnclothed(change({}, { age }), mark).ok, false)
  // The proportions of a child at every size, with the age of an adult: a large head, narrow shoulders and pelvis.
  const small = Object.fromEntries(Object.keys(WOMEN).map((n) => [n, ana.measures[n] * 0.75]))
  for (const k of [0.7, 0.85, 1]) { const m = { ...Object.fromEntries(Object.entries({ ...ana.measures, ...small }).map(([n, v]) => [n, v * k])), 'head height (chin to crown)': (ana.measures.stature * k) / 6.2 }; assert.equal(mayBeUnclothed(change(m), mark).ok, false) }
  assert.equal(mayBeUnclothed(change({ 'head height (chin to crown)': 262 }), mark).ok, false); assert.equal(mayBeUnclothed(change({ stature: 1400 }), mark).ok, false)
})
test('a pelvis wider than bone at the mean with soft parts like hers is refused', () => {
  const at = (mm) => mayBeUnclothed(change({ 'pelvis width': mm * (ana.measures.stature / 1763) }), mark).ok
  assert.equal(at(347), true); assert.equal(at(350), false)
})
test('what is missing or old is a refusal', () => {
  for (const n of ['stature', 'head height (chin to crown)', ...Object.keys(WOMEN)]) assert.equal(mayBeUnclothed(change({ [n]: undefined }), mark).ok, false, n)
  assert.equal(mayBeUnclothed(ana, mark + 1).ok, false); assert.equal(mayBeUnclothed(ana).ok, false); assert.equal(mayBeUnclothed(null, mark).ok, false); assert.equal(mayBeUnclothed(change({}, { species: undefined }), mark).ok, false); assert.equal(mayBeUnclothed(change({}, { form: 'M' }), mark).ok, false)
})
