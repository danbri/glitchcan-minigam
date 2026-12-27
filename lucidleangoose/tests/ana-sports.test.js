import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { trial } from '../scripts/ana-sports.mjs'

const { box, fall, run, brake, at, stop } = JSON.parse(readFileSync('src/engine/ana/sports.json'))
test('Alternating punches leave both wrists in reach and Ana standing', () => {
  const r = trial('box', box, 12, { brace: fall })
  assert.ok(r.up && r.side < 0.1 && r.reaches.every((x) => x > 0.4), JSON.stringify(r))
  assert.ok(!trial('box', box, 3, { strength: 0 }).up)
})

test('Compare early bracing against the standard reflex for diagonal falls', () => {
  const directions = [
    [32, 32],
    [-32, 32],
    [32, -32],
    [-32, -32],
  ]
  const measure = (p) => directions.map((push) => trial('fall', p, 4, { push }).impact)
  const base = measure(Array(8).fill(0)),
    braced = measure(fall)
  const mean = (rows) => rows[0].map((_, i) => rows.reduce((a, r) => a + r[i], 0) / rows.length)
  console.log('Peak head N, head N s, peak non-foot N, peak head rad/s', mean(base), mean(braced))
  for (let i = 0; i < 4; i++) {
    assert.ok(braced[i].every(Number.isFinite))
    assert.ok(braced[i][0] < base[i][0] && braced[i][2] > 0)
  }
  assert.ok(mean(braced)[1] < mean(base)[1])
  assert.ok(mean(braced)[2] < 1.1 * mean(base)[2])
})

test('Short run has alternating support and flight, then brakes under muscle control', () => {
  const launch = trial('run', run, stop, { brace: fall, at, brake })
  assert.ok(launch.up && launch.steps >= 7 && launch.flight >= 2 && launch.longest > 0.04, JSON.stringify(launch))
  const settled = trial('run', run, 15, { brace: fall, at, brake, stop })
  assert.ok(settled.up && settled.x > 0.85 && settled.side < 0.15 && settled.slip < 0.25, JSON.stringify(settled))
  assert.ok(!trial('run', run, 3, { strength: 0, at, brake, stop }).up)
})
