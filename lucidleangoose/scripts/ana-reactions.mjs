// Continuous replay through the same WebAssembly and controller as Quick reactions.
// Measure extra forward travel over a time-matched masked control. No resets.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { who } from './garments/figure-node.mjs'
const { controller, connect } = await import('../src/engine/ana/controller.js')
const { push } = await import('../src/engine/ana/push.js')
async function standing(path) {
  const runtime = await controller()
  const t = connect(runtime, 'push', await push(who, { runtime }), { respond: true })
  if (path) {
    const weights = JSON.parse(readFileSync(path, 'utf8'))
    assert.ok([12, 18].includes(weights.length) && weights.length <= runtime.motor_weights() && weights.every(Number.isFinite))
    const ptr = runtime.motor_config(0, 1, 38, 0)
    new Float64Array(runtime.memory.buffer, ptr, weights.length).set(weights)
  }
  return t
}
const seen = await standing(process.argv[2]), hidden = await standing()
hidden.settings.find(s => s.id === 'react').set('2')
const reach = (t, i) => t.links[[4, 33][i] * 12] - t.links[[2, 8][i] * 12]
for (let round = 0; round < 30; ++round) {
  let onset, initial, side, detect, move, peak = 0, other = 0, bend = 0
  for (let k = 0; k < 520; ++k) {
    for (const t of [seen, hidden]) t.advance(Math.sqrt(who.len) / 240)
    const m = seen.motor
    assert.equal(m.active, hidden.motor.active)
    if (seen.fallen || hidden.fallen) {
      console.log(JSON.stringify({ round, fall: m.ticks, masked: hidden.fallen }))
      process.exitCode = 1
      break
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
    const { joints } = seen.handAnatomy(b => seen.links.slice(12*b, 12*b+3))
    const i = side * 23
    bend = Math.max(bend, Math.hypot(joints[i+1].angle, joints[i+2].angle) * 180 / Math.PI)
  }
  if (process.exitCode) break
  assert.ok(Number.isFinite(peak + other + bend))
  console.log(JSON.stringify({ round, side, detectTicks: detect ?? null, moveTicks: move ?? null,
    initialM: +initial.toFixed(4), extraM: +peak.toFixed(4), otherM: +other.toFixed(4), bendDeg: +bend.toFixed(2) }))
}
