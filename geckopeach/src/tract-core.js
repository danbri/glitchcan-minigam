// Geckopeach DSP core: glottal source and vocal tract, sample by sample.
// Plain ES module with no Web API use, so the AudioWorklet, the main thread
// and Node (tools/*.mjs) run the same code. Design and sources:
// docs/geckopeach-20261215.md; the geckopeach skill.

export const SOUND_SPEED = 35000 // cm/s, warm humid air
export const STEPS_PER_SAMPLE = 2 // tract steps per audio sample

// Section length in cm for an audio rate: a wave moves one section per step.
export const sectionLength = (fs) => SOUND_SPEED / (fs * STEPS_PER_SAMPLE)
// Lip reflection from the lip opening area (cm^2). A small opening radiates
// little and reflects almost all; a wide one radiates more. With a constant
// -0.85, rounded vowels had F1 bandwidths of 400 Hz or more; with this, F1 and
// F2 bandwidths fall at 40 to 100 Hz, as measured in speech. transfer.js and
// the WGSL kernel use the same function.
export const LIP = { small: -0.97, large: -0.85, area: 6 }
export const lipReflectionFor = (a) => LIP.small - (LIP.small - LIP.large) * Math.min(1, Math.max(0, a) / LIP.area)
export const GLOTTAL_REFLECTION = 0.9
export const sectionsFor = (tractCm, fs) => Math.max(16, Math.round(tractCm / sectionLength(fs)))

// xorshift32: deterministic noise, so renders and tests repeat.
export function makeRng(seed = 1) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return (s / 4294967296) * 2 - 1
  }
}

// Two-pole resonator (constant peak gain), used to colour noise.
export class Bandpass {
  constructor() {
    this.b0 = 0
    this.a1 = 0
    this.a2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(freq, bw, fs) {
    const r = Math.exp((-Math.PI * bw) / fs)
    const th = (2 * Math.PI * Math.min(freq, fs * 0.45)) / fs
    this.a1 = 2 * r * Math.cos(th)
    this.a2 = -r * r
    this.b0 = (1 - r * r) * 0.5
  }
  run(x) {
    const y = this.b0 * x + this.a1 * this.y1 + this.a2 * this.y2
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Liljencrants-Fant glottal flow derivative, parameterised by Rd (Fant 1995).
// The closed form for alpha and E0 follows the Pink Trombone implementation
// (Neil Thapen, MIT licence), which uses the same LF equations.
export function lfShape(Rd) {
  Rd = Math.min(2.7, Math.max(0.5, Rd))
  const Ra = -0.01 + 0.048 * Rd
  const Rk = 0.224 + 0.118 * Rd
  const Rg = ((Rk / 4) * (0.5 + 1.2 * Rk)) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk))
  const Ta = Ra
  const Tp = 1 / (2 * Rg)
  const Te = Tp + Tp * Rk
  const epsilon = 1 / Ta
  const shift = Math.exp(-epsilon * (1 - Te))
  const Delta = 1 - shift
  let rhs = (1 / epsilon) * (shift - 1) + (1 - Te) * shift
  rhs /= Delta
  const lower = -(Te - Tp) / 2 + rhs
  const omega = Math.PI / Tp
  const s = Math.sin(omega * Te)
  const y = (-Math.PI * s * -lower) / (Tp * 2)
  const alpha = Math.log(y) / (Tp / 2 - Te)
  const E0 = -1 / (s * Math.exp(alpha * Te))
  return { Te, epsilon, shift, Delta, alpha, E0, omega }
}

export function lfValue(sh, t) {
  if (t > sh.Te) return (-Math.exp(-sh.epsilon * (t - sh.Te)) + sh.shift) / sh.Delta
  return sh.E0 * Math.exp(sh.alpha * t) * Math.sin(sh.omega * t)
}

// Glottis: one LF pulse per period. Period-level jitter and shimmer, a slow
// f0 wander, and aspiration noise gated by the open phase.
export class Glottis {
  constructor(fs, rng) {
    this.fs = fs
    this.rng = rng
    this.t = 0 // position in the period, 0..1
    this.f0 = 120
    this.periodF0 = 120
    this.periodAmp = 1
    this.shape = lfShape(1.2)
    this.wander = 0
    this.wanderV = 0
    this.aspBp = new Bandpass()
    this.aspBp.set(2500, 3000, fs)
    // Targets, written by the voice every control block.
    this.target = { f0: 120, Rd: 1.2, voicing: 0, aspiration: 0, jitter: 0.006, shimmer: 0.04, vibratoHz: 0, vibratoDepth: 0 }
    this.vibPhase = 0
  }
  newPeriod() {
    const g = this.target
    const j = 1 + g.jitter * this.rng()
    this.periodF0 = Math.max(30, this.f0 * j * (1 + this.wander))
    this.periodAmp = 1 + g.shimmer * this.rng()
    this.shape = lfShape(g.Rd)
  }
  // Returns the source sample; this.openness is the open-phase gate (0..1).
  step() {
    const g = this.target
    // Slow wander: a damped random walk, about 1% of f0.
    this.wanderV += 0.00002 * this.rng() - 0.0005 * this.wanderV
    this.wander += this.wanderV / this.fs
    this.wander *= 0.99995
    this.vibPhase += (2 * Math.PI * g.vibratoHz) / this.fs
    const vib = g.vibratoDepth ? Math.pow(2, (g.vibratoDepth * Math.sin(this.vibPhase)) / 12) : 1
    this.f0 = g.f0 * vib
    this.t += this.periodF0 / this.fs
    if (this.t >= 1) {
      this.t -= 1
      this.newPeriod()
    }
    const v = lfValue(this.shape, this.t) * this.periodAmp * g.voicing
    this.openness = this.t < this.shape.Te ? 1 : 0.25
    const n = this.aspBp.run(this.rng())
    const asp = n * g.aspiration * (0.3 + 0.7 * this.openness * Math.min(1, g.voicing + 0.4)) * 0.6
    return v + asp
  }
}

// Kelly-Lochbaum waveguide with a three-port junction to a nasal tract at
// the velum. Each tract step moves a wave one section.
//
// Waves are power-normalised (pressure times sqrt(area)), so each junction
// is a rotation, with k = (A1-A2)/(A1+A2) and t = sqrt(1-k^2):
//   R' = t R - k L;   L' = k R + t L
// and the velum junction is a Householder reflection. Both preserve energy
// for ANY change of area in time. The plain pressure-wave junction does not:
// near a closure the area ratio changes by large factors within a block and
// the waves grew without bound (found 2026-12-15, words with /k/ and /m/).
// For fixed areas the two forms are the same filter, so transfer.js (written
// in pressure waves) gives the same formants.
export class Tract {
  constructor(n, fs, opts = {}) {
    this.n = n
    this.fs = fs
    this.R = new Float64Array(n)
    this.L = new Float64Array(n)
    this.outR = new Float64Array(n + 1)
    this.outL = new Float64Array(n + 1)
    this.A = new Float64Array(n).fill(2)
    this.sA = new Float64Array(n).fill(Math.SQRT2)
    // k[i], t[i] join sections i-1 and i; interpolated over each block.
    this.k = new Float64Array(n + 1)
    this.t = new Float64Array(n + 1).fill(1)
    this.kOld = new Float64Array(n + 1)
    this.tOld = new Float64Array(n + 1).fill(1)
    this.kNew = new Float64Array(n + 1)
    this.tNew = new Float64Array(n + 1).fill(1)
    this.glottalReflection = opts.glottalReflection ?? GLOTTAL_REFLECTION
    this.lipReflection = lipReflectionFor(2)
    this.noseReflection = -0.9
    this.loss = opts.loss ?? 0.9995 // per step, frequency independent
    // Velum at 40% of the tract from the glottis; nose length scaled with the tract.
    this.velumAt = Math.round(n * 0.4)
    this.nn = Math.max(8, Math.round(n * 0.64))
    this.NR = new Float64Array(this.nn)
    this.NL = new Float64Array(this.nn)
    this.noutR = new Float64Array(this.nn + 1)
    this.noutL = new Float64Array(this.nn + 1)
    this.NA = new Float64Array(this.nn)
    this.nk = new Float64Array(this.nn + 1)
    this.nt = new Float64Array(this.nn + 1).fill(1)
    for (let i = 0; i < this.nn; i++) {
      const x = i / this.nn
      const d = x < 0.5 ? 0.4 + 1.6 * 2 * x : 0.5 + 1.5 * 2 * (1 - x)
      this.NA[i] = Math.min(1.9, d) ** 2
    }
    this.setNoseJunctions()
    this.velumArea = 0
    this.lipOut = 0
    this.noseOut = 0
  }
  setNoseJunctions() {
    for (let i = 1; i < this.nn; i++) {
      const a = this.NA[i - 1]
      const b = this.NA[i]
      const k = a + b < 1e-12 ? 0 : (a - b) / (a + b)
      this.nk[i] = k
      this.nt[i] = Math.sqrt(Math.max(0, 1 - k * k))
    }
  }
  // Set a new area function (cm^2 per section) and velum port area (cm^2).
  setAreas(A, velumArea) {
    this.kOld.set(this.k)
    this.tOld.set(this.t)
    for (let i = 0; i < this.n; i++) {
      this.A[i] = Math.max(0, A[i])
      this.sA[i] = Math.sqrt(this.A[i])
    }
    for (let i = 1; i < this.n; i++) {
      const a = this.A[i - 1]
      const b = this.A[i]
      const k = a + b < 1e-12 ? 0 : (a - b) / (a + b)
      this.kNew[i] = k
      this.tNew[i] = Math.sqrt(Math.max(0, 1 - k * k))
    }
    this.lipReflection = lipReflectionFor(this.A[this.n - 1])
    this.velumArea = Math.max(0, velumArea)
    this.NA[0] = this.velumArea
    const a = this.NA[0]
    const b = this.NA[1]
    this.nk[1] = (a - b) / (a + b)
    this.nt[1] = Math.sqrt(Math.max(0, 1 - this.nk[1] ** 2))
  }
  // Linear steps between two points on the unit circle stay inside it, so
  // the interpolated junction is passive too.
  interpolate(f) {
    for (let i = 1; i < this.n; i++) {
      this.k[i] = this.kOld[i] + (this.kNew[i] - this.kOld[i]) * f
      this.t[i] = this.tOld[i] + (this.tNew[i] - this.tOld[i]) * f
    }
  }
  // One step. glottal: source injected at the glottis.
  // noise: dipole pressure source at the start of section noiseAt.
  step(glottal, noise, noiseAt) {
    const n = this.n
    const R = this.R
    const L = this.L
    const oR = this.outR
    const oL = this.outL
    const k = this.k
    const t = this.t
    oR[0] = L[0] * this.glottalReflection + glottal * this.sA[0]
    oL[n] = R[n - 1] * this.lipReflection
    for (let i = 1; i < n; i++) {
      const a = R[i - 1]
      const b = L[i]
      oR[i] = t[i] * a - k[i] * b
      oL[i] = k[i] * a + t[i] * b
    }
    // Velum: three-port junction between oral v-1 | oral v and nose 0.
    const v = this.velumAt
    const an = this.NA[0]
    if (an > 1e-9) {
      const s1 = this.sA[v - 1]
      const s2 = this.sA[v]
      const sn = Math.sqrt(an)
      const sum = this.A[v - 1] + this.A[v] + an
      const pj = (2 * (s1 * R[v - 1] + s2 * L[v] + sn * this.NL[0])) / sum
      oR[v] = s2 * pj - L[v]
      oL[v] = s1 * pj - R[v - 1]
      this.noutR[0] = sn * pj - this.NL[0]
    } else {
      this.noutR[0] = -this.NL[0]
    }
    if (noise) {
      const s = this.sA[noiseAt] * 0.5 * noise
      oR[noiseAt] += s
      oL[noiseAt] -= s
    }
    const g = this.loss
    for (let i = 0; i < n; i++) {
      R[i] = oR[i] * g
      L[i] = oL[i + 1] * g
    }
    // Radiated volume velocity, U = A (p+ - p-) / rho c with p- = r p+ at the
    // opening, here sqrt(A) times the normalised wave; zero when the lips close.
    this.lipOut = R[n - 1] * (1 - this.lipReflection) * this.sA[n - 1] * 0.33
    // Nose.
    const nn = this.nn
    const NR = this.NR
    const NL = this.NL
    const nR = this.noutR
    const nL = this.noutL
    const nk = this.nk
    const nt = this.nt
    nL[nn] = NR[nn - 1] * this.noseReflection
    for (let i = 1; i < nn; i++) {
      const a = NR[i - 1]
      const b = NL[i]
      nR[i] = nt[i] * a - nk[i] * b
      nL[i] = nk[i] * a + nt[i] * b
    }
    for (let i = 0; i < nn; i++) {
      NR[i] = nR[i] * g
      NL[i] = nL[i + 1] * g
    }
    this.noseOut = NR[nn - 1] * (1 - this.noseReflection) * Math.sqrt(this.NA[nn - 1]) * 0.33
    return this.lipOut + this.noseOut
  }
  // Inject a pressure impulse (normalised) into the right-going wave at i.
  push(i, p) {
    this.R[i] += p * this.sA[i]
  }
}

// The voice: glottis + tract + frication + bursts + radiation, one audio
// sample at a time. Control values come from setControl() once per block.
export class VoiceCore {
  constructor(fs, n, seed = 7) {
    this.fs = fs
    this.n = n
    this.rng = makeRng(seed)
    this.glottis = new Glottis(fs, this.rng)
    this.tract = new Tract(n, fs)
    this.fricBp = new Bandpass()
    this.fricBp2 = new Bandpass()
    this.burstBp = new Bandpass()
    this.fric = { gain: 0, at: n - 2, freq: 5000, bw: 3000 }
    this.burst = 0 // envelope
    this.burstAt = n - 2
    this.oralPressure = 0 // 0..1 of lung pressure, behind a closure
    this.lung = 1
    this.minArea = 4
    this.prevOut = 0
    this.dc = 0
    this.gain = 0.6
    this.blockLen = 32
    this.blockPos = 0
  }
  // c: { areas, velum, f0, Rd, voicing, aspiration, fricGain, fricFreq, fricBw, lung }
  setControl(c) {
    const g = this.glottis.target
    g.f0 = c.f0
    g.Rd = c.Rd
    g.aspiration = c.aspiration
    g.vibratoHz = c.vibratoHz || 0
    g.vibratoDepth = c.vibratoDepth || 0
    this.lung = c.lung ?? 1
    // Narrowest supraglottal section, past the larynx tube.
    let m = 1e9
    let at = this.n - 1
    const start = Math.round(this.n * 0.12)
    for (let i = start; i < this.n; i++) {
      if (c.areas[i] < m) {
        m = c.areas[i]
        at = i
      }
    }
    // Aerodynamic voicing constraint: behind a closure the oral pressure
    // rises towards lung pressure and voicing dies (Ohala 1983).
    const dt = this.blockLen / this.fs
    // With the velum open, air leaves through the nose: no pressure builds.
    const closed = m < 0.002 && c.velum < 0.05
    if (closed) this.oralPressure += (this.lung - this.oralPressure) * (1 - Math.exp(-dt / 0.035))
    else {
      // Release: a burst, scaled by the pressure that was held.
      if (this.wasClosed && this.oralPressure > 0.05) {
        this.burst = Math.min(1.5, this.oralPressure * 1.4) * (c.burstGain ?? 1)
        this.burstAt = Math.min(this.n - 1, at + 1)
        this.burstBp.set(c.fricFreq || 3000, (c.fricBw || 3000) * 1.4, this.fs)
      }
      this.oralPressure *= Math.exp(-dt / 0.01)
    }
    this.minArea = m
    this.wasClosed = closed
    const drive = Math.max(0, 1 - this.oralPressure)
    g.voicing = c.voicing * Math.sqrt(drive) * this.lung
    // Turbulence: flow through a narrow constriction makes noise. The phoneme
    // supplies the gain and the spectral colour; the area gates it.
    const narrow = m < 0.35 ? Math.min(1, (0.35 - m) / 0.25) * Math.min(1, m / 0.004) : 0
    this.fric.gain = c.fricGain * narrow * this.lung
    this.fric.at = Math.min(this.n - 1, at + 1)
    if (c.fricFreq !== this.fric.freq || c.fricBw !== this.fric.bw) {
      this.fric.freq = c.fricFreq
      this.fric.bw = c.fricBw
      this.fricBp.set(c.fricFreq, c.fricBw, this.fs)
      this.fricBp2.set(c.fricFreq * 1.6, c.fricBw * 1.6, this.fs)
    }
    this.tract.setAreas(c.areas, c.velum)
  }
  // Render frames into out (Float32Array); onBlock(i) is called at each block start.
  render(out, offset, count, onBlock) {
    const tr = this.tract
    const bl = this.blockLen
    for (let s = 0; s < count; s++) {
      if (this.blockPos === 0 && onBlock) onBlock()
      tr.interpolate((this.blockPos + 1) / bl)
      this.blockPos = (this.blockPos + 1) % bl
      const src = this.glottis.step()
      let noise = 0
      if (this.fric.gain > 1e-4) {
        const w = this.rng()
        noise = (this.fricBp.run(w) + 0.6 * this.fricBp2.run(w)) * this.fric.gain * (0.6 + 0.4 * this.glottis.openness) * 0.15
      }
      let bn = 0
      if (this.burst > 1e-3) {
        bn = this.burstBp.run(this.rng()) * this.burst * 0.2
        this.burst *= Math.exp(-1 / (0.006 * this.fs))
      }
      let y = 0
      // Two tract steps per sample. Noise goes in once, at the first.
      y += tr.step(src, noise, this.fric.at)
      if (bn) tr.push(this.burstAt, bn)
      y += tr.step(src, 0, 0)
      y *= 0.5
      // Radiation at the lips is close to a differentiator. The LF source is
      // already the derivative of glottal flow, so the volume velocity out of
      // the lips is already the radiated pressure: no second derivative (one
      // was here until 2026-12-15 and tilted the spectrum 6 dB/octave too far).
      this.dc += (y - this.dc) * 0.002
      out[offset + s] = (y - this.dc) * this.gain
    }
  }
}
