// Geckopeach vowel fitting: find the shape-mode weights (q0..q3) and lip
// settings whose tract gives target formants F1..F3. Browser-safe; used by
// tools/train-vowels.mjs (Node) and train.html (WebGPU search + this refinement).
import { shapeDiameters, diametersToAreas, NEUTRAL } from './articulators.js'
import { formantsCPU, DEFAULTS } from './transfer.js'

const FS = 48000
export const BOUNDS = [
  [-1.5, 1.5], [-1.3, 1.3], [-1.0, 1.0], [-0.8, 0.8], // q0..q3
  [0.25, 2.8], // lipAp
  [0.04, 0.16], // lipLen
]
export const W = [1, 1, 0.6]

export function paramsToState(p) {
  return { ...NEUTRAL, q0: p[0], q1: p[1], q2: p[2], q3: p[3], lipAp: p[4], lipLen: p[5] }
}

// geom: per-group tract geometry ({ pharynx }, articulators.js tractWarp; or GEOMETRIES); null = the man's uniform tract.
export function formantsOf(p, n, fs = FS, geom = null, count = 3) {
  const d = shapeDiameters(paramsToState(p), n, undefined, geom)
  return formantsCPU(diametersToAreas(d), fs, count, geom ? { ...DEFAULTS, geom } : DEFAULTS)
}

function clampP(p) {
  return p.map((v, i) => Math.min(BOUNDS[i][1], Math.max(BOUNDS[i][0], v)))
}

// opts (all optional): geom (tract geometry), lipMax (an upper lip-aperture bound below BOUNDS, as a penalty),
// tol (dead band, see below), prior { p, w } (pull towards a reference shape, e.g. the man's same vowel: w times the squared distance in
// units of each parameter's range). Without opts the loss is the one the man was trained with.
export function loss(p, target, n, opts = null) {
  const q = clampP(p)
  if (opts?.lipMax) q[4] = Math.min(q[4], opts.lipMax)
  const f = formantsOf(q, n, FS, opts?.geom)
  let e = 0
  // opts.tol: a dead band (log error) on each formant; outside it a steep penalty. With a prior this finds the shape
  // nearest the reference whose F1-F3 are within tol of the target.
  if (opts?.tol) for (let k = 0; k < 3; k++) e += 100 * W[k] * Math.max(0, Math.abs(Math.log(f[k] / target[k])) - opts.tol) ** 2
  else for (let k = 0; k < 3; k++) e += W[k] * Math.log(f[k] / target[k]) ** 2
  // Small pull towards neutral, so that unconstrained directions stay quiet.
  for (let k = 0; k < 4; k++) e += 0.0008 * p[k] * p[k]
  if (opts?.lipMax && p[4] > opts.lipMax) e += 10 * (p[4] - opts.lipMax) ** 2
  if (opts?.prior) for (let k = 0; k < 6; k++) e += opts.prior.w * ((p[k] - opts.prior.p[k]) / (BOUNDS[k][1] - BOUNDS[k][0])) ** 2
  return e
}

// Fit of a vowel to F1-F4 in a tract geometry (articulators.js GEOMETRIES; tools/train-vowels.mjs --geometry). Steady shape:
// ref { p, n, w } = the speaker group's own shape in its own n-section tract; the loss has w times the mean square difference of
// the log areas past the larynx tube (at equal fractions of the tract). 20 % and 80 % shapes: from = the steady shape, with
// a pull towards it.
export const W4 = [1, 1, 0.6, 0.6]
export function fitVowelF4(target, n, geom, ref, from = null) {
  let prior = null
  const x0 = (geom.larynx?.len ?? 0) + (geom.larynx?.ramp ?? 0)
  if (ref) {
    const A = diametersToAreas(shapeDiameters(paramsToState(ref.p), ref.n))
    prior = Float64Array.from({ length: n }, (_, i) => {
      const x = ((i + 0.5) / n) * ref.n - 0.5
      const a = Math.max(0, Math.min(ref.n - 1, Math.floor(x)))
      const b = Math.min(ref.n - 1, a + 1)
      const w = Math.max(0, x - a)
      return Math.log(A[a]) * (1 - w) + Math.log(A[b]) * w
    })
  }
  const o = { ...DEFAULTS, geom }
  const fn = (p) => {
    const q = clampP(p)
    const A = diametersToAreas(shapeDiameters(paramsToState(q), n, undefined, geom))
    const f = formantsCPU(A, FS, 4, o, { fMin: 150, fMax: 5600, df: 20 })
    let e = 0
    for (let k = 0; k < 4; k++) e += W4[k] * Math.log(f[k] / target[k]) ** 2
    if (prior) {
      let s = 0
      let c = 0
      for (let i = 0; i < n; i++) if ((i + 0.5) / n >= x0) (s += (Math.log(A[i]) - prior[i]) ** 2), c++
      e += (ref.w * s) / c
    } else for (let k = 0; k < 6; k++) e += 0.01 * (p[k] - from[k]) ** 2
    for (let k = 0; k < 6; k++) e += 0.01 * (p[k] - q[k]) ** 2
    return e
  }
  if (from) return nelderMead(fn, from, 0.05, 500).x
  let best = null
  for (const s of [ref.p.slice(), [0, 0, 0, 0, ...(target[1] < 1300 ? [0.6, 0.11] : [1.4, 0.06])]]) {
    const r = nelderMead(fn, s, 0.25, 300)
    if (!best || r.f < best.f) best = r
  }
  const r = nelderMead(fn, best.x, 0.05, 400)
  return r.f < best.f ? r.x : best.x
}

// Nelder-Mead.
export function nelderMead(fn, x0, step = 0.25, iters = 400) {
  const d = x0.length
  let pts = [x0.slice()]
  for (let i = 0; i < d; i++) {
    const p = x0.slice()
    p[i] += step * (BOUNDS[i][1] - BOUNDS[i][0]) * 0.3
    pts.push(p)
  }
  let vals = pts.map(fn)
  for (let it = 0; it < iters; it++) {
    const ord = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b])
    pts = ord.map((i) => pts[i])
    vals = ord.map((i) => vals[i])
    const c = new Array(d).fill(0)
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) c[j] += pts[i][j] / d
    const w = pts[d]
    const xr = c.map((v, j) => v + (v - w[j]))
    const fr = fn(xr)
    if (fr < vals[0]) {
      const xe = c.map((v, j) => v + 2 * (v - w[j]))
      const fe = fn(xe)
      if (fe < fr) (pts[d] = xe), (vals[d] = fe)
      else (pts[d] = xr), (vals[d] = fr)
    } else if (fr < vals[d - 1]) {
      pts[d] = xr
      vals[d] = fr
    } else {
      const xc = c.map((v, j) => v + 0.5 * (w[j] - v))
      const fc = fn(xc)
      if (fc < vals[d]) {
        pts[d] = xc
        vals[d] = fc
      } else {
        for (let i = 1; i <= d; i++) {
          pts[i] = pts[i].map((v, j) => pts[0][j] + 0.5 * (v - pts[0][j]))
          vals[i] = fn(pts[i])
        }
      }
    }
  }
  const b = vals.indexOf(Math.min(...vals))
  return { x: clampP(pts[b]), f: vals[b] }
}

// Random seeds plus refinement. seeds: optional list of starting points (e.g. from the GPU pass).
export function fitVowel(target, n, seeds = [], rng = Math.random, randomStarts = 10, opts = null) {
  const starts = seeds.slice()
  if (opts?.prior) starts.push(opts.prior.p.slice())
  const lipGuess = target[1] < 1300 ? [0.6, 0.11] : [1.4, 0.06]
  starts.push([0, 0, 0, 0, ...lipGuess])
  for (let i = 0; i < randomStarts; i++) starts.push(BOUNDS.map(([a, b]) => a + (b - a) * (0.25 + 0.5 * (rng() * 0.5 + 0.5))))
  let best = null
  for (const s of starts) {
    const r = nelderMead((p) => loss(p, target, n, opts), s, 0.25, 300)
    if (!best || r.f < best.f) best = r
  }
  const r = nelderMead((p) => loss(p, target, n, opts), best.x, 0.05, 400)
  const out = r.f < best.f ? r : best
  if (opts?.lipMax) out.x[4] = Math.min(out.x[4], opts.lipMax)
  return out
}

