// Two sustained colours and two brief accents. All samples are built once
// at audio unlock. Only playback rate, stereo position and gain change while
// holding a trigger, so the work doesn't depend on the flock population.
const { abs, cos, exp, max, min, PI, random, sin, tanh } = Math
const tau = 2 * PI
const noise = () => 2 * random() - 1
const rise = (t, k) => 1 - exp(-t * k)

export function pressureBuffer(ctx, rate, kind, seconds) {
  const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate)
  const data = buffer.getChannelData(0)
  const seed = noise() * PI
  let bass = 0,
    dc = 0,
    mid = 0,
    treble = 0,
    ripple = 0,
    phase = 0,
    peak = 0.001
  let arc = 0,
    nextArc = 0.0003
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const n = noise()
    bass += 0.053 * (n - bass)
    mid += 0.31 * (n - mid)
    treble += 0.68 * (n - treble)
    dc += 0.008 * (bass - dc)
    ripple += 0.002 * (n - ripple)
    const thrum = bass - dc
    const rush = mid - bass
    const grit = treble - mid
    if (kind === 'heart') {
      // Integer partials meet at both ends. The upper two carry the
      // sensation of rising pressure on speakers that roll off below 150 Hz.
      const angle = (tau * t) / seconds
      const x = 68 * angle + 0.38 * sin(3 * angle) + 0.22 * sin(7 * angle) + 0.8 * ripple
      const resonator =
        0.57 * sin(x) +
        0.33 * sin(2 * x + 0.23 * sin(2 * angle)) +
        0.17 * sin(3 * x + 0.8) +
        0.09 * sin(5 * x)
      data[i] = tanh(resonator + 0.095 * sin(137 * angle) + 0.18 * thrum)
    } else if (kind === 'swarm') {
      const angle = (tau * t) / seconds
      const x = 175 * angle + 1.3 * sin(7 * angle + seed) + 0.49 * sin(16 * angle) + 6 * ripple
      const comb =
        0.25 * sin(x) + 0.18 * sin(2 * x + seed) + 0.093 * sin(3 * x) + 0.041 * sin(6 * x + seed)
      data[i] = comb * (0.8 + 0.2 * sin(9 * angle) + rush * 0.4) + 0.53 * rush + 0.17 * grit
    } else if (kind === 'spark') {
      // A short irregular chain of discharges, with very little sustained treble.
      if (t > nextArc) {
        arc = 1
        nextArc = t + 0.003 + 0.021 * random()
      }
      arc *= 0.976
      data[i] = arc * exp(-t * 19) * (grit + 0.48 * rush + 0.35 * thrum)
    } else {
      // Start with an air tear. A dropping resonant body follows, with a
      // much wider, slower turbulent wake. The electronic bed cuts away.
      phase += (tau * (49 + seed + 134 * exp(-t * 22) + 11 * exp(-t * 5))) / rate
      const body = sin(phase) + 0.58 * sin(2.012 * phase + 0.2) + 0.33 * sin(3.018 * phase + seed)
      const tear = rise(t, 1300) * exp(-t * 53)
      const shell = rise(t, 88) * exp(-t * 6.2)
      const wake = rise(t, 15) * exp(-t * 4.9)
      const air = 4.5 * thrum + 1.14 * rush + 0.24 * grit
      data[i] = tanh(
        tear * (1.1 * grit + 1.55 * rush) +
          shell * (0.81 * body + 1.15 * thrum) +
          wake * air * (0.8 + 0.19 * cos(43 * t + seed)),
      )
    }
    const pad = kind === 'spark' ? 6 : 32
    data[i] *= min(1, i / pad, (data.length - 1 - i) / pad)
    peak = max(peak, abs(data[i]))
  }
  for (let i = 0; i < data.length; i++) data[i] /= peak
  return buffer
}

function glide(param, value, now, duration) {
  if (param.setTargetAtTime) param.setTargetAtTime(value, now, duration)
  else param.value = value
}

// Follow the imaginary orbit of the same two clusters heard above the
// caster. The phase comes from the simulation, shared with the lights.
export function pressure(mixer, track, cloud, loud) {
  const { play, ctx } = mixer
  const now = ctx.currentTime
  if (!(cloud.charge > 0)) {
    for (const key of ['heart', 'swarm']) {
      const voice = track[key]
      if (!voice) continue
      glide(voice.g.gain, 0, now, 0.013)
      voice.src.stop(now + 0.073)
      track[key] = null
    }
    track.lastArc = undefined
    return
  }
  const energy = min(1, max(0, cloud.energy || 0))
  const phase = cloud.chargePhase || 0
  const wave = 0.5 + 0.5 * sin(phase)
  const depth = 0.63 + 0.37 * wave
  const pressure = (0.107 + 0.42 * energy) * depth
  const edge = (0.02 + 0.26 * energy ** 1.6) * (0.62 + 0.38 * (1 - wave))
  const spin = sin(phase * 0.5)
  const move = (key, level, pitch, spread) => {
    const voice = (track[key] ??= play(key, track, 0.004, pitch, spread))
    if (!voice) return
    voice.spread = spread
    glide(voice.g.gain, loud * level, now, 0.017)
    glide(voice.src.playbackRate, track.tone * pitch, now, 0.048)
  }
  move('heart', pressure, 0.89 + 0.82 * energy + 0.025 * wave, 0.13 * spin)
  move('swarm', edge, 1.03 + 0.73 * energy + 0.032 * cos(phase), -0.31 * spin)
  const pulse = Math.floor((phase + 1.5 * PI) / tau)
  if (energy > 0.21 && pulse !== track.lastArc) {
    track.lastArc = pulse
    play('spark', track, loud * (0.11 + 0.26 * energy), 0.88 + 0.28 * noise(), 0.52 * noise())
  }
}
