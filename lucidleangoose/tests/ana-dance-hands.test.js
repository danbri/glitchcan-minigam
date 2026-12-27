import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { FORMS, dancingHands, formOf } from '../src/engine/ana/dance-hands.js'
import { frames, matrices } from '../docs/studies/rummage/figure.js'
import { dancer } from '../rummage/dance-page/watch.mjs'

// The relaxed hand forms of the dance (src/engine/ana/dance-hands.js): picture only.
test('the hands of the dance sit on the wrists, change slowly and use all forms', async () => {
  const net = globalThis.fetch; globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(await readFile(new URL(String(u).split('?')[0]), 'utf8')) })
  try { await frames() } finally { globalThis.fetch = net }
  const d = await dancer(), links = d.stand(1).at(-1).links, rest = d.rest, hands = dancingHands(rest)
  const own = Float32Array.from(matrices(links, rest, undefined, false, 0)), mine = matrices(links, rest, hands.fingers(links)), HANDS = 12 * 45
  for (let i = HANDS; i < HANDS + 12 * 64; i++) assert.ok(Math.abs(own[i] - mine[i]) < 1e-4, 'the first form is the resting hand of figure.js, both sides, number ' + i)
  const used = new Set(), at = () => hands.fingers(links).flatMap((h) => h.map((m) => m.elements.slice(12, 15)))
  let before = at(), most = 0
  for (let n = 0; n < 40; n++) { const style = Array.from({ length: 10 }, (_, i) => Math.sin(7.3 * n + 2.1 * i)); used.add(formOf(style, 0)).add(formOf(style, 1)); for (let t = 0; t < 10; t++) { hands.settle(1 / 60, style); const next = at(); next.forEach((p, i) => { most = Math.max(most, Math.hypot(...p.map((x, k) => x - before[i][k]))) }); before = next } }
  assert.equal(used.size, Object.keys(FORMS).length)
  assert.ok(most < 0.012 && before.flat().every(Number.isFinite), 'largest way of a finger bone in one picture: ' + most)
})
