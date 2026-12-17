import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bodyFor, brake, choices, finalists, serialise, straight, transition } from '../scripts/ape-swing.mjs'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { rates, speeds } from '../scripts/ape-drive.mjs'

function report(name) {
  return JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-' + name + '.json', import.meta.url)))
}
const data = report('swing')
const rounded = row => JSON.parse(serialise(row))

test('reject a speed range that would invert or disable the swing taper', () => {
  const b = bodyFor('ease')
  for (const speed of [0, -1, Infinity, NaN]) {
    b.gait.slowLift = speed
    assert.throws(() => createCrumbleC({ body:b, settle:0 }), RangeError)
  }
})

test('hand speed observers preserve all 21 reference walks, force peaks and wrist crossings', () => {
  const reference = report('drive').walks.filter(r => r.id === 'refit')
  assert.equal(reference.length, 21)
  for (const r of reference) {
    const sample = data.walks.find(w => w.id === r.id && w.speed === r.speed && w.hz === r.hz)
    assert.equal(sample.samples, r.samples)
    assert.equal(sample.beyond[2], r.beyond)
    assert.equal(sample.low, r.low)
    assert.equal(sample.contactBeyond, 0)
    for (const key of ['peakBW','meanBW','minY','maxY']) assert.ok(Math.abs(sample[key] - r[key]) < .000001)
  }
  assert.deepEqual(rounded(straight('refit', 3.1, 90)), data.walks.find(r => r.id === 'refit' && r.speed === 3.1 && r.hz === 90))
})

test('swing measurements pair the trials and retain the rejected controls', () => {
  assert.deepEqual(data.choices, choices)
  assert.equal(data.walks.length, 147)
  assert.equal(data.changes.length, 135)
  assert.equal(data.stops.length, 240)
  for (const id of ['refit','low','clip','share','margin','early','timed']) {
    for (const hz of rates) assert.deepEqual(data.walks.filter(w => w.hz === hz && w.id === id).map(w => w.speed), speeds)
  }
  assert.equal(data.walks.filter(r => r.id === 'share' && r.minY < .9).length, 3)
  assert.ok(data.walks.filter(r => r.id === 'timed').every(r => !r.beyond[2]))
  for (const id of finalists) for (const hz of rates) {
    for (const top of [1.5, 1.9]) for (const side of [-1,1]) {
      const rows = data.stops.filter(r => r.id === id && r.hz === hz && r.top === top && r.side === side)
      assert.deepEqual(rows.map(r => r.phase), [0,.25,.5,.75].map(x => x + (top === 1.5 ? 0 : .125)))
      assert.ok(rows.every(r => r.ok === (r.ready && !r.transferLow && r.pass)))
    }
    for (const speed of [1.5, 2.4, 3.1]) {
      const changes = data.changes.filter(r => r.id === id && r.speed === speed && r.hz === hz)
      assert.deepEqual(changes.map(r => r.turn), [0,-.5,.5])
      for (const row of changes) {
        assert.deepEqual(Object.values(row.parts).map(s => s.samples), [2880,1440,1440,2880])
        assert.ok(row.after.stable >= 72 && row.after.stable <= row.after.samples)
        for (const s of Object.values(row.parts)) {
          assert.equal(s.landings, s.arrivals[0] + s.arrivals[1])
          assert.ok(s.slip >= s.slide && s.slide >= 0 && s.sliding <= s.contacts)
          if (s.landings) assert.ok(s.maxDown >= s.down && s.down >= 0 && s.across >= 0)
          if (id === 'ease') assert.equal(s.beyond[2], 0)
        }
      }
    }
  }
})

test('the stop comparison preserves the clock, geometry, reaction and original phase', () => {
  const rows = data.changes.filter(r => r.trace)
  assert.deepEqual(rows.map(r => r.id), finalists)
  const [a, b] = ['timed', 'ease'].map(id => rows.find(r => r.id === id))
  for (const { trace } of rows) {
    for (const series of Object.values(trace)) assert.equal(series.length, 240)
    assert.equal(trace.belt.indexOf(0), 93)
    for (const [t, p] of trace.poses.entries()) {
      assert.equal(p.length, 66)
      assert.ok(p.every(Number.isInteger))
      assert.ok(Math.abs(p[28] / 1000 - .06726316 - trace.height[t]) < .00051)
      assert.ok(trace.force[t] >= 0)
    }
  }
  assert.deepEqual(a.trace.poses.slice(0, 75), b.trace.poses.slice(0, 75))
  assert.ok(a.trace.height[200] > .68 && a.trace.force[200] === 0)
  assert.ok(b.trace.height[200] < .001 && b.trace.force[200] > 700)
  assert.ok(b.after.lastFree < a.after.lastFree)
  for (const row of [a,b]) assert.deepEqual(rounded(transition(row.id, 3.1, 72, 0)), row)
  const first = data.stops.find(r => r.id === 'ease')
  assert.deepEqual(rounded(brake(first.id,first.hz,first.side,first.phase,first.top)),first)
})
