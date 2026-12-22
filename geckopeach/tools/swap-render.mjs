// Engine renders for the replacement test (tools/swap.py) that tools/ceiling.mjs does not make.
//   node geckopeach/tools/swap-render.mjs <dir>      # <dir> from tools/ceiling-ref.py
// Ap: the rule planner on the PHRASED text (the recorded pauses), rule timing and rule pitch, so its phone list is
//     the recording's phone list. Af: Ap with the recorded f0 moved onto the rule timing (the reverse of Bt).
// Writes <dir>/Ap/<id>.wav, <dir>/Af/<id>.wav and <dir>/segs-A.json (rule phone times per sentence).
// Method and results: docs/geckopeach-swap-20261221.md.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { planA, planB } from './ceiling.mjs'
import { renderScore } from '../src/engine.js'
import { VOICES } from '../src/voices.js'
import { writeWav } from './analysis.mjs'

const dir = process.argv[2]
const FS = 48000
const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
const norm07 = (a) => {
  let pk = 1e-9
  for (const v of a) pk = Math.max(pk, Math.abs(v))
  return Float32Array.from(a, (v) => (v * 0.7) / pk)
}
// Piecewise-linear map from times xs to times ys (extrapolates with slope 1).
const pmap = (xs, ys) => (t) => {
  const n = xs.length
  if (t <= xs[0]) return ys[0] + t - xs[0]
  if (t >= xs[n - 1]) return ys[n - 1] + t - xs[n - 1]
  let i = 1
  while (xs[i] < t) i++
  return xs[i] - xs[i - 1] < 1e-9 ? ys[i] : ys[i - 1] + ((t - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1])
}
const segs = {}
for (const c of ['Ap', 'Af']) mkdirSync(join(dir, c), { recursive: true })
for (const ref of refs) {
  const sc = planA({ text: ref.phrased })
  if (sc.segments.map((s) => s.p).join(' ') !== ref.phones.map((s) => s.p).join(' ')) throw new Error(ref.id)
  segs[ref.id] = sc.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) }))
  writeWav(join(dir, 'Ap', ref.id + '.wav'), norm07(renderScore(sc, VOICES.man, FS)), FS)
  const map = pmap(ref.phones.flatMap((p) => [p.t0, p.t1]), sc.segments.flatMap((p) => [p.t0, p.t1]))
  // planB's f0 events (gaps bridged) carry the recorded track on the recording's clock.
  const f0 = planB(ref).events.filter((e) => e.f0 !== undefined).map((e) => ({ t: Math.max(0, map(e.t)), pri: 0, f0: e.f0 }))
  const ev = sc.events.map((e) => { const o = { ...e }; delete o.f0; return o }).filter((o) => o.a || o.s || o.label).concat(f0)
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  writeWav(join(dir, 'Af', ref.id + '.wav'), norm07(renderScore({ ...sc, events: ev }, VOICES.man, FS)), FS)
}
writeFileSync(join(dir, 'segs-A.json'), JSON.stringify(segs))
console.log(refs.length, 'sentences')
