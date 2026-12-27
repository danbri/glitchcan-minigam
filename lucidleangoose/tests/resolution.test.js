import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Resolution } from '../src/engine/player.js'
import { LITE, SIZES, start, step } from '../src/engine/pace-plan.js'

const phone = { width: 390, height: 844, dpr: 3 }
function feed(quality, fps, frames) {
  for (let i = 0; i < frames; i++) quality.sample(1 / fps)
}
test('6 FPS triggers Lite within six submissions. 7–19 FPS can also escape the old 72% limit', () => {
  for (const fps of [6, 7, 9, 12, 15, 19]) {
    const q = new Resolution()
    if (fps === 6) {
      feed(q, 6, 6)
      assert.ok(q.economy)
    }
    feed(q, fps, 3 * fps)
    assert.ok(q.economy)
    assert.ok(q.scale <= 0.61)
    feed(q, fps, 3 * fps)
    assert.ok(q.scale <= 0.39)
    assert.ok(q.ratio(phone) ** 2 < (0.38 * 1.5) ** 2 * 0.75)
    assert.equal(q.ratio({ ...phone, full: true }), 1.5)
    assert.equal(q.ratio({ ...phone, manual: 0.75 }), 1.125)
  }
})
test('Brief stalls and a 30 Hz display do not force Lite, and a 6 Hz preference is respected', () => {
  const q = new Resolution()
  for (const elapsed of [Infinity, NaN, -1, 0, 9]) q.sample(elapsed)
  assert.equal(q.frames, 0)
  q.sample(0.35)
  feed(q, 60, 180)
  assert.equal(q.economy, false)
  feed(q, 30, 180)
  assert.equal(q.economy, false)
  assert.ok(q.scale >= 0.65)
  feed(q, 6, 20)
  assert.ok(q.economy && q.scale <= 0.44)
  feed(q, 30, 900)
  assert.ok(q.scale >= 0.65)
  const slow = new Resolution(6)
  feed(slow, 6, 90)
  assert.equal(slow.scale, 1)
  assert.equal(slow.economy, false)
})
test('Recovery needs sustained headroom, survives a scene change and respects explicit Lite', () => {
  const q = new Resolution()
  feed(q, 6, 15)
  q.begin()
  assert.equal(q.economy, true)
  assert.equal(q.scale, SIZES[LITE])
  feed(q, 60, 30)
  assert.ok(q.economy)
  feed(q, 60, 900)
  assert.equal(q.economy, false)
  assert.equal(q.scale, 1)
  q.setLite(true)
  feed(q, 60, 900)
  assert.ok(q.economy)
  assert.equal(q.scale, 1)
  assert.equal(q.ratio(phone), 1.1)
  const wall = { width: 3840, height: 2160, dpr: 2 }
  assert.ok(q.ratio(wall) ** 2 * wall.width * wall.height <= 480001)
  q.setLite(false)
  assert.equal(q.ratio(phone), 1.5)
})

/** A device: `fixed` ms for each picture and `per` ms for each million points, on a display of `hz`. The first `made` seconds make shaders. */
function run({ fixed, per, hz = 60, made = 0, width = 390, height = 780, dpr = 3, seconds = 90 }) {
  const q = new Resolution(60, { headset: false }), out = { q, frames: 0, late: 0, sizes: 0, points: 0 }
  let last = 0
  for (let t = 0; t < seconds; ) {
    const r = q.ratio({ width, height, dpr }), points = (width * height * r * r) / 1e6
    const dt = Math.max(1, Math.ceil(((t < made ? 250 : fixed + per * points) * hz) / 1000 - 1e-9)) / hz
    q.sample(dt); t += dt
    if (t > 15) { out.frames++; out.points += points; out.late += dt > 1.5 / hz; out.sizes += points !== last }
    last = points
  }
  out.fps = out.frames / (seconds - 15); out.points /= out.frames
  return out
}
test('A device that can hold the rate with fewer points holds it, and is not disturbed by tries', () => {
  for (const [fixed, per] of [[4, 10], [4, 20], [4, 30], [4, 45], [4, 60], [8, 10], [8, 20], [8, 30]]) for (const made of [0, 3]) {
    const d = run({ fixed, per, made }), name = `${fixed} + ${per}, shaders ${made} s: ${d.fps.toFixed(1)} FPS, ${d.sizes} sizes`
    assert.ok(d.fps > 58.5, name); assert.ok(d.late / d.frames < 0.02, name); assert.ok(d.sizes <= 9, name)
  }
})
test('A device of middle speed is not sent to Lite, and a 30 Hz display keeps its points', () => {
  for (const [fixed, per] of [[4, 20], [4, 30], [8, 20], [8, 45]]) assert.equal(run({ fixed, per }).q.economy, false, `${fixed} + ${per}`)
  for (const per of [10, 20, 30]) { const d = run({ fixed: 4, per, hz: 30 }); assert.ok(d.fps > 29.5); assert.ok(d.points > 0.6) }
})
test('An open sheet does not change the size of the picture', () => {
  const q = new Resolution(), place = { width: 390, height: 780, dpr: 3 }
  for (const size of SIZES) { q.scale = size; assert.equal(q.ratio(place), q.ratio({ ...place, seen: 0.43 })) }
  for (const auto of [false, true]) { q.economy = auto; const all = SIZES.map((size) => ((q.scale = size), q.ratio(place))); for (let i = 1; i < all.length; i++) assert.ok(all[i] < all[i - 1], 'each level has fewer points') }
})
test('The plan from Lean: the size falls until the rate is held, and tries get rare', () => {
  for (let i = 1; i < SIZES.length; i++) assert.ok(SIZES[i] < SIZES[i - 1])
  for (let need = 0; need < SIZES.length; need++) {
    let s = start(0), slow = 0; const seen = []
    for (let n = 0; n < 1000; n++) { const bad = s.k < need; slow += bad; seen.push(s.k); s = step(s, bad ? 1 : 0) }
    assert.ok(slow <= need + (1000 + 260) / 64, `level ${need}: ${slow} slow windows of 1000`)
    assert.ok(seen.slice(need + 1).every((k) => k >= need - 2), 'a try goes one or two levels up')
  }
})
