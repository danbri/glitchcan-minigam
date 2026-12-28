import assert from 'node:assert/strict'
import test from 'node:test'
import { beatMotion } from '../scripts/ana-beat.mjs'

// Five seconds at 120 BPM contains ten beats, so each reference and
// comparison frequency completes a whole number of cycles.
function probe(rate, extent = 1) {
  const judge = beatMotion()
  for (let i = 0; i <= 150; i++) {
    const beat = i / 15
    judge.sample(beat, [extent * Math.sin(rate * 2 * Math.PI * beat), 0, 0])
  }
  return judge.result()
}

test('beat metric distinguishes stillness, beat, half time and detuned motion', () => {
  assert.equal(probe(0).excess, 0)
  assert.ok(probe(1).beat > 12 && probe(1).half < 1e-8)
  assert.ok(probe(.5).half > 6 && probe(.5).beat < 1e-8)
  assert.ok(probe(.8).excess < 0)
  assert.ok(Math.abs(probe(1, .5).excess * 2 - probe(1).excess) < 1e-8)
})

test('a gap in playback does not count as wrist velocity', () => {
  const judge = beatMotion()
  judge.sample(0, [0,0,0])
  judge.sample(1, [1,0,0], false)
  judge.sample(2, [2,0,0])
  assert.deepEqual(judge.result(), { beat: 0, half: 0, excess: 0 })
})
