// Man 3 with another model of the folds. Tube, times, pitch, level of each pulse, hiss and equaliser stay the same.
//   node folds.mjs text|rec <net.bin> <prosody.json, - | inputs.json> <texts.json | ids or -> [ids or -, only for text] <out dir> [key=value ...]
//   form: today | curves (stored curves + the part of a legal LF pulse above them) | lf (one legal LF pulse for the whole band, with a fixed filter `match`)
//   hf: size of the LF part above the curves (1 = the LF pulse with the same largest closing speed); lead: ms from the closure of the LF pulse to the marked closure; rd: median Rd; follow: 1 = Rd follows level and pitch as in the man, 0 = constant
//   natural: 0.8 = the stored curves of a pulse are chosen with 0.8 x its period (the natural pitch of the man when the page speaks at 0.8 of it)
//   breath: 1 = the noise beats as in the man; low, high: dB on the noise bands; wander: size of the change from pulse to pulse, 1 = as measured in the man; tilt: 1 = higher tilt when Rd is high (it is part of LF, only a switch for tests)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
import { ControlVoice } from '../../../src/control-voice.js'
import { lfShape, lfValue, makeRng } from '../../../src/tract-core.js'
import { controls, withVoice } from './dump.mjs'

// Rd of the man (bdl, NAQ / 0.11, results/measure.json): change in % for each dB of level and each semitone, and at the start and the end of a voiced part
export const MAN = { rd: 0.93, dB: -2.77, semitone: 6.05, start: 7.5, end: 8, wanderRd: 6, wanderLevel: 0.35, wanderShape: 0.25, keep: 0.5 }
// Size of the breath over the period, closure to closure, 12 places (irregular part of the man, 2.5 to 7.5 kHz and under 2.5 kHz; results/measure.json)
export const BREATH = { high: [3.9, 2.4, 0.4, -0.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5], low: [0.6, 0.2, 0.2, 0.1, 0.1, 0, 0, 0.3, 0.1, -0.5, -0.5, -0.2] }
// Weights of the stored curves again (shapeWeights of net-voice.js), with the period times `natural`: the polynomial then gets the period of the man himself, not that of the lower voice of the page.
export function reweigh(c, model, natural) {
  const { t, Rd, logA, W } = c.pulses, M = model.head.voice.pulse.weights, clip = (x, a, b) => Math.min(b, Math.max(a, x)), n = t.length, out = Float32Array.from(W); let worst = 0
  for (let k = 0; k < n; k++) for (const f of [1, natural]) {
    const y = (Rd[k] - model.lo[20]) / model.span[20], rd = Math.log(y / (1 - y)), l = clip(logA[k], -6, 1) + 2.5, p = 3 * clip(Math.log(Math.max((k + 1 < n ? t[k + 1] - t[k] : 0.008) * f, 0.002) / 0.008), -1, 1), s = [rd, l, p, rd * rd, l * l, p * p, rd * l, rd * p, l * p], amp = Math.exp(clip(logA[k], -12, 3))
    for (let j = 0; j < 4; j++) { let q = 0; for (let i = 0; i < 9; i++) q += s[i] * M[i][j]; if (f === 1) worst = Math.max(worst, Math.abs(amp * q - W[5 * k + 1 + j]) / amp); if (f === natural) out[5 * k + 1 + j] = amp * q }
  }
  if (worst > 0.01) throw new Error('not the same weights as the page: ' + worst)
  return { ...c, pulses: { ...c.pulses, W: out } }
}
const median = (v) => [...v].sort((a, b) => a - b)[v.length >> 1]

function highpass(fc, fs, n = 256) {
  const h = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) { const m = i - n / 2, w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / n) + 0.08 * Math.cos((4 * Math.PI * i) / n); h[i] = ((m ? 0 : 1) - (m ? Math.sin((2 * Math.PI * fc * m) / fs) / (Math.PI * m) : (2 * fc) / fs)) * w }
  return h
}

export class FoldVoice extends ControlVoice {
  constructor(fs, c, o = {}, seed = 7) {
    if (o.breath) {
      const lin = (v, dB) => v.map((x) => 0.62 * 10 ** ((x * o.breath + dB) / 20))
      c = { ...c, gates: [lin(BREATH.low, o.low || 0), lin(BREATH.high, o.high || 0)] }
    }
    if (o.mute) c = { ...c, tracks: { ...c.tracks, ...Object.fromEntries(o.mute.split(',').map((k) => [k, new Float32Array(c.tracks[k].length).fill(-20)])) } } // test: which noise is it
    super(fs, c, seed)
    this.o = { form: 'curves', hf: 1, lead: 0.7, rd: MAN.rd, follow: 1, wander: 0, ...o }
    this.states(seed)
  }
  // One state of the folds for each pulse: Rd and the largest closing speed Ee.
  states(seed) {
    const { t, logA, W } = this.c.pulses, n = t.length, o = this.o, S = this.c.shapes, rng = makeRng(seed + 505)
    const on = (k) => logA[k] > -4 && k < n - 1 && t[k + 1] - t[k] < 0.022
    const ks = [...Array(n).keys()].filter(on), T0 = median(ks.map((k) => t[k + 1] - t[k])), f0 = 1 / T0
    // closing speed of today's pulse = depth of the stored curves
    const depth = new Float64Array(n), sum = new Float64Array(257)
    for (let k = 0; k < n; k++) { sum.fill(0); for (let j = 0; j < 5; j++) for (let i = 0; i <= 256; i++) sum[i] += W[5 * k + j] * S[j][i]; let m = 0; for (let i = 128; i <= 256; i++) m = Math.max(m, -sum[i]); depth[k] = m }
    const D0 = median(ks.map((k) => depth[k])), r = (this.st = [])
    let a = 0, b = 0, run = 0
    for (let k = 0; k < n; k++) {
      run = on(k) ? run + 1 : 0
      let left = 0; while (left < 6 && on(k + left)) left++
      a = MAN.keep * a + Math.sqrt(1 - MAN.keep ** 2) * rng() * 1.73; b = MAN.keep * b + Math.sqrt(1 - MAN.keep ** 2) * rng() * 1.73
      const T = k < n - 1 ? t[k + 1] - t[k] : T0, dB = Math.max(-15, Math.min(10, 20 * Math.log10(Math.max(1e-6, depth[k]) / D0))), st = Math.max(-8, Math.min(8, 12 * Math.log2(T0 / T)))
      const edge = MAN.start * Math.max(0, 1 - run / 4) + MAN.end * Math.max(0, 1 - left / 4)
      const pct = o.follow * (MAN.dB * dB + MAN.semitone * st + edge) + o.wander * MAN.wanderRd * a
      const Rd = Math.max(0.4, Math.min(2.4, o.rd * Math.exp(pct / 100))), sh = lfShape(Rd, 1, 3)
      r.push({ Rd, sh, Tp: Math.PI / sh.omega, Ee: depth[k] * 10 ** ((o.wander * MAN.wanderLevel * b) / 20) })
    }
    if (o.wander) {
      // the stored curves change a little from pulse to pulse too: AR noise on their four free weights, in parts of the spread that each weight has in this text
      const sd = [1, 2, 3, 4].map((j) => { const q = ks.map((k) => W[5 * k + j] / W[5 * k]), m = q.reduce((x, y) => x + y, 0) / q.length; return Math.sqrt(q.reduce((x, y) => x + (y - m) ** 2, 0) / q.length) }), e = [0, 0, 0, 0], W2 = Float32Array.from(W)
      for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { e[j] = MAN.keep * e[j] + Math.sqrt(1 - MAN.keep ** 2) * rng() * 1.73; W2[5 * k + 1 + j] += o.wander * MAN.wanderShape * sd[j] * e[j] * W[5 * k] }
      this.c = { ...this.c, pulses: { ...this.c.pulses, W: W2 } }
    }
    this.level = r.map((x, k) => (depth[k] > 0 ? x.Ee / depth[k] : 1))
    this.f0 = f0
    const h = o.form === 'lf' ? null : highpass(24.5 * f0, this.fs)
    this.hp1 = h && { h, z: new Float64Array(2 * h.length), i: 0, d: (h.length - 1) / 2 }
    this.match = o.match ? { h: Float64Array.from(o.match), z: new Float64Array(2 * o.match.length), i: 0, d: 0 } : null
    this.kl = 0
  }
  fir(q, x) { const { h, z } = q, n = h.length; q.i = q.i ? q.i - 1 : n - 1; z[q.i] = z[q.i + n] = x; let s = 0; for (let j = 0, k = q.i; j < n; j++, k++) s += h[j] * z[k]; return s }
  // The legal LF train at a time: [derivative of the flow, flow gate].
  train(t) {
    const T = this.c.pulses.t, N = T.length, S = this.st
    while (this.kl < N - 2 && T[this.kl + 1] <= t) this.kl++
    const k = this.kl, f = (t - T[k]) / (T[k + 1] - T[k]) // place in the interval k .. k + 1
    let p = S[k], u = f + p.sh.Te
    if (u >= 1) { p = S[k + 1]; u = f - 1 + p.sh.Te }
    if (u <= 0 || !p) return [0, 0]
    return [p.Ee * lfValue(p.sh, u), u < p.Tp ? Math.sin((0.5 * Math.PI * u) / p.Tp) ** 2 : u < p.sh.Te ? Math.cos((0.5 * Math.PI * (u - p.Tp)) / (p.sh.Te - p.Tp)) ** 2 : 0]
  }
  // Hiss of the mouth needs a narrow place. In a voiced sound with an open mouth the air is slow there and makes no hiss (option air: the area in cm^2 at which half of it is left).
  block() {
    super.block()
    if (this.o && this.o.air) {
      let A = 9; for (let i = Math.floor(0.5 * this.c.n); i < this.c.n; i++) A = Math.min(A, this.areas[i])
      const f = 1 / (1 + (A / this.o.air) ** 4), k = 1 - (this.lv || 0) * (1 - f)
      this.g.fr *= k; this.g.fout *= k
    }
  }
  // Breath of the folds in time with the pulse, also for the two old noises (`gate` of control-voice.js is 0.3 + 0.7 flow).
  pulse() {
    const v = this.pulse2()
    if (this.o.breath) { const a = this.phase * 12, i = a | 0, g = this.gates[1]; this.flow = (g[i] + (a - i) * (g[(i + 1) % 12] - g[i]) - 0.3) / 0.7 }
    return v
  }
  pulse2() {
    const now = super.pulse(), o = this.o
    if (o.form === 'today') return now
    const t = this.pos / this.fs + o.lead / 1000, k = this.k, ff = this.phase
    if (o.form === 'lf') {
      const [v, fl] = this.train(t); this.flow = fl
      return (this.match ? this.fir(this.match, v) : v) * o.hf
    }
    const [v, fl] = this.train(t + this.hp1.d / this.fs); this.flow = fl
    const g = this.level[k] * (1 - ff) + (this.level[k + 1] ?? 1) * ff
    return this.stored(k, ff) * g + o.hf * this.fir(this.hp1, v)
  }
}

if (process.argv[1].endsWith('folds.mjs')) {
  const a = process.argv.slice(2), mode = a.shift(), [bin, arg, texts] = a, ids = mode === 'text' ? a[3] : null, out = mode === 'text' ? a[4] : a[3]
  const opt = Object.fromEntries(a.slice(mode === 'text' ? 5 : 4).map((x) => x.split('=')).map(([k, b]) => [k, isNaN(b) ? b : +b])), { rate, pitch, seed, ...o } = opt
  if (o.match) o.match = JSON.parse(readFileSync(o.match)); mkdirSync(out, { recursive: true }); let cpu = 0, sec = 0
  for await (let { id, c, model, dur, phones } of controls(mode, bin, arg, texts, ids, { ...(rate && { rate }), ...(pitch && { pitch }), ...(seed && { seed }) })) withVoice(() => {
    if (o.natural) c = reweigh(c, model, o.natural)
    const v = o.form === 'today' && !o.breath && !o.air ? new ControlVoice(48000, c, 7) : new FoldVoice(48000, c, o, 7), y = new Float32Array(Math.floor(Math.min(v.end, dur || 1e9) * 48000)), t0 = performance.now(), src = o.dump && []
    if (src) { const p = v.pulse.bind(v); v.pulse = () => { const x = p(); src.push(x); return x } }
    v.render(y); if (src) writeFileSync(`${out}/${id}.pulse.f32`, new Uint8Array(Float32Array.from(src).buffer)); cpu += performance.now() - t0; sec += y.length / 48000
    for (const x of y) if (!Number.isFinite(x)) throw new Error('not finite ' + id)
    writeWav(`${out}/${id}.wav`, y, 48000); writeFileSync(`${out}/${id}.json`, JSON.stringify({ gci: [...c.pulses.t], logA: [...c.pulses.logA], Rd: v.st ? v.st.map((s) => s.Rd) : [...c.pulses.Rd], phones }))
  })
  if (!o.quiet) console.log(out, (cpu / sec / 10).toFixed(1), '% of one core for the sound')
}
