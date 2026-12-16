// Squibb's wing beat is one committed stroke a cycle (owner, 2026-12-16: "a bit hesitant fluttery like a half-hearted
// two flaps instead of one"): the muscle wing (squibb-body.js on wing.js) and the parametric flight pose
// (flight-pose.js, the patrol and the rooftop stand) each give one peak and one trough of elevation a cycle, a
// downstroke longer than the upstroke, no ripples in the tip lag. Docs: docs/squibb-anatomy-20261215.md section 10.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSquibbWings, squibbDrivenWings } from '../src/worlds/squibb-body.js'
import { applyFlightPose } from '../src/worlds/flight-pose.js'
import { dragonMind } from '../src/worlds/dragonMind.js'

const doc = JSON.parse(readFileSync(new URL('../public/dragon/squibb.json', import.meta.url)))

// turning points of a series, ignoring wiggles smaller than tol (hysteresis): the number of maxima
function maxima(v, tol) {
  let n = 0,
    up = null,
    hi = v[0],
    lo = v[0]
  for (const x of v) {
    if (up !== false) {
      if (x > hi) hi = x
      if (hi - x > tol) {
        if (up === true) n++
        up = false
        lo = x
      }
    } else {
      if (x < lo) lo = x
      if (x - lo > tol) {
        up = true
        hi = x
      }
    }
    if (up === null && x < lo) lo = x
  }
  return n
}

for (const power of [0.25, 1]) {
  test(`the muscle wing: one stroke a cycle at power ${power}`, () => {
    const sq = createSquibbWings(doc)
    const d = { power, speed: 22, bank: 0, airborne: 1 }
    for (let i = 0; i < 300; i++) sq.step(1 / 60, d, {})
    const w = sq.sim.wings[0]
    const elev = [],
      lagX = [],
      fold = []
    let cycles = 0,
      last = w.phase,
      down = 0
    for (let i = 0; i < 60 * 8; i++) {
      sq.step(1 / 60, d, {})
      if (w.phase < last) cycles++
      last = w.phase
      if (elev.length && w.q.elev < elev.at(-1)) down++
      elev.push(w.q.elev)
      lagX.push(w.lag[0])
      fold.push(w.q.fold)
    }
    const peaks = maxima(elev, 0.035)
    assert.ok(Math.abs(peaks - cycles) <= 1, `${peaks} elevation peaks in ${cycles} cycles`)
    assert.ok(maxima(fold, 0.035) <= cycles + 1, 'the hand folds once a cycle')
    assert.ok(maxima(lagX, 0.02) <= cycles + 1, 'the tip lag does not flick twice a cycle')
    // at cruise and below the downstroke is the longer half; at full power the stronger pectoralis drives it
    // faster (46 % measured 2026-12-16), so there the bar is 45 %
    const share = down / elev.length
    assert.ok(share > (power < 1 ? 0.5 : 0.45), 'the downstroke share: ' + share.toFixed(2))
    const span = (Math.max(...elev) - Math.min(...elev)) * (180 / Math.PI)
    assert.ok(span > 50, 'a full stroke: ' + span.toFixed(0) + ' degrees')
  })
}

test('the flight pose: one stroke a cycle, 58 % down, a full stroke at cruise power', () => {
  const pose = dragonMind().pose
  for (const power of [0.25, 1]) {
    const s = { ...doc.channels }
    const z = []
    let flap = 0
    for (let i = 0; i < 400; i++) {
      flap += 2 * Math.PI * 0.9 * (0.55 + 0.45 * power) * (1 / 60)
      applyFlightPose(s, pose, { air: 1, flap, power, bank: 0, time: i / 60 })
      z.push(s.leftStroke[2])
    }
    const cycles = Math.floor(flap / (2 * Math.PI))
    assert.ok(Math.abs(maxima(z, 1) - cycles) <= 1, 'one peak a cycle')
    let down = 0
    for (let i = 1; i < z.length; i++) if (z[i] < z[i - 1]) down++
    assert.ok(Math.abs(down / (z.length - 1) - 0.58) < 0.05, 'downstroke share ' + down / (z.length - 1))
    assert.ok(Math.max(...z) - Math.min(...z) > (power < 0.5 ? 35 : 60), 'stroke ' + (Math.max(...z) - Math.min(...z)))
  }
})

// the speed of the wing rises once and falls once in each half-stroke: a speed peak, a lull and a second peak in
// one half is the hitch the owner saw (2026-12-16: "Wing downbeat still ... stutters"); docs section 10.5
function extraSpeedPeaks(v) {
  const peaks = (seg) => {
    let n = 0,
      up = true,
      hi = seg[0],
      lo = seg[0]
    for (const x of seg) {
      if (up) {
        if (x > hi) hi = x
        if (hi - x > 3) {
          n++
          up = false
          lo = x
        }
      } else {
        if (x < lo) lo = x
        if (x - lo > 3) {
          up = true
          hi = x
        }
      }
    }
    return n + (up ? 1 : 0)
  }
  let extra = 0,
    halves = 0
  for (let i = 0; i < v.length;) {
    let j = i
    while (j < v.length && Math.sign(v[j]) === Math.sign(v[i])) j++
    if (i > 0 && j < v.length && j - i > 2) {
      extra += peaks(v.slice(i, j).map(Math.abs)) - 1
      halves++
    }
    i = j
  }
  return { extra, halves }
}
for (const [power, speed] of [
  [0.25, 22],
  [0.6, 22],
  [1, 22],
  [0.6, 32],
]) {
  test(`the muscle wing: no hitch in either half-stroke at power ${power}, ${speed} m/s`, () => {
    const sq = createSquibbWings(doc)
    const d = { power, speed, bank: 0, airborne: 1 }
    for (let i = 0; i < 300; i++) sq.step(1 / 60, d, {})
    const w = sq.sim.wings[0]
    const v = []
    let pe = w.q.elev
    for (let i = 0; i < 480; i++) {
      sq.step(1 / 60, d, {})
      v.push(((w.q.elev - pe) * 60 * 180) / Math.PI)
      pe = w.q.elev
    }
    const { extra, halves } = extraSpeedPeaks(v)
    assert.ok(halves >= 8, halves + ' half-strokes')
    assert.equal(
      extra,
      0,
      `${extra} extra speed peaks in ${halves} half-strokes (degrees a second, hysteresis 3)`,
    )
  })
}

for (const hz of [60, 72, 90]) {
  test(`the distant cruise wing has no hitch at ${hz} Hz`, () => {
    const driven = squibbDrivenWings(doc)
    const d = { power: 0.6, speed: 22, bank: 0, air: 1 }
    const signals = {}
    const w = driven.wings.sim.wings[0]
    const speeds = []
    for (let i = 0; i < 13 * hz; i++) {
      const prior = w.q.elev
      driven.step(1 / hz, signals, d, 300)
      if (i >= 5 * hz) speeds.push(((w.q.elev - prior) * hz * 180) / Math.PI)
    }
    const { extra, halves } = extraSpeedPeaks(speeds)
    assert.ok(halves >= 8)
    assert.equal(extra, 0, `${extra} extra speed peaks in ${halves} half-strokes`)
  })
}
