// The network voice: a small trained network makes the control tracks of mouth and source from phones, phone times and
// pitch; src/control-voice.js makes the sound from them with the engine's own tract. Plain JavaScript, no library.
//
//   const model = new NetModel(arrayBuffer, 'woman')     // data/net-man2.bin, written by tools/export-net.py; one network, several voices
//   const u = utterance(model, { al, words, gci, dur, planner })   // one sentence -> features on demand
//   const c = new NetScore(model, sentences, total)      // sentences one after the other -> the control format, by pieces
//   planSentences(phrases, score, voice)                 // our front end and planner -> sentences for NetScore
//
// The times and the pitch are inputs: another timing or pitch model only has to give `al` (phones with times) and `gci`
// (closure instants of the glottis). Another network of the same form needs only a new file.
// The network and its features are a copy of research/natural-20261222/ctrl/net.py and cdata.py. The proof that both give
// the same tracks, and the measurements: docs/geckopeach-netvoice-20261223.md. Skill: geckopeach, "The network voice".
import { Engine } from './engine.js'
import { VOWELS } from './phonemes.js'
import { makeRng } from './tract-core.js'
import { linPhase, minPhase, noiseBands } from './control-voice.js'

const STEP = 0.01 // seconds between two steps of the network
const REACH = 7 // steps that the network looks forward: 4 (its filter) + 3 (the smoothing)
const TAPS = { eq: 512, breath: 256, hiss: 128, floor: 512 } // under 0.5 dB of error from 60 Hz to 7.9 kHz for x400
const clip = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x)
const sigmoid = (x) => 1 / (1 + Math.exp(-x))

export class NetModel {
  constructor(buf, voice) {
    const n = new DataView(buf).getUint32(0, true)
    const h = (this.head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))))
    if (h.format !== 'geckopeach-net-1') throw new Error('not a network file: ' + h.format)
    // Several voices share the matrices; biases, gains, constants of the tube and the source, median pitch and speed are their own.
    if (h.voices) {
      if (voice && !h.voices[voice]) throw new Error('the network file has no voice ' + voice)
      Object.assign(h, h.voices[voice || Object.keys(h.voices)[0]])
      delete h.voices
    }
    this.w = {}
    for (const [k, a] of Object.entries(h.arrays)) {
      const T = a.bits === 8 ? Int8Array : a.bits === 16 ? Int16Array : Float32Array
      const q = new T(buf, 4 + n + a.at, a.inputs * a.outputs)
      const m = Float32Array.from(q)
      if (a.scale) for (let j = 0, i = 0; j < a.outputs; j++) for (let e = i + a.inputs; i < e; i++) m[i] *= a.scale[j]
      this.w[k] = { m, ni: a.inputs, no: a.outputs, b: h.bias[k] && Float64Array.from(h.bias[k]) }
    }
    this.phone = Object.fromEntries(h.phones.map((p, i) => [p, i]))
    this.phone.AX = this.phone.AH
    this.hidden = this.w.a.no
    this.out = h.outputs.length
    const hann = (n) => {
      const w = Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 1)) / (n + 1)))
      const s = w.reduce((a, b) => a + b)
      return w.map((x) => x / s)
    }
    this.win = h.smooth.map(hann)
    this.lo = h.outputs.map((k) => (h.range[k] ? h.range[k][0] : 0))
    this.span = h.outputs.map((k) => (h.range[k] ? h.range[k][1] - h.range[k][0] : 0))
  }
  // Options of a reading (rate, pitch: 1 = the voice's own) -> those for net-timing.js, whose times and pitch are those of one man.
  reading(opts = {}) {
    return { ...opts, rate: (opts.rate || 1) * (this.head.rate || 1), pitch: (opts.pitch || 1) * (this.head.pitch || 1), dips: this.head.dips }
  }
  // Filters and stored pulse shapes of a voice with more constants (net.py extras), or {}. Made once for each sample rate.
  parts(fs) {
    if (!this.made || this.made.fs !== fs) {
      this.made = { fs, ...voiceParts(this.head.voice, fs) }
      if (this.out > 22 && this.made.filters) this.made.filters.bands = noiseBands(fs)
    }
    const { fs: _, ...p } = this.made
    return p
  }
  // Raw output -> value of the track (logA has no range). From 22: ln gains of five noise bands, then two shape modes (cm).
  value(j, raw) {
    if (j >= 22) return j < 27 ? clip(raw, -9, 2) : 0.5 * Math.tanh(raw)
    return this.span[j] ? this.lo[j] + this.span[j] * sigmoid(raw) : raw
  }
}

// Cosines over the mel scale -> filters; harmonics -> pulse shapes of 257 points.
export function voiceParts(v, fs) {
  if (!v.pulse) return {}
  const wave = (c, first) => (x) => {
    let g = 0
    for (let k = 0; k < c.length; k++) g += c[k] * Math.cos(Math.PI * (k + first) * x)
    return clip(g, -3, 3)
  }
  const N = 2048
  const table = (c) => Float64Array.from({ length: 257 }, (_, i) => {
    let s = 0
    for (let k = 1; k <= 24; k++) s += (c[k - 1] * Math.cos((2 * Math.PI * k * i) / 256) + c[k + 23] * Math.sin((2 * Math.PI * k * i) / 256)) / Math.sqrt(k)
    return s
  })
  return {
    filters: { eq: linPhase(wave(v.eq, 1), fs, TAPS.eq, N), breath: minPhase(wave(v.breath, 0), fs, TAPS.breath, N), hiss: minPhase(wave(v.hiss, 0), fs, TAPS.hiss, N), floor: minPhase(wave(v.floorShape, 0), fs, TAPS.floor, N) },
    shapes: [v.pulse.base, ...v.pulse.shapes].map(table),
    ...(v.gates ? { gates: v.gates } : {}),
  }
}
// Weights of the stored shapes at one closure: 1 and four sums over raw Rd, level and period, times the level.
function shapeWeights(M, rd, logA, period, o, a) {
  const l = clip(logA, -6, 1) + 2.5
  const p = 3 * clip(Math.log(Math.max(period, 0.002) / 0.008), -1, 1)
  const s = [rd, l, p, rd * rd, l * l, p * p, rd * l, rd * p, l * p]
  const amp = Math.exp(clip(logA, -12, 3))
  o[a] = amp
  for (let j = 0; j < 4; j++) {
    let q = 0
    for (let i = 0; i < 9; i++) q += s[i] * M[i][j]
    o[a + 1 + j] = amp * q
  }
}

// out = x W + b; W is stored by outputs.
function layer({ m, ni, no, b }, x, out) {
  const n4 = ni & ~3
  for (let j = 0, p = 0; j < no; j++) {
    let s = 0
    let i = 0
    for (; i < n4; i += 4, p += 4) s += x[i] * m[p] + x[i + 1] * m[p + 1] + x[i + 2] * m[p + 2] + x[i + 3] * m[p + 3]
    for (; i < ni; i++, p++) s += x[i] * m[p]
    out[j] = s + b[j]
  }
}

// Planner tracks (a: articulators, s: source of the engine) -> raw values of the 22 outputs (cdata.py planner_raw).
const L3 = (v) => Math.log(v + 1e-3)
function plannerRaw(model, x, s, o) {
  const raw = (j, v) => {
    const p = clip((v - model.lo[j]) / model.span[j], 0.02, 0.98)
    return Math.log(p / (1 - p))
  }
  for (let j = 0; j < 10; j++) o[j] = raw(j, x[j])
  const vo = Math.max(s[0], 0)
  const asp = Math.max(s[1], 0)
  const ab = Math.max(s[2], 0)
  const fg = Math.max(s[3], 0)
  o[10] = raw(10, 1.2 * Math.max(x[10], 0) ** 2)
  o[11] = raw(11, s[5])
  o[12] = raw(12, L3(0.6 * asp + 0.15 * ab))
  o[13] = raw(13, L3(0.03 * vo))
  o[14] = raw(14, L3(0.4 * fg))
  o[15] = raw(15, L3(0.05 * fg))
  const lip = (1.4 - clip(x[4], 0, 1.4)) / 1.4
  o[16] = raw(16, lip > x[7] && lip > x[9] ? 42 : x[7] > x[9] ? x[6] * 43 : x[8] * 43)
  o[17] = raw(17, s[6])
  o[18] = raw(18, s[7])
  o[19] = raw(19, s[8])
  o[20] = raw(20, s[4])
  o[21] = Math.log(0.25 * vo * (1 - 0.8 * Math.min(ab, 1)) + 3e-3)
}

// The releases of the stops of a sentence, from the table of the network file (research/natural-20261222/r3net/releases.py):
// phone -> class (phone before, phone after, stress of the syllable, first of a word; or only the phone after)
// -> [depth of the closure in dB, a, b]; release = a + b x length after the start of the phone. W: word data of each phone.
const STOPS = new Set(['P', 'T', 'K', 'B', 'D', 'G', 'CH', 'JH', 'DX'])
const CLASS = Object.fromEntries([['_', '_'], ['N', 'M N NG'], ['G', 'L R W Y'], ['F', 'F V TH DH S Z SH ZH HH'], ['S', [...STOPS].join(' ')]].flatMap(([c, p]) => p.split(' ').map((q) => [q, c])))
const STOP8 = { P: 0, T: 1, K: 2, B: 3, D: 4, DX: 4, G: 5, CH: 6, JH: 7 }
const phoneClass = (p) => CLASS[p] || 'V'
export function releases(al, W, table) {
  const o = []
  al.forEach(([p, t0, t1], k) => {
    const row = table[p === 'DX' ? 'D' : p]
    if (!row) return
    const before = k ? al[k - 1][0] : '_'
    const after = k + 1 < al.length ? phoneClass(al[k + 1][0]) : '_'
    const q = row[(/^[RWY]$/.test(before) ? 'V' : phoneClass(before)) + after + W[k].st + W[k].ini] || row[after]
    if (q[0] < 6) return
    const d = (k + 1 < al.length ? al[k + 1][1] : t1) - t0
    o.push({ from: t0, open: t0 + Math.min(Math.max(q[1] + q[2] * d, 0.012), Math.max(0.012, d - 0.002)), voiced: +/^(B|D|G|JH|DX)$/.test(p), depth: q[0], stop: STOP8[p] })
  })
  return o
}

// Habits: what the man did in one real phone that text, times and pitch do not give, as a few numbers (head.habits; the
// inputs of the network for the phone before, this one and the next one). Each phone gets those of one real phone of the
// same kind with a similar length, pitch, stress, place and neighbours: one by chance of the head.habits.near nearest.
// Without them each phone is the mean of all of its kind. Record: research/natural-20261222/g4man/README.md
const GROUP = '_NGFSV'
function habitsOf(al, W, lf, model, seed) {
  const { n, from, near, amount } = model.head.habits
  const { m, ni } = model.w.habits
  const rng = makeRng(seed * 104729 + 7)
  const q = (v, i) => m[v * ni + i]
  return al.map(([p, t0], k) => {
    const o = new Float64Array(n)
    const id = model.phone[p]
    const a = from[id]
    const b = from[id + 1]
    if (b <= a || !amount) return o
    const t1 = k + 1 < al.length ? al[k + 1][1] : al[k][2]
    const len = Math.log(clip(t1 - t0, 0.02, 0.5) / 0.08)
    const f = lf[clip(Math.floor((t0 + t1) * 50), 0, lf.length - 1)]
    const code = 6 * GROUP.indexOf(phoneClass(k ? al[k - 1][0] : '_')) + GROUP.indexOf(phoneClass(k + 1 < al.length ? al[k + 1][0] : '_'))
    const c = []
    for (let i = a; i < b; i++) {
      const e = Math.round(q(n + 4, i))
      const d = ((q(n, i) - len) / 0.35) ** 2 + ((q(n + 1, i) - f) / 2) ** 2 + (Math.abs(q(n + 2, i) - W[k].st) > 0.5 ? 1 : 0) + (Math.abs(q(n + 3, i) - W[k].last) > 0.5 ? 1 : 0)
      c.push([d + ((e / 6 | 0) !== (code / 6 | 0) ? 0.7 : 0) + (e % 6 !== code % 6 ? 0.7 : 0), i])
    }
    c.sort((x, y) => x[0] - y[0])
    const i = c[Math.min(c.length - 1, Math.floor((rng() * 0.5 + 0.5) * near))][1]
    for (let v = 0; v < n; v++) o[v] = amount * q(v, i)
    return o
  })
}

const NONE = { st: 0, ini: 0, fin: 0, func: 0, last: 0 }
const wordsOf = (al, words) => al.map((a) => (a[3] >= 0 ? words[a[3]] : NONE))

// Straight lines through (t, v), constant outside.
function line({ t: T, v }, t) {
  if (t <= T[0]) return v[0]
  for (let i = 1; i < T.length; i++) if (t < T[i]) return v[i - 1] + ((v[i] - v[i - 1]) * (t - T[i - 1])) / (T[i] - T[i - 1])
  return v[T.length - 1]
}

// One sentence. al: [[phone, start, end, index into words or -1], ...] without gaps, '_' = silence, from 0 s;
// words: { st, ini, fin, func, last } for each phone of the text; gci: closure instants (s); dur (s);
// planner(i) -> [articulators, source] at step i (called with rising i).
// level (only for a network with head.level): { t, v } = how loud each vowel is said, against the usual level of its kind (units of 4 dB): times (s) and values,
// straight lines between them. The network makes the pulse, the noise and the mouth of a louder or weaker vowel. Record: research/natural-20261222/vary/README.md
export class Utterance {
  constructor(model, { al, words, gci, dur, planner, rel, level, habits, seed = 1 }) {
    this.level = level?.t.length ? level : null
    this.model = model
    this.planner = planner
    this.n = Math.floor(dur * 100) + 2 // steps
    this.al = al
    const m = al.length
    this.id = al.map((a) => {
      if (!(a[0] in model.phone)) throw new Error('the network has no phone ' + a[0])
      return model.phone[a[0]]
    })
    this.t0 = al.map((a) => a[1])
    this.t1 = al.map((a, i) => (i + 1 < m ? al[i + 1][1] : Math.max(dur + 0.02, a[2])))
    this.W = wordsOf(al, words)
    this.rel = model.head.release ? rel || releases(al, this.W, model.head.release) : null
    // A network that learned with chance (head.chance: numbers x embedding): random numbers of size 1 for each phone, so
    // no phone is the mean of all of its kind (research/natural-20261222/r3net). Two more phones at each end.
    const C = model.head.chance
    if (C) {
      const rng = makeRng(seed * 7919 + 11)
      const u = () => rng() * 0.5 + 0.5
      const normal = () => Math.sqrt(-2 * Math.log(1 - 0.999999 * u())) * Math.cos(2 * Math.PI * u())
      this.chance = Array.from({ length: m + 4 }, () => {
        const v = C.map(normal)
        return C[0].map((_, e) => v.reduce((a, z, j) => a + z * C[j][e], 0))
      })
    }
    this.pitch(gci)
    this.habits = model.head.habits ? habits || habitsOf(al, this.W, this.lf, model, seed) : null
    this.feat = new Map() // step -> input vector
    this.h1 = new Map() // step -> first layer
    this.y = new Map() // step -> output before the smoothing
    this.seg = 0
    this.lastPlanner = -1
    this.pr = new Map()
    this.x3 = new Float64Array(3 * model.hidden)
    this.tmp = new Float64Array(model.hidden)
  }
  // Pitch at each step: 1 / period between the instants, smoothed over 7 steps, as (ln f0 / 120) / 0.25, less the usual value of this voice (mid).
  pitch(g) {
    const n = this.n
    const f = new Float64Array(n)
    const N = g.length - 1
    const mid = (k) => (g[k] + g[k + 1]) / 2
    const val = (k) => 1 / (g[k + 1] - g[k])
    for (let i = 0, k = 0; i < n; i++) {
      const t = i * STEP
      while (k < N - 1 && mid(k + 1) <= t) k++
      if (t <= mid(0)) f[i] = val(0)
      else if (k >= N - 1) f[i] = val(N - 1)
      else f[i] = val(k) + ((val(k + 1) - val(k)) * (t - mid(k))) / (mid(k + 1) - mid(k))
    }
    const w = Array.from({ length: 7 }, (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 1)) / 8)) / 4)
    const lf = (this.lf = new Float64Array(n))
    for (let i = 0; i < n; i++) {
      let s = 0
      for (let j = 0; j < 7; j++) s += w[j] * f[clip(i + j - 3, 0, n - 1)]
      lf[i] = Math.log(s / 120) / 0.25 - (this.model.head.mid || 0)
    }
  }
  // Input of the network at step i (cdata.py features).
  input(i) {
    i = clip(i, 0, this.n - 1)
    let x = this.feat.get(i)
    if (x) return x
    const { model, al, id, t0, t1, W, lf, n } = this
    const m = al.length
    const t = i * STEP
    let k = this.seg
    if (t0[k] > t) k = 0
    while (k + 1 < m && t0[k + 1] <= t) k++
    this.seg = k
    x = new Float64Array(model.w.a.ni)
    const E = model.w.emb // (phones) x (16 values), stored by value
    let o = 0
    for (let j = -2; j <= 2; j++) {
      const p = k + j >= 0 && k + j < m ? id[k + j] : 0
      const c = this.chance && this.chance[k + j + 2]
      for (let e = 0; e < E.no; e++) x[o++] = E.m[e * E.ni + p] + (c ? c[e] : 0)
    }
    const D = (j) => (k + j >= 0 && k + j < m ? t1[k + j] - t0[k + j] : 0.1)
    const a = t - t0[k]
    const b = t1[k] - t
    const r = clip(a / D(0), 0, 1)
    for (let j = 0; j < 5; j++) x[o++] = Math.max(0, 1 - Math.abs(r * 4 - j))
    for (const [v, s] of [[a, 0.015], [a, 0.05], [b, 0.015], [b, 0.05]]) x[o++] = Math.exp(-Math.max(v, 0) / s)
    for (let j = -1; j <= 1; j++) x[o++] = Math.log(clip(D(j), 0.02, 0.5) / 0.08)
    x[o++] = lf[i]
    x[o++] = 5 * (i === 0 ? lf[1] - lf[0] : i === n - 1 ? lf[n - 1] - lf[n - 2] : (lf[i + 1] - lf[i - 1]) / 2)
    for (let j = -1; j <= 1; j++) x[o++] = W[clip(k + j, 0, m - 1)].st
    x[o++] = W[k].ini
    x[o++] = W[k].fin
    x[o++] = W[k].func
    x[o++] = W[k].last
    x[o++] = Math.min(t, 0.5) * 4
    x[o++] = clip((n - 1) * STEP - t, 0, 0.5) * 4
    if (this.rel) {
      // Before a release in its closure, after a release, depth of this closure.
      for (const q of this.rel) {
        if (t >= q.from && t < q.open) {
          x[o] = Math.exp(-(q.open - t) / 0.03)
          x[o + 2] = q.depth / 40
        }
        if (t >= q.open) x[o + 1] = Math.exp(-(t - q.open) / 0.03)
      }
      o += 3
    }
    if (model.head.level != null) x[o++] = this.level ? model.head.level * line(this.level, t) : 0 // head.level: the factor of the calibration
    if (this.habits) for (let j = -1; j <= 1; j++) for (let v = 0; v < model.head.habits.n; v++) x[o++] = this.habits[k + j]?.[v] ?? 0
    const pr = this.plan(i)
    if (model.head.planner) for (let j = 0; j < 22; j++) x[o++] = pr[j] * 0.4
    this.feat.set(i, x)
    return x
  }
  plan(i) {
    while (this.lastPlanner < i) {
      const q = this.planner(++this.lastPlanner)
      const o = new Float64Array(22)
      plannerRaw(this.model, q[0], q[1], o)
      this.pr.set(this.lastPlanner, o)
    }
    return this.pr.get(i)
  }
  first(i) {
    if (i < 0) i = 0
    let h = this.h1.get(i)
    if (h) return h
    h = new Float64Array(this.model.hidden)
    layer(this.model.w.a, this.input(i), h)
    for (let j = 0; j < h.length; j++) h[j] = Math.tanh(h[j])
    this.h1.set(i, h)
    return h
  }
  // Output of the network at step i, before the smoothing.
  output(i) {
    if (i < 0) i = 0
    let y = this.y.get(i)
    if (y) return y
    const { w, out, hidden: H } = this.model
    const { x3, tmp } = this
    const h1 = this.first(i)
    x3.set(this.first(i - 4), 0)
    x3.set(h1, H)
    x3.set(this.first(i + 4), 2 * H)
    layer(w.c, x3, tmp)
    const h = new Float64Array(H)
    for (let j = 0; j < H; j++) h[j] = h1[j] + Math.tanh(tmp[j])
    layer(w.b, h, tmp)
    for (let j = 0; j < H; j++) h[j] += Math.tanh(tmp[j])
    y = new Float64Array(out)
    const { m, ni, b } = w.o
    const pr = this.plan(Math.min(i, this.n - 1))
    const gain = this.model.head.gain
    for (let j = 0; j < out; j++) {
      let s = 0
      for (let k = 0; k < ni; k++) s += h[k] * m[j * ni + k]
      y[j] = 3 * s + b[j] + (j < 22 ? pr[j] * gain[j] : 0)
    }
    this.y.set(i, y)
    return y
  }
  // Raw tracks at step i, smoothed. Steps that are not needed again are forgotten (forget).
  raw(i, o = new Float64Array(this.model.out)) {
    const { win, head, out } = this.model
    for (const [g, a, b] of [[0, 0, head.slow], [1, head.slow, Math.min(out, 27)], [0, 27, out]]) {
      if (a >= b) continue
      const w = win[g]
      const p = w.length >> 1
      for (let j = a; j < b; j++) o[j] = 0
      for (let k = 0; k < w.length; k++) {
        const y = this.output(i + k - p)
        for (let j = a; j < b; j++) o[j] += w[k] * y[j]
      }
    }
    return o
  }
  forget(i) {
    for (const m of [this.feat, this.h1, this.y, this.pr]) for (const k of m.keys()) if (k < Math.min(i, this.n - 1) - REACH - 1) m.delete(k)
  }
}

// Sentences on one time line -> the control format of src/control-voice.js, in pieces.
// sentences: [{ at, gci, ...the inputs of Utterance }], at = start on the time line in whole steps, gci on the time line.
export class NetScore {
  constructor(model, sentences, total, gci, fs = 48000) {
    this.model = model
    this.S = sentences
    this.total = total // steps
    this.gci = gci
    this.done = 0 // steps that are ready
    this.pulse = 0 // pulses that are ready
    this.s = 0
    this.u = null
    const v = model.head.voice
    this.voice = { n: Math.round((v.sections * v.length * fs) / 48000), hop: STEP, returnPhase: v.returnPhase, bar: v.bar, floor: v.floor, eq: v.eq }
    if (model.head.release) this.voice.valve = { burst: v.burst, clicks: v.clicks || null, at: sentences.flatMap((q) => (q.rel || releases(q.al, wordsOf(q.al, q.words), model.head.release)).map((r) => ({ ...r, from: r.from + q.at * STEP, open: r.open + q.at * STEP }))) }
    this.at = model.head.outputs.map((_, j) => j).filter((j) => j < 20 || j > 21) // 20 and 21 go to the pulses
    this.names = this.at.map((j) => model.head.outputs[j])
    this.pulseWeights = v.pulse ? v.pulse.weights : null
    this.parts = model.parts(fs)
    this.prev = null // raw values of the step before
  }
  // The control object with empty tracks; pieces go in with fill().
  empty() {
    const tracks = {}
    for (const k of this.names) tracks[k] = new Float32Array(this.total)
    const n = this.gci.length
    return { ...this.voice, ...this.parts, tracks, pulses: { t: Float64Array.from(this.gci), Rd: new Float32Array(n), logA: new Float32Array(n).fill(-12), W: this.pulseWeights && new Float32Array(5 * n) } }
  }
  // The next `count` steps: { from, tracks: [one row of count values for each name], pulseFrom, Rd, logA, W }, or null at the end.
  next(count) {
    if (this.done >= this.total) return null
    const from = this.done
    count = Math.min(count, this.total - from)
    const { model } = this
    const tracks = new Float32Array(this.at.length * count)
    const pulseFrom = this.pulse
    const Rd = []
    const logA = []
    const W = []
    const j16 = model.head.outputs.indexOf('place')
    for (let c = 0; c < count; c++) {
      const i = from + c
      if (!this.u || (this.s + 1 < this.S.length && i >= this.S[this.s + 1].at)) {
        if (this.u) this.s++
        this.u = new Utterance(model, this.S[this.s])
      }
      const k = i - this.S[this.s].at
      // Before the first step and after the last one of a sentence the mouth stays where it is.
      const r = this.prev && (k < 0 || k >= this.u.n) ? this.prev : this.u.raw(clip(k, 0, this.u.n - 1))
      this.at.forEach((j, a) => (tracks[a * count + c] = j === j16 ? (model.value(j, r[j]) + 0.5) / model.head.voice.sections : model.value(j, r[j])))
      const p = this.prev || r
      while (this.pulse < this.gci.length && (this.gci[this.pulse] <= i * STEP || i === this.total - 1)) {
        const f = clip(this.gci[this.pulse] / STEP - (i - 1), 0, 1)
        const rd = p[20] + f * (r[20] - p[20])
        const la = p[21] + f * (r[21] - p[21])
        Rd.push(model.value(20, rd))
        logA.push(la)
        const g = this.gci
        if (this.pulseWeights) shapeWeights(this.pulseWeights, rd, la, this.pulse + 1 < g.length ? g[this.pulse + 1] - g[this.pulse] : 0.008, W, W.length)
        this.pulse++
      }
      this.prev = r
      if (k % 32 === 0) this.u.forget(k)
    }
    this.done += count
    return { from, count, tracks, pulseFrom, Rd: Float32Array.from(Rd), logA: Float32Array.from(logA), W: Float32Array.from(W) }
  }
}

// Put a piece of NetScore.next into a control object. Used by the page's audio thread and by the Node tools.
export function fill(c, names, q) {
  for (let j = 0; j < names.length; j++) c.tracks[names[j]].set(q.tracks.subarray(j * q.count, (j + 1) * q.count), q.from)
  c.pulses.Rd.set(q.Rd, q.pulseFrom)
  c.pulses.logA.set(q.logA, q.pulseFrom)
  if (c.pulses.W) c.pulses.W.set(q.W, 5 * q.pulseFrom)
}

// ---- Our front end and planner as the input

// Stress of the syllable, word edges, function word, place before a pause: for each phone of the text (cdata.py words_of).
export function wordData(phrases) {
  const o = []
  phrases.forEach((p) =>
    p.words.forEach((w, wi) => {
      const ph = w.phones
      const vs = ph.map((q, i) => (VOWELS.has(q.p) ? i : -1)).filter((i) => i >= 0)
      const lastV = vs.length ? vs[vs.length - 1] : 0
      ph.forEach((q, i) => {
        const j = vs.find((z) => z >= i) ?? lastV
        o.push({ st: +(ph[j].stress === 1), ini: +(i === 0), fin: +(i === ph.length - 1), func: +!!w.func, last: +(wi === p.words.length - 1 && i >= lastV) })
      })
    }),
  )
  return o
}

// The planner's articulators and source at each step: the engine's control part without its sound. The per-voice values of
// the shared tables are NOT set here, because the training data (ctrl/plantracks.mjs) did not set them.
export function plannerTracks(score, voice, seed = 7) {
  const e = new Engine(48000, voice, seed)
  e.play(score)
  const dt = e.core.blockLen / 48000
  let t = 0
  return (time) => {
    while (t < time) {
      e.control()
      t += dt
    }
    const s = e.src
    const q = e.srcT
    return [Float64Array.from(e.art.x), [s.voicing * s.effort, s.aspiration, s.abduct, s.fricGain, s.Rd, s.lateral, q.fricFreq, q.pkHz, q.pkDb]]
  }
}

// Closure instants from the pitch events of a score, with the voice's own jitter.
export function instants(score, voice, duration, seed = 7, smooth = 0.02) {
  const rng = makeRng(seed)
  const ev = score.events.filter((e) => e.f0 !== undefined)
  const dt = 0.001
  const o = []
  let f0 = ev.length ? ev[0].f0 : voice.f0
  let target = f0
  let phase = 0
  let j = 1
  let k = 0
  const a = 1 - Math.exp(-dt / smooth)
  for (let t = 0; t < duration + 0.05; t += dt) {
    while (k < ev.length && ev[k].t <= t) target = ev[k++].f0
    f0 += (target - f0) * a
    const d = Math.max(40, f0) * j * dt
    if (phase + d >= 1) {
      o.push(t + (dt * (1 - phase)) / d)
      phase += d - 1
      j = 1 + (voice.jitter || 0) * rng()
    } else phase += d
  }
  return o
}

const LEAD = 0.05 // silence before the first phone and after the last one of a sentence, as in the training data
const TAIL = 0.08

// Text of our front end (textToPhrases) and its score (plan) -> { sentences, total, gci } for NetScore.
// Each sentence is one utterance of the network: it learned from single sentences.
export function planSentences(phrases, score, voice, { seed = 7, smooth } = {}) {
  const words = wordData(phrases)
  const seg = score.segments
  if (words.length !== seg.length) throw new Error('phones of the text and of the planner differ')
  const total = Math.ceil(score.duration * 100) + 2
  const gci = instants(score, voice, score.duration + 0.05, seed, smooth)
  const planner = plannerTracks(score, voice, seed)
  const sentences = []
  let i = 0
  phrases.forEach((p, k) => {
    const n = p.words.reduce((a, w) => a + w.phones.length, 0)
    const last = sentences[sentences.length - 1]
    if (last && phrases[k - 1].end === ',') last.i1 += n
    else sentences.push({ i0: i, i1: i + n })
    i += n
  })
  for (const s of sentences) {
    const g = seg.slice(s.i0, s.i1)
    const at = Math.max(0, Math.floor((g[0].t0 - LEAD) * 100))
    const o = at / 100
    const dur = g[g.length - 1].t1 + TAIL - o
    const al = [['_', 0, g[0].t0 - o, -1]]
    g.forEach((q, j) => {
      const e = al[al.length - 1]
      if (q.t0 - o - e[2] >= 0.02) al.push(['_', e[2], q.t0 - o, -1])
      else e[2] = q.t0 - o
      al.push([q.p, q.t0 - o, q.t1 - o, s.i0 + j])
    })
    al.push(['_', dur - TAIL, dur, -1])
    Object.assign(s, { at, al, words, dur, gci: gci.filter((t) => t > o - 0.05 && t < o + dur + 0.05).map((t) => t - o), planner: (i) => planner(o + i * STEP) })
  }
  return { sentences, total, gci }
}
