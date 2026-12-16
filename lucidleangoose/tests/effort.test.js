import test from 'node:test'
import assert from 'node:assert/strict'
import { createEffortSense } from '../src/engine/characters/effort.js'
import { trial } from '../scripts/crumb-effort.mjs'

test('a loaded isometric muscle raises strain before sensed effort and rest permits recovery', () => {
  const s = createEffortSense()
  const samples = [{ a: 1, fmax: 3 }, { a: 0, fmax: 1 }]
  assert.equal(s.step(samples, 0), 0)
  s.step(samples, 0.5)
  assert.equal(s.exertion, 0.75)
  assert.ok(0 < s.sensed && s.sensed < s.strain && s.strain < 1)
  const previous = s.strain
  samples[0].a = 0
  s.step(samples, 8)
  assert.ok(Math.abs(s.strain - previous / Math.E) < 1e-12)
  assert.ok(s.sensed > s.strain)
  assert.throws(() => s.step([], 1))
  assert.throws(() => s.step(samples, -1))
  assert.throws(() => createEffortSense({ delay: 0 }))
})

test('constant activation integrates independently of update rate, including coincident rates', () => {
  const m = [{ a: 1, fmax: 8 }]
  for (const delay of [2.5, 0.25]) {
    const a = createEffortSense({ delay }), b = createEffortSense({ delay })
    a.step(m, 3)
    for (let i = 0; i < 270; i++) b.step(m, 1 / 90)
    assert.ok(Math.abs(a.sensed - b.sensed) < 1e-12)
    if (delay === 2.5) assert.ok(Math.abs(a.sensed - (1 - 2.2 * Math.exp(-1.2))) < 1e-12)
  }
})

test('Crumb adjusts pace only after sensing effort and can speed up again after a rest', () => {
  const open = trial(72, false).rows, closed = trial(72, true).rows
  assert.deepEqual(open[0], closed[0])
  assert.equal(open[11].speed, 2.4)
  assert.ok(closed[11].speed < 2 && closed[11].sensed < open[11].sensed)
  assert.ok(closed[27].sensed < 0.1 && closed[28].speed > closed[11].speed)
  assert.ok(closed.every(r => Number.isFinite(r.meanBW) && r.peakBW > 0 && r.sensed >= 0 && r.sensed <= 1))
})
