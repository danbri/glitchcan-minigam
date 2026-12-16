// Squibb's wing beat is one committed stroke a cycle (owner, 2026-12-16: "a bit hesitant fluttery like a half-hearted
// two flaps instead of one"): the muscle wing (squibb-body.js on wing.js) and the parametric flight pose
// (flight-pose.js, the patrol and the rooftop stand) each give one peak and one trough of elevation a cycle, a
// downstroke longer than the upstroke, no ripples in the tip lag. Docs: docs/squibb-anatomy-20261215.md section 10.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSquibbWings } from '../src/worlds/squibb-body.js'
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
    assert.ok(down / elev.length > 0.5, 'the downstroke is the longer half: ' + (down / elev.length).toFixed(2))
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
