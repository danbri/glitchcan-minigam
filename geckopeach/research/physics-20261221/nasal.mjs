// Nasal murmurs and nasalised vowels from the real Tract class (impulse response, 48 kHz): resonances, antiresonances and
// level against the vowel, for the velum junction place (engine 0.4 of the tract) and the nostril end (-0.9 or a piston).
import * as L from './lib.mjs'
import { writeFileSync } from 'node:fs'
import { Tract, sectionsFor, lipFilter } from '../../src/tract-core.js'
import { PLACE } from '../../src/articulators.js'
const FS = 48000, n = sectionsFor(15.8, FS), N = 8192
const VOWELS = { IY: null, AA: null, AH: null }
export function response(A, velum, { at = 0.4, noseLip = false } = {}) {
  const T = new Tract(n, FS); T.velumAt = Math.round(n * at)
  if (T.wj.includes(T.velumAt)) T.velumAt++ // not on a wall port
  T.setAreas(A, velum); T.interpolate(1)
  if (noseLip) { // nostril end as the lip's piston load (area of the last section), by overriding the constant reflection
    const c = lipFilter(T.NA[T.nn - 1], FS, new Float64Array(3)), x = [0, 0], y = [0, 0]; let q = 0, last = 0
    const st = T.step.bind(T)
    T.step = (g, a, b) => { const inp = T.NR[T.nn - 1]; T.noseReflection = inp ? last / inp : 0; const r = st(g, a, b); const z = T.NR[T.nn - 1]; q ^= 1; const o = c[0] * z + c[1] * x[q] - c[2] * y[q]; x[q] = z; y[q] = o; last = o; T.noseOut2 = (z - o) * Math.sqrt(T.NA[T.nn - 1]) * 0.33 * 0.9; return (T.lipOut + T.noseOut2) * 3.85 }
  }
  const h = new Float64Array(N)
  for (let i = 0; i < N; i++) { const s = i === 0 ? 1 : 0; h[i] = 0.5 * (T.step(s, 0, 0) + T.step(s, 0, 0)) }
  return h
}
export function spec(h, f1 = 5000, df = 10) {
  const out = []
  for (let f = 100; f <= f1; f += df) { let re = 0, im = 0; const w = (2 * Math.PI * f) / FS; for (let i = 0; i < N; i++) (re += h[i] * Math.cos(w * i)), (im -= h[i] * Math.sin(w * i)); out.push([f, 20 * Math.log10(Math.hypot(re, im) + 1e-12)]) }
  return out
}
const pk = (s, sg) => s.filter((x, i) => i && i < s.length - 1 && sg * x[1] > sg * s[i - 1][1] && sg * x[1] >= sg * s[i + 1][1]).map((x) => x[0])
const harm = L.lfHarm(0.65, 0.5, 108, 46)
const level = (h) => { let p = 0; harm.forEach((a, k) => { let re = 0, im = 0; const w = (2 * Math.PI * 108 * (k + 1)) / FS; for (let i = 0; i < N; i++) (re += h[i] * Math.cos(w * i)), (im -= h[i] * Math.sin(w * i)); p += (a * Math.hypot(re, im)) ** 2 }); return 10 * Math.log10(p) }
const res = []
const nose = new Tract(n, FS)
console.log('nose: sections', nose.nn, 'length cm', (nose.nn * 0.3646).toFixed(1), 'areas', Array.from(nose.NA).filter((_, i) => i % 3 === 0 || i === nose.nn - 1).map((x) => x.toFixed(2)).join(' '))
for (const v of Object.keys(VOWELS)) {
  const st = L.stateOf(L.VT.groups.man[v].p), Av = L.areasOf(st, n), lv = level(response(Av, 0))
  for (const [c, cs] of Object.entries({ M: { lipAp: 0 }, N: { tipPlace: PLACE.alveolar, tipDeg: 1.45 }, NG: { bodyPlace: PLACE.velar, bodyDeg: 1.45 } })) {
    const A = L.areasOf({ ...st, ...cs }, n)
    for (const [k, o] of [['engine 0.40 -0.9', {}], ['0.50 -0.9', { at: 0.5 }], ['0.55 -0.9', { at: 0.55 }], ['0.40 piston', { noseLip: true }], ['0.50 piston', { at: 0.5, noseLip: true }]]) {
      const h = response(A, 1.2, o), s = spec(h, 4000)
      const r = { v, c, k, poles: pk(s, 1).slice(0, 6), zeros: pk(s, -1).slice(0, 4), dB: +(level(h) - lv).toFixed(1) }
      res.push(r); console.log(c, 'in', v, k.padEnd(17), 'poles', r.poles.join(' '), '| zeros', r.zeros.join(' '), '| level re vowel', r.dB)
    }
  }
}
for (const v of Object.keys(VOWELS)) for (const vel of [0, 0.1, 0.3, 1.2]) for (const at of [0.4, 0.5]) { const h = response(L.areasOf(L.stateOf(L.VT.groups.man[v].p), n), vel, { at }), s = spec(h, 4000); console.log('vowel', v, 'velum', vel, 'at', at, 'poles', pk(s, 1).slice(0, 5).join(' '), 'zeros', pk(s, -1).slice(0, 3).join(' '), 'level', level(h).toFixed(1)) }
writeFileSync(new URL('./nasal.json', import.meta.url), JSON.stringify(res) + '\n')
