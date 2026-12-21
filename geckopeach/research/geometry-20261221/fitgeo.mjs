// Fit a new tract geometry for the man, closed form. Stage 1: each of the 12 vowels free on K cosine modes + 2 lip values
// (F1-F4 target, pull towards the present man's log area function). Stage 2: 4 modes = the 4-dimensional subspace of the
// stage 1 weights (SVD), rotated to lie near cos 1-4, so that the planner keeps its 4 weights; refit in it.
//   node fitgeo.mjs <out.json> <name regex>     table on stdout; candidates in GEO below
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import { sectionLength, sectionsFor } from '../../src/tract-core.js'
import { responseAt, DEFAULTS } from '../../src/transfer.js'
import { LARYNX } from '../../src/articulators.js'
export const S = sectionLength(L.FS), H = L.H95.m, W = [1, 1, 0.6, 0.6]
// Geometry in cm -> the geom object of articulators.js (fractions of the tract), whole sections.
export function geomOf(c) {
  const n = sectionsFor(c.cm, L.FS), T = n * S, lar = c.lar ?? LARYNX.len * T
  return { tractCm: c.cm, larynx: { len: lar / T, d0: c.d0 ?? 0.5, d1: c.d1 ?? 0.6, ramp: (c.ramp ?? 0.79) / T }, side: { at: (Math.round(lar / S) + (c.sj ?? 1)) / n, len: (c.side ?? 5) / n, area: c.sideA ?? 0.6 }, modeStart: c.ms === 'lar' ? lar / T : c.ms ?? 0.08, rg: c.rg ?? 0.9 }
}
// Area function with K free cosine weights (articulators.js shapeDiameters, vowels only).
export function areaK(p, g, n) {
  const K = p.length - 2, A = new Float64Array(n), X = g.larynx, lipAp = p[K], lipLen = p[K + 1]
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n
    let d = x < X.len ? X.d0 + (x / X.len) * (X.d1 - X.d0) : x < X.len + X.ramp ? X.d1 + ((x - X.len) / X.ramp) * (1.7 - X.d1) : 1.7
    if (x > g.modeStart && x < 0.99) {
      const u = (x - g.modeStart) / (0.99 - g.modeStart), t = Math.min(1, 4 * u, 6 * (1 - u)); let m = 0
      for (let k = 0; k < K; k++) m += p[k] * Math.cos((k + 1) * Math.PI * u)
      d += m * t
    }
    d = Math.max(0.08, d)
    const c = Math.min(1, Math.max(0, (i + 1) / n - (1 - lipLen)) * n)
    if (c > 0) d = d * (1 - c) + Math.min(d, Math.max(0, lipAp)) * c
    A[i] = d * d
  }
  return A
}
export function forms(A, o, want = 4, step = 20) {
  const out = []; let m2 = -1e9, m1 = -1e9
  for (let f = 150; f <= 5600 && out.length < want; f += step) {
    const m = 20 * Math.log10(responseAt(A, f, L.FS, o) + 1e-12)
    if (m1 > m2 && m1 >= m) { const den = m2 - 2 * m1 + m; out.push(f - step + (den ? (0.5 * (m2 - m)) / den : 0) * step) }
    m2 = m1; m1 = m
  }
  while (out.length < want) out.push(5600)
  return out
}
export function nm(fn, x0, st, it) {
  const d = x0.length; let P = [x0.slice()]
  for (let i = 0; i < d; i++) { const q = x0.slice(); q[i] += st[i]; P.push(q) }
  let V = P.map(fn)
  for (let k = 0; k < it; k++) {
    const o = V.map((_, i) => i).sort((a, b) => V[a] - V[b]); P = o.map((i) => P[i]); V = o.map((i) => V[i])
    const c = Array(d).fill(0); for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) c[j] += P[i][j] / d
    const mv = (a) => c.map((v, j) => v + a * (v - P[d][j])), xr = mv(1), fr = fn(xr)
    if (fr < V[0]) { const xe = mv(2), fe = fn(xe); if (fe < fr) (P[d] = xe), (V[d] = fe); else (P[d] = xr), (V[d] = fr) }
    else if (fr < V[d - 1]) (P[d] = xr), (V[d] = fr)
    else { const xc = mv(-0.5), fc = fn(xc); if (fc < V[d]) (P[d] = xc), (V[d] = fc); else for (let i = 1; i <= d; i++) (P[i] = P[i].map((v, j) => P[0][j] + 0.5 * (v - P[0][j]))), (V[i] = fn(P[i])) }
  }
  const b = V.indexOf(Math.min(...V)); return { x: P[b], f: V[b] }
}
const n0 = sectionsFor(15.8, L.FS)
// The present man's log area of a shape at the section centres of an n-section tract (same fraction of the tract).
export function oldLogA(p, n, start) {
  const A = L.areasOf(L.stateOf(p), n0)
  return Float64Array.from({ length: n }, (_, i) => { const x = ((i + 0.5) / n) * n0 - 0.5, a = Math.max(0, Math.min(n0 - 1, Math.floor(x))), b = Math.min(n0 - 1, a + 1), w = Math.max(0, x - a); return (i + 0.5) / n < start ? NaN : Math.log(A[a]) * (1 - w) + Math.log(A[b]) * w })
}
const QB = [1.5, 1.3, 1.0, 0.8, 0.6, 0.5, 0.4, 0.4]
const LIPB = [[0.25, 2.8], [0.04, 0.16]]
// expand: map a parameter vector to [cosine weights ..., lipAp, lipLen]
export function fitOne(T, g, n, prior, lam, x0s, expand, step, iters = [160, 260]) {
  const o = { ...DEFAULTS, geom: g }
  const loss = (p) => {
    const e0 = expand(p), K = e0.length - 2, q = e0.map((x, i) => (i < K ? Math.max(-QB[i], Math.min(QB[i], x)) : Math.max(LIPB[i - K][0], Math.min(LIPB[i - K][1], x))))
    const A = areaK(q, g, n), f = forms(A, o); let e = 0
    for (let k = 0; k < 4; k++) e += W[k] * Math.log(f[k] / T[k]) ** 2
    let s = 0, c = 0
    for (let i = 0; i < n; i++) if (prior[i] === prior[i]) (s += (Math.log(A[i]) - prior[i]) ** 2), c++
    e += (lam * s) / c
    for (let i = 0; i < q.length; i++) e += 0.01 * (e0[i] - q[i]) ** 2
    return e
  }
  let best = null
  for (const s of x0s) { const r = nm(loss, s, step, iters[0]); if (!best || r.f < best.f) best = r }
  best = nm(loss, best.x, step.map((x) => x / 5), iters[1])
  best.x[best.x.length - 2] = Math.max(0.25, Math.min(2.8, best.x.at(-2))); best.x[best.x.length - 1] = Math.max(0.04, Math.min(0.16, best.x.at(-1)))
  return best
}
// Eigenvectors of a symmetric matrix (Jacobi), sorted.
function eig(M) {
  const n = M.length, A = M.map((r) => r.slice()), V = M.map((_, i) => M.map((_, j) => +(i === j)))
  for (let s = 0; s < 60; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
    if (Math.abs(A[p][q]) < 1e-14) continue
    const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(th), t = Math.sin(th)
    for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - t * b; A[k][q] = t * a + c * b }
    for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - t * b; A[q][k] = t * a + c * b }
    for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - t * b; V[k][q] = t * a + c * b }
  }
  return A.map((_, i) => ({ l: A[i][i], v: V.map((r) => r[i]) })).sort((a, b) => b.l - a.l)
}
// 4 modes spanning the main directions of the weight rows (K wide), rotated towards the first 4 cosines: M = P4 E^T E, then
// made orthonormal (symmetric orthonormalisation).
export function modesFrom(rows) {
  const K = rows[0].length, C = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)))
  const E = eig(C), P = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => E.slice(0, 4).reduce((s, e) => s + e.v[i] * e.v[j], 0)))
  let M = P.slice(0, 4)
  const G = M.map((a) => M.map((b) => a.reduce((s, x, j) => s + x * b[j], 0))), g = eig(G)
  const R = G.map((_, i) => G.map((_, j) => g.reduce((s, e) => s + (e.v[i] * e.v[j]) / Math.sqrt(Math.max(1e-9, e.l)), 0)))
  M = R.map((r) => Array.from({ length: K }, (_, j) => r.reduce((s, x, i) => s + x * M[i][j], 0)))
  return { M, spectrum: E.map((e) => Math.sqrt(Math.max(0, e.l) / rows.length)) }
}
export const target = (v, c) => [...H[v].slice(0, 3), c.f4 === 'h95' ? H[v][3] : Math.min(c.f4 ?? 3400, v === 'ER' ? 3335 : 9e9)]
const BDL = [-17.9, -15.1, -15.3, -17.2, -27.0, -33.8, -35.1], HARM = L.lfHarm(0.65, 0.5, 108, 73)
const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length)
// Measures of a shape table: { v: K-wide vector }.
export function measure(tab, g, n, c) {
  const o = { ...DEFAULTS, geom: g }, e = [[], [], [], []], B = [[], [], [], []], sum = L.BANDS.map(() => 0), lv = [], F4db = [], F = {}, D = []
  for (const v of L.VOW) {
    const A = areaK(tab[v], g, n), pk = L.peaks(A, { df: 10, o }), T = target(v, c), b = L.bandPower(A, HARM, 108, o), t = b.reduce((a, x) => a + x, 0)
    b.forEach((x, i) => (sum[i] += x / t)); lv.push(L.toDb(b)[5]); F[v] = pk.slice(0, 6).map((x) => [Math.round(x.f), +(x.db - pk[0].db).toFixed(1), Math.round(x.bw)])
    for (let k = 0; k < 4; k++) e[k].push(100 * Math.log((pk[k]?.f ?? 5600) / T[k])), B[k].push(pk[k]?.bw)
    F4db.push(pk[3].db - pk[0].db)
    const pr = oldLogA(L.VT.groups.man[v].p, n, g.larynx.len + g.larynx.ramp); let s = 0, m = 0
    for (let i = 0; i < n; i++) if (pr[i] === pr[i]) (s += (Math.log(A[i]) - pr[i]) ** 2), m++
    D.push(Math.sqrt(s / m))
  }
  // Paths between vowels: formants of the half-way shape against the mean log formant of the ends (66 pairs).
  const P = [[], [], [], []]
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    const a = tab[L.VOW[i]], b = tab[L.VOW[j]], m = forms(areaK(a.map((x, k) => (x + b[k]) / 2), g, n), o)
    for (let k = 0; k < 4; k++) P[k].push(100 * Math.log(m[k] / Math.sqrt(F[L.VOW[i]][k][0] * F[L.VOW[j]][k][0])))
  }
  const bd = L.toDb(sum), ne = forms(areaK([0, 0, 0, 0, 1.4, 0.06], g, n), o, 5).map(Math.round)
  return { err: e.map((a) => +rms(a).toFixed(1)), max: +Math.max(...e.flat().map(Math.abs)).toFixed(1), B: B.map((a) => Math.round(L.med(a))), bands: bd.map((x) => +x.toFixed(1)), hf: +rms(BDL.map((x, i) => bd[i + 3] - x)).toFixed(1), lv: [Math.min(...lv), L.med(lv), Math.max(...lv)].map(Math.round), f4db: +L.med(F4db).toFixed(1), dA: +rms(D).toFixed(2), path: P.map((a) => +rms(a).toFixed(1)), neutral: ne, F }
}
export const head = 'geometry        n | rms err % F1-F4 (max) | B1-B4 | bands dB 2-2.5 2.5-3 3-3.5 3.5-4 4-5 5-6 6-8 | hf err | 3-3.5 min med max | F4 dB re F1 | dlogA to old | path dev % F1-F4 | neutral F1-F5'
export const row = (k, n, r) => `${k.padEnd(15)} ${n} | ${r.err.join(' ')} (${r.max}) | ${r.B.join(' ')} | ${r.bands.slice(3).join(' ')} | ${r.hf} | ${r.lv.join(' ')} | ${r.f4db} | ${r.dA} | ${r.path.join(' ')} | ${r.neutral.join(' ')}`
let seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const KF = 6
export function fitGeo(c, log = () => {}) {
  const g = geomOf(c), n = sectionsFor(c.cm, L.FS), lam = c.lam ?? 0.002, start = g.larynx.len + g.larynx.ramp, free = {}, st6 = [0.15, 0.15, 0.15, 0.15, 0.1, 0.1, 0.2, 0.01]
  for (const v of L.VOW) {
    const old = L.VT.groups.man[v].p, T = target(v, c), pr = oldLogA(old, n, start)
    const x0 = [[...old.slice(0, 4), 0, 0, old[4], old[5]], [0, 0, 0, 0, 0, 0, ...(T[1] < 1300 ? [0.6, 0.11] : [1.4, 0.06])]]
    for (let i = 0; i < 2; i++) x0.push([...old.slice(0, 4).map((x) => x + 0.3 * (rng() - 0.5)), 0.2 * (rng() - 0.5), 0.2 * (rng() - 0.5), old[4] * (0.6 + 0.5 * rng()), old[5]])
    free[v] = fitOne(T, g, n, pr, lam, x0, (p) => p, st6).x
  }
  const rF = measure(free, g, n, c); log(row(c.name + ' free6', n, rF))
  const { M, spectrum } = modesFrom(L.VOW.map((v) => free[v].slice(0, KF)))
  const ex = (p) => [...Array.from({ length: KF }, (_, j) => p[0] * M[0][j] + p[1] * M[1][j] + p[2] * M[2][j] + p[3] * M[3][j]), p[4], p[5]], q4 = {}, tab = {}
  for (const v of L.VOW) {
    const pr = oldLogA(L.VT.groups.man[v].p, n, start), w = free[v], s = [...M.map((m) => m.reduce((a, x, j) => a + x * w[j], 0)), w[6], w[7]]
    q4[v] = fitOne(target(v, c), g, n, pr, lam, [s, [...L.VT.groups.man[v].p]], ex, [0.12, 0.12, 0.12, 0.12, 0.2, 0.01], [220, 300]).x; tab[v] = ex(q4[v])
  }
  const r4 = measure(tab, g, n, c); log(row(c.name + ' svd4', n, r4)); log('   mode spectrum ' + spectrum.map((x) => x.toFixed(3)).join(' '))
  return { c, g, n, M, spectrum, q4, free, rF, r4 }
}
export const GEO = {
  base: { cm: 15.8, side: 6 }, a: { cm: 17.2, lar: 2.6 }, b: { cm: 17.2, lar: 3.0 }, bl: { cm: 17.2, lar: 3.0, ms: 'lar' }, al: { cm: 17.2, lar: 2.6, ms: 'lar' },
  b4l: { cm: 17.2, lar: 3.0, side: 4, ms: 'lar' }, b4: { cm: 17.2, lar: 3.0, side: 4 }, c5: { cm: 16.5, lar: 2.6 }, c5l: { cm: 16.5, lar: 2.6, ms: 'lar' }, d5l: { cm: 16.5, lar: 3.0, ms: 'lar' },
  blh: { cm: 17.2, lar: 3.0, ms: 'lar', f4: 'h95' },
  // third set: narrower larynx tube; F4 alone in the old tube
  k1: { cm: 17.2, lar: 3.0, side: 4, rg: 0.97, d0: 0.4, d1: 0.5 }, k2: { cm: 16.8, lar: 2.8, side: 4, rg: 0.97, d0: 0.4, d1: 0.5 }, k3: { cm: 17.2, lar: 2.8, side: 4, rg: 0.97, d0: 0.4, d1: 0.5, sideA: 0.3 }, o4: { cm: 15.8, lar: 2.05, side: 6, f4: 'h95' }, g5h: { cm: 16.8, lar: 3.0, side: 4, rg: 0.97, f4: 'h95' }, g4h: { cm: 16.8, lar: 2.6, side: 4, rg: 0.97, f4: 'h95' }, g1h: { cm: 17.2, lar: 2.6, side: 4, rg: 0.97, f4: 'h95' }, g6h: { cm: 16.5, lar: 2.6, side: 5, rg: 0.97, f4: 'h95' }, o4b: { cm: 15.8, lar: 2.05, side: 6 }, m1: { cm: 17.2, lar: 2.05, side: 6, rg: 0.97 }, b4r: { cm: 17.2, lar: 3.0, side: 4, ms: 'lar', rg: 0.97 }, b4rw: { cm: 17.2, lar: 3.0, side: 4, ms: 'lar', rg: 0.97, d0: 0.6, d1: 0.8 },
  // second set: around a and b (modes from 0.08)
  g1: { cm: 17.2, lar: 2.6, side: 4 }, g2: { cm: 17.2, lar: 2.6, side: 4, rg: 0.97 }, g3: { cm: 17.2, lar: 3.0, side: 4, rg: 0.97 }, g4: { cm: 16.8, lar: 2.6, side: 4, rg: 0.97 }, g5: { cm: 16.8, lar: 3.0, side: 4, rg: 0.97 }, g6: { cm: 16.5, lar: 3.0, side: 4, rg: 0.97 },
  g7: { cm: 17.2, lar: 2.8, side: 4, d0: 0.6, d1: 0.8 }, g8: { cm: 17.2, lar: 2.8, side: 4, rg: 0.97, d0: 0.6, d1: 0.8 }, g9: { cm: 17.2, lar: 2.8, side: 4, sideA: 0.3, rg: 0.97 }, h1: { cm: 17.2, lar: 2.8, side: 0, sideA: 0, rg: 0.97 }, h2: { cm: 17.2, lar: 2.8, side: 4, d0: 0.4, d1: 0.5, rg: 0.97 },
  h3: { cm: 16.8, lar: 2.6, side: 4, f4: 'h95', rg: 0.97 }, h4: { cm: 16.8, lar: 2.3, side: 4, rg: 0.97 }, h5: { cm: 17.6, lar: 3.0, side: 4, rg: 0.97 },
  g3j: { cm: 17.2, lar: 3.0, side: 4, rg: 0.97, sj: 0 }, g3n: { cm: 17.2, lar: 3.0, side: 4 }, g3h: { cm: 17.2, lar: 3.0, side: 4, rg: 0.97, f4: 'h95' },
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const [out, re] = process.argv.slice(2), res = existsSync(out) ? JSON.parse(readFileSync(out)) : {}
  console.log(head)
  const old = Object.fromEntries(L.VOW.map((v) => [v, L.VT.groups.man[v].p])); console.log(row('present', n0, measure(old, { ...geomOf({ cm: 15.8, side: 6 }), side: { at: 0.14, len: 0.13, area: 0.6 }, larynx: LARYNX }, n0, {})))
  for (const [k, c] of Object.entries(GEO)) if (new RegExp('^(' + re + ')$').test(k)) { res[k] = fitGeo({ name: k, ...c }, console.log); writeFileSync(out, JSON.stringify(res)) }
}
