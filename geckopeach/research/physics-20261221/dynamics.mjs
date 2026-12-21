// Articulator dynamics: step responses, and the vowel reach at the engine's own timing and at a real speaker's timing.
//   node dynamics.mjs step
//   node dynamics.mjs reach <law> <A|Bt> [speed]   law: cd (engine), mj (minimum jerk, the same peak velocity per step)
// Timing Bt: the planner's events moved onto the CMU ARCTIC bdl phone times (research/copysynth-20261220/ref.json), as
// tools/ceiling.mjs does. Formants: closed form (velum shut), every 4 ms. Output: out-<law>-<timing>-<speed>.json
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../src/g2p.js'
import { plan, vowelTargets } from '../../src/planner.js'
import { VOICES, vowelsFor, VOICE_KNOBS } from '../../src/voices.js'
import { Articulators, OMEGA, ART, IDX, shapeDiameters, diametersToAreas } from '../../src/articulators.js'
import { responseAt } from '../../src/transfer.js'
import { DIPHTHONGS } from '../../src/phonemes.js'
import { sectionsFor } from '../../src/tract-core.js'
import { applyKnobs } from '../../tools/knobs.mjs'
if (process.env.PHYS_KNOBS) applyKnobs(JSON.parse(process.env.PHYS_KNOBS))
const FS = 48000, DT = 32 / FS, U = (p) => new URL(p, import.meta.url)
const TMP = process.env.PHYS_TMP || '.'
const mode = process.argv[2]
const EPS = Math.E / 1.875 // D = 1.875 e / w: a minimum-jerk step with the peak velocity of the critically damped one
export class MinJerk extends Articulators {
  constructor() { super(); this.a = new Float64Array(this.n); this.left = new Float64Array(this.n) }
  set(t) {
    for (const k in t) if (k in IDX) { const i = IDX[k]; if (t[k] !== this.target[i]) { this.target[i] = t[k]; this.left[i] = this.D(i) } }
    if (t.lipApV > 0) this.v[IDX.lipAp] = Math.max(this.v[IDX.lipAp], t.lipApV)
  }
  D(i) { const w = this.omega[i] * this.speed * (i < 4 ? VOICE_KNOBS.vowelSpeed : this.speedC); return (1.875 * Math.E) / w }
  step(dt) {
    for (let i = 0; i < this.n; i++) {
      const T = this.left[i]
      if (T <= dt) { this.x[i] = this.target[i]; this.v[i] = this.a[i] = 0; this.left[i] = 0; continue }
      // Quintic from (x, v, a) to (target, 0, 0) in T; advance dt.
      const x = this.x[i], v = this.v[i] * T, a = this.a[i] * T * T, d = this.target[i] - x
      const c3 = 10 * d - 6 * v - 1.5 * a, c4 = -15 * d + 8 * v + 1.5 * a, c5 = 6 * d - 3 * v - 0.5 * a, u = dt / T
      this.x[i] = x + v * u + (a / 2) * u * u + c3 * u ** 3 + c4 * u ** 4 + c5 * u ** 5
      this.v[i] = (v + a * u + 3 * c3 * u * u + 4 * c4 * u ** 3 + 5 * c5 * u ** 4) / T
      this.a[i] = (a + 6 * c3 * u + 12 * c4 * u * u + 20 * c5 * u ** 3) / (T * T)
      this.left[i] = T - dt
    }
    for (const k of ['tipDeg', 'bodyDeg', 'lipAp', 'velum']) if (this.x[IDX[k]] < 0) { this.x[IDX[k]] = 0; if (this.v[IDX[k]] < 0 && this.target[IDX[k]] >= 0) this.v[IDX[k]] = 0 }
  }
}
function stepTable() {
  console.log('articulator  w(rad/s)  law  t10  t50  t90  t95  10-90 (ms)  peak v (steps/s)  time of peak v (ms)')
  const out = []
  for (const [law, C] of [['cd', Articulators], ['mj', MinJerk]])
    for (const k of ART) {
      const a = new C(), i = IDX[k]; a.x[i] = 0; a.target[i] = 0; a.set({ [k]: 1 })
      const t = {}; let pv = 0, tp = 0
      for (let s = 1; s < 1500; s++) { a.step(DT / 4); const T = (s * DT) / 4; for (const f of [0.1, 0.5, 0.9, 0.95]) if (!t[f] && a.x[i] >= f) t[f] = T * 1000; if (a.v[i] > pv) (pv = a.v[i]), (tp = T * 1000) }
      const w = OMEGA[k] * (i < 4 ? VOICE_KNOBS.vowelSpeed : 1)
      out.push({ k, law, w, t10: t[0.1], t50: t[0.5], t90: t[0.9], t95: t[0.95], pv, tp })
      console.log(k.padEnd(10), w.toFixed(0), law, [t[0.1], t[0.5], t[0.9], t[0.95], t[0.9] - t[0.1]].map((x) => x.toFixed(0)).join(' '), pv.toFixed(1), tp.toFixed(0))
    }
  writeFileSync(U('step.json'), JSON.stringify(out) + '\n')
}
function forms(A) {
  const out = []; let m2 = -1e9, m1 = -1e9
  for (let f = 120; f <= 4000; f += 20) { const m = 20 * Math.log10(responseAt(A, f, FS) + 1e-12); if (m1 > m2 && m1 >= m) { const den = m2 - 2 * m1 + m; out.push(f - 20 + (den ? (0.5 * (m2 - m)) / den : 0) * 20); if (out.length > 2) break } m2 = m1; m1 = m }
  while (out.length < 3) out.push(4000)
  return out.map((x) => Math.round(x))
}
function reach(law, timing, speed) {
  loadLexicon(readFileSync(U('../../data/cmudict.txt'), 'utf8'))
  const V = VOICES.man, T = vowelsFor(JSON.parse(readFileSync(U('../../data/vowels.json'))), V), n = sectionsFor(V.tractCm, FS)
  const ref = JSON.parse(readFileSync(U('../copysynth-20261220/ref.json'))), rows = [], stops = []
  let vmax = 0
  for (const r of ref) {
    const sc = plan(textToPhrases(timing === 'A' ? r.text : r.phrased), V, T); let ev = sc.events, segs = sc.segments
    if (timing === 'Bt') {
      if (segs.map((s) => s.p).join() !== r.phones.map((s) => s.p).join()) { console.error('phones differ', r.id); continue }
      const xs = [], ys = []; segs.forEach((s, i) => (xs.push(s.t0, s.t1), ys.push(r.phones[i].t0, r.phones[i].t1)))
      const map = (t) => { if (t <= xs[0]) return ys[0] + t - xs[0]; const m = xs.length - 1; if (t >= xs[m]) return ys[m] + t - xs[m]; let i = 1; while (xs[i] < t) i++; const d = xs[i] - xs[i - 1]; return d < 1e-9 ? ys[i] : ys[i - 1] + ((t - xs[i - 1]) / d) * (ys[i] - ys[i - 1]) }
      ev = ev.map((e) => ({ ...e, t: Math.max(0, map(e.t)) })).sort((a, b) => a.t - b.t || a.pri - b.pri)
      segs = segs.map((s, i) => ({ ...s, t0: r.phones[i].t0, t1: r.phones[i].t1 }))
    }
    const art = law === 'mj' ? new MinJerk() : new Articulators(); art.speed = speed
    let ei = 0, t = 0; const end = segs[segs.length - 1].t1 + 0.02, D = new Float64Array(n), A = new Float64Array(n), tr = []
    for (let b = 0; t < end; b++) {
      while (ei < ev.length && ev[ei].t <= t) { if (ev[ei].a) art.set(ev[ei].a); ei++ }
      art.step(DT); t += DT
      if (b % 6 === 0) { diametersToAreas(shapeDiameters(art.x, n, D), A); let m = 9; for (let i = Math.round(n * 0.18); i < n; i++) m = Math.min(m, A[i]); tr.push({ t, F: forms(A), m, vel: art.x[IDX.velum] ** 2 * 1.2 }) }
    }
    segs.forEach((s, i) => {
      const f = tr.filter((x) => x.t >= s.t0 && x.t < s.t1); if (!f.length) return
      if (['AA', 'AE', 'AH', 'AO', 'EH', 'ER', 'IH', 'IY', 'UH', 'UW', 'EY', 'OW'].includes(s.p)) rows.push({ id: r.id, i, p: s.p, w: s.word, t0: s.t0, dur: s.t1 - s.t0, mid: f[f.length >> 1].F, prev: segs[i - 1]?.p, next: segs[i + 1]?.p, track: f.map((x) => [+(x.t - s.t0).toFixed(3), ...x.F]), minA: Math.min(...f.map((x) => x.m)), openShare: f.filter((x) => x.m > 0.3).length / f.length })
      if (['B', 'D', 'G', 'P', 'T', 'K'].includes(s.p)) stops.push({ id: r.id, i, p: s.p, dur: s.t1 - s.t0, closed: f.filter((x) => x.m < 0.002).length / f.length })
    })
  }
  writeFileSync(TMP + `/out-${law}-${timing}-${speed}.json`, JSON.stringify({ rows, stops }))
  console.log(law, timing, speed, 'vowels', rows.length, 'stops', stops.length, 'never closed', stops.filter((s) => s.closed === 0).length)
}
if (mode === 'step') stepTable()
if (mode === 'reach') reach(process.argv[3], process.argv[4], +(process.argv[5] || 1))
