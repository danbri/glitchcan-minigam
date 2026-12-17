import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transfer } from '../scripts/ape-transfer.mjs'

const read = name => JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-' + name + '.json', import.meta.url)))

test('a slower balance target trades wins for regressions without changing the preceding stop', () => {
  const control = read('grip').filter(r => r.id === 'track')
  const pairs = read('transfer')
  assert.equal(pairs.length,72)
  for (const [i,r] of pairs.entries()) {
    const original = control[i]
    for (const k of ['hz','side','phase','top']) assert.equal(r[k],original[k])
    assert.equal(r.start.ok,original.ok)
    assert.equal(r.start.bad,original.bad[0])
    assert.equal(r.ramp.low,original.low)
    for (const v of [r.start,r.ramp]) {
      assert.ok(v.held)
      assert.ok(v.doubleLoss <= v.bad)
      assert.equal(v.doubleLoss === 0,v.both === null)
      assert.equal(v.ok,!v.bad && !v.low)
    }
  }
  assert.equal(pairs.filter(r => r.start.ok && !r.ramp.ok).length,5)
  assert.equal(pairs.filter(r => !r.start.ok && r.ramp.ok).length,7)
  const r = pairs.find(v => v.start.both !== null && v.start.both < v.start.go)
  assert.deepEqual(transfer(r),r.start)
  assert.deepEqual(transfer(r,.3),r.ramp)
})
