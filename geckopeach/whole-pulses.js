// The option `whole` of a person: a small network makes each pulse of the vocal folds as a whole, its regular part, its changes and
// its noise together, as in many real readers. It runs in the page, one time for each pulse. Then the pulse gets the smooth spectrum
// of the pulse that the mouth network wants (minimum phase), and the audio thread puts it into the tube in place of the old pulse,
// under 3.4 kHz. Record: research/fine-form-20261230/learned.md. Python: research/fine-form-20261230/learned/speak.py.
import { clip, randomFrom } from './geckospeach.js?v=20261230rhythm'
import { pulseAt, pulseShape, CORNERS_FROM } from './geckospeach-core.js?v=20261230rhythm'

export const RATE = 24000 // samples in a second of the pulses that go to the audio thread
const SIZE = 1024 // of the Fourier transforms
export const LONG = 0.0145 // s: a longer period counts as this
const TAIL = 0.006 // s: how long a pulse rings after its two periods
const TAPS = 65536 // samples of made noise, used in a ring
const CUT = [3200, 3600] // Hz: over this the old pulse stays
const EDGES = [[0, 1000], [1000, 2200], [2200, 3990]] // Hz, the bands of the made noise

// Fourier transform of re + i im, in place. back: the other direction, with 1 / SIZE.
const COS = Float64Array.from({ length: SIZE }, (_, i) => Math.cos((2 * Math.PI * i) / SIZE))
const SIN = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / SIZE))
const TURN = Uint16Array.from({ length: SIZE }, (_, i) => parseInt(i.toString(2).padStart(10, '0').split('').reverse().join(''), 2))
function fourier(re, im, back) {
  for (let i = 0; i < SIZE; i++) {
    const j = TURN[i]
    if (j <= i) continue
    let t = re[i]; re[i] = re[j]; re[j] = t
    t = im[i]; im[i] = im[j]; im[j] = t
  }
  for (let half = 1; half < SIZE; half *= 2) {
    const step = SIZE / (2 * half)
    for (let k = 0; k < half; k++) {
      const c = COS[k * step]
      const s = back ? SIN[k * step] : -SIN[k * step]
      for (let i = k; i < SIZE; i += 2 * half) {
        const j = i + half
        const a = c * re[j] - s * im[j]
        const b = c * im[j] + s * re[j]
        re[j] = re[i] - a; im[j] = im[i] - b
        re[i] += a; im[i] += b
      }
    }
  }
  if (back) for (let i = 0; i < SIZE; i++) { re[i] /= SIZE; im[i] /= SIZE }
}

// The file: numbers of 16 bits, each table with its own size.
export function pulseNetwork(json, bytes) {
  const { tables, ...about } = JSON.parse(json)
  const all = new Int16Array(bytes)
  const net = { ...about }
  let at = 0
  for (const { name, rows, columns, size } of tables) net[name] = { rows, columns, v: Float64Array.from(all.subarray(at, (at += rows * columns)), (x) => x * size) }
  return net
}
const times = ({ rows, columns, v }, x, out, from = 0) => { // x is a row: x times table
  for (let i = 0; i < rows; i++) {
    const a = x[i]
    if (a) for (let j = 0; j < columns; j++) out[from + j] += a * v[i * columns + j]
  }
  return out
}
const sigmoid = (x) => 1 / (1 + Math.exp(-x))

export class WholePulses {
  // net: pulseNetwork(). own: { person: [4 numbers], life: 1 (size of the chance), noise: 1 (size of the made noise), late: 1 (size of the changes of the period), least: the smallest loudness, 10 dB }. engine: { curves (pulseShapes), returnPhase }. text: for the chance.
  constructor(net, own, engine, text) {
    Object.assign(this, { net, own, engine })
    const { cells } = net
    this.state = new Float64Array(cells)
    const random = randomFrom(text + ' pulses')
    this.random = random
    this.normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
    this.noise = net.ring ||= madeNoise()
    this.at = Math.floor(random() * TAPS)
    this.curves = engine.curves.map(harmonics)
    this.models = Array.from({ length: 49 }, (_, i) => modelHarmonics(0.3 + 0.05 * i, engine.returnPhase))
    this.smooth = null
    this.pulses = new Map()
  }
  // One pulse later. c: what the network sees (`SEEN` in data.py); start: is it the first pulse of a voiced sound? -> { a, late, gain, noise }
  next(c, start) {
    const { net, own, state } = this
    const { cells: H, curves: J, chance, bands, knots } = net
    if (start) state.fill(0)
    const x = Float64Array.from([Math.max(c[0], own.least ?? -4), ...c.slice(1), ...own.person, ...Array.from({ length: chance }, () => (own.life ?? 1) * this.normal())])
    const g = times(net.gx, x, net.gb.v.slice())
    const q = times(net.gh, state, new Float64Array(3 * H))
    for (let k = 0; k < H; k++) {
      const z = sigmoid(g[k] + q[k])
      state[k] = (1 - z) * state[k] + z * Math.tanh(g[2 * H + k] + sigmoid(g[H + k] + q[H + k]) * q[2 * H + k])
    }
    const h = times(net.la, [...state, ...x], net.lb.v.slice()).map(Math.tanh)
    const y = times(net.oa, h, net.ob.v.slice())
    const gain = 0.7 * Math.tanh(y[J + 1])
    return { a: y.slice(0, J).map((v) => v * Math.exp(gain)), late: (own.late ?? 1) * 0.12 * Math.tanh(y[J]), gain, noise: y.slice(J + 2, J + 2 + bands * knots).map((v) => (own.noise ?? 1) * Math.exp(clip(v, -7, 1.5))) }
  }
  // The white pulse in the time from t - 1.02 period to t + 1.02 period, t in the middle of the block. from: the even closing.
  // before, after: the noise of the pulses before and after it.
  white(p, before, after) {
    const { net, noise } = this
    const { curves: J, points: M, knots: Q, bands } = net
    const { T, move, at } = p
    const table = new Float64Array(2 * M + 3)
    for (let j = 0; j < J; j++) {
      const [a, row] = [p.a[j], j * 2 * M]
      for (let i = 0; i < 2 * M; i++) table[i + 1] += a * net.table.v[row + i]
    }
    for (let i = 0; i < 2 * M; i++) table[i + 1] *= 0.5 + 0.5 * Math.cos((Math.PI * (i - M)) / M)
    const re = new Float64Array(SIZE)
    if (this.own.plain) { re[0] = RATE * Math.sqrt(T / 16000); return re }
    const n = Math.ceil(1.02 * T * RATE)
    for (let i = -n; i <= n; i++) {
      const u = (i / RATE / T) * M + M + 1
      const k = Math.floor(u)
      let v = 0
      if (k >= 0 && k < 2 * M + 2) v = table[k] + (u - k) * (table[k + 1] - table[k])
      // The noise is one long sound for all pulses; each one takes it through a window of two periods, and all windows add up to 1.
      const e = (i / RATE + move) / T // against the even closing, periods
      if (e > -1 && e < 1) {
        const [now, next] = e < 0 ? [before || p.noise, p.noise] : [p.noise, after || p.noise]
        const place = (e < 0 ? e + 1 : e) * Q
        const q = Math.min(Q - 1, Math.floor(place))
        const f = place - q
        const window = 0.5 + 0.5 * Math.cos(Math.PI * e)
        const sample = (at + i) & (TAPS - 1)
        for (let b = 0; b < bands; b++) v += window * noise[b][sample] * (now[b * Q + q] * (1 - f) + (q + 1 < Q ? now[b * Q + q + 1] : next[b * Q]) * f)
      }
      re[i & (SIZE - 1)] = v
    }
    return re
  }
  // The smooth spectrum of the old pulse at the frequencies k RATE / SIZE under 4 kHz, ln.
  spectrum({ slack, weights, corner, early = 0, alone, T }) {
    const { curves, models } = this
    const top = Math.min(110, Math.ceil(4000 * T))
    const ln = new Float64Array(top + 2)
    const s = clip((slack - 0.3) / 0.05, 0, 47.999)
    const i = Math.floor(s)
    for (let k = 1; k <= top; k++) {
      let re = 0
      let im = 0
      if (!alone && k < 110) {
        re = weights[0] * (models[i].re[k] + (s - i) * (models[i + 1].re[k] - models[i].re[k]))
        im = weights[0] * (models[i].im[k] + (s - i) * (models[i + 1].im[k] - models[i].im[k]))
      }
      if (k <= 24) for (let j = 0; j < 5; j++) { re += weights[j] * curves[j].re[k]; im += weights[j] * curves[j].im[k] }
      if (corner && k >= CORNERS_FROM) {
        const size = -corner / (2 * Math.PI * k) ** 2
        re += size * Math.cos(2 * Math.PI * k * early)
        im += size * Math.sin(2 * Math.PI * k * early)
      }
      ln[k] = Math.log(Math.sqrt(re * re + im * im) + 1e-9)
    }
    ln[0] = ln[1]
    ln[top + 1] = ln[top]
    const bins = Float64Array.from({ length: BINS }, (_, b) => {
      const h = Math.min(top, ((b * RATE) / SIZE) * T)
      const k = Math.floor(h)
      return ln[k] + (h - k) * (ln[k + 1] - ln[k])
    })
    const { smooth } = this
    if (smooth) for (let b = 0; b < BINS; b++) bins[b] = 0.4 * smooth[b] + 0.6 * bins[b]
    return bins
  }
  // The pulse for the audio thread: { start (s against the closing), data }. The white source has the power 1 at 16,000 samples in a
  // second; the old pulses have a harmonic c each 1 / T Hz, so the power there is c^2 T for each Hz.
  shape(p, before, after, start) {
    if (start) this.smooth = null
    const ln = (this.smooth = this.spectrum(p))
    const re = new Float64Array(SIZE)
    const im = new Float64Array(SIZE)
    for (let k = 0; k <= SIZE / 2; k++) re[k] = re[(SIZE - k) & (SIZE - 1)] = ln[Math.min(k, BINS - 1)]
    fourier(re, im, true) // the cepstrum
    for (let k = 1; k < SIZE / 2; k++) { re[k] *= 2; re[SIZE - k] = 0 }
    im.fill(0)
    fourier(re, im)
    const x = this.white(p, before, after)
    const y = new Float64Array(SIZE)
    fourier(x, y)
    const scale = Math.sqrt(p.T * 16000)
    for (let k = 0; k <= SIZE / 2; k++) {
      const hz = (k * RATE) / SIZE
      const f = hz >= CUT[1] ? 0 : hz <= CUT[0] ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (hz - CUT[0])) / (CUT[1] - CUT[0]))
      const size = f * Math.exp(re[k]) * scale
      const [c, s] = [size * Math.cos(im[k]), size * Math.sin(im[k])]
      const [a, b] = [x[k], y[k]]
      x[k] = -(a * c - b * s)
      y[k] = -(a * s + b * c)
      if (k && k < SIZE / 2) { x[SIZE - k] = x[k]; y[SIZE - k] = -y[k] }
    }
    fourier(x, y, true)
    const first = -Math.ceil((1.02 * p.T + 0.001) * RATE)
    const last = Math.min(SIZE + first - 1, Math.ceil((1.02 * p.T + TAIL) * RATE))
    const fade = 0.003 * RATE
    const data = Float32Array.from({ length: last - first + 1 }, (_, i) => x[(i + first) & (SIZE - 1)] * Math.min(1, (last - first - i) / fade))
    return { start: first / RATE, data }
  }
  // The place in the ring of noise for a pulse at the time t (s), whole samples.
  place(t) {
    return (this.at + Math.round(t * RATE)) & (TAPS - 1)
  }
}
const BINS = Math.ceil((4000 * SIZE) / RATE)

// 257 points of one period -> harmonics c with curve(u) = sum of re cos + im sin ... as complex numbers: value = 2 Re(sum c exp(i 2 pi k u)).
function harmonics(curve) {
  const re = new Float64Array(110)
  const im = new Float64Array(110)
  const n = curve.length - 1
  for (let k = 1; k <= 24; k++) for (let i = 0; i < n; i++) {
    re[k] += (curve[i] * Math.cos((2 * Math.PI * k * i) / n)) / n
    im[k] -= (curve[i] * Math.sin((2 * Math.PI * k * i) / n)) / n
  }
  return { re, im }
}
// The harmonics of the model of Liljencrants and Fant; the closing is at u = 0.
function modelHarmonics(slack, returnPhase) {
  const shape = pulseShape(slack, returnPhase)
  const n = 1024
  const re = new Float64Array(SIZE)
  const im = new Float64Array(SIZE)
  for (let i = 0; i < n; i++) re[i] = pulseAt(shape, (i / n + shape.closes) % 1) / n
  fourier(re, im)
  return { re: re.slice(0, 110), im: im.slice(0, 110) }
}
// White noise in three bands, a ring of TAPS samples. The power in a band is as in white noise of the power 1 at 8 kHz.
function madeNoise() {
  const random = randomFrom('the noise of the folds')
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const half = 192
  return EDGES.map(([from, to]) => {
    const e = Float64Array.from({ length: TAPS }, normal)
    const [a, b] = [from / RATE, to / RATE]
    const h = Float64Array.from({ length: 2 * half + 1 }, (_, i) => {
      const t = i - half
      const wave = t ? (Math.sin(2 * Math.PI * b * t) - Math.sin(2 * Math.PI * a * t)) / (Math.PI * t) : 2 * (b - a)
      return wave * (0.54 + 0.46 * Math.cos((Math.PI * t) / half)) * Math.sqrt(RATE / 8000)
    })
    return Float32Array.from({ length: TAPS }, (_, i) => {
      let s = 0
      for (let j = -half; j <= half; j++) s += h[j + half] * e[(i + j) & (TAPS - 1)]
      return s
    })
  })
}
