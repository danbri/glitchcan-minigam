// Geckospeach: a small learned correction of the sound. An option: only for a person that has `correct`.
//
// This part is NOT physics. The folds, the noises and the tube make the sound as always. A small network that listened to one
// made voice (Kokoro am_michael) says for each pulse of the folds how strong and how late each part of its spectrum should be,
// and how strong the noise at four places between two pulses. We change the pulse and the noise before they go into the tube.
//
//   Corrector    page: the picture, the tracks and the pulses -> 144 numbers for each pulse
//   PulseFilter  audio thread: uses these numbers
//
// How it learned, the same in Python, and what it is worth: research/learned-correction-20261230/README.md

export const NUMBERS = 144 // for each pulse: 32 sizes and 16 phases of the pulse, then 4 times 24 sizes of the noise
const [BANDS, PHASES, NOISE] = [32, 16, 24]
const STEP = 0.01 // s
const END = 30 // steps: so far before its end the network knows that the voice ends
const clip = (x, a, b) => Math.max(a, Math.min(b, x))

// ==== 1. The network ====

export class CorrectionNet {
  // about: { names: of the tracks that it sees, mean, deviation: of its 73 inputs, layers: [{ name, rows, columns, scale }], much }
  // numbers: Int8Array, all layers one after the other. scale: for each column, or for each row of a layer over time.
  // raise: added to the level of each pulse (ln), so that a weaker voice comes into the range of the inputs.
  // stretch: for a body that is so many times as long as the one it learned with: the places of its numbers move up by 1 / stretch.
  // For sounds with voice, over 1 kHz: pulses, noise: ln that is added to all sizes there. sharp: for the audio thread,
  // the sharp closing of the folds (class Closing of geckospeach-core.js), or nothing.
  // bright: dB over 1 kHz, for a person with `clear: true`.
  constructor({ names, mean, deviation, layers, much = 1, raise = 0, stretch = 1, pulses = 0, noise = 0, sharp = null, bright = 0 }, numbers) {
    Object.assign(this, { names, mean, deviation, much, raise, sharp, bright })
    this.places = stretch === 1 ? null : [BANDS, PHASES, NOISE, NOISE, NOISE, NOISE].map((n) => movedPlaces(n, stretch))
    const over = (count, size) => Array.from({ length: count }, (_, j) => size * clip((bandAt(j, count) - 900) / 300, 0, 1))
    this.more = [...over(BANDS, pulses), ...new Array(PHASES).fill(0), ...over(NOISE, noise), ...over(NOISE, noise), ...over(NOISE, noise), ...over(NOISE, noise)]
    let at = 0
    for (const { name, rows, columns, scale } of layers) {
      const w = new Float32Array(rows * columns)
      for (let i = 0; i < w.length; i++) w[i] = numbers[at++] * scale[i % columns]
      const inputs = rows - 1 // the last row is the constant
      const turned = Float32Array.from({ length: inputs * columns }, (_, i) => w[(i % inputs) * columns + Math.floor(i / inputs)])
      this[name] = { columns, w, inputs, turned, constant: w.slice(inputs * columns) }
    }
  }
  // x times the matrix `name`, plus a constant. Most time goes here: four outputs at once.
  dense(name, x) {
    const { inputs, columns, turned, constant } = this[name]
    const y = new Float32Array(columns)
    for (let j = 0; j < columns; j += 4) {
      const p = j * inputs, q = p + inputs, r = q + inputs, s = r + inputs
      let a = 0, b = 0, c = 0, d = 0
      for (let i = 0; i < inputs; i++) {
        const v = x[i]
        a += v * turned[p + i]
        b += v * turned[q + i]
        c += v * turned[r + i]
        d += v * turned[s + i]
      }
      y[j] = a + constant[j]
      y[j + 1] = b + constant[j + 1]
      y[j + 2] = c + constant[j + 2]
      y[j + 3] = d + constant[j + 3]
    }
    return y
  }
  // Seven steps from step i on, each channel by itself.
  over(name, steps, i) {
    const { columns, w } = this[name]
    const y = new Float32Array(columns)
    for (let k = 0, p = 0; k < 7; k++) {
      const x = steps[i + k]
      for (let j = 0; j < columns; j++, p++) y[j] += x[j] * w[p]
    }
    return y
  }
}
const bend = (x) => {
  for (let i = 0; i < x.length; i++) if (x[i] < 0) x[i] *= 0.1
  return x
}

// Steps of 10 ms and pulses come in. The numbers of a pulse come out as soon as 0.42 s after it are known.
export class Corrector {
  // clear: a fixed colour of the person. true: dB over 1 kHz from the file of the correction; or [[Hz, dB], ...], straight lines between them.
  // dial: the network hears pulses so many times as slow: with the pitch that the user chose, it hears the pitch of the person.
  constructor(net, clear = null, dial = 1) {
    this.net = net
    this.dial = dial
    this.colour = clear ? colourOf(clear === true ? [[700, 0], [1300, net.bright]] : clear) : null
    this.inputs = [] // for each step
    this.steps = 0
    this.pulses = [] // { time, slack, level, period, tone, voiced }
    this.ready = 0 // pulses that have a period
    this.voice = [] // for each step
    this.full = 0 // steps with all inputs
    this.done = 0 // pulses with numbers
    this.near = 0
    this.layers = [[], [], [], [], []] // layer d starts 12 - 3 d steps before the sound
  }
  // picture: 40 numbers. valueOf: the track of this name at this step.
  addStep(picture, valueOf) {
    const { names, mean } = this.net
    const x = new Float32Array(mean.length)
    x.set(picture)
    names.forEach((name, j) => {
      const v = valueOf(name)
      x[40 + j] = Math.max(-12, name === 'fc' || name === 'pk' ? Math.log(Math.max(50, v)) : v)
    })
    this.inputs[this.steps++] = x
  }
  // calm: 0 to 1: how much of the balance of loud pulses (more pulse, less noise over 1 kHz) this pulse gets too, if it is weak.
  addPulse(time, slack, level, calm = 0) {
    this.pulses.push({ time, slack, level: level + this.net.raise, calm })
  }
  // The value `key` of the pulses at time t, on a straight line between two pulses.
  between(t, key) {
    const { pulses } = this
    let k = this.near
    while (k > 0 && pulses[k].time > t) k--
    while (k < this.ready - 1 && pulses[k + 1].time <= t) k++
    this.near = k
    const [a, b] = [pulses[k], pulses[k + 1]]
    if (k + 1 >= this.ready || t <= a.time) return a[key]
    return a[key] + ((t - a.time) / (b.time - a.time)) * (b[key] - a[key])
  }
  // The numbers of the pulses that can be known now. last: no more steps and pulses will come.
  next(last = false) {
    const { pulses, inputs, net, voice, layers } = this
    for (const n = pulses.length - (last ? 0 : 1); this.ready < n; this.ready++) {
      const p = pulses[this.ready]
      const after = pulses[this.ready + 1]
      p.period = clip(after ? after.time - p.time : 0.009, 0.002, 0.02)
      p.seen = p.period * this.dial
      p.tone = Math.log(p.seen / 0.009)
      p.voiced = Math.min(1, 5 * Math.exp(clip(p.level, -12, 3)))
    }
    const none = { first: this.done, values: new Float32Array(0) }
    if (!this.ready) return none
    const known = last ? this.steps : Math.min(this.steps, Math.floor(pulses[this.ready - 1].time / STEP))
    for (let i = voice.length; i < known; i++) {
      const voiced = this.between(i * STEP, 'voiced')
      const since = voiced > 0.5 ? (voice[i - 1]?.since ?? 0) + 1 : 0
      voice.push({ voiced, since })
    }
    for (const n = last ? known : known - END; this.full < n; this.full++) {
      const i = this.full
      const t = i * STEP
      const x = inputs[i]
      let left = 0
      while (left < END && voice[i + left]?.voiced > 0.5) left++
      const more = [4 * Math.log(this.between(t, 'seen') / 0.009), voice[i].voiced, Math.min(voice[i].since, 30) / 10, left / 10, this.between(t, 'slack'), clip(this.between(t, 'level'), -6, 3)]
      x.set(more, x.length - 6)
      for (let j = 0; j < x.length; j++) x[j] = clip((x[j] - net.mean[j]) / net.deviation[j], -4, 4)
    }
    if (!this.full) return none
    // The layers. Before the first step and after the last one the input stays as it is there.
    const [first, ...others] = layers
    const end = last ? this.steps + 26 : this.full + 12
    while (first.length < end) first.push(net.dense('in', inputs[clip(first.length - 12, 0, this.full - 1)]))
    others.forEach((now, d) => {
      const before = layers[d]
      while (now.length + 7 <= before.length) {
        const i = now.length
        const x = net.over('over' + d, before, i)
        if (d) {
          const more = net.dense('down' + d, bend(net.dense('up' + d, x)))
          for (let j = 0; j < more.length; j++) x[j] = before[i + 3][j] + more[j]
        }
        now.push(x)
        before[i - 1] = null // its memory is free again
      }
    })
    const heard = layers[4]
    const out = []
    for (; this.done < this.ready - (last ? 0 : 1); this.done++) {
      const u = Math.max(0, pulses[this.done].time / STEP)
      const i = Math.floor(u)
      if (!heard[i + 1]) break
      const y = this.numbersOf(this.done, heard[i], heard[i + 1], u - i)
      out.push(this.colour ? y.map((v, j) => v + this.colour[j]) : y)
    }
    const values = new Float32Array(NUMBERS * out.length)
    out.forEach((v, k) => values.set(v, NUMBERS * k))
    return { first: this.done - out.length, values }
  }
  moved(y) {
    const { places } = this.net
    if (!places) return y
    let from = 0
    return y.constructor.from(places.flatMap((line) => {
      const own = y.subarray(from, (from += line.length))
      return line.map((u) => { const i = Math.min(own.length - 2, Math.floor(u)); return own[i] + (u - i) * (own[i + 1] - own[i]) })
    }))
  }
  numbersOf(k, a, b, f) {
    const { net, pulses } = this
    const [p, q, r] = [pulses[k], pulses[k - 1] || pulses[k], pulses[k + 1] || pulses[k]]
    const against = (key) => p[key] - 0.5 * (q[key] + (r[key] ?? p[key])) // this pulse against its two neighbours
    const x = new Float32Array(a.length + 6)
    for (let j = 0; j < a.length; j++) x[j] = a[j] * (1 - f) + b[j] * f
    x.set([4 * p.tone, clip(40 * against('tone'), -4, 4), p.slack, clip(p.level, -6, 3), clip(4 * against('level'), -4, 4), p.voiced], a.length)
    const y = new Float32Array(NUMBERS)
    y.set(net.dense('pulse2', bend(net.dense('pulse1', x))))
    y.set(net.dense('noise2', bend(net.dense('noise1', x))), BANDS + PHASES)
    // The sizes as ln, not over 3; the phases as angles.
    const voiced = clip(2 * p.voiced - 0.5, 0, 1)
    const quiet = p.calm ? Math.max(voiced, p.calm * clip(5 * p.voiced - 0.25, 0, 1)) : voiced
    return this.moved(y).map((v, j) => (j < BANDS || j >= BANDS + PHASES ? 3 * Math.tanh((net.much * v + quiet * net.more[j]) / 3) : 3 * net.much * v))
  }
}

// The numbers that a colour adds: ln, for the sizes of the pulse and of the four noises.
function colourOf(points) {
  const dB = (hz) => {
    const k = points.findIndex(([x]) => x > hz)
    if (k <= 0) return (k ? points.at(-1) : points[0])[1]
    const [[a, p], [b, q]] = [points[k - 1], points[k]]
    return p + ((hz - a) / (b - a)) * (q - p)
  }
  const line = (count) => Array.from({ length: count }, (_, j) => dB(bandAt(j, count)) / 8.686)
  const noise = line(NOISE)
  return [...line(BANDS), ...new Array(PHASES).fill(0), ...noise, ...noise, ...noise, ...noise]
}

// For each of n places of a line of numbers: where on the line of the shorter body it is.
function movedPlaces(n, stretch) {
  const [low, high] = [mel(60), mel(7600)]
  return Array.from({ length: n }, (_, j) => {
    const hz = 700 * (10 ** ((low + (j / (n - 1)) * (high - low)) / 2595) - 1)
    return clip(((mel(hz * stretch) - low) / (high - low)) * (n - 1), 0, n - 1)
  })
}

// ==== 2. The filter ====

// The pulses (one stream) and the noises (two streams with the same numbers) come in sample by sample and leave `late` samples later.
export class PulseFilter {
  constructor(fs) {
    const times = fs / 16000 // it learned at 16,000 samples in a second
    this.fs = fs
    this.half = Math.round(288 * times) // the longest half of a piece round a pulse, samples
    this.quarter = Math.round(80 * times) // and round a place of the noise
    this.long = new Fourier(powerOf2((times > 1 ? 680 : 1024) * times))
    this.short = new Fourier(powerOf2((times > 1 ? 340 : 512) * times))
    this.late = this.half + this.long.n / 2
    this.sizes = lines(BANDS, this.long.n, fs)
    this.phases = lines(PHASES, this.long.n, fs, 7600)
    this.noises = lines(NOISE, this.short.n, fs)
    const ring = 2 * this.long.n
    for (const k of ['pulseIn', 'breathIn', 'hissIn', 'pulseOut', 'breathOut', 'hissOut']) this[k] = new Float32Array(ring)
    this.mask = ring - 1
    this.values = new Float32Array(0)
    this.now = 0 // samples that came in
    this.k = 0 // the next pulse
    this.place = 0 // the next place of the noise
    this.due = this.dueNoise = -Infinity
    this.pulse = this.breath = this.hiss = 0
  }
  add({ first, values }) {
    const n = NUMBERS * first + values.length
    if (n > this.values.length) {
      const more = new Float32Array(2 * n)
      more.set(this.values)
      this.values = more
    }
    this.values.set(values, NUMBERS * first)
  }
  // One sample in. Then this.pulse, .breath and .hiss are the corrected samples from `late` samples before.
  run(pulse, breath, hiss, times) {
    const { mask } = this
    const i = this.now & mask
    this.pulseIn[i] = pulse
    this.breathIn[i] = breath
    this.hissIn[i] = hiss
    this.now++
    while (this.now >= this.due && this.onePulse(times));
    while (this.now >= this.dueNoise && this.oneNoise(times));
    const j = (this.now - 1 - this.late) & mask
    this.pulse = this.pulseOut[j]
    this.breath = this.breathOut[j]
    this.hiss = this.hissOut[j]
    this.pulseOut[j] = this.breathOut[j] = this.hissOut[j] = 0
  }
  // The period after pulse k, samples.
  period(times, k) {
    k = Math.max(0, k)
    return k + 1 < times.length ? (times[k + 1] - times[k]) * this.fs : (140 * this.fs) / 16000
  }
  onePulse(times) {
    const { k, half, long, sizes, phases, mask, values } = this
    if (k >= times.length) return false
    const at = times[k] * this.fs
    const middle = Math.round(at)
    this.due = middle + half
    if (this.now < this.due) return false
    const { re, im, n } = long
    re.fill(0)
    im.fill(0)
    this.piece(this.pulseIn, null, re, null, n, half, at, this.period(times, k - 1), this.period(times, k))
    long.run()
    // A real sound has two equal halves of the spectrum: half of it is enough.
    const v = NUMBERS * k
    let [c, s0] = [1, 0]
    for (let i = 0; i <= n / 2; i++) {
      if (i <= sizes.end) {
        const size = Math.exp(sizes.much[i] * onLine(values, v, sizes, i))
        const turn = onLine(values, v + BANDS, phases, i)
        c = size * Math.cos(turn)
        s0 = size * Math.sin(turn)
      }
      const s = i && i < n / 2 ? s0 : 0
      const [a, b] = [re[i] * c - im[i] * s, re[i] * s + im[i] * c]
      const twice = i && i < n / 2 ? 2 : 1
      re[i] = twice * a
      im[i] = twice * -b // the other way round: back to a sound
    }
    re.fill(0, n / 2 + 1)
    im.fill(0, n / 2 + 1)
    long.run()
    for (let i = 0, j = middle - n / 2; i < n; i++, j++) this.pulseOut[j & mask] += re[i] / n
    this.k++
    this.due = -Infinity
    return true
  }
  oneNoise(times) {
    const { place, quarter, short, noises, mask, values } = this
    const k = place >> 2
    if (k >= times.length) return false
    const T = this.period(times, k) / 4
    const at = times[k] * this.fs + (place & 3) * T
    const middle = Math.round(at)
    this.dueNoise = middle + quarter
    if (this.now < this.dueNoise) return false
    const { re, im, n } = short
    re.fill(0)
    im.fill(0)
    this.piece(this.breathIn, this.hissIn, re, im, n, quarter, at, place & 3 ? T : this.period(times, k - 1) / 4, T)
    short.run()
    const v = NUMBERS * k + BANDS + PHASES + NOISE * (place & 3)
    let size = 1
    for (let i = 0; i <= n / 2; i++) {
      if (i <= noises.end) size = Math.exp(noises.much[i] * onLine(values, v, noises, i)) / n
      const j = (n - i) & (n - 1)
      re[i] *= size
      im[i] *= -size
      if (j === i) continue
      re[j] *= size
      im[j] *= -size
    }
    short.run()
    for (let i = 0, j = middle - n / 2; i < n; i++, j++) {
      this.breathOut[j & mask] += re[i]
      this.hissOut[j & mask] -= im[i]
    }
    this.place++
    this.dueNoise = -Infinity
    return true
  }
  // A piece of one or two streams round the time `at`: it rises from the place before and falls to the place after.
  piece(from, from2, re, im, n, half, at, before, after) {
    const middle = Math.round(at)
    const { mask } = this
    const side = (first, last, period) => {
      if (last < first) return
      // cos of the next sample from the two before it: much faster than Math.cos
      const turn = Math.PI / period
      const twice = 2 * Math.cos(turn)
      let now = Math.cos(turn * (middle + first - at))
      let old = Math.cos(turn * (middle + first - 1 - at))
      for (let i = first; i <= last; i++) {
        const w = 0.5 + 0.5 * now
        const j = (middle + i) & mask
        re[n / 2 + i] = w * from[j]
        if (im) im[n / 2 + i] = w * from2[j]
        const next = twice * now - old
        old = now
        now = next
      }
    }
    const d = at - middle
    const turnAt = Math.ceil(d) // the first sample at or after the time `at`
    side(Math.max(-half, -middle, Math.floor(d - before) + 1), turnAt - 1, before)
    side(turnAt, Math.min(half - 1, Math.ceil(d + after) - 1), after)
  }
}
const powerOf2 = (x) => 2 ** Math.ceil(Math.log2(x) - 1e-9)
const mel = (hz) => 2595 * Math.log10(1 + hz / 700)
// The frequency of number j of `count` numbers at even places of the scale of the ear, 60 to 7600 Hz.
const bandAt = (j, count) => 700 * (10 ** ((mel(60) + (j / (count - 1)) * (mel(7600) - mel(60))) / 2595) - 1)
// For each frequency of a spectrum: between which two of `count` numbers it is, and where. The numbers are at even places of the scale of the ear, 60 to 7600 Hz.
// The network heard nothing over 7.3 kHz. Over that, a size goes back to no change at 9.5 kHz (`much`), and a phase stays.
const [LEARNED, NOTHING] = [7300, 9500] // Hz
function lines(count, n, fs, top = LEARNED) {
  const at = new Uint8Array(n / 2 + 1)
  const part = new Float64Array(n / 2 + 1)
  const much = new Float64Array(n / 2 + 1)
  for (let i = 0; i <= n / 2; i++) {
    const hz = (i * fs) / n
    const u = clip((mel(Math.min(hz, top)) - mel(60)) / (mel(7600) - mel(60)), 0, 1) * (count - 1)
    at[i] = Math.min(count - 2, Math.floor(u))
    part[i] = u - at[i]
    much[i] = clip((NOTHING - hz) / (NOTHING - LEARNED), 0, 1)
  }
  return { at, part, much, end: Math.min(n / 2, Math.ceil((NOTHING * n) / fs) + 1) }
}
const onLine = (values, from, { at, part }, i) => {
  const a = values[from + at[i]]
  return a + part[i] * (values[from + at[i] + 1] - a)
}

// The fast Fourier transform, forward, in place. n: a power of 2.
class Fourier {
  constructor(n) {
    this.n = n
    this.re = new Float64Array(n)
    this.im = new Float64Array(n)
    this.cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n))
    this.sin = Float64Array.from({ length: n / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / n))
    const bits = Math.log2(n)
    this.swaps = []
    for (let i = 0; i < n; i++) {
      let j = 0
      for (let b = 0; b < bits; b++) j |= ((i >> b) & 1) << (bits - 1 - b)
      if (j > i) this.swaps.push(i, j)
    }
    this.swaps = Uint16Array.from(this.swaps)
  }
  // Two rounds of two at once: so each number is read and written half as often.
  run() {
    const { n, re, im, cos, sin, swaps } = this
    for (let s = 0; s < swaps.length; s += 2) {
      const i = swaps[s], j = swaps[s + 1]
      const a = re[i], b = im[i]
      re[i] = re[j]
      im[i] = im[j]
      re[j] = a
      im[j] = b
    }
    let size = 1
    if (Math.log2(n) % 2) {
      for (let i = 0; i < n; i += 2) {
        const a = re[i + 1], b = im[i + 1]
        re[i + 1] = re[i] - a
        im[i + 1] = im[i] - b
        re[i] += a
        im[i] += b
      }
      size = 2
    }
    for (; size < n; size *= 4) {
      const step = n / (4 * size)
      for (let k = 0; k < size; k++) {
        // the turns: w2 for the second quarter, w1 for the third, w1 w2 for the fourth
        const c1 = cos[k * step], s1 = sin[k * step]
        const c2 = cos[2 * k * step], s2 = sin[2 * k * step]
        const c3 = c1 * c2 - s1 * s2, s3 = c1 * s2 + s1 * c2
        for (let i0 = k; i0 < n; i0 += 4 * size) {
          const i1 = i0 + size, i2 = i1 + size, i3 = i2 + size
          const ar = re[i0], ai = im[i0]
          const br = re[i1] * c2 - im[i1] * s2, bi = re[i1] * s2 + im[i1] * c2
          const cr = re[i2] * c1 - im[i2] * s1, ci = re[i2] * s1 + im[i2] * c1
          const dr = re[i3] * c3 - im[i3] * s3, di = re[i3] * s3 + im[i3] * c3
          const pr = ar + br, pi = ai + bi, qr = ar - br, qi = ai - bi
          const ur = cr + dr, ui = ci + di, vr = cr - dr, vi = ci - di
          re[i0] = pr + ur
          im[i0] = pi + ui
          re[i2] = pr - ur
          im[i2] = pi - ui
          re[i1] = qr + vi
          im[i1] = qi - vr
          re[i3] = qr - vi
          im[i3] = qi + vr
        }
      }
    }
  }
}
