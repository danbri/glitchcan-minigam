// The two field recordings and permitted uses are listed in
// public/wildlife/audio/ROOKS.md. Load only on the speaker, casting or VR gesture.
import { pressure, pressureBuffer } from './rook-pressure.js'

const { abs, cos, exp, max, min, PI, random, sin, sqrt } = Math
const unit = (x) => min(1, max(0, Number.isFinite(x) ? x : 0))
const noise = () => 2 * random() - 1
const rate = 24000
const turn = 2 * PI
const rise = (t, k) => 1 - exp(-t * k)
const bound = (x) => max(-1, min(1, x || 0))

async function loadCalls(ctx, bank, signal) {
  if (!ctx.decodeAudioData) return
  const jobs = []
  for (const species of ['crow', 'raven'])
    for (let n = 1; n <= 4; n++) {
      jobs.push(
        (async () => {
          try {
            const r = await fetch('./wildlife/audio/rook-' + species + '-' + n + '.mp3', { signal })
            if (!r.ok) return
            const b = await ctx.decodeAudioData(await r.arrayBuffer())
            if (!signal.aborted) bank[species].push(b)
          } catch {
            // Keep available takes and the air and wing layers in partial downloads.
          }
        })(),
      )
    }
  await Promise.all(jobs)
}

// Air moves first in a broad wake, then in short asymmetric downstrokes
// with a smaller recovery stroke. Generate several takes, never loop them.
function render(ctx, kind, seconds) {
  const b = ctx.createBuffer(1, Math.ceil(seconds * rate), rate)
  const out = b.getChannelData(0)
  const wind = kind === 'wind',
    wing = kind === 'wing',
    charge = kind === 'charge',
    impact = kind === 'hit'
  const shimmer = noise() * PI,
    offset = random() * 4
  let low = 0,
    mid = 0,
    high = 0,
    dc = 0,
    phase = 0,
    peak = 0.001
  for (let i = 0; i < out.length; i++) {
    const t = i / rate,
      x = t / seconds,
      w = noise()
    low += 0.042 * (w - low)
    dc += 0.007 * (low - dc)
    mid += 0.21 * (w - mid)
    high += 0.55 * (w - high)
    const rumble = low - dc,
      hiss = mid - low,
      feather = high - mid
    if (wind) {
      const eddies =
        0.7 + 0.16 * sin(t * 27 + offset) + 0.09 * sin(t * 57) + 0.05 * cos(t * 113 + shimmer)
      out[i] = (2.7 * rumble + 0.72 * hiss + 0.14 * feather) * sin(PI * x) * eddies
    } else if (wing) {
      const lift = exp(-((x - 0.23) ** 2) * 81) + 0.43 * exp(-((x - 0.68) ** 2) * 128)
      const tips = 0.68 + 0.21 * sin(332 * t + offset) + 0.11 * sin(541 * t)
      out[i] = lift * (2.1 * rumble + tips * (hiss + 0.46 * feather))
    } else {
      // Slow, unstable partials under the rising pressure. At release
      // the centre frequency drops, with a longer tail on the landing.
      const freq = charge ? 46 + x * 33 + offset : (impact ? 40 : 55) + offset + 98 * exp(-t * 22)
      phase += (turn * freq) / rate
      const tone =
        0.44 * sin(phase) + 0.25 * sin(phase * 2.006 + shimmer) + 0.12 * sin(phase * 3.01 + offset)
      const air = rumble * 2.2 + hiss * 0.68 + feather * 0.1
      if (charge) out[i] = (0.72 * tone + 0.34 * air) * x * sin(PI * x) * (0.86 + 0.14 * cos(21 * t))
      else {
        const body = rise(t, 170) * exp(-t * (impact ? 5.8 : 8.8))
        const tail = rise(t, impact ? 37 : 10) * exp(-t * 5.3)
        out[i] = tone * body + air * tail + feather * body * (impact ? 0.21 : 0.1)
      }
    }
    out[i] *= min(1, i / 75, (out.length - 1 - i) / 430)
    peak = max(peak, abs(out[i]))
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak
  return b
}

async function mix(ctx, signal) {
  const bank = { crow: [], raven: [] }
  void loadCalls(ctx, bank, signal)
  let slice = performance.now()
  for (const [kind, seconds, variants] of [
    ['wind', 1.16, 3],
    ['wing', 0.265, 4],
    ['charge', 1.07, 2],
    ['cast', 0.58, 2],
    ['hit', 0.91, 2],
    ['heart', 1, 1],
    ['swarm', 1.25, 1],
    ['spark', 0.104, 4],
    ['blast', 0.82, 2],
  ]) {
    const list = (bank[kind] = [])
    for (let i = 0; i < variants; i++) {
      list.push(
        ['heart', 'swarm', 'spark', 'blast'].includes(kind)
          ? pressureBuffer(ctx, rate, kind, seconds)
          : render(ctx, kind, seconds),
      )
      if (performance.now() - slice > 7) {
        if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
        else await new Promise((resolve) => setTimeout(resolve, 0))
        if (signal.aborted) throw Error('Rooftop audio cancelled')
        slice = performance.now()
      }
    }
  }
  const volume = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  volume.gain.value = 0.85
  limiter.threshold.value = -13
  limiter.ratio.value = 5
  volume.connect(limiter).connect(ctx.destination)
  // Short, diffuse answers from the glazed buildings. No feedback loop.
  const taps = []
  function reflect() {
    if (!ctx.createDelay || !ctx.createBiquadFilter) return
    const air = ctx.createBiquadFilter()
    air.type = 'lowpass'
    air.frequency.value = 2750
    volume.connect(air)
    taps.push(air)
    for (const [seconds, side, level] of [
      [0.079, -0.72, 0.126],
      [0.139, 0.64, 0.091],
      [0.243, -0.14, 0.052],
    ]) {
      const d = ctx.createDelay(0.3),
        pan = ctx.createStereoPanner(),
        g = ctx.createGain()
      d.delayTime.value = seconds
      pan.pan.value = side
      g.gain.value = level
      air.connect(d).connect(pan).connect(g).connect(limiter)
      taps.push(d, pan, g)
    }
  }
  reflect()
  const voices = new Set()
  const previous = {}
  function play(kind, track, level, pitch = 1, spread = 0, delay = 0) {
    // Reserve the final four voices for the two casters' attacks and impacts.
    const loop = kind === 'heart' || kind === 'swarm'
    const accent = kind === 'charge' || kind === 'cast' || kind === 'hit' || kind === 'blast'
    if (voices.size >= (accent ? 32 : loop ? 28 : 24) || level < 0.003) return
    let pool = bank[kind]
    if (!pool.length) pool = bank[kind === 'crow' ? 'raven' : 'crow']
    if (!pool.length) return
    let i = Math.floor(random() * pool.length)
    if (previous[kind] === pool[i]) i = (i + 1) % pool.length
    const src = ctx.createBufferSource(),
      g = ctx.createGain(),
      pan = ctx.createStereoPanner()
    src.buffer = previous[kind] = pool[i]
    src.loop = loop
    src.playbackRate.value = pitch
    g.gain.value = level
    pan.pan.value = bound(track.pan + spread)
    src.connect(g).connect(pan).connect(volume)
    const voice = { src, g, track, pan, spread }
    voices.add(voice)
    src.onended = () => {
      src.onended = null
      src.disconnect()
      g.disconnect()
      pan.disconnect()
      voices.delete(voice)
    }
    src.start(ctx.currentTime + delay)
    return voice
  }
  function silence() {
    for (const v of voices) {
      if (v.src.loop) {
        if (v.track.heart === v) v.track.heart = null
        if (v.track.swarm === v) v.track.swarm = null
      }
      v.src.stop()
      v.src.onended?.()
    }
  }
  return {
    ctx,
    play,
    silence() {
      silence()
      // The audio clock also stops during a pause. Flush the reflection
      // buffers to avoid old cries leaking into the next bout.
      if (taps.length) {
        volume.disconnect(taps[0])
        for (const tap of taps) tap.disconnect()
        taps.length = 0
        reflect()
      }
    },
    move() {
      for (const { track, pan, spread } of voices) {
        const x = bound(track.pan + spread)
        if (pan.pan.setTargetAtTime) pan.pan.setTargetAtTime(x, ctx.currentTime, 0.031)
        else pan.pan.value = x
      }
    },
    dispose() {
      silence()
      for (const node of taps) node.disconnect()
      volume.disconnect()
      limiter.disconnect()
    },
  }
}

function flock(i, current) {
  return {
    pan: 0,
    tone: i ? 0.91 : 1.06,
    wind: 0,
    wing: 0,
    voice: 0,
    serial: current?.serial ?? 0,
    cast: unit(current?.cast) > 0.055,
    hit: unit(current?.hit) > 0.055,
    charge: false,
  }
}

// Emit events from rising edges, and sample the turbulent cloud rather than
// scheduling hundreds of individual birds. Long frames never replay a backlog.
function step(mixer, t, c, a, i) {
  const { play } = mixer
  const duel = Number.isFinite(c.energy)
  const near = unit(c.near),
    flight = unit(c.flight),
    charge = unit(c.charge)
  const loud = 0.43 + 0.57 * sqrt(near)
  const cast = unit(c.cast),
    hit = unit(c.hit)
  a.pan = bound(c.pan)
  const call = (level, delay = 0, bright = random() < (i ? 0.42 : 0.67)) => {
    play(
      bright ? 'crow' : 'raven',
      a,
      loud * level,
      a.tone * (0.99 + 0.18 * noise()),
      noise() * 0.36,
      delay,
    )
  }
  if (duel) pressure(mixer, a, c, loud)
  else if (charge > 0.14 && !a.charge) {
    a.charge = true
    play('charge', a, loud * 0.34, a.tone)
    call(0.17, 0.12, false)
  }
  if (charge < 0.055) a.charge = false
  // A quick tap can finish before initial decoding. Compare serials to
  // the unlock snapshot and never replay an old cast on unmute or resume.
  const power = unit(c.power)
  const flying = duel && c.travel >= 0 && c.travel <= 1
  if (duel && Number.isFinite(c.serial)) {
    if (c.serial !== a.serial && (cast > 0.14 || (flying && c.travel < 0.42))) {
      play('blast', a, loud * (0.56 + 0.46 * power), a.tone * (1.15 - 0.26 * power))
      play('spark', a, loud * (0.24 + 0.24 * power), 0.92, 0.08, 0.012)
      play('wind', a, loud * (0.31 + 0.18 * power), 1.34 + 0.2 * power, -0.15, 0.033)
      call(0.33 + 0.13 * power, 0.055, true)
      call(0.23 + 0.12 * power, 0.126, false)
      call(0.21 + 0.09 * power, 0.21, true)
      a.voice = t + 0.28
    }
    a.serial = c.serial
  } else if (cast > 0.14 && !a.cast) {
    a.cast = true
    play('cast', a, 0.58 * loud, a.tone)
    play('wind', a, 0.36 * loud, 1.27, -0.17)
    call(0.42, 0, true)
    call(0.29, 0.071, false)
    call(0.24, 0.164, true)
    a.voice = t + 0.18
  }
  if (cast < 0.055) a.cast = false
  if (hit > 0.14 && !a.hit) {
    a.hit = true
    play('hit', a, 0.67 * loud, a.tone * 0.91)
    play('wing', a, 0.29 * loud, 0.87, 0.29, 0.039)
    call(0.38, 0.028, false)
    call(0.32, 0.096, true)
    call(0.24, 0.207)
    a.voice = t + 0.27
  }
  if (hit < 0.055) a.hit = false
  // Leave space for the ramp, then flood the gap with moving calls.
  const density =
    duel && charge > 0
      ? 0.12 + 0.09 * unit(c.energy)
      : max(flight, 0.33 * charge, 0.85 * cast, 0.6 * hit)
  if (density < 0.045) return
  const level = loud * sqrt(density)
  if (t >= a.wind) {
    play('wind', a, 0.33 * level, 0.8 + 0.3 * near, noise() * 0.18)
    a.wind = t + 0.38 + 0.1 * random()
  }
  if (t >= a.wing) {
    play('wing', a, 0.29 * level, 0.89 + 0.28 * noise(), noise() * 0.45)
    if (near > 0.48)
      play('wing', a, 0.17 * level, 1.1 + 0.2 * noise(), noise() * 0.55, 0.037 + 0.07 * random())
    a.wing = t + (0.082 + 0.066 * random()) / (0.35 + 0.7 * density)
  }
  if (t >= a.voice) {
    if (flying) {
      call(0.31 + 0.12 * power, 0, random() < 0.64)
      if (random() < 0.42) call(0.19, 0.047 + 0.036 * random(), false)
      a.voice = t + 0.114 + 0.124 * random()
      return
    }
    if (duel && charge > 0) return
    const bold = random() < 0.32
    call((bold ? 0.38 : 0.25) * sqrt(density))
    if (density > 0.65 && bold) call(0.18, 0.051 + 0.087 * random(), i === 1)
    a.voice = t + (0.094 + 0.13 * random()) / (0.16 + density * 0.8)
  }
}

export function createRookAudio() {
  let session,
    disposed = false
  function disable() {
    if (!session) return
    const { ctx, request, mixer } = session
    session = null
    request.abort()
    mixer?.dispose()
    ctx.close().catch(() => {})
  }
  return {
    enable(clouds) {
      if (disposed) return Promise.resolve(false)
      if (session) return session.ready
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
      if (!Audio) return Promise.reject(Error('Web Audio is unavailable in this browser.'))
      const next = (session = {
        ctx: new Audio(),
        request: new AbortController(),
        tracks: [flock(0, clouds?.[0]), flock(1, clouds?.[1])],
      })
      next.ready = (async () => {
        try {
          await next.ctx.resume()
          if (next !== session) return false
          next.mixer = await mix(next.ctx, next.request.signal)
          if (next !== session) {
            next.mixer.dispose()
            return false
          }
          return true
        } catch (error) {
          if (next !== session) return false
          disable()
          throw error
        }
      })()
      return next.ready
    },
    // Some mobile browsers grant activation on touch release only.
    resumeGesture() {
      const ctx = session?.ctx
      if (ctx?.state === 'suspended' && !session.paused) ctx.resume().catch(() => {})
    },
    disable,
    dispose() {
      disposed = true
      disable()
    },
    update(time, audible, clouds) {
      const s = session
      if (!s?.mixer) return
      if (time < s.last) {
        s.mixer.silence()
        s.tracks = [flock(0), flock(1)]
      }
      s.last = time
      if (!audible) {
        for (let i = 0; i < 2; i++)
          if (clouds?.[i]) {
            const a = s.tracks[i],
              c = clouds[i]
            a.charge = unit(c.charge) > 0.14
            a.hit = unit(c.hit) > 0.14
            a.cast = unit(c.cast) > 0.14
            a.serial = c.serial ?? 0
          }
        if (!s.paused) {
          s.paused = true
          s.mixer.silence()
          s.ctx.suspend().catch(() => {})
        }
        return
      }
      if (s.paused) {
        s.paused = false
        s.ctx.resume().catch(() => {})
      }
      for (let i = 0; i < 2; i++) if (clouds?.[i]) step(s.mixer, time, clouds[i], s.tracks[i], i)
      s.mixer.move()
    },
  }
}
