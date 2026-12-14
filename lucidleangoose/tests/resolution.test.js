import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Resolution } from '../src/engine/player.js'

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
    feed(q, fps, 2 * fps)
    assert.ok(q.economy)
    assert.ok(q.scale <= 0.61)
    feed(q, fps, 3 * fps)
    assert.equal(q.scale, 0.38)
    assert.ok(q.ratio(phone) ** 2 < (0.38 * 1.5) ** 2 * 0.55)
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
  assert.equal(q.scale, 0.38)
  feed(q, 30, 240)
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
  assert.equal(q.scale, 0.52)
  feed(q, 60, 100)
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
