import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { encode } from '../scripts/ape-handover.mjs'
import { pair, pressFraction } from '../scripts/ape-press.mjs'
import { cases } from '../scripts/ape-release.mjs'
import { reserveCases } from '../scripts/ape-reserve.mjs'
import { chapters, fps, frames, offset, pauseFrame } from '../docs/studies/05-figures/press-cut.js'

const read = name => JSON.parse(readFileSync(new URL(`../docs/studies/05-figures/${name}.json`, import.meta.url)))
const data = read('ape-press')
const { results } = data
const published = results.slice(0, data.known)
const reserve = results.slice(data.known)
const captures = results.filter(r => r.scene)
const reserveCapture = captures.find(r => r.scene === 'reserve')
const key = r => [r.top, r.phase, r.hz, r.side].join('/')

test('press pairs keep the previous approach and braking conditions across both sets', () => {
  assert.equal(data.clock, 720)
  assert.equal(data.pressFraction, pressFraction)
  assert.equal(data.known, 168)
  assert.equal(reserve.length, 72)
  assert.deepEqual(published.map(key), cases().map(key))
  assert.deepEqual(reserve.map(key), reserveCases().map(key))
  assert.equal(new Set(results.map(key)).size, results.length)
  for (const r of results) {
    for (const field of ['actualPhase', 'ready', 'delay', 'low']) {
      assert.equal(r.press[field], r.plain[field], `${key(r)} ${field}`)
    }
    assert.equal(r.plain.peakRequest, 0)
    assert.equal(r.plain.requestNs, 0)
    assert.ok(r.press.peakRequest > 0 && r.press.requestNs > 0)
  }

  const baseline = read('ape-shift').results.filter(r => r.timing === 'long')
  assert.deepEqual(baseline.map(key), published.map(key))
  for (const [i, r] of published.entries()) {
    for (const field of ['actualPhase', 'ok', 'bad', 'held', 'limited', 'go', 'peakPad']) {
      assert.deepEqual(r.plain[field], baseline[i][field], `${key(r)} ${field}`)
    }
  }
})

test('press recovers four published stops and costs one passing reserve stop', () => {
  const scores = rows => ['plain', 'press'].map(take => rows.filter(r => r[take].ok).length)
  assert.deepEqual(scores(published), [163, 167])
  assert.deepEqual(scores(reserve), [68, 67])
  const gains = results.filter(r => !r.plain.ok && r.press.ok)
  assert.deepEqual(gains.map(key), ['2/0.1875/60/1', '1.35/0.3125/72/-1', '1.55/0.8125/60/-1', '1.55/0.8125/90/-1'])
  assert.deepEqual(gains.map(r => [r.plain.bothLow, r.press.bothLow]), [[51, 0], [61, 0], [1, 0], [20, 0]])
  const regressions = results.filter(r => r.plain.ok && !r.press.ok)
  assert.deepEqual(regressions.map(key), ['1.42/0.78125/60/-1'])
  assert.equal(key(reserveCapture), key(regressions[0]))
  assert.deepEqual([reserveCapture.plain.bothLow, reserveCapture.press.bothLow], [0, 7])
})

test('each captured film holds its exact critical tick for 24 additional frames', () => {
  assert.deepEqual(chapters, ['reach', 'release', 'hold', 'reserve'])
  assert.deepEqual(captures.map(r => r.scene).sort(), [...chapters].sort())
  assert.equal(frames, 144)
  assert.equal(fps, 24)
  for (const row of results.filter(r => !r.scene)) {
    assert.equal(row.plain.trace, undefined)
    assert.equal(row.press.trace, undefined)
  }

  for (const row of captures) {
    const focus = row.plain.firstGap ?? row.press.firstGap ?? row.plain.leastTick
    assert.equal(row.focus, focus)
    assert.ok(row.start >= 0 && row.start + 720 < 7 * data.clock)
    const critical = focus - row.start
    const hold = pauseFrame(row)
    const offsets = Array.from({ length: frames }, (_, frame) => offset(row, frame))
    assert.equal(offsets[0], 0)
    assert.equal(offsets.at(-1), 720)
    assert.deepEqual(offsets.slice(hold, hold + 25), Array(25).fill(critical))
    assert.equal(offsets.filter(tick => tick === critical).length, 25)
    assert.ok(offsets.every((tick, i) => Number.isInteger(tick) && (!i || tick >= offsets[i - 1])))

    for (const take of [row.plain, row.press]) {
      assert.equal(take.trace.length, 721)
      for (const sample of take.trace) {
        assert.equal(sample.length, 17)
        const [mask, request, margin] = sample
        assert.ok(Number.isInteger(mask) && mask >= 0 && mask <= 15)
        assert.ok(Number.isInteger(request) && request >= 0 && request <= Math.round(take.peakRequest))
        const supports = [1, 2, 4, 8].filter(bit => mask & bit).length
        assert.equal(margin === null, supports < 3)
      }
      const [mask, , margin] = take.trace[offsets[hold]]
      if (take.firstGap === focus) assert.equal(mask & 3, 0)
      if (take.leastTick === focus) assert.equal(margin, Math.round(take.least * 1e5))
    }
  }
})

test('an exact replay reproduces the captured reserve pair after encoding', () => {
  assert.deepEqual(JSON.parse(encode(pair(reserveCapture))), reserveCapture)
})

test('the later diagnostic includes loaded-hand steps without changing the original verdict', () => {
  for (const r of results) for (const take of [r.plain,r.press]) {
    const {ticks, sparse, outside, worst, first} = take.waiting
    assert.ok(ticks >= sparse + outside && ticks <= 1800)
    assert.equal(first === null, sparse + outside === 0)
    assert.ok(worst <= 0)
  }
  const flagged = (rows,k) => rows.filter(r=>r[k].ok && r[k].waiting.outside>0).length
  assert.deepEqual(['plain','press'].map(k=>[flagged(published,k),flagged(reserve,k)]), [[162,66],[164,64]])
  assert.equal(reserveCapture.plain.waiting.first, 2)
  assert.equal(reserveCapture.plain.ok, true)
})
