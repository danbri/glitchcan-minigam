// Procedural fjord recording. Precompute short mono textures once on opt-in,
// then let the audio clock mix them independently of GPU frame times.
const rate = 22050
const { sin, cos, exp, PI, min, max, random } = Math
const turn = 2 * PI
const clamp = (x, low, high) => max(low, min(x, high))

async function sample(ctx, seconds, render) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
  const pcm = buffer.getChannelData(0)
  let slice = performance.now()
  for (let i = 0; i < pcm.length; i++) {
    // Yield on slower phones while preparing longer wave textures.
    if ((i & 8191) === 8191 && performance.now() - slice >= 9) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
      else await new Promise((resolve) => setTimeout(resolve, 0))
      if (ctx.state === 'closed') throw Error('Audio cancelled')
      slice = performance.now()
    }
    const t = i / rate
    const edge = min(1, t * 130, ((pcm.length - i - 1) / rate) * 25)
    pcm[i] = render(t) * edge
  }
  return buffer
}

// Independent low rollers, midrange wash and bright spindrift from one
// broadband source. Tiny, rising resonances add individual bursting bubbles.
async function surf(ctx, seconds, shape, bubbles) {
  let low = 0,
    body = 0,
    spray = 0,
    dc = 0
  // Evaluate the slow envelopes at control rate and interpolate between
  // samples. Keep the high-frequency noise at the full audio rate.
  let envelope = shape(0),
    next = envelope,
    k = 64
  const pcm = await sample(ctx, seconds, (t) => {
    if (k === 64) {
      envelope = next
      next = shape(t + 64 / rate)
      k = 0
    }
    const x = k++ / 64
    const white = 2 * random() - 1
    low += 0.031 * (white - low)
    dc += 0.009 * (low - dc)
    body += 0.15 * (white - body)
    spray += 0.6 * (white - spray)
    const swell = envelope[0] + (next[0] - envelope[0]) * x
    const wash = envelope[1] + (next[1] - envelope[1]) * x
    const hiss = envelope[2] + (next[2] - envelope[2]) * x
    return swell * (low - dc) + wash * (body - low) + hiss * (spray - body)
  })
  const data = pcm.getChannelData(0)
  for (let i = 0; i < bubbles; i++) {
    const t = (seconds - 0.15) * random(),
      offset = Math.floor(t * rate)
    const pitch = 360 + 2000 * random() ** 2
    const volume = shape(t)[2] * (0.18 + 0.64 * random())
    const n = Math.floor(rate * (0.018 + random() * 0.043))
    for (let j = 0; j < n; j++) {
      const x = j / n,
        fall = (1 - x) * (1 - x)
      data[offset + j] +=
        volume * sin(((turn * pitch * j) / rate) * (1 + 0.15 * x)) * x * fall * fall * 3
    }
  }
  return pcm
}

const pulse = (t, attack, decay) => (t <= 0 ? 0 : (1 - exp(-t / attack)) * exp(-t / decay))
async function water(ctx, type) {
  if (type === 'breath') {
    return surf(
      ctx,
      2.65,
      (t) => {
        const blow = pulse(t, 0.044, 0.47),
          inhaling = pulse(t - 1.02, 0.22, 0.31)
        return [1.18 * blow, 0.69 * blow + 0.22 * inhaling, 0.25 * blow + 0.19 * inhaling]
      },
      44,
    )
  }
  const landing = type === 'impact',
    tail = type === 'fluke'
  const seconds = landing ? 5.2 : tail ? 2.7 : 2.25
  const wave = await surf(
    ctx,
    seconds,
    (t) => {
      // First contact, a broad fan of airborne water, then droplets returning.
      const wash = landing
        ? pulse(t, 0.085, 0.85)
        : tail
          ? 0.55 * pulse(t, 0.17, 0.6)
          : 0.9 * pulse(t, 0.19, 0.49)
      const rain = pulse(t - (landing ? 0.62 : 0.4), 0.19, 0.48) * (landing ? 1 : 0.42)
      return [wash * 1.65, 0.74 * wash + 0.17 * rain, 0.29 * wash + 0.2 * rain]
    },
    landing ? 195 : 108,
  )
  if (landing) {
    const data = wave.getChannelData(0)
    for (let i = 0; i < rate * 1.5; i++) {
      const t = i / rate
      const phase = turn * (37 * t + 5.8 * (1 - exp(-13 * t)))
      const strike = 0.34 * pulse(t, 0.009, 0.22)
      data[i] = Math.tanh(data[i] + strike * (sin(phase) + 0.35 * sin(2.21 * phase)))
    }
  }
  return wave
}

// A low voiced upsweep breaking into a more distant descending moan.
// Slow frequency wander and slightly noisy phonation keep the partials alive.
function call(ctx) {
  let phase = 0,
    jitter = 0
  return sample(ctx, 6.9, (t) => {
    const u = t - 2.87
    const first = t < 2.53,
      x = first ? t : u
    const duration = first ? 2.53 : 3.76
    if (x < 0 || x > duration) return 0
    const a = x / duration
    jitter += 0.012 * (random() - 0.5 - jitter)
    const hz = first ? 112 + 207 * a * a - 74 * a ** 9 : 211 - 127 * a + 0.64 * sin(t * 31)
    phase += (turn * (hz + 2.7 * sin(7.4 * t) + 31 * jitter)) / rate
    const throat = sin(phase) + (0.22 + 0.13 * sin(3.6 * t)) * sin(2 * phase) + 0.12 * sin(3 * phase)
    const rise = sin(PI * a)
    return 0.074 * throat * rise * rise * (0.84 + 0.13 * sin(11 * t) + jitter)
  })
}

async function soundscape(ctx) {
  const master = ctx.createGain(),
    animal = ctx.createGain(),
    distance = ctx.createBiquadFilter()
  const pan = ctx.createStereoPanner()
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -9
  limit.ratio.value = 6
  limit.attack.value = 0.003
  limit.release.value = 0.26
  master.gain.value = 0
  master.connect(limit).connect(ctx.destination)
  distance.type = 'lowpass'
  animal.connect(distance).connect(pan).connect(master)
  // Two diffuse returns across the channel, kept off the direct pan.
  for (const [delay, side, level] of [
    [0.24, -0.68, 0.14],
    [0.41, 0.76, 0.086],
  ]) {
    const tap = ctx.createDelay(),
      gain = ctx.createGain(),
      wall = ctx.createStereoPanner()
    tap.delayTime.value = delay
    gain.gain.value = level
    wall.pan.value = side
    distance.connect(tap).connect(gain).connect(wall).connect(master)
  }
  const sources = new Set()
  function play(buffer, destination, loop = false, pitch = 1) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = pitch
    source.connect(destination)
    sources.add(source)
    source.onended = () => {
      sources.delete(source)
      source.disconnect()
    }
    source.start()
  }
  // The two shores and wind have incommensurate lengths and swell rates.
  for (const [side, length] of [
    [-0.78, 8.71],
    [0.74, 10.29],
    [0, 13.49],
  ]) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = side
    stereo.connect(master)
    const bed = await surf(
      ctx,
      length,
      (t) => {
        const gust = 0.5 + 0.5 * cos(1.37 * t + side)
        const slap = (0.5 + 0.5 * sin(t * 3.21 + 1.3 * sin(t * 2.12) + side * 3)) ** 5
        return side === 0
          ? [0.12 + 0.084 * gust, 0.024 + 0.016 * gust, 0.002]
          : [0.052 + 0.052 * slap, 0.025 + 0.034 * slap, 0.008 + 0.017 * slap]
      },
      side === 0 ? 0 : 120,
    )
    play(bed, stereo, true)
  }
  // Avoid allocating or synthesizing audio during the splash render.
  const clips = new Map()
  for (const event of ['launch', 'impact', 'breath', 'fluke', 'call']) {
    clips.set(event, await (event === 'call' ? call(ctx) : water(ctx, event)))
  }
  let paused = false
  function update({
    time = 0,
    paused: hold = false,
    speed = 1,
    visible = true,
    range = 20,
    pan: bearing = 0,
    events = [],
  } = {}) {
    if (hold !== paused) {
      paused = hold
      if (hold) ctx.suspend().catch(() => {})
      else ctx.resume().catch(() => {})
    }
    if (paused) return
    const at = ctx.currentTime
    const near = 1 / (1 + 0.042 * max(0, range - 12))
    animal.gain.setTargetAtTime(visible ? near : 0, at, 0.043)
    distance.frequency.setTargetAtTime(1250 + 7500 * near, at, 0.075)
    pan.pan.setTargetAtTime(clamp(bearing, -1, 1) * 0.83, at, 0.052)
    if (!visible) return
    for (const event of events) {
      if (!clips.has(event)) continue
      const variance = event === 'call' ? 0.106 : 0.047
      const pitch = (1 + variance * sin(2.31 * time + random())) * clamp(speed ** 0.29, 0.73, 1.19)
      play(clips.get(event), animal, false, pitch)
    }
  }
  master.gain.setTargetAtTime(0.82, ctx.currentTime, 0.15)
  return {
    update,
    stop() {
      master.disconnect()
      for (const source of sources) {
        source.stop()
        source.disconnect()
      }
      sources.clear()
      clips.clear()
    },
  }
}

// A pending user gesture can outlive the scene. Never revive a closed graph
// or replay old splash cues when a browser eventually grants playback.
export function createWhaleAudio() {
  let session,
    disposed = false,
    latest = {}
  function disable() {
    if (!session) return
    const { ctx, graph } = session
    session = null
    graph?.stop()
    ctx.close().catch(() => {})
  }
  return {
    enable() {
      if (disposed) return Promise.resolve(false)
      if (session) return session.ready
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
      if (!Audio) return Promise.reject(Error('Web Audio is unavailable in this browser.'))
      const next = (session = { ctx: new Audio() })
      next.ready = (async () => {
        try {
          await next.ctx.resume()
          if (session !== next) return false
          next.graph = await soundscape(next.ctx)
          if (session !== next) {
            next.graph.stop()
            return false
          }
          next.graph.update({ ...latest, events: [] })
          return true
        } catch (error) {
          if (session !== next) return false
          disable()
          throw error
        }
      })()
      return next.ready
    },
    update(frame) {
      latest = frame
      session?.graph?.update(frame)
    },
    disable,
    dispose() {
      disposed = true
      disable()
    },
  }
}
