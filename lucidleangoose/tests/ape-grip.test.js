import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lift, encode, aims } from '../scripts/ape-grip.mjs'

const file = name => JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-' + name + '.json', import.meta.url)))
const rows = file('grip')
const key = r => [r.top,r.hz,r.phase,r.side].join('/')
const group = (id,extra=false) => rows.filter(r => r.id === id && [1.3,1.7].includes(r.top) === extra)

test('paired arms share brake phase, foot placement and delays, including the earlier stop experiment', () => {
  const stops = file('swing').stops.filter(r => r.id === 'ease')
  assert.equal(rows.length,240)
  assert.deepEqual(group('free').map(key),stops.map(key))
  for (const [i,s] of stops.entries()) {
    const control = group('free')[i]
    // The older stop archive rounds metres to six decimals and this one to eight.
    assert.ok(Math.abs(control.peakPad - s.peakPad) <= .000000506)
    for (const k of ['ok','limited','held','pass','bad']) assert.deepEqual(control[k],s[k])
  }
  for (const extra of [false,true]) {
    const reference = group('free',extra)
    assert.equal(new Set(reference.map(key)).size,extra ? 24 : 48)
    for (const id of extra ? ['track'] : Object.keys(aims)) {
      const batch = group(id,extra)
      assert.deepEqual(batch.map(key),reference.map(key))
      for (const [i,r] of batch.entries()) {
        for (const k of ['heelOffset','actualPhase','delay','low','ready']) assert.equal(r[k],reference[i][k])
        assert.equal(r.ok,r.pass && r.ready && !r.low)
        assert.ok(Math.abs(Math.hypot(...r.close.gap) - r.initialPad) < 2e-8)
        assert.ok(r.work.commands > 0 && r.work.iterations > 0)
        if (id === 'track') {
          assert.ok(r.held && !r.limited && r.initialPad < .003 && r.peakPad < .018)
          assert.ok(r.work.reused <= r.work.commands)
          assert.ok(r.ok || r.bad[0] || r.low)
        }
      }
    }
  }
})

test('only wrist plus fine aim removes both misses and overloads in this comparison', () => {
  const [free,wrist,fine,track] = Object.keys(aims).map(id => group(id))
  assert.deepEqual([free,wrist,fine,track].map(rs => rs.filter(r => r.ok).length),[33,33,40,40])
  assert.deepEqual([free,wrist,fine,track].map(rs => rs.filter(r => r.held).length),[45,48,48,48])
  assert.deepEqual([free,wrist,fine,track].map(rs => rs.filter(r => r.limited).length),[2,8,0,0])
  const total = rs => rs.reduce((n,r) => n+r.work.iterations,0)
  assert.ok(total(track) < .03*total(fine))
  assert.deepEqual(group('track',true).map(r => r.ok),group('free',true).map(r => r.ok))
})

test('replay follows the measured load from release of its support to first landing', () => {
  const records = rows.filter(r => r.trace)
  assert.equal(records.length,4)
  for (const r of records) {
    assert.equal(r.trace.length,210)
    assert.ok(r.trace.every(frame => frame.length === 20 && frame.slice(0,19).every(Number.isInteger)))
    assert.equal(r.trace[89][19],'ready')
    assert.equal(r.trace[90][19],r.id === 'free' ? 'missed' : 'held')
    assert.equal(r.trace[179][19],r.id === 'free' ? 'landed' : 'held')
    assert.equal(r.trace[180][19],r.id === 'free' ? 'landed' : 'released')
    assert.equal(r.trace[209][16],80)
    assert.equal(r.trace[209][19],'landed')
    if (r.id === 'free' || r.id === 'track')
      assert.deepEqual(JSON.parse(encode(lift(r.id,r.top,r.phase,r.hz,r.side))),r)
  }
})
