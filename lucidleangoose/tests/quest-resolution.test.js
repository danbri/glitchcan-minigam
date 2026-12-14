import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Resolution } from '../src/engine/resolution.js'

const panel = { width: 1920, height: 1080, dpr: 2 }
const quest = (target) => new Resolution(target, { headset: true })

function play(q, fps, seconds) {
  for (let i = 0; i < seconds * fps; i++) q.sample(1 / fps)
}

function dimensions(q) {
  const ratio = q.ratio(panel)
  return [panel.width, panel.height].map((edge) => Math.floor(edge * ratio))
}

test('Quest Browser detects the headset even in a regular 2D tab', (t) => {
  t.mock.getter(
    navigator,
    'userAgent',
    () => 'Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/158',
  )
  const q = new Resolution()
  assert.equal(q.headset, true)
  assert.deepEqual(dimensions(q), [960, 540])
  assert.equal(new Resolution(60, { headset: false }).headset, false)
})

test('Adaptive Quest lowers effects first and avoids compounding Lite pixel limits', () => {
  const q = quest()
  const initial = dimensions(q)
  play(q, 18, 2)
  assert.equal(q.economy, true)
  assert.deepEqual(dimensions(q), initial)
  play(q, 6, 5)
  assert.deepEqual(dimensions(q), [640, 360])
  assert.equal(q.ratio({ width: 480, height: 270, dpr: 1 }), 1)
  assert.equal(q.ratio({ ...panel, full: true }), 1.5)
  assert.equal(q.ratio({ ...panel, manual: 0.75 }), 1.125)
  q.begin()
  assert.equal(q.economy, false)
  assert.deepEqual(dimensions(q), initial)
})

test('Quest recovers clarity with capped callbacks and ignores an isolated shader stall', () => {
  for (const rate of [24, 30, 36, 45]) {
    const q = quest()
    q.sample(1.1)
    play(q, rate, 1)
    assert.equal(q.economy, false)
    play(q, 6, 3)
    assert.deepEqual(dimensions(q), [640, 360])
    play(q, rate, 20)
    if (rate === 24) assert.deepEqual(dimensions(q), [960, 540])
    else {
      assert.deepEqual(dimensions(q), [1280, 720])
      assert.equal(q.economy, false)
    }
  }
})

test('Quest waits after a failed resolution increase instead of repeatedly resizing', () => {
  const q = quest()
  play(q, 6, 3)
  play(q, 36, 3)
  assert.equal(q.scale, 0.625)
  play(q, 18, 3)
  assert.deepEqual(dimensions(q), [640, 360])
  play(q, 36, 10)
  assert.deepEqual(dimensions(q), [640, 360])
  play(q, 36, 20)
  assert.deepEqual(dimensions(q), [1280, 720])
})

test('Explicit Lite keeps the original pixel budget, and low rate preferences are respected', () => {
  const q = quest(6)
  play(q, 6, 12)
  assert.equal(q.economy, false)
  assert.deepEqual(dimensions(q), [1280, 720])
  q.setLite(true)
  play(q, 72, 12)
  assert.equal(q.economy, true)
  assert.ok(q.ratio(panel) ** 2 * panel.width * panel.height <= 480001)
  q.setLite(false)
  assert.equal(q.economy, false)
  assert.deepEqual(dimensions(q), [960, 540])
})
