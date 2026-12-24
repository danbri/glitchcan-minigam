// A chain of Web Audio nodes between the voice and the loudspeaker: softening, microphone, room, room tone.
//
//   const p = polish(ctx)
//   p.output.connect(ctx.destination)
//   const v = await NetVoice.create({ context: ctx, voice: 'man3', destination: p.input })
//   p.set('room', 0.4)          // PARAMS has all names, labels, ranges
//
// All parameters start at 0. Then input goes directly to output and the samples do not change. A part that is at 0 has no nodes in the path.
// The loudness of man 3 stays nearly the same for all values (middle of a full loudspeaker and a phone), so that a listener compares the colour and not the level.
// Numbers and reasons: research/polish-20261224/README.md.

export const PARAMS = {
  room: { label: 'Room', min: 0, max: 1, step: 0.05, value: 0, hint: 'how much of the room you hear' },
  size: { label: 'Room size', min: 0, max: 1, step: 0.05, value: 0.4, hint: 'small and dry to large and long; only with Room' },
  near: { label: 'Nearness', min: -6, max: 12, step: 1, value: 0, hint: 'dB of low sound, as with a microphone near the mouth' },
  presence: { label: 'Presence', min: -12, max: 9, step: 1, value: 0, hint: 'dB at 3.2 kHz: soft or clear' },
  top: { label: 'Top', min: -18, max: 6, step: 1, value: 0, hint: 'dB over 4.5 kHz: dark or bright' },
  soft: { label: 'Softening', min: 0, max: 1, step: 0.05, value: 0, hint: 'compressor and gentle saturation' },
  tone: { label: 'Room tone', min: 0, max: 1, step: 0.05, value: 0, hint: 'quiet noise of a room while he speaks, -74 to -44 dB' },
}

// Share of the loudness of man 3 (rate 1.3, pitch 0.8; K-weighted power, sum 1) in third octaves.
const FREQ = Float32Array.from({ length: 21 }, (_, i) => 80 * 2 ** (i / 3))
const LOUD = [3.8, 9.6, 9.5, 71.8, 124.4, 61.1, 109.6, 166.4, 133.9, 47.6, 17.6, 24.8, 24.6, 13.8, 5.9, 20.8, 43.8, 27.8, 54.1, 27.7, 1.3].map((v) => v / 1000)
// dB that `soft` adds to man 3 at 0, 0.25 .. 1 (measured with tools/polish-render.mjs)
const SOFT_DB = [0, 3.3, 4.2, 3.7, 2.7]
// The same behind the loudspeaker of a phone (high-pass 400 Hz of 4th order, resonances of 5 dB at 1 and 3.2 kHz).
const PHONE = LOUD.map((v, i) => {
  const hump = (f) => 10 ** (0.5 * Math.exp(-(((Math.log2(FREQ[i] / f)) / 0.45) ** 2)))
  return (v * hump(1000) * hump(3200)) / (1 + (400 / FREQ[i]) ** 8)
})
const db = (v) => 10 ** (v / 20)
const between = (a, x) => {
  const i = Math.min(a.length - 2, Math.floor(x * (a.length - 1)))
  return a[i] + (a[i + 1] - a[i]) * (x * (a.length - 1) - i)
}
function random(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Response of a furnished room without the direct sound, one channel for each ear, energy 1 for each ear. Three bands (under 500 Hz, middle, over 3 kHz):
// image sources of a box up to 45 ms, then noise that dies away; the high band dies two times as fast.
export function roomResponse(rate, size) {
  const L = [2.4 + 4 * size, 2 + 3 * size, 2.3 + 0.5 * size]
  const rt = 0.18 + 0.4 * size
  const RT = [rt * 1.1, rt, rt * 0.55]
  const mean = (4 * L[0] * L[1] * L[2]) / (2 * (L[0] * L[1] + L[1] * L[2] + L[0] * L[2]))
  const wall = RT.map((t) => Math.exp((-6.9 * mean) / (343 * t))) // what a wave keeps at each wall
  const mouth = [L[0] * 0.31, L[1] * 0.42, 1.25]
  const n = Math.ceil(rate * rt * 1.15)
  const early = 0.045
  const cut = [500, 3000, 90].map((f) => 1 - Math.exp((-2 * Math.PI * f) / rate))
  const rnd = random(11)
  return [-0.09, 0.09].map((ear) => {
    const head = [mouth[0] + 0.75, mouth[1] + 0.2 + ear, 1.2]
    const d0 = Math.hypot(...head.map((h, i) => h - mouth[i]))
    const band = wall.map(() => new Float32Array(n))
    const reach = early * 343 + d0
    const N = L.map((l) => Math.ceil(reach / (2 * l)))
    for (let x = -N[0]; x <= N[0]; x++) for (let y = -N[1]; y <= N[1]; y++) for (let z = -N[2]; z <= N[2]; z++) for (let m = 0; m < 8; m++) {
      const k = [x, y, z]
      const flip = [m & 1, (m >> 1) & 1, m >> 2]
      const order = k.reduce((s, q, i) => s + Math.abs(2 * q - flip[i]), 0)
      if (!order) continue
      const d = Math.hypot(...k.map((q, i) => 2 * q * L[i] + (flip[i] ? -1 : 1) * mouth[i] - head[i]))
      const t = (d - d0) / 343
      if (t >= early) continue
      const at = t * rate
      const i = Math.floor(at)
      const fade = Math.min(1, (early - t) / 0.02)
      for (let b = 0; b < 3; b++) {
        const a = (d0 / d) * wall[b] ** order * Math.sqrt(fade)
        band[b][i] += a * (1 - at + i)
        band[b][i + 1] += a * (at - i)
      }
    }
    const from = Math.round(0.02 * rate)
    const to = Math.round(0.03 * rate)
    const out = new Float32Array(n)
    for (let b = 0; b < 3; b++) {
      let e = 0
      for (let i = from; i < to; i++) e += band[b][i] ** 2
      const level = Math.sqrt((3 * e) / (to - from)) // of noise between -1 and 1
      for (let i = Math.round(0.025 * rate); i < n; i++) {
        const t = i / rate
        band[b][i] += level * (2 * rnd() - 1) * Math.exp((-6.9 * (t - 0.025)) / RT[b]) * Math.sqrt(Math.min(1, (t - 0.025) / 0.02)) * Math.min(1, (n - i) / (0.02 * rate))
      }
    }
    // the bands are cut out of the three responses with filters of two poles that add up to the full sound
    const s = [...band, 0].map(() => [0, 0, 0, 0, 0, 0])
    const under = (b, c, x) => {
      const q = s[b]
      q[2 * c] += cut[c] * (x - q[2 * c])
      return (q[2 * c + 1] += cut[c] * (q[2 * c] - q[2 * c + 1]))
    }
    let e = 0
    for (let i = 0; i < n; i++) {
      const [lo, mid, hi] = [band[0][i], band[1][i], band[2][i]]
      const y = under(0, 0, lo) + (under(1, 1, mid) - under(1, 0, mid)) + (hi - under(2, 1, hi))
      out[i] = y - under(3, 2, y) // no boom under 90 Hz
      e += out[i] ** 2
    }
    const g = 1 / Math.sqrt(e)
    return out.map((v) => v * g)
  })
}

function curve(f, n = 4097) {
  return Float32Array.from({ length: n }, (_, i) => f((2 * i) / (n - 1) - 1))
}

export function polish(ctx) {
  const v = Object.fromEntries(Object.entries(PARAMS).map(([k, p]) => [k, p.value]))
  const gain = (g = 1) => {
    const n = ctx.createGain()
    n.gain.value = g
    return n
  }
  const filter = (type, f, Q) => {
    const n = ctx.createBiquadFilter()
    n.type = type
    n.frequency.value = f
    if (Q) n.Q.value = Q
    n.gain.value = 0
    return n
  }
  const input = gain()
  const output = gain()
  // softening
  const press = ctx.createDynamicsCompressor()
  press.knee.value = 12
  press.attack.value = 0.01
  press.release.value = 0.2
  const drive = gain()
  const bend = ctx.createWaveShaper()
  bend.oversample = '2x'
  bend.curve = curve((x) => (Math.tanh(4 * x + 0.25) - Math.tanh(0.25)) / (4 * (1 - Math.tanh(0.25) ** 2))) // a small offset: even harmonics too
  const undrive = gain()
  const block = filter('highpass', 25, -3)
  press.connect(drive).connect(bend).connect(undrive).connect(block)
  // microphone
  const mic = { near: filter('lowshelf', 400), presence: filter('peaking', 3200, 1), top: filter('highshelf', 4500) }
  const probe = { near: filter('lowshelf', 400), presence: filter('peaking', 3200, 1), top: filter('highshelf', 4500) }
  // level, room and room tone meet in `sum`
  const level = gain()
  const wet = gain(0)
  const sum = gain()
  const guard = ctx.createWaveShaper() // straight to 0.8, then bends; never over 0.98
  guard.curve = curve((x) => Math.sign(x) * (Math.abs(x) < 0.8 ? Math.abs(x) : 0.8 + 0.18 * Math.tanh((Math.abs(x) - 0.8) / 0.18)))
  let echo = null
  let echoSize = -1
  let hiss = null // { source, gate, level }
  let path = 'none'
  let wait = null

  const live = () => ctx.state === 'running'
  let atOnce = false
  const to = (param, x) => (live() && !atOnce ? param.setTargetAtTime(x, ctx.currentTime, 0.02) : (param.value = x))

  // Noise of a quiet room (6 dB softer for each octave over 200 Hz), different at the two ears. It opens with the voice and closes about one second after it.
  function makeHiss() {
    const n = Math.round(5 * ctx.sampleRate)
    const lap = Math.round(0.5 * ctx.sampleRate)
    const buffer = ctx.createBuffer(2, n, ctx.sampleRate)
    const a = 1 - Math.exp((-2 * Math.PI * 200) / ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const rnd = random(5 + c)
      const y = new Float32Array(n + lap)
      let s = 0
      let e = 0
      for (let i = 0; i < y.length; i++) {
        const w = 2 * rnd() - 1
        y[i] = (s += a * (w - s)) + 0.02 * w
        e += y[i] ** 2
      }
      const g = Math.sqrt(y.length / e)
      const d = buffer.getChannelData(c)
      for (let i = 0; i < n; i++) d[i] = g * (i < lap ? y[i] * Math.sqrt(i / lap) + y[n + i] * Math.sqrt(1 - i / lap) : y[i])
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const heard = ctx.createWaveShaper() // 1 where there is sound
    heard.curve = curve((x) => (Math.abs(x) > 0.004 ? 1 : 0))
    // The share of the last two seconds with sound. Not a lowpass of 0.5 Hz: a biquad node has 32-bit coefficients and goes away from zero there.
    const past = ctx.createConvolver()
    past.normalize = false
    const long = Math.round(2 * ctx.sampleRate)
    const w = ctx.createBuffer(1, long, ctx.sampleRate)
    w.copyToChannel(Float32Array.from({ length: long }, (_, i) => (3 / long) * (1 - i / long) ** 2), 0)
    past.buffer = w
    const open = ctx.createWaveShaper()
    open.curve = curve((x) => Math.min(1, Math.max(0, (x - 0.03) / 0.07)))
    const gate = gain(0)
    heard.connect(past).connect(open).connect(gate.gain)
    const lev = gain(0)
    source.connect(gate).connect(lev)
    source.start()
    return { heard, lev }
  }

  let safe = false
  const parts = () => {
    const on = [v.soft > 0 && 'soft', ...Object.keys(mic).filter((k) => v[k] !== 0), v.room > 0 && 'room', v.tone > 0 && 'tone'].filter(Boolean)
    return on.length || !safe ? on : ['safe']
  }
  function connect(names) {
    for (const n of [input, block, level, wet, sum, guard, ...Object.values(mic)]) n.disconnect()
    if (echo) echo.disconnect()
    if (hiss) hiss.lev.disconnect()
    if (!names.length) return input.connect(output)
    let n = input
    if (names.includes('soft')) {
      n.connect(press)
      n = block
    }
    for (const k of Object.keys(mic)) if (names.includes(k)) n = n.connect(mic[k])
    n.connect(level).connect(sum)
    if (names.includes('room')) {
      if (echoSize !== v.size) {
        const [l, r] = roomResponse(ctx.sampleRate, v.size)
        const b = ctx.createBuffer(2, l.length, ctx.sampleRate)
        b.copyToChannel(l, 0)
        b.copyToChannel(r, 1)
        echo = ctx.createConvolver()
        echo.normalize = false
        echo.buffer = b
        echoSize = v.size
      }
      level.connect(echo).connect(wet).connect(sum)
    }
    if (names.includes('tone')) {
      hiss ||= makeHiss()
      input.connect(hiss.heard)
      hiss.lev.connect(sum)
    }
    sum.connect(guard).connect(output)
  }
  // Loudness of man 3 after the filters, as a factor of the amplitude: the middle of a full loudspeaker and a phone
  function colour() {
    const g = LOUD.map(() => 1)
    const mag = new Float32Array(FREQ.length)
    for (const k of Object.keys(probe)) {
      if (!v[k]) continue
      probe[k].gain.value = v[k]
      probe[k].getFrequencyResponse(FREQ, mag, new Float32Array(FREQ.length))
      mag.forEach((m, i) => (g[i] *= m * m))
    }
    const change = (w) => g.reduce((s, x, i) => s + x * w[i], 0) / w.reduce((s, x) => s + x, 0)
    return (change(LOUD) * change(PHONE)) ** 0.25
  }
  function values() {
    for (const k of Object.keys(mic)) to(mic[k].gain, v[k])
    to(press.threshold, -14 - 26 * v.soft)
    to(press.ratio, 1 + 4 * v.soft)
    const d = 0.1 + 0.9 * v.soft
    to(drive.gain, d)
    to(undrive.gain, 1 / d)
    const w = 1.4 * v.room ** 1.5
    to(wet.gain, w)
    to(level.gain, 1 / (colour() * Math.sqrt(1 + 1.6 * w * w) * db(between(SOFT_DB, v.soft))))
    if (hiss) to(hiss.lev.gain, v.tone > 0 ? db(-74 + 30 * v.tone) : 0)
  }
  // New nodes go into the path in a very short silence.
  function update() {
    const names = parts()
    const next = names.join() + (v.room > 0 ? v.size : '')
    if (next === path) return values()
    const change = () => {
      wait = null
      const n = parts()
      path = n.join() + (v.room > 0 ? v.size : '')
      connect(n)
      atOnce = true
      values()
      atOnce = false
    }
    if (!live()) return change()
    if (wait) return
    const g = output.gain
    const t = ctx.currentTime
    g.setValueAtTime(1, t)
    g.linearRampToValueAtTime(0, t + 0.015)
    wait = setTimeout(() => {
      change()
      const q = ctx.currentTime
      g.cancelScheduledValues(q)
      g.setValueAtTime(0, q + 0.04) // the compressor has a delay of 6 ms and must settle
      g.linearRampToValueAtTime(1, q + 0.07)
      wait = setTimeout(() => { // the next change of the path starts when this one is at full level again
        wait = null
        update()
      }, 90)
    }, 60)
  }
  connect([])
  return {
    input,
    output,
    params: PARAMS,
    get: (name) => v[name],
    // true: the last stage (never over 0.98) is in the path also when all parameters are 0, for a voice that can be too loud. Returns true if this is a change.
    safe(on) {
      if (on === safe) return false
      safe = on
      update()
      return true
    },
    set(name, value) {
      const p = PARAMS[name]
      if (!p) throw new Error('polish: no parameter ' + name)
      const x = Math.min(p.max, Math.max(p.min, +value))
      if (!Number.isFinite(x)) throw new Error('polish: not a number for ' + name)
      if (x === v[name]) return
      v[name] = x
      update()
    },
  }
}
