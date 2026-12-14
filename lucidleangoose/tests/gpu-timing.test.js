import test from 'node:test'
import assert from 'node:assert/strict'
import { frameTiming, rolling, timingOptions } from '../src/engine/gpu-timing.js'

test('rolling window gives median, p95 and frame-budget counts', () => {
  const r = rolling(100)
  for (let i = 1; i <= 100; i++) r.add(i / 5)
  const s = r.summary()
  assert.equal(s.n, 100)
  assert.equal(s.median, 10.2)
  assert.equal(s.p95, 19)
  assert.equal(s.max, 20)
  assert.equal(s.over11, 45)
  assert.equal(s.over14, 31)
  r.add(NaN)
  r.add(-1)
  assert.equal(r.summary().total, 100)
})

test('no timestamp-query: no GPU objects, CPU channels still work', () => {
  let created = 0
  const device = {
    features: new Set(),
    createQuerySet: () => created++,
    createBuffer: () => created++,
  }
  const timing = frameTiming(device, { split: true })
  assert.equal(timing.gpu, false)
  assert.equal(timing.split, false)
  assert.equal(created, 0)
  assert.equal(timing.begin('headset', {}), null)
  timing.finish(null, {})
  timing.collect(null)
  timing.channel('headset').upload.add(2.5)
  assert.match(timing.lines().join('\n'), /not available.*\n.*Headset CPU eye upload/)
  assert.match(timing.brief('headset'), /upload 2\.50/)
})

test('URL options', () => {
  assert.deepEqual(timingOptions(''), { request: true, split: false })
  assert.deepEqual(timingOptions('?gputime=split'), { request: true, split: true })
  assert.deepEqual(timingOptions('?gputime=off'), { request: false, split: false })
})
