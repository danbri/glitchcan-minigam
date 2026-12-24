// The balance task after a fault: the page keeps the last good picture, and "Stand up" starts her again (docs/people-body/fall-well.md, "What must never happen").
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
const start = async () => (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url)), {})).instance.exports
/** The solver as the page loads it, with the falling skill. */
const load = async () => { const w = await start(), net = readFileSync(new URL('../docs/studies/ana-push/fall-policy.bin', import.meta.url)); w.ana_who(0); w.ana_body(6); const at = w.ana_room(net.length); new Uint8Array(w.memory.buffer, at, net.length).set(net); assert.equal(w.ana_learned(), 1); return w }
const state = (w, n) => { const from = w.ana_tick(n); return new Float32Array(w.memory.buffer, from, 512).slice() }

test('after a stop she can stand up again and move', async () => {
  const w = await load(); w.ana_who(0); w.ana_body(6); w.ana_stand(1); w.ana_steps(1)
  const good = state(w, 240)
  assert.equal(good[3], 1); assert.equal(w.ana_fault(), 0)
  w.ana_break()
  const stopped = state(w, 60)
  assert.equal(stopped[3], 0, 'the program says that it stopped'); assert.equal(w.ana_fault(), 1)
  assert.deepEqual(stopped.slice(4, 4 + 12 * 17), good.slice(4, 4 + 12 * 17), 'the last good picture stays')
  w.ana_stand(1); w.ana_steps(1)
  const up = state(w, 240)
  assert.equal(up[3], 1); assert.equal(up[1], 0, 'she stands')
  w.ana_push(20, 0)
  const moved = state(w, 60)
  assert.equal(moved[3], 1); assert.ok(Math.abs(moved[4] - up[4]) > 0.02, 'a push moves her')
})

test('she faints, lies down with a low tone, and nothing goes past its limits', async () => {
  const w = await load(); w.ana_who(0); w.ana_body(6); w.ana_stand(1); w.ana_steps(1); state(w, 120); w.ana_limp(1)
  const down = state(w, 240 * 5)
  assert.equal(w.ana_fault(), 0); assert.equal(down[1], 1, 'she is down')
  for (let b = 0; b < 17; b++) assert.ok(down[4 + 12 * b + 1] > 0, `link ${b} is above the ground`)
})

test('a push that no step can catch: she feels it before she is down, falls, and lies still', async () => {
  const w = await load(); let felt = 0, falls = 0
  for (const [x, z] of [[85, 0], [-80, 8], [8, 85], [-20, -85]]) {
    w.ana_stand(1); w.ana_steps(1); state(w, 240); assert.equal(w.ana_falling(), 0, 'no alarm while she stands'); w.ana_push(x, z)
    let early = false, s; for (let n = 0; n < 6 * 30; n++) { s = state(w, 8); early ||= w.ana_falling() === 1 && s[1] === 0 }
    assert.equal(w.ana_fault(), 0); if (s[1]) { falls++; felt += early }
  }
  assert.ok(falls >= 2, `${falls} falls`); assert.equal(felt, falls)
})
