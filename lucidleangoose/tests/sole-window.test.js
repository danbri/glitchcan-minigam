import test from 'node:test'
import assert from 'node:assert/strict'
import { peakMean } from '../scripts/sole-window.mjs'

test('a force window can start or end part way through a physics tick', () => {
  // The 3x interval has to fit. Take half the adjacent 2x interval.
  assert.equal(peakMean([0,2,3,0],1.5),4/1.5)
  assert.equal(peakMean([0,3,2,0],1.5),4/1.5)
  assert.equal(peakMean([3,2,0],1.5),4/1.5)
  assert.equal(peakMean([0,2,3],1.5),4/1.5)
  assert.equal(peakMean([0,0,2,4],2),3)
  assert.equal(peakMean([0,2,4,0],4),1.5)
})

test('the same impulse in 50 ms gives the same mean at different solver rates', () => {
  for (const rate of [600,648,630]) {
    const samples = Array(rate).fill(0)
    samples[rate/2] = rate * .1
    assert.ok(Math.abs(peakMean(samples,rate/20)-2)<1e-12)
    assert.equal(peakMean(samples.fill(1),rate/20),1)
  }
})
