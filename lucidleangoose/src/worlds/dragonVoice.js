// A low, irregular glottal pulse, two independently tuned throat resonances,
// filtered air and a short cliff echo. Audio only starts on explicit opt-in.
export async function dragonVoice(patrol = false) {
  const ctx = new AudioContext()
  try {
    await ctx.resume()
  } catch (e) {
    await ctx.close()
    throw e
  }
  const mix = ctx.createGain(),
    output = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor()
  mix.gain.value = 0.42
  output.gain.value = 0
  limiter.threshold.value = -15
  limiter.ratio.value = 8
  limiter.attack.value = 0.004
  limiter.release.value = 0.33
  limiter.connect(output).connect(ctx.destination)
  // Pan the direct sound only. Reflections return from the surrounding walls.
  const pan = patrol ? ctx.createStereoPanner() : null
  const falloff = patrol ? ctx.createBiquadFilter() : null
  if (patrol) {
    falloff.type = 'lowpass'
    falloff.frequency.value = 7200
    mix.connect(falloff).connect(pan).connect(limiter)
  } else mix.connect(limiter)
  const echo = ctx.createDelay(),
    rebound = ctx.createGain()
  echo.delayTime.value = patrol ? 0.175 : 0.29
  rebound.gain.value = patrol ? 0.16 : 0.24
  mix.connect(echo).connect(rebound).connect(limiter)
  rebound.connect(echo)
  const noise = ctx.createBufferSource(),
    buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const air = buf.getChannelData(0)
  for (let i = 0; i < air.length; i++) air[i] = Math.random() * 2 - 1
  noise.buffer = buf
  noise.loop = true
  function band(input, hz, q, gain) {
    const f = ctx.createBiquadFilter(),
      g = ctx.createGain()
    f.type = 'bandpass'
    f.frequency.value = hz
    f.Q.value = q
    g.gain.value = gain
    input.connect(f).connect(g).connect(mix)
    return { f, g }
  }
  const breath = band(noise, 470, 0.96, 0.08),
    gust = band(noise, 126, 0.74, 0.12)
  const sails = patrol && band(noise, 250, 0.7, 0)
  const leaves = patrol && band(noise, 2100, 1.2, 0)
  const contact = patrol && band(noise, 110, 1.9, 0)
  const thump = patrol && ctx.createOscillator()
  const weight = patrol && ctx.createGain()
  if (patrol) {
    weight.gain.value = 0
    thump.type = 'triangle'
    thump.frequency.value = 48
    thump.connect(weight).connect(mix)
    thump.start()
  }
  const cords = ctx.createGain()
  const a = band(cords, 132, 3.3, 0.48),
    b = band(cords, 332, 6, 0.28)
  const oscillators = [1, 1.017, 0.502, 1.493].map((ratio) => {
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = 47 * ratio
    o.connect(cords)
    o.start()
    return { o, ratio }
  })
  noise.start()
  function ramp(p, x, dt = 0.055) {
    p.setTargetAtTime(x, ctx.currentTime, dt)
  }
  function travel(flight, distance, bearing) {
    const { flap = 0, power = 0, impact = 0, air = 0, gust = 0 } = flight ?? {}
    // Use the actual downstroke and landing envelopes, so scrubbing, pauses
    // and the simulation speed control cannot desynchronise sound cues.
    const sweep = Math.max(0, Math.sin(flap)) ** 2 * power * air
    const hit = impact ** 2
    const far = Math.max(0, distance - 14)
    ramp(pan.pan, Math.min(1, Math.max(-1, bearing * 1.7)))
    ramp(mix.gain, 0.42 / (1 + far * 0.032))
    ramp(falloff.frequency, 1200 + 7600 / (1 + far * 0.042))
    ramp(sails.g.gain, air * 0.11 + sweep * 0.82 + gust * 0.36, 0.04)
    ramp(sails.f.frequency, 130 + air * 130 + sweep * 205)
    ramp(leaves.g.gain, gust * 0.14, 0.065)
    ramp(contact.g.gain, hit * 1.6, hit > 0.1 ? 0.012 : 0.08)
    ramp(thump.frequency, 43 + hit * 54 + sweep * 8, 0.018)
    ramp(weight.gain, hit * 0.56 + sweep * 0.073, hit > 0.1 ? 0.012 : 0.096)
  }
  let muted = true
  return {
    mute() {
      if (muted) return
      muted = true
      ramp(output.gain, 0, 0.015)
    },
    update(p, flight, distance, bearing) {
      if (muted) ramp(output.gain, 1)
      muted = false
      if (patrol) travel(flight, distance, bearing)
      const display = flight?.display ?? 0
      const roar = Math.max(p.fire, display * p.jaw * 0.78),
        inhale = p.state === 'Inhaling' ? 1 : 0,
        heat = p.alert
      ramp(cords.gain, 0.044 + heat * 0.08 + inhale * 0.086 + roar * 0.45 + p.jaw * 0.043)
      const pitch =
        39 -
        display * 9 +
        p.breath * 2.3 +
        heat * 6 +
        inhale * 15 +
        roar * (13 + 6 * Math.sin(p.time * 16)) +
        Math.sin(p.time * 27)
      for (const { o, ratio } of oscillators) ramp(o.frequency, pitch * ratio, 0.032)
      ramp(a.f.frequency, 116 + heat * 22 + 24 * p.jaw)
      ramp(b.f.frequency, 278 + 124 * roar + 22 * p.breath)
      ramp(breath.g.gain, 0.018 + 0.032 * (p.breath + 1) + inhale * 0.19 + roar * 0.41)
      ramp(breath.f.frequency, 320 + 210 * heat + roar * 850 + 740 * inhale)
      ramp(gust.g.gain, 0.16 + roar * 0.65 + heat * 0.13)
    },
    dispose() {
      ctx.close()
    },
  }
}
