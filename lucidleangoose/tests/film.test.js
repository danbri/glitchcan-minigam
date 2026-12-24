import test from 'node:test'
import assert from 'node:assert/strict'
import { FILM, FILM_START, FILM_WGSL, LENS_WGSL, filmNumbers, readsOf } from '../src/engine/film.js'
import { FILM_READS, HALF } from '../src/engine/film-plan.js'
import { COSTS, NODE_TYPES, PASS_BUDGET, fromShort, plan, toShort } from '../src/engine/compositor.js'
import { opFromShort, packFigure, resolveFigure } from '../src/engine/person-layers.js'

// The shader's noise, in JavaScript: 32-bit whole numbers as in WGSL.
const noise = (x, y, turn) => {
  let v = ((x & (HALF - 1)) | ((y & (2 * HALF - 1)) << 7) | (turn << 14)) >>> 0
  v = (Math.imul(v, 747796405) + 2891336453) >>> 0
  v = Math.imul(((v >>> ((v >>> 28) + 4)) ^ v) >>> 0, 277803737) >>> 0
  v = ((v >>> 22) ^ v) >>> 0
  const q = [0, 8, 16, 24].map((s) => (v >>> s) & 255), sign = x & HALF ? -1 : 1
  return [0, 1, 2].map((k) => sign * (q[k] - q[k + 1]))
}
test('the noise of each tile of grain adds to nothing, from any corner and at any turn', () => {
  for (const [x0, y0, turn] of [[0, 0, 0], [37, 5, 1], [1000, 777, 4095]])
    for (let k = 0; k < 3; k++) {
      let sum = 0, size = 0
      for (let y = 0; y < 8; y++) for (let x = 0; x < 2 * HALF; x++) { const n = noise(x0 + x, y0 + y, turn)[k]; sum += n; size += n * n }
      assert.equal(sum, 0)
      const spread = Math.sqrt(size / (16 * HALF)) / 255
      assert.ok(spread > 0.37 && spread < 0.45, 'spread ' + spread)
    }
})
test('the strengths stay in the range where the proofs of lean/Film.lean do not cut them, also at the end of the sliders', () => {
  const most = (k) => FILM[k] * NODE_TYPES.film.params[k].max
  assert.ok(most('grain') <= 0.25 && most('soft') <= 0.25 && most('fade') <= 0.06)
})
test('film: off without a node, no reads on phones, no movement when a person asked for less', () => {
  assert.deepEqual(filmNumbers(null, { height: 900 }), { film: [0, 0, 0, 1], lens: [0, 0, 0, 0] })
  const big = filmNumbers(FILM_START, { height: 2200, time: 1 }), small = filmNumbers(FILM_START, { height: 900, time: 1, tier: 'ios-phone' })
  assert.deepEqual(big.lens.slice(2), [4, 8])
  assert.deepEqual(small.lens.slice(2), [0, 0])
  assert.equal(big.film[3], 2)
  assert.equal(big.film[2], 12)
  assert.equal(filmNumbers(FILM_START, { height: 900, time: 9, still: true }).film[2], 0)
  assert.deepEqual(Object.keys(FILM_READS).sort(), Object.keys(PASS_BUDGET).sort())
  assert.equal(readsOf('unknown'), FILM_READS.desktop)
  assert.ok(/fn grainOf/.test(FILM_WGSL) && /softOf\(c,/.test(LENS_WGSL))
})
test('the film node: after the finish, no pass of its own, and it goes through a link', () => {
  assert.equal(COSTS.film, 0)
  assert.equal(plan(fromShort('main@person.finish')).outputs[0].film, undefined)
  assert.deepEqual(plan(fromShort('main@person.finish.film')).outputs[0].film, { grain: 1, soft: 1, halo: 1, fade: 1 })
  const g = fromShort('main@person.finish.film:50_0_150_0')
  assert.deepEqual(plan(g).outputs[0].film, { grain: 0.5, soft: 0, halo: 1.5, fade: 0 })
  assert.deepEqual(fromShort(toShort(g)), g)
  assert.throws(() => fromShort('main@person.film.finish'), /film comes after a finish/)
  assert.throws(() => fromShort('main@person.film'), /film comes after a finish/)
  assert.throws(() => fromShort('main@person.finish.film.film'), /one film node/)
})
test('uneven skin: 1 at the start, and the node moves it', () => {
  const at = (parts) => packFigure(resolveFigure('ana', parts))[15]
  assert.equal(at({}), 1)
  assert.equal(at({ skin: { uneven: { amount: 0 } } }), 0)
  assert.equal(at({ skin: { uneven: { amount: 1.5 } } }), 1.5)
  assert.deepEqual(opFromShort('u50'), ['uneven', { amount: 0.5 }])
})
