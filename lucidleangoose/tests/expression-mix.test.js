import test from 'node:test'
import assert from 'node:assert/strict'
import { NAMES, SHORT, createMix, mixText, readMix, shortAt, together } from '../src/engine/ana/expression-mix.js'
import { RESTING, STARTS } from '../docs/studies/faces/expressions.js'
const run = (mix, s, base = {}, rest = RESTING.Ana) => { let out; for (let t = 0; t < s; t += 1 / 60) out = mix.step(1 / 60, base, rest); return out }

test('with nothing mixed the face is the one of the task', () => { const mix = createMix(); assert.equal(mix.step(0.1, STARTS.Smile, {}), null); mix.set({ Smile: 0.5 }); run(mix, 3); mix.set({}); assert.equal(run(mix, 3), null); assert.equal(mix.busy, false) })
test('two expressions act together, each in its own muscles, and no muscle pulls more than fully', () => {
  const mix = createMix(); mix.set({ Smile: 0.6, 'Worried brows': 0.5 }); const both = run(mix, 3)
  for (const [n, w] of [['Smile', 0.6], ['Worried brows', 0.5]]) for (const [k, v] of Object.entries(STARTS[n])) assert.ok(both[k][1] >= (Array.isArray(v) ? v[1] : v) * w - 0.01, n + ' ' + k)
  for (const v of Object.values(together(NAMES.map((n) => [STARTS[n], 1])))) for (const x of v) assert.ok(x >= 0 && x <= 1)
})
test('one side stays one side', () => { const mix = createMix(); mix.set({ Wink: 1 }); const w = run(mix, 3), one = Object.entries(STARTS.Wink).filter(([, v]) => Array.isArray(v) && v[0] !== v[1]); assert.ok(one.length); for (const [k, v] of one) assert.equal(Math.sign(w[k][0] - w[k][1]), Math.sign(v[0] - v[1])) })
test('a short expression comes and goes by itself within half a second, over the face of a task', () => {
  const mix = createMix(), long = SHORT.come + SHORT.stay + SHORT.go; assert.ok(long <= 0.5); assert.equal(shortAt(0), 0); assert.equal(shortAt(long), 0); assert.equal(shortAt(SHORT.come + 0.01), 1)
  mix.flash('Raised brows'); const top = run(mix, 0.15, STARTS.Smile); assert.ok(top.frontalisOuter[0] > 0.5); assert.ok(top.zygomaticusMajor[0] >= 0.75 - 1e-9); assert.equal(run(mix, 0.6, STARTS.Smile), null); assert.throws(() => mix.flash('Anger of a wolf'))
})
test('the mix goes into a link and back; other words are left out', () => { const held = { Smile: 0.6, 'Worried brows': 0.3 }; assert.deepStrictEqual(readMix(mixText(held)), held); assert.deepStrictEqual(readMix('smile.60_dragon.90_frown.x'), { Smile: 0.6 }); assert.deepStrictEqual(readMix(null), {}) })
