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

import { STEPS_PER_SAMPLE, GLOTTAL_REFLECTION, lipReflectionFor } from './tract-core.js'

// lipReflection null: from the lip area, as tract-core.js does.
export const DEFAULTS = { glottalReflection: GLOTTAL_REFLECTION, lipReflection: null, loss: 0.9995 }

// |H(f)| for areas at frequency f (Hz).
export function responseAt(areas, f, fs, o = DEFAULTS) {
  const n = areas.length
  const th = (2 * Math.PI * f) / (fs * STEPS_PER_SAMPLE)
  const zr = Math.cos(th)
  const zi = Math.sin(th)
  const g = o.loss
  const rl = o.lipReflection ?? lipReflectionFor(areas[n - 1])
  // complex helpers inline: (a + bi)
  let Rr = 1
  let Ri = 0
  // g/z = g * conj(z)
  let Lr = g * zr * rl
  let Li = -g * zi * rl
  for (let i = n - 1; i >= 1; i--) {
    const a = areas[i - 1]
    const b = areas[i]
    const k = (a - b) / (a + b)
    // zR/g
    const zRr = (zr * Rr - zi * Ri) / g
    const zRi = (zr * Ri + zi * Rr) / g
    const pr = (zRr + k * Lr) / (1 + k)
    const pi = (zRi + k * Li) / (1 + k)
    const tr = k * pr + (1 - k) * Lr
    const ti = k * pi + (1 - k) * Li
    Lr = g * (zr * tr + zi * ti)
    Li = g * (zr * ti - zi * tr)
    Rr = pr
    Ri = pi
  }
  const Sr = (zr * Rr - zi * Ri) / g - o.glottalReflection * Lr
  const Si = (zr * Ri + zi * Rr) / g - o.glottalReflection * Li
  return ((1 - rl) * areas[n - 1]) / Math.hypot(Sr, Si)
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
