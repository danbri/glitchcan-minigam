import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PlaybackWatch } from '../src/playback-watch.js'

// One full second of submissions after the initial frame at t = 0.
// The watchdog runs independently of the render loop.
function second(watch, start, fps, target = 60) {
  for (let n = 1; n <= fps; n++) watch.frame(start + (1000 * n) / fps)
  return watch.check(start + 1000, target)
}

test('No first frame: polling every 350 ms cannot move the 2600 ms stall deadline', () => {
  const watch = new PlaybackWatch()
  for (let t = 0; t < 2600; t += 350) assert.equal(watch.check(t, 60), null)
  assert.equal(watch.check(2599, 60), null)
  assert.equal(watch.check(2600, 60), 'stalled')
  assert.equal(watch.check(2800, 60), 'stalled')
  watch.reset()
  for (let t = 5000; t < 7800; t += 350) assert.equal(watch.check(t, 60), null)
  assert.equal(watch.check(7800, 60), 'stalled')
})

test('After rendering starts, the deadline follows the last submission and recovery has a fresh sample', () => {
  const watch = new PlaybackWatch()
  watch.frame(0)
  assert.equal(second(watch, 0, 6), null)
  watch.frame(1320)
  for (let t = 1400; t < 3920; t += 350) assert.notEqual(watch.check(t, 60), 'stalled')
  assert.equal(watch.check(3920, 60), 'stalled')
  watch.frame(4200)
  assert.equal(watch.check(4201, 60), null)
  assert.equal(second(watch, 4200, 60), 'ok')
})

test('Two consecutive slow windows prompt, one good window clears the warning', () => {
  const watch = new PlaybackWatch()
  watch.frame(0)
  assert.equal(second(watch, 0, 6), null)
  assert.equal(second(watch, 1000, 30), 'ok')
  assert.equal(second(watch, 2000, 6), null)
  assert.equal(second(watch, 3000, 6), 'slow')
  assert.equal(second(watch, 4000, 60), 'ok')
})

test('A low target and a high refresh preference both allow smooth playback without a warning', () => {
  for (const [fps, target] of [
    [6, 6],
    [18, 120],
    [30, 90],
  ]) {
    const watch = new PlaybackWatch()
    watch.frame(0)
    assert.equal(second(watch, 0, fps, target), 'ok')
    assert.equal(second(watch, 1000, fps, target), 'ok')
  }
})

test('Reset discards old stalls and slow samples across inactive periods', () => {
  const watch = new PlaybackWatch()
  watch.frame(0)
  assert.equal(second(watch, 0, 5), null)
  watch.reset()
  assert.equal(watch.check(30000, 60), null)
  watch.frame(30100)
  assert.equal(second(watch, 30100, 5), null)
  assert.equal(second(watch, 31100, 5), 'slow')
  watch.reset()
  watch.frame(60000)
  assert.equal(second(watch, 60000, 60), 'ok')
})
