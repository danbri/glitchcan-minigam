// Shared helpers of the physics audit (docs/geckopeach-physics-20261221.md): the engine's own closed form (transfer.js)
// with formant peaks, -3 dB bandwidths and band levels under the LF source; and a parametric copy of the shape model
// (shapeK) with any number of modes, so that a geometry can be tested without a change in src/.
import { readFileSync } from 'node:fs'
import { responseAt, DEFAULTS } from '../../src/transfer.js'
import { lfShape, lfValue, sectionsFor, sectionLength, ACOUSTIC } from '../../src/tract-core.js'
import { shapeDiameters, diametersToAreas, LARYNX, NEUTRAL } from '../../src/articulators.js'
export const FS = 48000
export const VT = JSON.parse(readFileSync(new URL('../../data/vowels.json', import.meta.url)))
export const H95 = JSON.parse(readFileSync(new URL('./hillenbrand-f4.json', import.meta.url))).groups
export const VOW = ['IY', 'IH', 'EY', 'EH', 'AE', 'AA', 'AO', 'OW', 'UH', 'UW', 'AH', 'ER']
export const areasOf = (st, n, geom) => diametersToAreas(shapeDiameters({ ...NEUTRAL, ...st }, n, undefined, geom))
export const stateOf = (p) => ({ q0: p[0], q1: p[1], q2: p[2], q3: p[3], lipAp: p[4], lipLen: p[5] })
const dbOf = (A, f, o) => 20 * Math.log10(responseAt(A, f, FS, o) + 1e-12)
// Peaks up to fMax: [{ f, db, bw }]
export function peaks(A, { fMax = 6000, df = 5, o = DEFAULTS, count = 8 } = {}) {
  const fr = [], db = []
  for (let f = 100; f <= fMax; f += df) fr.push(f), db.push(dbOf(A, f, o))
  const out = []
  for (let i = 1; i < db.length - 1 && out.length < count; i++)
    if (db[i] > db[i - 1] && db[i] >= db[i + 1]) {
      const den = db[i - 1] - 2 * db[i] + db[i + 1]
      const f0 = fr[i] + (den ? (0.5 * (db[i - 1] - db[i + 1])) / den : 0) * df
      const top = dbOf(A, f0, o)
      const edge = (s) => { let f = f0; for (let k = 0; k < 400; k++) { f += s * 2; if (f < 20 || f > 7900) return NaN; if (dbOf(A, f, o) < top - 3) return f } return NaN }
      out.push({ f: f0, db: top, bw: edge(1) - edge(-1) })
    }
  return out
}
// LF source line spectrum (dB per harmonic) at f0, as the engine plays it.
export function lfHarm(Rd, rp, f0, nh) {
  const N = 4096, sh = lfShape(Rd, rp), x = Array.from({ length: N }, (_, i) => lfValue(sh, i / N)), out = []
  for (let h = 1; h <= nh; h++) {
    let re = 0, im = 0
    for (let i = 0; i < N; i++) (re += x[i] * Math.cos((2 * Math.PI * h * i) / N)), (im -= x[i] * Math.sin((2 * Math.PI * h * i) / N))
    out.push(Math.hypot(re, im) / N)
  }
  return out
}
export const BANDS = [[0, 500], [500, 1000], [1000, 2000], [2000, 2500], [2500, 3000], [3000, 3500], [3500, 4000], [4000, 5000], [5000, 6000], [6000, 8000]]
// Power per band (linear) of areas A under a harmonic source.
export function bandPower(A, harm, f0, o = DEFAULTS) {
  const out = BANDS.map(() => 0)
  harm.forEach((a, k) => {
    const f = (k + 1) * f0
    if (f >= 7900) return
    const p = (a * responseAt(A, f, FS, o)) ** 2
    const b = BANDS.findIndex(([l, h]) => f >= l && f < h)
    if (b >= 0) out[b] += p
  })
  return out
}
export const toDb = (bp) => { const t = bp.reduce((a, b) => a + b, 0); return bp.map((x) => 10 * Math.log10(x / t)) }
export const med = (a) => { const s = a.filter((x) => x === x).sort((x, y) => x - y); return s[s.length >> 1] }
export const r0 = (x) => Math.round(x)
