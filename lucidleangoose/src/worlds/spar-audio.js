// Rivals uses edited woodland calls by Rabe19 from Wikimedia Commons.
// Credits, usage terms and timecodes are in public/wildlife/audio/README.md.
// Opt-in starts decoding alongside local foley generation. Slow or unsupported
// MP3 decoding never blocks the transport or replays stale events.
const { abs, exp, floor, min, max, PI, random, sin, sqrt } = Math
const rate = 24000
const unit = (x) => min(1, max(0, x))
const noise = () => 2 * random() - 1
const pulse = (t, rise, fall) => (t > 0 ? (1 - exp(-t / rise)) * exp(-t / fall) : 0)
const pitchFor = (actor) => (6 / actor.mass) ** 0.13
const panning = (x) => max(-0.78, min(0.78, 0.55 * x))

async function recordedCalls(ctx, bank, signal) {
  if (!ctx.decodeAudioData) return
  await Promise.all(
    ['call-a', 'call-b', 'call-c', 'long-call'].map(async (name) => {
      try {
        const response = await fetch('./wildlife/audio/' + name + '.mp3', { signal })
        if (!response.ok) return
        const clip = await ctx.decodeAudioData(await response.arrayBuffer())
        if (!signal.aborted) bank[name === 'long-call' ? 'howl' : 'yelp'].push(clip)
      } catch {
        // In a partial offline copy, leave the contact and breath mix intact.
      }
    }),
  )
}

function texture(ctx, kind, seconds) {
  const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate)
  const data = buffer.getChannelData(0)
  const breath = kind === 'breath',
    rasp = kind === 'rasp',
    strike = kind === 'strike',
    scrape = kind === 'scrape'
  const hz = 61 + 7 * noise()
  const grain = 12 + random() * 16
  const shift = random()
  let low = 0,
    dc = 0,
    mid = 0,
    high = 0,
    throat = 0,
    phase = 0,
    jitter = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      white = noise()
    low += 0.034 * (white - low)
    dc += 0.009 * (low - dc)
    mid += 0.132 * (white - mid)
    high += 0.46 * (white - high)
    const earth = low - dc,
      body = mid - low,
      air = high - mid
    if (breath) {
      const out = pulse(t, 0.024, 0.099)
      const back = pulse(t - 0.238, 0.062, 0.092)
      data[i] = (1.25 * earth + body + 0.24 * air) * out + (0.62 * body + 0.31 * air) * back
    } else if (rasp) {
      // A short irregular forced exhalation below the sampled calls. Each
      // glottal closure has a slightly different spacing and noise content.
      jitter += 0.003 * (white - jitter)
      phase += (hz + 36 + 22 * sin(19 * t + shift) + 9 * sin(79 * t) + 236 * jitter) / rate
      const cycle = phase - floor(phase)
      const closure = (exp(-cycle * 10) - 0.1) * (0.5 + 0.3 * sin(phase * PI) + 0.31 * mid)
      throat += 0.15 * (closure - throat)
      const force = pulse(t, 0.038, 0.285) * (0.84 + 0.16 * sin(grain * t + shift))
      data[i] = (2.1 * throat + 1.9 * earth + body + 0.31 * air) * force
    } else if (strike) {
      // A yielding thump drops rapidly in pitch. The shoulder, soil and
      // leaves make contact at slightly different instants.
      phase += (2 * PI * (hz + 96 * exp(-42 * t))) / rate
      const compression =
        (0.31 * sin(phase) + 0.115 * sin(phase * 2.2) + 1.65 * earth) * pulse(t, 0.003, 0.054)
      const soil = (2.3 * earth + 1.12 * body + 0.15 * air) * pulse(t - 0.012, 0.011, 0.069)
      data[i] = compression + soil + (0.55 * body + 0.11 * air) * pulse(t, 0.002, 0.017)
    } else {
      const drag = pulse(t, 0.017, 0.146) * (0.84 + 0.16 * sin(grain * t + shift))
      data[i] = scrape
        ? (1.7 * earth + 0.78 * body + 0.13 * air) * drag
        : (2.1 * earth + 0.56 * body) * pulse(t, 0.005, 0.044)
    }
  }
  // Dry fragments separate in uneven clusters, fading over the longer
  // ground stroke of a sliding animal.
  if (scrape || kind === 'paw') {
    const count = scrape ? 49 : 12
    for (let j = 0; j < count; j++) {
      const u = random() ** 1.6
      const start = floor((data.length - 900) * u)
      const length = floor(137 + random() * 690)
      const level = (1 - u) * (0.045 + random() * 0.19)
      let last = 0
      for (let k = 0; k < length; k++) {
        const x = k / length,
          w = noise()
        last += 0.38 * (w - last)
        data[start + k] += level * last * min(1, 13 * x) * (1 - x) ** 2
      }
    }
  }
  let peak = 0.01
  for (let i = 0; i < data.length; i++) {
    data[i] *= min(1, i / 25, (data.length - i - 1) / 300)
    peak = max(peak, abs(data[i]))
  }
  for (let i = 0; i < data.length; i++) data[i] /= peak
  return buffer
}

async function mixer(ctx, signal) {
  const bank = { yelp: [], howl: [] }
  const lastSample = {}
  void recordedCalls(ctx, bank, signal)
  let slice = performance.now()
  for (const [kind, seconds] of Object.entries({
    strike: 0.35,
    paw: 0.22,
    scrape: 0.44,
    breath: 0.57,
    rasp: 0.68,
  })) {
    bank[kind] = []
    for (let i = 0; i < 3; i++) {
      bank[kind].push(texture(ctx, kind, seconds))
      if (performance.now() - slice > 8) {
        if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
        else await new Promise((resolve) => setTimeout(resolve, 0))
        if (ctx.state === 'closed') throw Error('Audio cancelled')
        slice = performance.now()
      }
    }
  }
  const voices = new Set()
  const master = ctx.createDynamicsCompressor()
  master.threshold.value = -8
  master.ratio.value = 5
  master.connect(ctx.destination)
  function play(kind, x, level, pitch = 1, actor) {
    if (voices.size >= 14 || level <= 0) return
    const source = ctx.createBufferSource()
    const pan = ctx.createStereoPanner()
    const gain = ctx.createGain()
    // Cycle across recordings without repeating the most recent take.
    if (!bank[kind].length) kind = bank.yelp.length ? 'yelp' : 'rasp'
    const options = bank[kind]
    let pick = floor(random() * options.length)
    if (options.length > 1 && pick === lastSample[kind]) pick = (pick + 1) % options.length
    lastSample[kind] = pick
    source.buffer = options[pick]
    source.playbackRate.value = pitch * (1 + noise() * 0.056)
    pan.pan.value = panning(x)
    gain.gain.value = level
    source.connect(gain).connect(pan).connect(master)
    function release() {
      source.onended = null
      source.disconnect()
      gain.disconnect()
      pan.disconnect()
      voices.delete(stop)
    }
    function stop() {
      source.stop()
      release()
    }
    if (actor)
      stop.follow = () => {
        const x = panning(actor.position.x)
        if (pan.pan.setTargetAtTime) pan.pan.setTargetAtTime(x, ctx.currentTime, 0.025)
        else pan.pan.value = x
      }
    voices.add(stop)
    source.onended = release
    source.start()
  }
  function silence() {
    for (const stop of voices) stop()
  }
  return {
    play,
    silence,
    follow() {
      for (const stop of voices) stop.follow?.()
    },
    stop() {
      silence()
      master.disconnect()
    },
  }
}

// Two diagonal paw pairs per stride. Observe crossings rather than scheduling
// footsteps ahead of a turn, jump or pause. Drop missed beats at low FPS.
function movement(play, actor, i, tracks) {
  const { time, position, distance, mass, landing } = actor
  const beat = floor(distance / 0.306)
  const track = (tracks[i] ??= {
    beat,
    landing,
    breath: time + 0.34 + i * 0.38,
    paw: time,
    scrape: time,
  })
  const x = position.x
  const weight = sqrt(mass / 6),
    pitch = (6 / mass) ** 0.18
  const effort = unit(abs(actor.speed) / 2.4 + 0.5 * (actor.drive ?? 0))
  if (time >= track.breath) {
    play('breath', x, 0.018 + 0.077 * effort, pitch * 0.89, actor)
    track.breath = time + 2.08 - 0.98 * effort + 0.53 * random()
  }
  if (position.y <= 0.001) {
    if (landing > track.landing + 0.06) {
      play('strike', x, (0.35 + 0.2 * (actor.tumble ?? 0)) * weight * sqrt(landing), pitch * 0.96)
      play('paw', x, 0.18 * weight * sqrt(landing), pitch)
      track.paw = time + 0.1
    } else if (
      beat !== track.beat &&
      abs(actor.speed) > 0.12 &&
      actor.skid < 0.38 &&
      !(actor.tumble > 0.2) &&
      time >= track.paw
    ) {
      play('paw', x, weight * (0.045 + 0.1 * effort), 0.93 * pitch)
      track.paw = time + 0.107 + 0.036 * random()
    }
    if (actor.skid > 0.085 && time >= track.scrape) {
      play(
        'scrape',
        x,
        weight * (0.074 + 0.22 * actor.skid + 0.2 * (actor.tumble ?? 0)),
        pitch * 0.83,
        actor,
      )
      track.scrape = time + 0.23 + 0.07 * random()
    }
  }
  track.beat = beat
  track.landing = landing
}

export function createSparAudio() {
  const tracks = []
  let session,
    disposed = false,
    lastTime = 0,
    lastImpact = -1,
    lastHold = -1,
    lastSwing = -1,
    lastRelease = -1,
    lastHowl = -Infinity
  function disable() {
    if (!session) return
    const { ctx, mix, request } = session
    request.abort()
    session = null
    tracks.length = 0
    mix?.stop()
    ctx.close().catch(() => {})
  }
  return {
    enable() {
      if (disposed) return Promise.resolve(false)
      if (session) return session.ready
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext
      if (!Audio) return Promise.reject(Error('Web Audio is unavailable in this browser.'))
      const next = (session = { ctx: new Audio(), request: new AbortController() })
      next.ready = (async () => {
        try {
          await next.ctx.resume()
          if (session !== next) return false
          next.mix = await mixer(next.ctx, next.request.signal)
          if (session !== next) {
            next.mix.stop()
            return false
          }
          return true
        } catch (e) {
          if (session !== next) return false
          disable()
          throw e
        }
      })()
      return next.ready
    },
    update(sim, audible) {
      const { actors, impact, grapple, release } = sim
      const time = actors[0].time
      if (time < lastTime) {
        tracks.length = 0
        lastImpact = lastHold = lastSwing = lastRelease = -1
        lastHowl = -Infinity
        session?.mix?.silence()
      }
      lastTime = time
      // Consume IDs even while muted, before opt-in or during a slow resume.
      const fresh = impact && impact.id > lastImpact
      if (fresh) lastImpact = impact.id
      const grab = grapple && grapple.id !== lastHold
      const strain =
        grapple && grapple.stage === 'swing' && grapple.tension > 15 && grapple.id !== lastSwing
      const thrown = release && release.id !== lastRelease
      if (strain) lastSwing = grapple.id
      if (grab) lastHold = grapple.id
      if (thrown) lastRelease = release.id
      const mix = session?.mix
      if (!mix) return
      if (!audible) {
        if (!session.paused) {
          tracks.length = 0
          mix.silence()
          session.paused = true
          session.ctx.suspend().catch(() => {})
        }
        return
      }
      if (session.paused) {
        session.paused = false
        session.ctx.resume().catch(() => {})
      }
      mix.follow()
      if (grab) {
        const a = actors[grapple.leader],
          b = actors[1 - grapple.leader]
        mix.play(
          'rasp',
          a.position.x,
          0.24 + 0.15 * unit((grapple.tension ?? 0) / 70),
          0.84 * pitchFor(a),
          a,
        )
        mix.play('yelp', b.position.x, 0.49, 0.93 * pitchFor(b), b)
      }
      if (strain && !grab) {
        const a = actors[grapple.leader]
        mix.play('rasp', a.position.x, 0.13 + 0.15 * unit(grapple.tension / 70), 0.76 * pitchFor(a), a)
      }
      if (thrown && time >= release.time && time - release.time <= 0.3) {
        const victim = actors[1 - release.leader]
        const severity = unit(release.speed / 4.8)
        mix.play('scrape', victim.position.x, 0.18 + 0.2 * severity, 0.72, victim)
        if (release.flung && time - lastHowl > 4.5) {
          // The protracted cry follows the released fox across the stereo field.
          mix.play('howl', victim.position.x, 0.32 + 0.14 * severity, 0.86 * pitchFor(victim), victim)
          lastHowl = time
        } else if (severity > 0.15)
          mix.play('yelp', victim.position.x, 0.38, 0.8 * pitchFor(victim), victim)
      }
      if (fresh && time >= impact.time && time - impact.time <= 0.3) {
        // The solver integrates impulse for 91 ms. At high frame rates the
        // first sample contains only a fraction of it. Use closing momentum
        // in the centre-of-mass frame to estimate the onset without latency.
        const [a, b] = actors
        const onset = b && time - impact.time < 0.091 ? impact.speed / (1 / a.mass + 1 / b.mass) : 0
        const force = sqrt(unit(max(onset, impact.impulse) / 17))
        mix.play('strike', impact.x, 0.86 * force, 1.1 - 0.28 * force)
        mix.play('scrape', impact.x, force * (0.16 + 0.19 * unit(impact.speed / 4)), 0.79)
      }
      // the foxes' feet and breath (the giant's footfalls are his own scene's: crumble.js)
      const fauna = sim.foxes ?? actors
      for (let i = 0; i < fauna.length; i++) movement(mix.play, fauna[i], i, tracks)
    },
    disable,
    dispose() {
      disposed = true
      disable()
    },
  }
}
