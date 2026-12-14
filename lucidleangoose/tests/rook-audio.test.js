import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createRookAudio } from '../src/worlds/rook-audio.js'

function fake(t, offline = false) {
  const before = { fetch: globalThis.fetch, AudioContext: globalThis.AudioContext }
  const contexts = [],
    loads = []
  class Node {
    connections = new Set()
    connect(n) {
      this.connections.add(n)
      return n
    }
    disconnect(n) {
      if (n) this.connections.delete(n)
      else this.connections.clear()
    }
    start(at) {
      this.startAt = at
      this.playing = true
    }
    stop() {
      this.playing = false
    }
    get out() {
      return [...this.connections][0]
    }
    pan = {
      setTargetAtTime(x) {
        this.value = x
      },
    }
    gain = {}
    delayTime = {}
    frequency = {}
    threshold = {}
    ratio = {}
    playbackRate = {}
  }
  class Audio {
    constructor() {
      contexts.push(this)
    }
    currentTime = 1
    sources = []
    buffers = []
    delays = []
    destination = new Node()
    createGain() {
      return new Node()
    }
    createDelay() {
      const d = new Node()
      this.delays.push(d)
      return d
    }
    createBiquadFilter() {
      return new Node()
    }
    createDynamicsCompressor() {
      return new Node()
    }
    createStereoPanner() {
      return new Node()
    }
    createBufferSource() {
      const n = new Node()
      this.sources.push(n)
      return n
    }
    createBuffer(channels, n, hz) {
      const data = new Float32Array(n)
      const b = { duration: n / hz, getChannelData: () => data }
      this.buffers.push(b)
      return b
    }
    async decodeAudioData(url) {
      return { url }
    }
    async close() {
      this.state = 'closed'
    }
    async resume() {
      this.state = 'running'
    }
    async suspend() {
      this.state = 'suspended'
    }
  }
  globalThis.AudioContext = Audio
  globalThis.fetch = async (url, { signal }) => {
    loads.push({ url, signal })
    if (offline) throw Error('Unavailable')
    return { ok: true, arrayBuffer: async () => url }
  }
  t.after(() => Object.assign(globalThis, before))
  return { contexts, loads }
}

test('Corvid audio is opt-in, uses the eight local recordings and tracks the calling cloud', async (t) => {
  const { contexts, loads } = fake(t)
  const audio = createRookAudio()
  const clouds = [{ pan: -1, near: 1, flight: 1, cast: 1 }, {}]
  audio.update(1, true, clouds)
  assert.equal(contexts.length, 0)
  assert.equal(loads.length, 0)
  const ready = audio.enable()
  assert.equal(audio.enable(), ready)
  assert.ok(await ready)
  await new Promise((resolve) => setTimeout(resolve, 0))
  const [{ sources, buffers, delays }] = contexts
  assert.equal(new Set(loads.map((r) => r.url)).size, 8)
  for (const { url } of loads) {
    assert.match(url, /^\.\/wildlife\/audio\/rook-(crow|raven)-[1-4]\.mp3$/)
    const data = readFileSync(new URL('../public/' + url, import.meta.url))
    assert.equal(data.toString('ascii', 0, 3), 'ID3')
    assert.ok(data.byteLength > 3000)
  }
  for (const b of buffers) {
    const pcm = b.getChannelData(0)
    assert.equal(Math.abs(pcm[0]), 0)
    assert.equal(Math.abs(pcm.at(-1)), 0)
    assert.ok(pcm.every((v) => Number.isFinite(v) && Math.abs(v) <= 1))
    assert.ok(pcm.some((v) => Math.abs(v) > 0.93))
  }
  assert.equal(delays.length, 3)
  audio.update(1, true, clouds)
  const flock = sources.filter((s) => s.buffer.url)
  assert.equal(flock.length, 3)
  assert.ok(flock.some((s) => s.buffer.url.includes('crow')))
  assert.ok(flock.some((s) => s.buffer.url.includes('raven')))
  assert.ok(flock.every((s) => s.out.out.pan.value < 0))
  assert.ok(flock[1].startAt > flock[0].startAt)
  const n = sources.length
  clouds[0].pan = 1
  audio.update(1.01, true, clouds)
  assert.equal(sources.length, n)
  assert.ok(flock.every((s) => s.out.out.pan.value > 0))
  clouds[0] = { pan: 0.5, near: 1, hit: 1 }
  audio.update(1.02, true, clouds)
  assert.equal(sources.length, n + 5)
  audio.update(1.03, true, clouds)
  assert.equal(sources.length, n + 5)
  audio.update(1.04, false, clouds)
  assert.equal(contexts[0].state, 'suspended')
  assert.ok(delays.slice(0, 3).every((d) => !d.out))
  assert.ok(sources.every((s) => !s.playing && !s.out))
  audio.update(1.04, true, clouds)
  assert.equal(contexts[0].state, 'running')
  assert.equal(sources.length, n + 5)
  audio.dispose()
  assert.equal(contexts[0].state, 'closed')
  assert.ok(loads.every((r) => r.signal.aborted))
  assert.equal(await audio.enable(), false)
})

test('Missing recordings retain bounded wing, wind, pressure and impact audio, including after a seek', async (t) => {
  const { contexts } = fake(t, true)
  const audio = createRookAudio()
  await audio.enable()
  const [{ sources }] = contexts
  const clouds = [
    { pan: -0.62, near: 0.1, charge: 0.8 },
    { pan: 0.62, near: 0.7, charge: 0.8 },
  ]
  audio.update(1, true, clouds)
  assert.equal(sources.filter((s) => s.buffer.duration > 1.06 && s.buffer.duration < 1.08).length, 2)
  assert.ok(sources.every((s) => s.out.gain.value > 0 && s.playbackRate.value > 0))
  for (let i = 2; i <= 80; i++) audio.update(i, true, clouds)
  assert.ok(sources.length <= 32)
  const first = sources.slice()
  audio.update(0.1, true, clouds)
  assert.ok(first.every((s) => !s.playing))
  assert.ok(sources.length > first.length)
  audio.disable()
  assert.equal(contexts[0].state, 'closed')
})

test('Stopping a pending rooftop audio request leaves no voices', async (t) => {
  const { contexts } = fake(t)
  const audio = createRookAudio()
  const ready = audio.enable()
  audio.disable()
  assert.equal(await ready, false)
  assert.equal(contexts[0].state, 'closed')
  assert.equal(contexts[0].sources.length, 0)
})

const caster = () => ({
  pan: 0,
  near: 1,
  charge: 0.43,
  energy: 0,
  chargePhase: 0,
  travel: -1,
  serial: 0,
  cast: 0,
  power: 0,
})
const matching = (ctx, seconds) => ctx.sources.filter((s) => s.buffer.duration === seconds)

test('A held spell sustains two orbiting voices and builds in pitch, amplitude and electrical activity', async (t) => {
  const { contexts } = fake(t)
  const c = caster()
  const audio = createRookAudio()
  await audio.enable([c])
  const [ctx] = contexts
  audio.update(0, true, [c])
  const [body, air] = ctx.sources.filter((s) => s.loop)
  const start = [body, air].map((v) => [v.playbackRate.value, v.out.gain.value])
  assert.equal(matching(ctx, 0.104).length, 0)
  Object.assign(c, { energy: 1, charge: 1, chargePhase: Math.PI * 0.5 })
  audio.update(2.5, true, [c])
  for (const [i, v] of [body, air].entries()) {
    assert.ok(v.playbackRate.value > start[i][0] * 1.5)
    assert.ok(v.out.gain.value > start[i][1] * 3)
  }
  assert.ok(body.out.out.pan.value > 0 && air.out.out.pan.value < 0)
  const crest = body.out.gain.value
  assert.equal(matching(ctx, 0.104).length, 1)
  c.chargePhase += Math.PI
  audio.update(2.61, true, [c])
  assert.ok(body.out.gain.value < crest * 0.75)
  assert.equal(matching(ctx, 0.104).length, 1)
  c.chargePhase += Math.PI
  audio.update(2.72, true, [c])
  assert.equal(matching(ctx, 0.104).length, 2)
  // A very long frame sustains the same looping sources. Missed pulses stay skipped.
  c.chargePhase += Math.PI * 200
  audio.update(24, true, [c])
  assert.equal(ctx.sources.filter((s) => s.loop).length, 2)
  assert.equal(matching(ctx, 0.104).length, 3)
  assert.ok(body.playing && air.playing)
  c.charge = c.energy = 0
  audio.update(24.05, true, [c])
  assert.ok(!body.playing && !air.playing)
  assert.equal(matching(ctx, 0.82).length, 0, 'Cancelling a charge did not launch it')
  audio.dispose()
})

test('A quick cold-start cast plays once, moves the calls, and re-enabling mid-flight skips the blast', async (t) => {
  const { contexts } = fake(t)
  const c = caster()
  const audio = createRookAudio()
  const ready = audio.enable([c])
  Object.assign(c, {
    charge: 0,
    cast: 0.12,
    power: 0.36,
    serial: 1,
    flight: 0.98,
    travel: 0.28,
    pan: -0.9,
  })
  await ready
  const [ctx] = contexts
  audio.update(0.42, true, [c])
  const [light] = matching(ctx, 0.82)
  const calls = ctx.sources.filter((s) => s.buffer.url)
  assert.equal(calls.length, 3)
  assert.ok(calls.every((s) => s.startAt > light.startAt && s.out.out.pan.value < 0))
  Object.assign(c, { pan: 0.9, travel: 0.61, cast: 0.03 })
  audio.update(0.93, true, [c])
  assert.equal(matching(ctx, 0.82).length, 1)
  assert.ok(calls.every((s) => s.out.out.pan.value > 0))
  assert.ok(ctx.sources.filter((s) => s.buffer.url).length > 3)
  Object.assign(c, { cast: 1, serial: 2, power: 1, travel: 0 })
  audio.update(2.15, true, [c])
  const [, heavy] = matching(ctx, 0.82)
  assert.ok(heavy.out.gain.value > light.out.gain.value)
  assert.ok(heavy.playbackRate.value < light.playbackRate.value)
  audio.disable()
  await audio.enable([c])
  audio.update(2.21, true, [c])
  assert.equal(matching(contexts[1], 0.82).length, 0)
  assert.ok(contexts[1].sources.some((s) => s.buffer.url))
  audio.dispose()
})

test('Pause, tracking loss and mute cannot strand a sustained charge', async (t) => {
  const { contexts } = fake(t)
  const c = caster(),
    a = createRookAudio()
  await a.enable([c])
  const [ctx] = contexts
  a.update(0, true, [c])
  a.update(0.4, false, [c])
  assert.ok(ctx.sources.every((s) => !s.playing && !s.out))
  a.update(0.4, true, [c])
  assert.equal(ctx.sources.filter((s) => s.loop && s.playing).length, 2)
  Object.assign(c, { charge: 0, cast: 1, serial: 1, travel: 0.03 })
  a.update(0.5, false, [c])
  a.update(0.5, true, [c])
  assert.equal(matching(ctx, 0.82).length, 0)
  Object.assign(c, { charge: 0.5, cast: 0, travel: -1 })
  a.update(2.5, true, [c])
  assert.equal(ctx.sources.filter((s) => s.loop && s.playing).length, 2)
  a.disable()
  assert.ok(ctx.sources.every((s) => !s.playing && !s.out))
})
