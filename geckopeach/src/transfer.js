// Frequency response of the Geckopeach tract (oral tube, velum closed), in
// closed form for the SAME discrete Kelly-Lochbaum model that tract-core.js
// runs in time. Training fits against this, so the trained shapes give the
// formants the synthesiser makes, not the formants of a different model.
//
// Pressure waves, one step delay per section, z = exp(j w T), T = 1/(2 fs).
// Backward from the lips, with R[n-1] = 1:
//   L[n-1] = g/z * rl
//   R[i-1] = (z R[i] / g + k L[i]) / (1 + k)
//   L[i-1] = g/z * (k R[i-1] + (1 - k) L[i])
// then the source S = z R[0] / g - rg L[0] and H = (1 - rl) A[n-1] / S
// (volume velocity at the lips, as tract-core.js radiates).
// The WGSL kernel in gpu-fit.js is a line-for-line copy of formantsCPU().

import { hfSections, hfShelf, sideLoss, wallJunctions, wallPortArea, wallFilter, glottalShelf, sectionLoss, STEPS_PER_SAMPLE, GLOTTAL_REFLECTION, lipReflectionFor, ACOUSTIC, lipFilter, sideJunction, sideSections } from './tract-core.js'

// lipReflection null: from the lip area, as tract-core.js does (the radiation
// filter when ACOUSTIC.radiation is 1). loss null: ACOUSTIC.loss.
export const DEFAULTS = { glottalReflection: GLOTTAL_REFLECTION, lipReflection: null, loss: null }

const lipC = new Float64Array(3)
const shC = new Float64Array(3)

// |H(f)| for areas at frequency f (Hz).
export function responseAt(areas, f, fs, o = DEFAULTS) {
  const n = areas.length
  const th = (2 * Math.PI * f) / (fs * STEPS_PER_SAMPLE)
  const zr = Math.cos(th)
  const zi = Math.sin(th)
  const g = o.loss ?? ACOUSTIC.loss
  // Per-section loss (ACOUSTIC.viscous): gi(i) for section i, as Tract runs it.
  const per = o.loss == null && ACOUSTIC.viscous > 0
  const gi0 = per ? (i) => sectionLoss(areas[i], fs) : () => g
  // Distributed high-frequency loss (ACOUSTIC.hfVisc): section i's loss is gi0(i) H_i(w), complex. gim(i) its imaginary part.
  const hfs = o.loss == null ? hfSections(n) : []
  let gi = gi0
  let gim = () => 0
  if (hfs.length) {
    const re = new Float64Array(n)
    const im = new Float64Array(n)
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    for (let i = 0; i < n; i++) re[i] = gi0(i)
    for (const i of hfs) {
      const [k, p, q] = hfShelf(areas[i], fs, shC)
      // k (1 - p/w) / (1 - q/w), 1/w = wr - j wi
      const nr = 1 - p * wr
      const ni = p * wi
      const dr = 1 - q * wr
      const di = q * wi
      const dd = dr * dr + di * di
      const hr = (k * (nr * dr + ni * di)) / dd
      const hi = (k * (ni * dr - nr * di)) / dd
      im[i] = re[i] * hi
      re[i] *= hr
    }
    gi = (i) => re[i]
    gim = (i) => im[i]
  }
  // Lip reflection rl (complex): constant, or the radiation filter at z.
  let rlr = o.lipReflection ?? lipReflectionFor(areas[n - 1])
  let rli = 0
  if (o.lipReflection == null && ACOUSTIC.radiation) {
    lipFilter(areas[n - 1], fs, lipC)
    // (b0 + b1/w) / (1 + a1/w), w = z^2, 1/w = cos 2th - j sin 2th
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    const nr = lipC[0] + lipC[1] * wr
    const ni = -lipC[1] * wi
    const dr = 1 + lipC[2] * wr
    const di = -lipC[2] * wi
    const dd = dr * dr + di * di
    rlr = (nr * dr + ni * di) / dd
    rli = (ni * dr - nr * di) / dd
  }
  // Side branch reflection seen from its junction: G = (g/z)^(2m), closed end.
  const sa0 = ACOUSTIC.sideArea
  const sp = sa0 > 0 ? sideJunction(n) : -1
  let Gr0 = 0
  let Gi0 = 0
  if (sa0 > 0) {
    const m2 = 2 * sideSections(n)
    const mag = (o.loss == null ? sideLoss(fs) : g) ** m2
    Gr0 = mag * Math.cos(m2 * th)
    Gi0 = -mag * Math.sin(m2 * th)
  }
  // Wall ports (ACOUSTIC.wall): reflection seen from the junction W = G(w) / w, w = z^2 (one sample delay).
  const wj = wallJunctions(n)
  const wset = wj.length ? new Set(wj) : null
  let Wr = 0
  let Wi = 0
  if (wset) {
    const [b0, b1, a1] = wallFilter(fs)
    const wr = Math.cos(2 * th)
    const wi = Math.sin(2 * th)
    // G = (b0 + b1/w) / (1 + a1/w), then times 1/w
    const nr = b0 + b1 * wr
    const ni = -b1 * wi
    const dr = 1 + a1 * wr
    const di = -a1 * wi
    const dd = dr * dr + di * di
    const gr = (nr * dr + ni * di) / dd
    const gi2 = (ni * dr - nr * di) / dd
    Wr = gr * wr + gi2 * wi
    Wi = gi2 * wr - gr * wi
  }
  let Rr = 1
  let Ri = 0
  // L[n-1] = g/z * rl
  // L[n-1] = g/z * rl (g complex: gi + j gim)
  let ar = gi(n - 1)
  let ai = gim(n - 1)
  let xr = zr * rlr + zi * rli
  let xi = zr * rli - zi * rlr
  let Lr = ar * xr - ai * xi
  let Li = ar * xi + ai * xr
  for (let i = n - 1; i >= 1; i--) {
    const a = areas[i - 1]
    const b = areas[i]
    // zR/g: the junction's output into section i
    ar = gi(i)
    ai = gim(i)
    const dg = ar * ar + ai * ai
    xr = zr * Rr - zi * Ri
    xi = zr * Ri + zi * Rr
    const zRr = (xr * ar + xi * ai) / dg
    const zRi = (xi * ar - xr * ai) / dg
    let pr, pi, tr, ti
    const isWall = wset && wset.has(i)
    if (i === sp || isWall) {
      // Three-port: pj = oR + L; side in = pj G / (1 + G);
      // a R[i-1] = pj (a + b + sa) / 2 - b L - sa sideIn; oL = pj - R[i-1].
      // The same for a wall port (port area wallPortArea, reflection W).
      const Gr = isWall ? Wr : Gr0
      const Gi = isWall ? Wi : Gi0
      const sa = isWall ? wallPortArea(a, b, fs) : sa0
      const jr = zRr + Lr
      const ji = zRi + Li
      const er = 1 + Gr
      const ei = Gi
      const ee = er * er + ei * ei
      const qr = (Gr * er + Gi * ei) / ee
      const qi = (Gi * er - Gr * ei) / ee
      const sr = jr * qr - ji * qi
      const si = jr * qi + ji * qr
      const h = (a + b + sa) / 2
      pr = (h * jr - b * Lr - sa * sr) / a
      pi = (h * ji - b * Li - sa * si) / a
      tr = jr - pr
      ti = ji - pi
    } else {
      const k = (a - b) / (a + b)
      pr = (zRr + k * Lr) / (1 + k)
      pi = (zRi + k * Li) / (1 + k)
      tr = k * pr + (1 - k) * Lr
      ti = k * pi + (1 - k) * Li
    }
    ar = gi(i - 1)
    ai = gim(i - 1)
    xr = zr * tr + zi * ti
    xi = zr * ti - zi * tr
    Lr = ar * xr - ai * xi
    Li = ar * xi + ai * xr
    Rr = pr
    Ri = pi
  }
  // Glottal-end high shelf (ACOUSTIC.hfLoss): rg H(w) L[0], H = k (1 - p/w) / (1 - q/w), w = z^2.
  let gr = o.glottalReflection
  let gmi = 0
  if (glottalShelf(fs, shC)) {
    const [k, p, q] = shC
    const wr = Math.cos(2 * th) // 1/w = cos 2th - j sin 2th (w = z^2, as the lip filter)
    const wi = Math.sin(2 * th)
    const nr = 1 - p * wr
    const ni = p * wi
    const dr = 1 - q * wr
    const di = q * wi
    const dd = dr * dr + di * di
    gr = (o.glottalReflection * k * (nr * dr + ni * di)) / dd
    gmi = (o.glottalReflection * k * (ni * dr - nr * di)) / dd
  }
  ar = gi(0)
  ai = gim(0)
  const d0 = ar * ar + ai * ai
  xr = zr * Rr - zi * Ri
  xi = zr * Ri + zi * Rr
  const z0r = (xr * ar + xi * ai) / d0
  const z0i = (xi * ar - xr * ai) / d0
  const Sr = z0r - (gr * Lr - gmi * Li)
  const Si = z0i - (gr * Li + gmi * Lr)
  return (Math.hypot(1 - rlr, rli) * areas[n - 1]) / Math.hypot(Sr, Si)
}

export const SWEEP = { fMin: 80, fMax: 5000, df: 10 }

// First count peaks of |H|, parabolic interpolation on the dB curve.
export function formantsCPU(areas, fs, count = 4, o = DEFAULTS, sweep = SWEEP) {
  const out = []
  let m2 = -Infinity
  let m1 = -Infinity
  for (let f = sweep.fMin; f <= sweep.fMax; f += sweep.df) {
    const m = 20 * Math.log10(responseAt(areas, f, fs, o) + 1e-12)
    if (m1 > m2 && m1 >= m && f - 2 * sweep.df >= sweep.fMin) {
      const den = m2 - 2 * m1 + m
      const off = den !== 0 ? (0.5 * (m2 - m)) / den : 0
      out.push(f - sweep.df + off * sweep.df)
      if (out.length >= count) break
    }
    m2 = m1
    m1 = m
  }
  while (out.length < count) out.push(sweep.fMax)
  return out
}
