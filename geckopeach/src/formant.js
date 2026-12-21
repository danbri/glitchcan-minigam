// Geckopeach formant backend: a Klatt-style cascade/parallel formant
// synthesiser (Klatt 1980, JASA 67:971; Klatt & Klatt 1990, JASA 87:820)
// driven by the SAME control stream as the tube (engine.js -> setControl), so
// the planner, the articulators and the air model stay the same and only the
// acoustics change. Why it exists and what it measured: the geckopeach skill,
// "Backends".
//
// - Source: the LF glottis of tract-core.js (with its breathy and abducted
//   aspiration noise), into the cascade, as in Klatt's model.
// - Cascade: F1-F3 per control frame from the tube's area function, with the
//   closed-form transfer of the same discrete tract (transfer.js formantsCPU),
//   so the vowel targets are the trained Hillenbrand shapes and the
//   transitions follow the articulators. F4-F6 are fixed (Klatt 1980 defaults,
//   scaled by tract length), bandwidths from Klatt's tables. A nasal
//   pole-zero pair opens with the velum; a nasal murmur replaces the cascade
//   when the mouth is closed and the velum open.
// - Parallel branch: frication and release bursts, noise through per-place
//   resonators (amplitudes after Klatt 1980 Table III), level from the same
//   quasi-steady air model as tract-core.js VoiceCore (oral pressure,
//   v^3 sqrt(A)).
// - HybridCore: the tube for everything voiced and for glottal noise, this
//   parallel branch for frication and bursts.
// FormantCore and HybridCore have VoiceCore's interface (blockLen, glottis,
// setControl, render), so engine.js swaps them in.

import { Glottis, VoiceCore, makeRng, AIR } from './tract-core.js'
import { formantsCPU, DEFAULTS } from './transfer.js'
import { CONS_KNOBS as K } from './phonemes.js'
import { LARYNX } from './articulators.js'

export const BACKENDS = ['tube', 'formant', 'hybrid']

// Tunable constants of the formant backend, read at use time (as CONS_KNOBS).
export const FORMANT_KNOBS = {
  gain: 0.216, // cascade output scale (matches the tube's vowel RMS, man)
  fric: 0.06, // parallel-branch frication scale
  burst: 0.05, // parallel-branch burst scale
  hybridFric: 1, // extra scale of the parallel branch inside the hybrid
  murmur: 0.5, // nasal murmur level
  openArea: 0.4, // cm^2: oral opening at which the cascade is at full level
  voiceBar: 0.05, // low-passed source during a closure (times wallGain / 0.1)
  b1: 70, b2: 90, b3: 150, b4: 250, b5: 300, b6: 600, // cascade bandwidths (Hz), man
  frameMs: 5, // F1-F3 are recomputed from the areas this often
}

const PI2 = 2 * Math.PI

// Klatt resonator: y = A x + B y1 + C y2, unity gain at 0 Hz.
class Res {
  constructor() {
    this.A = 1
    this.B = 0
    this.C = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(f, bw, fs) {
    const C = -Math.exp((-PI2 * bw) / fs)
    const B = 2 * Math.exp((-Math.PI * bw) / fs) * Math.cos((PI2 * Math.min(f, fs * 0.45)) / fs)
    this.A = 1 - B - C
    this.B = B
    this.C = C
  }
  run(x) {
    const y = this.A * x + this.B * this.y1 + this.C * this.y2
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Klatt antiresonator (the inverse of Res): a zero pair.
class AntiRes {
  constructor() {
    this.A = 1
    this.B = 0
    this.C = 0
    this.x1 = 0
    this.x2 = 0
  }
  set(f, bw, fs) {
    const C = -Math.exp((-PI2 * bw) / fs)
    const B = 2 * Math.exp((-Math.PI * bw) / fs) * Math.cos((PI2 * f) / fs)
    const A = 1 - B - C
    this.A = 1 / A
    this.B = -B / A
    this.C = -C / A
  }
  run(x) {
    const y = this.A * x + this.B * this.x1 + this.C * this.x2
    this.x2 = this.x1
    this.x1 = x
    return y
  }
}

// Band-pass with unity peak gain and zeros at 0 Hz and Nyquist, for noise.
class Bp {
  constructor() {
    this.b0 = 0
    this.a1 = 0
    this.a2 = 0
    this.x1 = 0
    this.x2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(f, bw, fs) {
    const r = Math.exp((-Math.PI * bw) / fs)
    this.a1 = 2 * r * Math.cos((PI2 * Math.min(f, fs * 0.45)) / fs)
    this.a2 = -r * r
    this.b0 = (1 - r * r) / 2
  }
  run(x) {
    const y = this.b0 * (x - this.x2) + this.a1 * this.y1 + this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Parallel-branch spectra per place, for a 15.8 cm (man's) tract; frequencies
// scale with 15.8 / tract length. Each entry: [Hz, bandwidth, dB]; 'F2' tracks
// the cascade's F2 (velar bursts sit at the F2/F3 of the next vowel). bypass:
// flat noise (Klatt's AB) in dB. After Klatt 1980 Table III, relative levels.
export const PLACES = {
  labial: { bypass: 0, res: [[1200, 600, -10]] },
  labiodental: { bypass: 0, res: [] },
  dental: { bypass: 0, res: [[5500, 1500, -10]] },
  alveolar: { bypass: -30, res: [[4800, 900, 0], [7500, 2500, -4]] },
  postalveolar: { bypass: -30, res: [[2600, 400, 0], [4000, 800, -8], [6000, 1500, -10]] },
  velar: { bypass: -24, res: [['F2', 350, 0], [3500, 800, -12]] },
}
const PLACE_NAMES = Object.keys(PLACES)

// Place of the current noise source, from the score's source flags
// (phonemes.js spectrum(): fricFreq, teeth, lips, jaw).
function placeOf(c, s) {
  const f = (c.fricFreq || 5000) / s
  if (c.lips) return Math.abs(f - K.pHz) < Math.abs(f - K.fHz) ? 'labial' : 'labiodental'
  if (c.teeth) return c.jaw ? 'alveolar' : 'postalveolar'
  return Math.abs(f - K.fHz) < Math.abs(f - K.kHz) ? 'dental' : 'velar'
}

// The quasi-steady air model of tract-core.js VoiceCore.setControl, the same
// equations, so the formant backend gets the same frication, burst and
// voicing drive from the same control values.
class Air {
  constructor(n, fs, blockLen, geom = null) {
    this.n = n
    this.larynx = geom?.larynx || LARYNX
    this.fs = fs
    this.blockLen = blockLen
    this.P = 0
    this.wasClosed = false
    this.burst = 0
    this.burstPlace = 'alveolar'
  }
  update(c) {
    let m = 1e9
    // Narrowest supraglottal section, past the larynx tube (as VoiceCore).
    const start = Math.round(this.n * (this.larynx.len + this.larynx.ramp))
    for (let i = start; i < this.n; i++) if (c.areas[i] < m) m = c.areas[i]
    const dt = this.blockLen / this.fs
    const lung = c.lung ?? 1
    const abduct = Math.min(1, Math.max(0, c.abduct || 0))
    const Ag = AIR.glottisMin + K.glottisSpan * abduct
    const velum = Math.max(0, c.velum)
    const Ac = Math.max(0, m) + velum
    const pss = Math.min(lung * ((Ag * Ag) / (Ag * Ag + Ac * Ac)), lung * (1 - Math.max(c.expand || 0, c.gclose || 0))) // as VoiceCore
    const Po = this.P
    const tau = pss > Po ? K.fillTau / Math.sqrt(Ag) : Math.min(0.03, 0.0006 / (Ac + 0.004))
    this.P = pss + (Po - pss) * Math.exp(-dt / tau)
    // velumBurst 0: only the ORAL closure counts. With the velum in it (1, the old rule), a velum opening during an
    // oral closure (/d n/ in "closed now", /t n/) set off an oral release transient at the tongue tip with the
    // pressure held behind it: 4-8 kHz 20-35 dB over CMU ARCTIC bdl (skill: "Word-final stops").
    const closed = m < 0.002 && (K.velumBurst ? velum < 0.05 : true)
    this.burstNow = !closed && this.wasClosed && Po > 0.05 ? Math.min(1.5, Po * 1.4) * (c.burstGain ?? 1) : 0
    this.wasClosed = closed
    this.m = m
    this.abduct = abduct
    this.Ag = Ag
    this.lung = lung
    const P = this.P
    this.drive = Math.max(0, lung - P)
    const wideGate = m < AIR.wide ? 1 - m / AIR.wide : 0
    this.jet = m > 1e-4 ? P ** 1.5 * Math.sqrt(m / AIR.ref) * wideGate : 0
  }
}

// The parallel branch: noise through the resonators of the current place,
// for frication and release bursts.
class Parallel {
  constructor(fs, scale, rng) {
    this.fs = fs
    this.scale = scale
    this.rng = rng
    this.banks = {}
    for (const p of PLACE_NAMES) {
      const d = PLACES[p]
      this.banks[p] = { bypass: d.bypass > -60 ? 10 ** (d.bypass / 20) : 0, res: d.res.map((r) => ({ f: r[0], bw: r[1], g: 10 ** (r[2] / 20), bp: new Bp() })) }
    }
    this.place = 'alveolar'
    this.burstPlace = 'alveolar'
    this.fric = 0
    this.burst = 0
    this.hp = 0
    this.prev = 0
    this.f2 = 1500
    this.tune(1500)
    // Unit RMS per bank for white noise, so the table sets colour, not level.
    this.norm = {}
    for (const p of PLACE_NAMES) {
      const b = this.banks[p]
      const r = makeRng(99)
      let e = 0
      const N = 8192
      for (let i = 0; i < N; i++) {
        const y = this.bank(b, r())
        if (i > 1024) e += y * y
      }
      this.norm[p] = 1 / Math.sqrt(e / (N - 1025) + 1e-12)
      for (const x of b.res) x.bp = Object.assign(new Bp(), { b0: x.bp.b0, a1: x.bp.a1, a2: x.bp.a2 })
    }
  }
  tune(f2) {
    this.f2 = f2
    for (const p of PLACE_NAMES)
      for (const x of this.banks[p].res) x.bp.set(x.f === 'F2' ? f2 : x.f * this.scale, x.bw * this.scale, this.fs)
  }
  bank(b, w) {
    let y = b.bypass * w
    for (const x of b.res) y += x.g * x.bp.run(w)
    return y
  }
  // One sample: frication of the place in this.place, bursts of this.burstPlace.
  step() {
    if (this.fric < 1e-6 && this.burst < 1e-4) return 0
    const w = this.rng()
    let y = 0
    if (this.fric >= 1e-6) y += this.fric * this.norm[this.place] * this.bank(this.banks[this.place], w)
    if (this.burst >= 1e-4) {
      const bb = this.burstPlace === this.place && this.fric >= 1e-6 ? null : this.banks[this.burstPlace]
      const v = bb ? this.bank(bb, w) * this.norm[this.burstPlace] : this.bank(this.banks[this.place], w) * this.norm[this.place]
      y += this.burst * v
      this.burst *= this.burstDecay
    }
    return y
  }
}

// Formants (Hz) of an area function, with a fallback to the last good values
// when the peak picker finds fewer than three. A closed tract radiates
// nothing and its peaks are meaningless (F1 read 2.5 kHz during a /g/
// closure, and the jump at the release rang 24 dB over the vowels), so every
// section is held open to at least MIN_AREA: F1 then falls towards its closure
// locus, as in a real stop transition.
const MIN_AREA = 0.06
let openBuf = null
function tractFormants(areas, fs, last, o) {
  if (!openBuf || openBuf.length !== areas.length) openBuf = new Float64Array(areas.length)
  for (let i = 0; i < areas.length; i++) openBuf[i] = Math.max(MIN_AREA, areas[i])
  const f = formantsCPU(openBuf, fs, 3, o, { fMin: 80, fMax: 4800, df: 15 })
  for (let k = 0; k < 3; k++) if (!(f[k] < 4790)) f[k] = last[k]
  if (f[1] < f[0] + 150) f[1] = f[0] + 150
  if (f[2] < f[1] + 200) f[2] = f[1] + 200
  return f
}

export class FormantCore {
  // opts.parallelOnly: render only the parallel branch (used by HybridCore). opts.geom: tract geometry (articulators.js).
  constructor(fs, n, seed = 7, opts = {}) {
    this.fs = fs
    this.n = n
    this.rng = makeRng(seed)
    this.glottis = new Glottis(fs, this.rng)
    this.parallelOnly = !!opts.parallelOnly
    this.blockLen = 32
    this.blockPos = 0
    // Tract length from the section count (n sections of 35000 / (2 fs) cm).
    const tractCm = (n * 35000) / (fs * 2)
    // A voice with its own geometry keeps the tables' man scale (the tables are fitted to speech, not to the tube).
    const geom = opts.geom || null
    this.scale = 15.8 / (geom?.nominalCm ?? tractCm)
    this.tubeOpts = geom ? { ...DEFAULTS, geom } : undefined
    this.air = new Air(n, fs, this.blockLen, geom)
    this.par = new Parallel(fs, this.scale, makeRng(seed * 31 + 5))
    this.par.burstDecay = Math.exp(-1 / (0.005 * fs))
    this.cas = [new Res(), new Res(), new Res(), new Res(), new Res(), new Res()]
    this.nasPole = new Res()
    this.nasZero = new AntiRes()
    this.mur = [new Res(), new Res()]
    this.F = [500, 1500, 2500]
    this.Fs = [500, 1500, 2500]
    this.frameAt = 0
    this.open = 1
    this.velum = 0
    this.murmurMix = 0
    this.wall = 0
    this.wallS = new Float64Array(8)
    this.dc = 0
    this.setStatic()
  }
  setStatic() {
    const s = this.scale
    const fs = this.fs
    this.f456 = [3300 * s, 3850 * s, 4900 * s]
    this.mur[0].set(270 * s, 100, fs)
    this.mur[1].set(1100 * s, 300, fs)
  }
  setControl(c) {
    const g = this.glottis.target
    g.f0 = c.f0
    g.Rd = c.Rd
    g.vibratoHz = c.vibratoHz || 0
    g.vibratoDepth = c.vibratoDepth || 0
    const a = this.air
    a.update(c)
    const FK = FORMANT_KNOBS
    g.voicing = c.voicing * Math.sqrt(a.drive) * (1 - 0.8 * a.abduct)
    const vg = a.drive ** 1.5
    g.aspiration = c.aspiration * Math.sqrt(a.drive) + K.aspGain * a.abduct * vg * Math.sqrt(a.Ag / 0.3)
    // Parallel branch levels.
    const place = placeOf(c, this.scale)
    this.par.place = place
    this.par.fric = c.fricGain * a.jet * K.fricGain * FK.fric
    if (a.burstNow > 0) {
      this.par.burst = a.burstNow * K.burstGain * FK.burst
      this.par.burstPlace = place
    }
    // Formants: from the areas, every frameMs.
    const dt = this.blockLen / this.fs
    this.frameAt -= dt
    if (this.frameAt <= 0) {
      this.frameAt = FK.frameMs / 1000
      this.F = tractFormants(c.areas, this.fs, this.F, this.tubeOpts)
    }
    const k = 1 - Math.exp(-dt / 0.004)
    for (let i = 0; i < 3; i++) this.Fs[i] += (this.F[i] - this.Fs[i]) * k
    if (!this.parallelOnly) {
      const fs = this.fs
      const [F1, F2, F3] = this.Fs
      const F4 = Math.max(this.f456[0], F3 + 300)
      const F5 = Math.max(this.f456[1], F4 + 400)
      const F6 = Math.max(this.f456[2], F5 + 500)
      // Near a closure F1 bandwidth grows (wall losses, Klatt 1980 stop transitions).
      const b1 = FK.b1 + 80 * Math.max(0, 1 - a.m / 0.3)
      this.cas[0].set(F1, b1, fs)
      this.cas[1].set(F2, FK.b2, fs)
      this.cas[2].set(F3, FK.b3, fs)
      this.cas[3].set(F4, FK.b4, fs)
      this.cas[4].set(F5, FK.b5, fs)
      this.cas[5].set(F6, FK.b6, fs)
      // Nasal pole-zero pair: cancel when the velum is shut, the zero moves up as it opens.
      const v = Math.min(1, Math.max(0, c.velum) / 0.6)
      this.velum = v
      this.nasPole.set(270 * this.scale, 100, fs)
      this.nasZero.set((270 + 180 * v) * this.scale, 100, fs)
      // Oral opening: the cascade's share of the output.
      this.open = Math.min(1, Math.max(0, a.m) / FK.openArea) ** 0.5
      this.murmurMix = v * (1 - this.open)
    }
  }
  render(out, offset, count, onBlock) {
    const FK = FORMANT_KNOBS
    const wallK = 1 - Math.exp((-2 * Math.PI * K.wallHz) / this.fs)
    const wallN = K.wallPoles
    const bl = this.blockLen
    for (let s = 0; s < count; s++) {
      if (this.blockPos === 0 && onBlock) onBlock()
      this.blockPos = (this.blockPos + 1) % bl
      if (this.par.f2 !== this.Fs[1] && this.blockPos === 1) this.par.tune(Math.min(3200 * this.scale, Math.max(1200 * this.scale, this.Fs[1])))
      let y = this.par.step()
      if (this.parallelOnly) {
        out[offset + s] = y
        continue
      }
      const src = this.glottis.step()
      {
        let v = this.nasZero.run(this.nasPole.run(src))
        for (let i = 0; i < 6; i++) v = this.cas[i].run(v)
        const m = this.murmurMix
        const mur = m > 1e-4 ? (this.mur[0].run(src) + 0.15 * this.mur[1].run(src)) * m * FK.murmur * K.nasalGain * 2 : 0
        this.wall += (src - this.wall) * wallK
        for (let j = 1, w = this.wall; j < wallN; j++) w = this.wallS[j] += (w - this.wallS[j]) * wallK
        y += (v * this.open + mur) * FK.gain + (wallN > 1 ? this.wallS[wallN - 1] : this.wall) * K.wallGain * (1 - this.open) * FK.voiceBar * 10
      }
      this.dc += (y - this.dc) * 0.002
      out[offset + s] = y - this.dc
    }
  }
}

// The tube for voiced sound and glottal noise, the formant parallel branch for
// supraglottal frication and release bursts.
export class HybridCore {
  constructor(fs, n, seed = 7, opts = {}) {
    this.tube = new VoiceCore(fs, n, seed, opts)
    this.par = new FormantCore(fs, n, seed + 1, { ...opts, parallelOnly: true })
    this.glottis = this.tube.glottis
    this.blockLen = this.tube.blockLen
    this.tmp = new Float32Array(this.blockLen)
  }
  setControl(c) {
    this.tube.setControl({ ...c, fricGain: 0, burstGain: 0 })
    this.par.setControl(c)
  }
  render(out, offset, count, onBlock) {
    const bl = this.blockLen
    let done = 0
    const scale = FORMANT_KNOBS.hybridFric
    while (done < count) {
      const len = Math.min(count - done, bl - this.tube.blockPos)
      this.tube.render(out, offset + done, len, onBlock)
      this.par.render(this.tmp, 0, len)
      for (let i = 0; i < len; i++) out[offset + done + i] += this.tmp[i] * scale
      done += len
    }
  }
}
