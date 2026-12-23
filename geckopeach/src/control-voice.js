// A voice from control tracks: the live, sample by sample form of the training copy of the engine
// (research/natural-20261222/diff/scripts/synth.py, space a). A learned controller writes the tracks; this class makes
// the sound with the engine's own Tract. No page uses it yet. Record: docs/geckopeach-tract-20261223.md.
//
// c = {
//   n                   number of tract sections AT fs (whole; the training must use the same tube)
//   hop                 seconds between the values of a track (0.01)
//   tracks: { q0..q3, lipAp, lipLen, tipPlace, tipDeg, bodyPlace, bodyDeg   the articulators (articulators.js)
//             velum, lat                 port areas, cm^2
//             asp, hf, fr, fout          ln gains: breath in two bands, hiss in the tract, hiss outside the lips
//             place                      place of the hiss, 0..1 from the glottis to the lips
//             fc, pk, db }               colour of the hiss: corner Hz, peak Hz, peak dB
//   pulses: { t, Rd, logA }              closure instants (s), LF shape and ln level of each period
//   returnPhase, bar, floor              LF return phase; ln gain of the voice bar and of the noise floor
//   eq: [6]                              ln gain on cosines over the mel scale up to 8 kHz (the microphone; fixed)
// }
import { Tract, Bandpass, Highpass2, Lowpass2, Peaking, lfShape, lfValue, makeRng, SOURCE_KNOBS } from './tract-core.js'
import { CONS_KNOBS as K } from './phonemes.js'
import { shapeDiameters, diametersToAreas } from './articulators.js'

const ARTS = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg']
const BLOCK = 32
const mel = (f) => 2595 * Math.log10(1 + f / 700)

// The equaliser as a short minimum-phase filter (cepstral method).
export function eqFilter(eq, fs, taps = 64, N = 1024) {
  const M = mel(8000)
  const lg = new Float64Array(N)
  for (let i = 0; i <= N / 2; i++) {
    const x = Math.min(1, mel((i * fs) / N) / M)
    let g = 0
    for (let k = 0; k < eq.length; k++) g += eq[k] * Math.cos(Math.PI * (k + 1) * x)
    lg[i] = Math.max(-2.5, Math.min(2.5, g))
    if (i) lg[N - i] = lg[i]
  }
  const cep = new Float64Array(taps)
  for (let q = 0; q < taps; q++) {
    let s = 0
    for (let i = 0; i < N; i++) s += lg[i] * Math.cos((2 * Math.PI * i * q) / N)
    cep[q] = (s / N) * (q ? 2 : 1)
  }
  const h = new Float64Array(taps)
  h[0] = Math.exp(cep[0])
  for (let n = 1; n < taps; n++) {
    let s = 0
    for (let k = 1; k <= n; k++) s += k * cep[k] * h[n - k]
    h[n] = s / n
  }
  return h
}

export class ControlVoice {
  constructor(fs, c, seed = 7) {
    this.fs = fs
    this.c = c
    this.rng = makeRng(seed)
    this.tract = new Tract(c.n, fs, { noiseExact: 1 })
    this.diam = new Float64Array(c.n)
    this.areas = new Float64Array(c.n)
    this.art = {}
    this.pos = 0
    this.k = 0 // period
    this.kk = -1 // period of the present pulse
    this.asp = new Bandpass()
    this.asp.set(2500, 3000, fs)
    this.hf = new Highpass2()
    this.hf.set(SOURCE_KNOBS.hfHz, fs)
    this.peak = new Peaking()
    this.top1 = new Lowpass2()
    this.top2 = new Lowpass2()
    this.top1.set(K.noiseTop, fs)
    this.top2.set(K.noiseTop, fs)
    this.lp = 0
    this.hp = 0
    this.prev = 0
    this.hpK = 1 - Math.exp((-2 * Math.PI * 500) / fs)
    this.wallK = 1 - Math.exp((-2 * Math.PI * K.wallHz) / fs)
    this.wall = new Float64Array(K.wallPoles)
    this.barGain = K.wallGain * Math.exp(c.bar || 0)
    this.floorGain = K.floor * Math.exp(c.floor || 0)
    this.fl = 0
    this.h = eqFilter(c.eq || [], fs)
    this.z = new Float64Array(this.h.length)
    this.zi = 0
    this.g = {}
    this.end = Math.min(...Object.values(c.tracks).map((x) => x.length - 1)) * c.hop
    this.block()
  }
  get done() {
    return this.pos / this.fs >= this.end
  }
  at(name, t) {
    const x = this.c.tracks[name]
    const u = Math.max(0, t / this.c.hop)
    const i = Math.min(x.length - 2, Math.floor(u))
    const f = Math.min(1, u - i)
    return x[i] * (1 - f) + x[i + 1] * f
  }
  // Control values for the next block. The tract gets there in a straight line, so it takes the values of the END of the
  // block: taken at the start, or once for each long frame, the mouth comes late against the source.
  block() {
    const n = this.c.n
    const t1 = (this.pos + BLOCK) / this.fs
    const t = (this.pos + BLOCK / 2) / this.fs
    for (const k of ARTS) this.art[k] = this.at(k, t1)
    shapeDiameters(this.art, n, this.diam)
    diametersToAreas(this.diam, this.areas)
    for (let i = 0; i < n; i++) this.areas[i] += 2.5e-5
    const v = this.at('velum', t1)
    this.tract.setAreas(this.areas, v < 1e-4 ? 0 : v, this.at('lat', t1))
    const g = this.g
    for (const k of ['asp', 'hf', 'fr', 'fout']) g[k] = Math.exp(this.at(k, t))
    g.place = Math.max(1, Math.min(n - 1, this.at('place', t) * n - 0.5))
    const fc = this.at('fc', t)
    g.lpK = 1 - Math.exp((-2 * Math.PI * Math.min(fc, this.fs * 0.45)) / this.fs)
    g.norm = (1e4 / fc) ** 0.85
    this.peak.set(this.at('pk', t), this.at('db', t), K.pkQ, this.fs)
  }
  // LF pulse at the present sample: this.flow, this.lv (voicing level for the noise gates).
  pulse() {
    const { t: T, Rd, logA } = this.c.pulses
    const t = this.pos / this.fs
    const N = T.length
    while (this.k < N - 2 && T[this.k + 1] <= t) this.k++
    const k = this.k
    const f = (t - T[k]) / (T[k + 1] - T[k])
    const psi = k + f
    const kk = Math.max(0, Math.min(N - 1, Math.floor(psi + 0.65)))
    if (kk !== this.kk) {
      this.kk = kk
      this.sh = lfShape(Rd[kk], this.c.returnPhase, 0, 0.02)
      this.Tp = Math.PI / this.sh.omega
      this.amp = Math.exp(Math.max(-12, Math.min(3, logA[kk])))
    }
    const { sh, Tp } = this
    const u = Math.max(0, Math.min(1, psi - kk + sh.Te))
    this.flow = u < Tp ? Math.sin((0.5 * Math.PI * u) / Tp) ** 2 : u < sh.Te ? Math.cos((0.5 * Math.PI * (u - Tp)) / (sh.Te - Tp)) ** 2 : 0
    const lev = (i) => Math.min(1, 5 * Math.exp(logA[i]))
    const ff = Math.max(0, Math.min(1, f))
    this.lv = lev(k) * (1 - ff) + lev(k + 1) * ff
    return lfValue(sh, u) * this.amp
  }
  render(out, offset = 0, count = out.length) {
    const tr = this.tract
    const g = this.g
    const hl = this.h.length
    for (let s = 0; s < count; s++) {
      const b = this.pos % BLOCK
      if (b === 0 && this.pos) this.block()
      tr.interpolate((b + 1) / BLOCK)
      const v = this.pulse()
      const { lv, flow } = this
      const gate = 1 - lv + lv * (0.3 + 0.7 * flow)
      const src = v + this.asp.run(this.rng() * gate) * g.asp + this.hf.run(this.rng() * gate) * g.hf
      this.lp += (this.rng() * (1 - 0.25 * lv * (1 - flow)) - this.lp) * g.lpK
      this.hp += (this.lp - this.hp) * this.hpK
      const w = this.lp - this.hp
      const d = this.top2.run(this.top1.run(this.peak.run((w - this.prev) * g.norm)))
      this.prev = w
      let y = tr.step(src, d * g.fr, g.place)
      y += tr.step(src, 0, 0)
      let q = v
      for (let j = 0; j < this.wall.length; j++) q = this.wall[j] += (q - this.wall[j]) * this.wallK
      y = 0.6 * (y * 0.5 + d * g.fout + q * this.barGain)
      // Equaliser
      const z = this.z
      let i = (this.zi = this.zi ? this.zi - 1 : hl - 1)
      z[i] = y
      let e = 0
      for (let j = 0; j < hl; j++) {
        e += this.h[j] * z[i]
        if (++i === hl) i = 0
      }
      this.fl += (this.rng() - this.fl) * 0.15
      out[offset + s] = e + this.fl * this.floorGain
      this.pos++
    }
  }
}
