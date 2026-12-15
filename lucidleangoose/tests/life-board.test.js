// Drift's Conway's Life boards on the engine (src/engine/life-board.js; docs/titan-world-20261214.md, section 11).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createLifeBoards, LIFE_PATTERNS, LIFE_TEX, LIFE_STEP_S } from '../src/engine/life-board.js'

const seeded = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647)

test('the boards seed on the first step and advance four generations a second', () => {
  const b = createLifeBoards(seeded())
  assert.equal(b.texels.length, LIFE_TEX.width * LIFE_TEX.height)
  assert.equal(b.step(0.01), true, 'the first step seeds and packs')
  assert.equal(b.step(0.01), false, 'no generation before 0.25 s')
  let gens = 0
  for (let i = 0; i < 40; i++) if (b.step(LIFE_STEP_S)) gens++
  assert.equal(gens, 40)
  assert.ok(b.state.flat.generation >= 1 && b.state.round.pattern.endsWith('glider gun'))
})

test('texels hold colour classes 0..5 (x51) and the round board runs a gun', () => {
  const b = createLifeBoards(seeded(3))
  for (let i = 0; i < 60; i++) b.step(LIFE_STEP_S)
  const flat = b.texels.subarray(0, 64 * 40),
    round = b.texels.subarray(64 * 40)
  for (const v of b.texels) assert.equal(v % 51, 0)
  assert.ok(flat.some((v) => v >= 102), 'live cells on the flat board')
  assert.ok(round.some((v) => v >= 102), 'live cells on the round board (the gun)')
  // the round board is 32 wide: columns 32..63 of its rows stay dead
  for (let y = 0; y < 80; y++) for (let x = 32; x < 64; x++) assert.equal(round[y * 64 + x], 0)
})

test("Drift's patterns are all there", () => {
  const names = LIFE_PATTERNS.map((p) => p[0])
  for (const n of ['Gosper glider gun', 'Simkin glider gun', 'pulsar', 'glider']) assert.ok(names.includes(n), n)
})
