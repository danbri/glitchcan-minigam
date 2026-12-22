// Geometry search in closed form: refit the 12 man vowels to Hillenbrand F1-F4 for each tract geometry, and compare F4,
// the band levels under the LF source with CMU ARCTIC bdl, and the bandwidths. Nothing in src/ changes.
//   node geometry.mjs [out.json] [filter]
import { writeFileSync } from 'node:fs'
import * as L from './lib.mjs'
import { ACOUSTIC, sectionLength } from '../../src/tract-core.js'
import { responseAt, DEFAULTS } from '../../src/transfer.js'
const S = sectionLength(L.FS), H = L.H95.m
export function shapeK(p, geo, n) {
  const K = geo.K, A = new Float64Array(n), T = n * S
  const lipAp = p[K], lipLen = p[K + 1]
  const l0 = geo.larCm / T, ramp = geo.rampCm / T, ms = geo.modeStart ?? 0.08
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n
    let d = x < l0 ? geo.d0 + (x / l0) * (geo.d1 - geo.d0) : x < l0 + ramp ? geo.d1 + ((x - l0) / ramp) * (1.7 - geo.d1) : 1.7
    if (x > ms && x < 0.99) {
      const u = (x - ms) / (0.99 - ms), taper = Math.min(1, 4 * u, 6 * (1 - u))
      let m = 0
      for (let k = 0; k < K; k++) m += p[k] * Math.cos((k + 1) * Math.PI * u)
      d += m * taper
    }
    d = Math.max(geo.minD ?? 0.08, d)
    const cover = Math.min(1, Math.max(0, (i + 1) / n - (1 - lipLen)) * n)
    if (cover > 0) d = d * (1 - cover) + Math.min(d, Math.max(0, lipAp)) * cover
    A[i] = d * d
  }
  return A
}
function forms(A, want) {
  const out = []; let m2 = -1e9, m1 = -1e9
  for (let f = 150; f <= 5600; f += 20) {
    const m = 20 * Math.log10(responseAt(A, f, L.FS) + 1e-12)
    if (m1 > m2 && m1 >= m) { const den = m2 - 2 * m1 + m; out.push(f - 20 + (den ? (0.5 * (m2 - m)) / den : 0) * 20); if (out.length >= want) break }
    m2 = m1; m1 = m
  }
  while (out.length < want) out.push(5600)
  return out
}
const QB = [1.5, 1.3, 1.0, 0.8, 0.6, 0.5]
function nm(fn, x0, st, it) {
  const d = x0.length; let P = [x0.slice()]
  for (let i = 0; i < d; i++) { const q = x0.slice(); q[i] += st[i]; P.push(q) }
  let V = P.map(fn)
  for (let k = 0; k < it; k++) {
    const o = V.map((_, i) => i).sort((a, b) => V[a] - V[b]); P = o.map((i) => P[i]); V = o.map((i) => V[i])
    const c = Array(d).fill(0); for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) c[j] += P[i][j] / d
    const mv = (a) => c.map((v, j) => v + a * (v - P[d][j]))
    const xr = mv(1), fr = fn(xr)
    if (fr < V[0]) { const xe = mv(2), fe = fn(xe); if (fe < fr) (P[d] = xe), (V[d] = fe); else (P[d] = xr), (V[d] = fr) }
    else if (fr < V[d - 1]) (P[d] = xr), (V[d] = fr)
    else { const xc = mv(-0.5), fc = fn(xc); if (fc < V[d]) (P[d] = xc), (V[d] = fc); else for (let i = 1; i <= d; i++) (P[i] = P[i].map((v, j) => P[0][j] + 0.5 * (v - P[0][j]))), (V[i] = fn(P[i])) }
  }
  const b = V.indexOf(Math.min(...V)); return { x: P[b], f: V[b] }
}
let seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
export function fit(v, geo, n) {
  const T = geo.f4T ? [...H[v].slice(0, 3), geo.f4T] : H[v].slice(0, 4), K = geo.K, W = [1, 1, 0.6, geo.w4 ?? 0]
  const cl = (p) => p.map((x, i) => i < K ? Math.max(-QB[i], Math.min(QB[i], x)) : i === K ? Math.max(0.25, Math.min(geo.lipMax ?? 2.8, x)) : Math.max(0.04, Math.min(0.16, x)))
  const loss = (p) => {
    const q = cl(p), f = forms(shapeK(q, geo, n), geo.w4 ? 4 : 3); let e = 0
    for (let k = 0; k < f.length; k++) e += W[k] * Math.log(f[k] / T[k]) ** 2
    for (let k = 0; k < K; k++) e += 0.0008 * p[k] ** 2
    p.forEach((x, i) => (e += 0.01 * (x - q[i]) ** 2)); return e
  }
  const lip = T[1] < 1300 ? [0.6, 0.11] : [1.4, 0.06], st = Array(K).fill(0.15).concat([0.2, 0.01]); let best = null
  const old = L.VT.groups.man[v].p
  const starts = [[...Array(K).fill(0), ...lip], [...old.slice(0, 4), ...Array(K - 4).fill(0), old[4], old[5]]]
  for (let i = 0; i < 4; i++) starts.push([...Array(K).fill(0).map((_, k) => QB[k] * (rng() - 0.5)), lip[0] * (0.7 + 0.8 * rng()), lip[1]])
  for (const s of starts) { const r = nm(loss, s, st, 160); if (!best || r.f < best.f) best = r }
  best = nm(loss, best.x, st.map((x) => x / 5), 250)
  return cl(best.x)
}
const BASE = { cm: 15.8, K: 4, w4: 0, larCm: 2.05, rampCm: 0.79, d0: 0.5, d1: 0.6, side: 6, sideA: 0.6 }
export const GEO = {
  base: {}, baseF4: { w4: 0.6 }, base6: { K: 6 }, base6F4: { K: 6, w4: 0.6 },
  p5: { side: 5, w4: 0 }, p5F4: { side: 5, w4: 0.6 }, p0F4: { sideA: 0, w4: 0.6 },
  L165: { cm: 16.5 }, L165F4: { cm: 16.5, w4: 0.6 }, L172: { cm: 17.2 }, L172F4: { cm: 17.2, w4: 0.6 }, L172K6F4: { cm: 17.2, K: 6, w4: 0.6 }, L172K6: { cm: 17.2, K: 6 },
  lar26p5F4: { larCm: 2.6, side: 5, w4: 0.6 }, lar30p5F4: { larCm: 3.0, side: 5, w4: 0.6 }, lar26p5K6F4: { larCm: 2.6, side: 5, K: 6, w4: 0.6 },
  L165lar26p5F4: { cm: 16.5, larCm: 2.6, side: 5, w4: 0.6 }, L165lar26p5K6F4: { cm: 16.5, larCm: 2.6, side: 5, K: 6, w4: 0.6 }, L172lar26p5K6F4: { cm: 17.2, larCm: 2.6, side: 5, K: 6, w4: 0.6 }, L172lar30p5K6F4: { cm: 17.2, larCm: 3.0, side: 5, K: 6, w4: 0.6 }, L172lar30p5F4: { cm: 17.2, larCm: 3.0, side: 5, w4: 0.6 },
  L165lar30p5K6F4: { cm: 16.5, larCm: 3.0, side: 5, K: 6, w4: 0.6 },
  // second set: F4 target 3400 Hz in every vowel (CMU ARCTIC bdl, f4.py: 3260-3460 Hz), and the closed-glottis reflection
  B0_v4: { f4T: 3400, w4: 0.6 }, B1_L172lar26: { cm: 17.2, larCm: 2.6, side: 5, K: 6, w4: 0.6, f4T: 3400 }, B2_L172lar30: { cm: 17.2, larCm: 3.0, side: 5, K: 6, w4: 0.6, f4T: 3400 }, B3_L172lar30K4: { cm: 17.2, larCm: 3.0, side: 5, w4: 0.6, f4T: 3400 },
  B4_L172lar26rg97: { cm: 17.2, larCm: 2.6, side: 5, K: 6, w4: 0.6, f4T: 3400, rg: 0.97 }, B5_L172lar30rg97: { cm: 17.2, larCm: 3.0, side: 5, K: 6, w4: 0.6, f4T: 3400, rg: 0.97 }, B6_base_rg97: { rg: 0.97 }, B7_L165lar30rg97: { cm: 16.5, larCm: 3.0, side: 5, K: 6, w4: 0.6, f4T: 3400, rg: 0.97 }, B8_L172lar30p4: { cm: 17.2, larCm: 3.0, side: 4, K: 6, w4: 0.6, f4T: 3400, rg: 0.97 },
  widelarp5F4: { d0: 0.7, d1: 0.9, side: 5, w4: 0.6 }, L172widelarp5F4: { cm: 17.2, d0: 0.7, d1: 0.9, side: 5, w4: 0.6 },
}
const BDL = [-17.9, -15.1, -15.3, -17.2, -27.0, -33.8, -35.1]
export function evalGeo(geo0) {
  const geo = { ...BASE, ...geo0 }, n = Math.round(geo.cm / S), save = { ...ACOUSTIC }
  ACOUSTIC.sideLen = (geo.side + 0.01) / n; ACOUSTIC.sideArea = geo.sideA; ACOUSTIC.sideAt = (geo.larCm / S + 0.45) / n
  const rg0 = DEFAULTS.glottalReflection; DEFAULTS.glottalReflection = geo.rg ?? rg0
  const f0 = 108, harm = L.lfHarm(0.65, 0.5, f0, 73), sum = L.BANDS.map(() => 0), rows = {}
  const e = [[], [], [], []], B = [[], [], [], []], l4 = []
  for (const v of L.VOW) {
    const p = fit(v, geo, n), A = shapeK(p, geo, n), pk = L.peaks(A, { df: 10 })
    const b = L.bandPower(A, harm, f0), t = b.reduce((a, c) => a + c, 0); b.forEach((x, i) => (sum[i] += x / t))
    for (let k = 0; k < 4; k++) e[k].push(100 * Math.log((pk[k]?.f ?? 5600) / (k === 3 && geo.f4T ? geo.f4T : H[v][k]))), B[k].push(pk[k]?.bw)
    l4.push(L.toDb(b)[5]); rows[v] = { p: p.map((x) => +x.toFixed(3)), F: pk.slice(0, 5).map((x) => L.r0(x.f)), dB: pk.slice(0, 5).map((x) => +(x.db - pk[0].db).toFixed(1)) }
  }
  Object.assign(ACOUSTIC, save); DEFAULTS.glottalReflection = rg0
  const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), bd = L.toDb(sum)
  return { n, errRms: e.map((a) => +rms(a).toFixed(1)), B: B.map((a) => L.r0(L.med(a))), bands: bd.map((x) => +x.toFixed(1)), hfErr: +rms(BDL.map((x, i) => bd[i + 3] - x)).toFixed(1), b335: [Math.min(...l4), Math.max(...l4)].map((x) => +x.toFixed(0)), rows }
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const res = {}
  console.log('geometry           n | rms % F1 F2 F3 F4 | B1-B4 | bands dB 2-2.5 2.5-3 3-3.5 3.5-4 4-5 5-6 6-8 | rms dB to bdl | 3-3.5 min,max over vowels')
  for (const [k, g] of Object.entries(GEO)) {
    if (process.argv[3] && !k.match(process.argv[3])) continue
    const r = (res[k] = { geo: g, ...evalGeo(g) })
    console.log(k.padEnd(18), r.n, '|', r.errRms.join(' '), '|', r.B.join(' '), '|', r.bands.slice(3).join(' '), '|', r.hfErr, '|', r.b335.join(' '))
    writeFileSync(process.argv[2] || new URL('./geometry.json', import.meta.url), JSON.stringify(res) + '\n')
  }
}
