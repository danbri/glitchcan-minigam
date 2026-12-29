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
//             fc, pk, db                 colour of the hiss: corner Hz, peak Hz, peak dB
//             q4, q5                     optional: two finer shape modes, cm
//             n0..n4 }                   optional: ln gains of five bands of glottal noise (0 to 8 kHz, mel); needs filters.bands
//   pulses: { t, Rd, logA }              closure instants (s), LF shape and ln level of each period
//   returnPhase, bar, floor              LF return phase; ln gain of the voice bar and of the noise floor
//   eq: [6]                              ln gain on cosines over the mel scale up to 8 kHz (the microphone; fixed)
//   Optional, for a voice with more constants (net-voice.js voiceParts makes them):
//   filters: { eq, breath, hiss, floor } minimum-phase filters (taps at fs) in place of eq, and for the three noises
//   filters.bands: [5][256]              symmetric filters of the five noise bands (noiseBands)
//   gates: [2][12]                       size of the noise bands n0..n2 and n3 n4 over one period, closure to closure (else they follow the flow)
//   valve: { burst: [2], clicks: [8][5] or null, at: [{ from, open, voiced, depth, stop }] }   releases of the stops (s): the mouth is closed (by depth, dB) before `open` and opens in 1.5 ms;
//                                        clicks: ln levels over the mel scale of the hiss of 3 ms at the release of each stop
//   shapes: [5][257]                     stored pulse shapes over one period, closure to closure, added to the LF pulse
//   corners: { early, sizes, period }    repair 2 of the vocal folds (folds.js); without it all is as before
//   physics: { breath, folds, effort, body, breaths, effortLine }    switches of physics.js, from net-timing.js; without it nothing below `physics` runs
//   pulses.W: 5 x N                      their weights at each closure instant (they already have the level of the pulse)
// }
import { Tract, Bandpass, Highpass2, Lowpass2, Peaking, lfShape, lfValue, makeRng, SOURCE_KNOBS } from './tract-core.js'
import { CONS_KNOBS as K } from './phonemes.js'
import { shapeDiameters, diametersToAreas } from './articulators.js'
import { lineAt } from './physics.js'
import { FoldRepair } from './folds.js'

const ARTS = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg']
const BLOCK = 32
// Physics (research/physics-20261224/README.md). Breath: level of the noise, mouth of an open breath, share of the reflection that the open folds lose.
const AIR = { gain: 0.0082, hz: 1500, bw: 2000, lose: 0.55, out: 0.5, velum: 0.35, mouth: { lipAp: 1.6, lipLen: 0.03, tipPlace: 0.85, bodyPlace: 0.65 } }
// Noise over 4 kHz over one period, closure to closure, dB: strongest when the folds close (measured in the man, research/natural-20261222/device).
const HISSDB = [4.4, 3, 1, -0.5, -2.5, -4, -4.4, -4, -3, -2, -0.5, 2]
const SOFT = { from: -0.2, range: 1.6 } // ln level of a pulse where a vowel begins to be soft
const TILT = { hz: 1000, slope: 0.9 } // dB over the corner for each dB of effort, on top of the level
const NECK = { gain: 0.004, open: 0.22, trachea: 0.7, sinus: [[650, 2, -8], [1900, 2, -6]] } // Hz, Q, dB with an open velum
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mel = (f) => 2595 * Math.log10(1 + f / 700)

// The equaliser as a short minimum-phase filter (cepstral method).
export function eqFilter(eq, fs, taps = 64, N = 1024) {
  return minPhase((x) => {
    let g = 0
    for (let k = 0; k < eq.length; k++) g += eq[k] * Math.cos(Math.PI * (k + 1) * x)
    return Math.max(-2.5, Math.min(2.5, g))
  }, fs, taps, N)
}
// Triangles on the mel scale, centres at 0.1, 0.3 .. 0.9 of 0 to 8 kHz.
export function noiseBands(fs, taps = 256, N = 2048) {
  return Array.from({ length: 5 }, (_, k) => linPhase((x) => Math.log(Math.max(1e-9, 1 - Math.abs(x * 5 - 0.5 - k))), fs, taps, N))
}
// Symmetric filter for the same kind of gain: no phase change, only a delay of taps / 2 samples (the training has zero phase).
export function linPhase(gain, fs, taps, N) {
  const M = mel(8000)
  const g = new Float64Array(N / 2 + 1)
  const cos = new Float64Array(N)
  for (let i = 0; i < N; i++) cos[i] = Math.cos((2 * Math.PI * i) / N)
  for (let i = 0; i <= N / 2; i++) g[i] = Math.exp(gain(Math.min(1, mel((i * fs) / N) / M))) * (i % (N / 2) ? 2 : 1)
  const h = new Float64Array(taps)
  const m = taps / 2
  for (let q = 0; q < taps; q++) {
    let s = 0
    for (let i = 0; i <= N / 2; i++) s += g[i] * cos[(i * Math.abs(q - m)) % N]
    h[q] = (s / N) * (0.5 + 0.5 * Math.cos(Math.PI * Math.max(0, (2 * Math.abs(q - m)) / m - 1)))
  }
  return h
}
// Minimum-phase filter for a ln gain over x = 0..1, the mel scale up to 8 kHz (constant above).
export function minPhase(gain, fs, taps, N) {
  const M = mel(8000)
  const lg = new Float64Array(N)
  for (let i = 0; i <= N / 2; i++) {
    lg[i] = gain(Math.min(1, mel((i * fs) / N) / M))
    if (i) lg[N - i] = lg[i]
  }
  const cos = new Float64Array(N)
  for (let i = 0; i < N; i++) cos[i] = Math.cos((2 * Math.PI * i) / N)
  const cep = new Float64Array(taps)
  for (let q = 0; q < taps; q++) {
    let s = 0
    for (let i = 0; i < N; i++) s += lg[i] * cos[(i * q) % N]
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

// A filter by its taps. The buffer is written twice, so the sum runs over one straight piece.
class Fir {
  constructor(h) {
    const n = (this.n = (h.length + 3) & ~3)
    this.h = new Float64Array(n)
    this.h.set(h)
    this.z = new Float64Array(2 * n)
    this.i = 0
  }
  run(x) {
    const { h, z, n } = this
    const i = (this.i = this.i ? this.i - 1 : n - 1)
    z[i] = z[i + n] = x
    let s = 0
    for (let j = 0, k = i; j < n; j += 4, k += 4) s += h[j] * z[k] + h[j + 1] * z[k + 1] + h[j + 2] * z[k + 2] + h[j + 3] * z[k + 3]
    return s
  }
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
    this.kv = 0 // release
    this.kc = 0 // next click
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
    const F = c.filters || {}
    this.eq = new Fir(F.eq || eqFilter(c.eq || [], fs))
    this.fBreath = F.breath ? new Fir(F.breath) : null
    this.fHiss = F.hiss ? new Fir(F.hiss) : null
    this.fFloor = F.floor ? new Fir(F.floor) : null
    if (c.tracks.n0) {
      this.bands = F.bands || noiseBands(fs)
      this.fBands = new Fir(new Float64Array(this.bands[0].length))
      this.gates = c.gates || null
      this.fHigh = this.gates && new Fir(new Float64Array(this.bands[0].length))
    }
    this.repair = c.corners && c.shapes && this.fBands ? new FoldRepair(c.pulses, c.corners) : null
    if (this.repair && !this.fHigh) this.fHigh = new Fir(new Float64Array(this.bands[0].length))
    this.clicks = !!(c.valve && c.valve.clicks)
    this.clickRng = makeRng(seed + 101)
    this.arts = c.tracks.q4 ? [...ARTS, 'q4', 'q5'] : ARTS
    this.g = {}
    if (c.physics) this.physics(c.physics, seed)
    this.end = Math.min(...Object.values(c.tracks).map((x) => x.length - 1)) * c.hop
    this.block()
  }
  physics(x, seed) {
    const { fs } = this
    this.px = x
    this.r0 = this.tract.glottalReflection
    this.refl = 0 // share of the glottal reflection that an open breath takes away
    if (x.breath) {
      this.airRng = makeRng(seed + 303)
      this.air = new Bandpass()
      this.air.set(AIR.hz, AIR.bw, fs)
      this.kb = 0
      this.airNow = this.airStep = 0
    }
    if (x.folds > 0 && this.fBands && !this.gates && !this.repair) {
      this.fHigh = new Fir(new Float64Array(this.bands[0].length))
      this.hiss = Float64Array.from({ length: 13 }, (_, i) => 0.6 * 10 ** ((HISSDB[i % 12] * Math.max(1, x.folds)) / 20))
      this.hissMix = Math.min(1, x.folds)
      this.soft = 1
    }
    if (x.effort) {
      this.tiltK = 1 - Math.exp((-2 * Math.PI * TILT.hz) / fs)
      this.tl = 0
      this.eg = 1
      this.egStep = 0
      this.eh = 1
    }
    if (x.body) {
      this.neck = [[160, 140], [330, 180]].map(([f, b]) => {
        const q = new Bandpass()
        q.set(f, b, fs)
        return q
      })
      this.sinus = NECK.sinus.map(() => new Peaking())
      this.tract.subglottalSetup(SOURCE_KNOBS.subLen, this.c.n)
    }
  }
  // Breath at time t: [size of the noise, share of the open mouth].
  breathing(t) {
    const B = this.px.breaths
    while (this.kb < B.length - 1 && t > B[this.kb].to + 0.1) this.kb++
    let e = 0
    let m = 0
    for (let k = this.kb; k < B.length && t > B[k].from - 0.08; k++) {
      const { from, to, kind } = B[k]
      const u = (t - from) / (to - from)
      const open = smooth((t - from + 0.07) / 0.1) * (1 - smooth((t - to + 0.05) / 0.08))
      if (u > 0 && u < 1) e = Math.max(e, kind ? Math.sin(Math.PI * u ** 1.3) ** 0.8 : AIR.out * smooth((t - from) / 0.05) * Math.exp(-Math.max(0, t - from - 0.05) / 0.1) * Math.sqrt(1 - u))
      m = Math.max(m, kind ? open : 0.35 * open)
    }
    return [e, m]
  }
  physicsBlock(t1) {
    const x = this.px
    if (x.breath) {
      const [e, m] = this.breathing(t1)
      if (m) {
        for (const k of this.arts) this.art[k] += ((AIR.mouth[k] ?? 0) - this.art[k]) * m
      }
      this.open = m
      this.airStep = (e * x.breath ** 2 * AIR.gain - this.airNow) / BLOCK
      this.refl = AIR.lose * Math.min(1, e)
      this.tract.glottalReflection = this.r0 * (1 - this.refl)
    }
    if (x.folds) {
      const s = Math.max(0, Math.min(1, (SOFT.from - this.c.pulses.logA[this.k]) / SOFT.range))
      this.soft = 1 + 1.2 * x.folds * s * (this.lv ?? 0)
    }
    if (x.effort) {
      const d = lineAt(x.effortLine, t1)
      this.egStep = (10 ** (d / 20) - this.eg) / BLOCK
      this.eh = 10 ** ((TILT.slope * d) / 20)
    }
    if (x.body) {
      const nose = Math.min(1, this.at('velum', t1) / 0.4)
      this.sinus.forEach((q, i) => q.set(NECK.sinus[i][0], Math.max(-24, NECK.sinus[i][2] * x.body * nose), NECK.sinus[i][1], this.fs))
    }
  }
  // The open folds let the windpipe hear the tract.
  windpipe() {
    const x = this.px
    if (x.body) {
      const r = this.r0 * (1 - this.refl) - Math.min(0.8, NECK.open * x.body) * this.flow * this.lv
      this.tract.glottalReflection = r
      this.tract.subT = Math.min(1, NECK.trachea * x.body) * Math.sqrt(Math.max(0, this.r0 * this.r0 - r * r))
    }
  }
  physicsOut(y, v) {
    const x = this.px
    if (x.body) {
      for (const q of this.sinus) y = q.run(y)
      y += (this.neck[0].run(v) + this.neck[1].run(v)) * NECK.gain * x.body
    }
    if (x.effort) y *= this.eg += this.egStep
    return y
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
    for (const k of this.arts) this.art[k] = this.at(k, t1)
    if (this.px) this.physicsBlock(t1)
    shapeDiameters(this.art, n, this.diam)
    diametersToAreas(this.diam, this.areas)
    for (let i = 0; i < n; i++) this.areas[i] += 2.5e-5
    let v = this.at('velum', t1)
    if (this.open) v += (AIR.velum - v) * this.open
    this.tract.setAreas(this.areas, v < 1e-4 ? 0 : v, this.at('lat', t1) * (1 - (this.open || 0)))
    const g = this.g
    for (const k of ['asp', 'hf', 'fr', 'fout']) g[k] = Math.exp(this.at(k, t))
    if (this.fBands) {
      this.fBands.h.fill(0)
      if (this.fHigh) this.fHigh.h.fill(0)
      this.bands.forEach((b, k) => {
        const h = this.fHigh && k > 2 ? this.fHigh.h : this.fBands.h
        const a = 0.5 * Math.exp(this.at('n' + k, t)) * (this.repair ? this.repair.gain('n' + k, this.lv || 0) : 1)
        for (let i = 0; i < b.length; i++) h[i] += a * b[i]
      })
    }
    g.place = Math.max(1, Math.min(n - 1, this.at('place', t) * n - 0.5))
    const fc = this.at('fc', t)
    g.lpK = 1 - Math.exp((-2 * Math.PI * Math.min(fc, this.fs * 0.45)) / this.fs)
    if (this.repair) {
      const open = this.repair.hiss(this.areas, this.lv || 0)
      g.hf *= this.repair.gain('hf', this.lv || 0)
      g.fr *= open
      g.fout *= open
    }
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
    this.phase = Math.min(0.9999, ff)
    if (this.repair) {
      this.beat = this.repair.beat(1, this.phase)
      return this.stored(k, ff) + this.repair.closing(k, ff)
    }
    return lfValue(sh, u) * this.amp + (this.c.shapes ? this.stored(k, ff) : 0)
  }
  // The valve of a stop: all sound of the mouth goes through it, but not the voice bar and the floor (r3net/net3.py valve).
  // Closed over the last 40 ms at most before the release; after it the size goes from exp(burst) to 1 with 4 ms.
  valve() {
    const t = this.pos / this.fs
    const { at, burst } = this.c.valve
    while (this.kv < at.length - 1 && t >= at[this.kv + 1].from) this.kv++
    let y = 1
    for (let k = Math.max(0, this.kv - 1); k <= this.kv && k < at.length; k++) {
      const q = at[k]
      const r = q.open - 0.00125
      const a = Math.max(q.from, r - 0.04)
      if (t < a) continue
      if (t < r + 0.00075) {
        const f = Math.min(0.008, 0.5 * (r - a))
        const dn = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (t - a) / f))
        const up = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, (t - r + 0.00075) / 0.0015))
        y *= 1 - (1 - 10 ** (-q.depth / 20)) * dn * (1 - up)
      } else y *= 1 + (Math.exp(Math.max(-2, Math.min(2, burst[q.voiced]))) - 1) * Math.exp(-Math.max(t - r, 0) / 0.004)
    }
    return y
  }
  // The click of a release: a hiss of 3 ms with a spectrum for each stop (r3net/net3.py clicks). It starts early enough to
  // fill the filter, whose delay does not move it, because its size comes after the filter.
  click() {
    const { at, clicks } = this.c.valve
    const t = this.pos / this.fs
    while (this.kc < at.length && t > at[this.kc].open + 0.017) {
      this.kc++
      this.fClick = null
    }
    if (this.kc >= at.length) return 0
    const r = at[this.kc].open - 0.00125
    if (t < r - 0.007) return 0
    if (!this.fClick) {
      const bands = this.bands || (this.bands = noiseBands(this.fs))
      const h = new Float64Array(bands[0].length)
      bands.forEach((b, k) => {
        const a = 0.5 * Math.exp(Math.max(-9, Math.min(3, clicks[at[this.kc].stop][k])))
        for (let i = 0; i < b.length; i++) h[i] += a * b[i]
      })
      this.fClick = new Fir(h)
    }
    const x = this.fClick.run(this.clickRng())
    return t < r - 0.00075 ? 0 : x * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (t - r + 0.00075) / 0.0015))) * Math.exp(-Math.max(t - r, 0) / 0.003)
  }
  // Size of the low (0) or high (1) noise bands at the present place in the period.
  size(b) {
    const g = this.gates[b]
    const a = this.phase * 12
    const i = a | 0
    return 1 - this.lv + this.lv * (g[i] + (a - i) * (g[(i + 1) % 12] - g[i]))
  }
  // Stored shapes at the phase f of period k; their weights move in a straight line from closure to closure.
  stored(k, f) {
    const S = this.c.shapes
    const W = this.c.pulses.W
    const p = Math.min(0.9999, f) * 256
    const i = p | 0
    const u = p - i
    let s = 0
    for (let j = 0, a = 5 * k; j < 5; j++, a++) s += (W[a] * (1 - f) + W[a + 5] * f) * (S[j][i] * (1 - u) + S[j][i + 1] * u)
    return s
  }
  render(out, offset = 0, count = out.length) {
    const tr = this.tract
    const g = this.g
    const { px } = this
    const { eq, fBreath, fHiss, fFloor } = this
    for (let s = 0; s < count; s++) {
      const b = this.pos % BLOCK
      if (b === 0 && this.pos) this.block()
      tr.interpolate((b + 1) / BLOCK)
      const v = this.pulse()
      if (px) this.windpipe()
      const { lv, repair } = this
      const flow = repair ? (this.beat - 0.3) / 0.7 : this.flow
      const gate = 1 - lv + lv * (0.3 + 0.7 * flow)
      let src = v
      if (fBreath) src += fBreath.run(this.asp.run(this.rng() * gate) * g.asp + this.hf.run(this.rng() * gate) * g.hf)
      else src = v + this.asp.run(this.rng() * gate) * g.asp + this.hf.run(this.rng() * gate) * g.hf
      // The filter comes before the gate: its delay then does not move the noise against the pulses.
      if (repair) src += (this.fBands.run(this.rng()) * (1 - lv + lv * repair.beat(0, this.phase)) + this.fHigh.run(this.rng()) * gate) * (px && px.folds > 0 ? this.soft : 1)
      else if (this.gates) src += this.fBands.run(this.rng()) * this.size(0) + this.fHigh.run(this.rng()) * this.size(1)
      else if (this.hiss) {
        const a = this.phase * 12
        const i = a | 0
        const high = gate + this.hissMix * (1 - lv + lv * (this.hiss[i] + (a - i) * (this.hiss[i + 1] - this.hiss[i])) - gate)
        src += (this.fBands.run(this.rng()) * gate + this.fHigh.run(this.rng()) * high) * this.soft
      } else if (this.fBands) src += this.fBands.run(this.rng()) * gate
      if (px && px.effort) {
        // Pulse and breath of the folds are brighter with more effort.
        this.tl += (src - this.tl) * this.tiltK
        src = this.tl + (src - this.tl) * this.eh
      }
      // In an open breath only the air of the breath makes noise, not that of the network.
      if (px && px.breath) src = src * (1 - this.open) + this.air.run(this.airRng()) * (this.airNow += this.airStep)
      this.lp += (this.rng() * (1 - 0.25 * lv * (1 - flow)) - this.lp) * g.lpK
      this.hp += (this.lp - this.hp) * this.hpK
      const w = this.lp - this.hp
      let d = this.top2.run(this.top1.run(this.peak.run((w - this.prev) * g.norm)))
      if (fHiss) d = fHiss.run(d)
      this.prev = w
      let y = tr.step(src, d * g.fr, g.place)
      y += tr.step(src, 0, 0)
      let q = v
      for (let j = 0; j < this.wall.length; j++) q = this.wall[j] += (q - this.wall[j]) * this.wallK
      y = 0.6 * ((y * 0.5 + d * g.fout) * (this.c.valve ? this.valve() : 1) + (this.clicks ? this.click() : 0) + q * this.barGain)
      if (px) y = this.physicsOut(y, v)
      this.fl += (this.rng() - this.fl) * 0.15
      out[offset + s] = eq.run(y) + (fFloor ? fFloor.run(this.fl) : this.fl) * this.floorGain
      this.pos++
    }
  }
}
