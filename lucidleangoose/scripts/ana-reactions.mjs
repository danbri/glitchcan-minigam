// Continuous replay through the same WebAssembly and controller as Quick reactions.
// Measure extra forward travel over a time-matched masked control. No resets.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
// Direct solver samples at 240 Hz, matching push.js / grasp.js. No GPU,
// browser dependencies or display-frame interpolation on a training runner.
const dir = new URL('../src/engine/ana/', import.meta.url)
const wasm = await WebAssembly.compile(readFileSync(new URL('controller.wasm', dir)))
const seed = Number(process.argv[3] ?? 38)
assert.ok(Number.isSafeInteger(seed) && seed > 0 && seed <= 0xffffffff)
async function standing(path, mode) {
  const { exports: w } = await WebAssembly.instantiate(wasm, {})
  w.ana_who(0)
  w.ana_body(2)
  w.ana_stand(1)
  w.ana_steps(1)
  const weights = JSON.parse(readFileSync(path || new URL('react.json', dir), 'utf8'))
  assert.ok([12, 18, 20, 21].includes(weights.length) && weights.length <= w.motor_weights() && weights.every(Number.isFinite))
  const ptr = w.motor_config(0, mode, seed, 0)
  new Float64Array(w.memory.buffer, ptr, weights.length).set(weights)
  const read = n => w.motor_read(0, n)
  return {
    advance() {
      const from = w.ana_tick(1)
      const state = new Float32Array(w.memory.buffer, from, 512 + 1002)
      assert.ok(state[3])
      this.fallen = !!state[1]
      this.links = state.subarray(512)
    },
    get motor() { return { ticks: read(0), active: read(3), seen: [read(10), read(11)] } },
  }
}
const seen = await standing(process.argv[2], 1), hidden = await standing(null, 2)
const reach = (t, i) => t.links[[4, 33][i] * 12] - t.links[[2, 8][i] * 12]
// Sample both wrists at 30 Hz, including the quiet periods. Carry the
// previous two real positions across cue boundaries for second differences.
let previous, older
for (let round = 0; round < 30; ++round) {
  let maxAccel = 0, sumSq = 0, samples = 0
  let onset, initial, side, detect, move, peak = 0, other = 0, bend = 0
  for (let k = 0; k < 520; ++k) {
    for (const t of [seen, hidden]) t.advance()
    const m = seen.motor
    assert.equal(m.active, hidden.motor.active)
    if (seen.fallen || hidden.fallen) {
      console.log(JSON.stringify({ round, fall: m.ticks, masked: hidden.fallen }))
      process.exitCode = 1
      break
    }
    if (k % 8 === 0) {
      const current = [4, 33].map(b => seen.links.slice(b * 12, b * 12 + 3))
      if (older) for (let j = 0; j < 2; ++j) {
        const accel = 900 * Math.hypot(...[0, 1, 2].map(i =>
          current[j][i] - 2 * previous[j][i] + older[j][i]))
        maxAccel = Math.max(maxAccel, accel)
        sumSq += accel * accel
        samples++
      }
      older = previous
      previous = current
    }
    if (!m.active) continue
    onset ??= k
    side = m.active - 1
    if (m.seen[side] > 0) detect ??= k - onset
    const delta = i => reach(seen, i) - reach(hidden, i)
    // Never credit the tail of a previous response as instantaneous motion.
    initial ??= delta(side)
    const distance = delta(side) - initial
    if (detect != null && distance > 0.05) move ??= k - onset
    peak = Math.max(peak, distance)
    other = Math.max(other, Math.abs(delta(1-side)))
    const i = 956 + side * 23 // solved hand angles in degrees, hand-anatomy.js
    bend = Math.max(bend, Math.hypot(seen.links[i+1], seen.links[i+2]))
  }
  if (process.exitCode) break
  assert.ok(samples && Number.isFinite(peak + other + bend + sumSq))
  console.log(JSON.stringify({ round, side, detectTicks: detect ?? null, moveTicks: move ?? null,
    maxAccel, sumSq, samples,
    initialM: +initial.toFixed(4), extraM: +peak.toFixed(4), otherM: +other.toFixed(4), bendDeg: +bend.toFixed(2) }))
}
