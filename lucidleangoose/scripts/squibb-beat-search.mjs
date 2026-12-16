// Random and local search over Squibb's wing burst timings and elevation reflex gains, scored on hitches (extra speed
// peaks in a half-stroke), strokes per cycle, tip-lag flicks, joint limits, stroke size, lift and the cruise centre of
// lift. Run: node scripts/squibb-beat-search.mjs one '{"rfx":6}'  |  START='{...}' node scripts/squibb-beat-search.mjs <seed> <n>
// Why and the results: docs/squibb-anatomy-20261215.md section 10.5; skill: skills/tetrapods/SKILL.md.

import { readFileSync } from 'node:fs'
import { createSquibbWings, squibbSpec } from '../src/worlds/squibb-body.js'
const doc0 = JSON.parse(readFileSync(new URL('../public/dragon/squibb.json', import.meta.url)))
const CONDS = [
  [0.25, 22],
  [0.6, 22],
  [1, 22],
  [0.6, 12],
  [0.6, 32],
  [0.4, 18],
]
const peaksOf = (seg) => {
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
export function evaluate(p) {
  const spec = squibbSpec()
  const W = spec.wing
  const mu = (n) => W.muscles.find((m) => m.name === n)
  Object.assign(mu('pect').pattern, { on: p.pOn, off: p.pOff, gain: p.pGain, ramp: p.pRamp })
  Object.assign(mu('supra').pattern, { on: p.sOn, off: p.sOff, gain: p.sGain, ramp: p.sRamp })
  W.reflex.elev = p.rfx
  W.reflexRate.elev = p.rate
  const doc = { ...doc0, physics: { ...doc0.physics, anatomy: spec } }
  let score = 0
  const det = []
  for (const [power, speed] of CONDS) {
    const sq = createSquibbWings(doc)
    const d = { power, speed, bank: 0, airborne: 1 }
    for (let i = 0; i < 240; i++) sq.step(1 / 60, d, {})
    const w = sq.sim.wings[0]
    const v = [],
      z = [],
      lag = []
    let pe = w.q.elev,
      L = 0,
      cyc = 0,
      lp = w.phase,
      LL = 0,
      LZ = 0,
      pronBad = 0
    const J = W.joints
    for (let i = 0; i < 420; i++) {
      sq.step(1 / 60, d, {})
      v.push((w.q.elev - pe) * 60 * 57.3)
      z.push(w.q.elev * 57.3)
      pe = w.q.elev
      L += w.lift
      lag.push(w.lag[0])
      for (const ww of sq.sim.wings) {
        LL += ww.lift
        LZ += ww.liftZ
        for (const j in ww.q) if (ww.q[j] < J[j].lo - 0.1 || ww.q[j] > J[j].hi + 0.1) pronBad++
      }
      if (w.phase < lp) cyc++
      lp = w.phase
    }
    let ex = 0,
      nd = 0,
      nu = 0,
      i = 0
    while (i < v.length) {
      let j = i
      while (j < v.length && Math.sign(v[j]) === Math.sign(v[i])) j++
      if (i > 0 && j < v.length) {
        if (j - i > 2) {
          ex += peaksOf(v.slice(i, j).map(Math.abs)) - 1
          if (v[i] < 0) nd++
          else nu++
        }
      }
      i = j
    }
    const lift = ((L / 420) * 2) / (1800 * 9.81),
      span = Math.max(...z) - Math.min(...z)
    const lagMax = maxima(lag, 0.02)
    const zc = LZ / LL
    score +=
      2 * ex +
      3 * Math.max(0, lagMax - cyc - 1) +
      Math.min(10, pronBad / 10) +
      (power === 0.6 && speed === 22 ? 30 * Math.max(0, Math.abs(zc + 0.84) - 0.12) : 0) +
      3 * Math.abs(nd - cyc) +
      3 * Math.abs(nu - cyc) +
      (span < 45 ? (45 - span) / 5 : 0)
    det.push({
      power,
      speed,
      cyc,
      nd,
      nu,
      ex,
      lagMax,
      pronBad,
      zc: +zc.toFixed(2),
      lift: +lift.toFixed(2),
      span: +span.toFixed(0),
    })
  }
  const l = (k) => det[k].lift
  score +=
    Math.max(0, 60 - det[2].span) +
    20 * Math.max(0, 0.66 - l(1)) +
    20 * Math.max(0, 0.74 - l(2)) +
    20 * Math.max(0, 0.72 - l(0))
  return { score: +score.toFixed(2), det }
}
const base = {
  pOn: 0.9,
  pOff: 0.36,
  pGain: 0.3,
  pRamp: 0.08,
  sOn: 0.42,
  sOff: 0.82,
  sGain: 0.4,
  sRamp: 0.08,
  rfx: 12,
  rate: 0.3,
}
if (process.argv[2] === 'one') {
  const p = { ...base, ...JSON.parse(process.argv[3] || '{}') }
  console.log(JSON.stringify({ ...evaluate(p), p }))
} else {
  let seed = +process.argv[2] || 1
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const R = (a, b) => +(a + (b - a) * rnd()).toFixed(3)
  const st = process.env.START ? { ...base, ...JSON.parse(process.env.START) } : base
  let best = { p: st, ...evaluate(st) }
  console.log(JSON.stringify(best))
  const N = +process.argv[3] || 60
  for (let k = 0; k < N; k++) {
    const p =
      k < N / 2 && !process.env.START
        ? {
            pOn: R(0.75, 0.98),
            pOff: R(0.2, 0.5),
            pGain: R(0.2, 1.2),
            pRamp: R(0.05, 0.2),
            sOn: R(0.45, 0.66),
            sOff: R(0.8, 1.0),
            sGain: R(0.2, 0.9),
            sRamp: R(0.05, 0.2),
            rfx: R(3, 14),
            rate: R(0, 1),
          }
        : Object.fromEntries(
            Object.entries(best.p).map(([key, x]) => [
              key,
              +(x * (1 + 0.16 * (rnd() - 0.5))).toFixed(3),
            ]),
          )
    const r = evaluate(p)
    if (r.score < best.score) {
      best = { p, ...r }
      console.log(JSON.stringify(best))
    }
  }
  console.log('BEST', JSON.stringify(best))
}
