// The one-tap headset test (src/bench/headset.js): frame statistics and the report text. The XR run itself needs a
// headset (or scripts/xr-tour-browser.mjs HEADSET=1 with the stand-in session).
import test from 'node:test'
import assert from 'node:assert/strict'
import { TOUR, frameStats, reportText } from '../src/bench/headset.js'
import { EYE_CAP } from '../src/engine/quest-xr.js'

test('dropped XR callbacks: an interval of k periods counts k - 1', () => {
  const t = [0]
  for (let i = 1; i <= 90; i++) t.push(t[t.length - 1] + 1000 / 90)
  assert.equal(frameStats(t, 90).dropped, 0)
  t.push(t[t.length - 1] + 3000 / 90) // two missed
  t.push(t[t.length - 1] + 1000 / 90)
  const s = frameStats(t, 90)
  assert.equal(s.dropped, 2)
  assert.ok(Math.abs(s.median - 1000 / 90) < 0.01)
  assert.equal(frameStats([5], 90).n, 0)
  // no rate reported: the median interval is the period
  assert.equal(frameStats([0, 14, 28, 42, 84], null).dropped, 2)
})

test('the tour measures each scene at the default eye size and a larger one', () => {
  const caps = new Set(TOUR.map((s) => s.cap))
  assert.ok(caps.has(EYE_CAP))
  assert.ok([...caps].some((c) => c > EYE_CAP))
})

test('report: header lines and one line per step', () => {
  const step = {
    id: 'dragon',
    cap: 1100,
    eye: '880x968',
    hz: 90,
    frames: frameStats([0, 11.1, 22.2, 33.3], 90),
    sceneFps: 41,
    reprojects: 300,
    timing: { pair: { median: 9.2, p95: 12.4 }, fields: { median: 3.1, p95: 4 }, draws: { median: 40 }, triangles: { median: 210000 } },
  }
  const text = reportText({ when: 'now', agent: 'UA', device: 'Adapter x', settings: ' · 90 Hz', steps: [step, step] })
  const lines = text.split('\n')
  assert.equal(lines.length, 7)
  assert.match(lines[5], /^1 dragon 1100 880x968 90 3 0 /)
  assert.match(lines[5], /\| 9\.2\/12\.4 /)
  assert.match(lines[5], /40 210k$/)
})
