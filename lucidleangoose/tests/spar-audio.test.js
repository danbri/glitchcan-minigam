import assert from 'node:assert/strict'
import test from 'node:test'
import { createSparAudio } from '../src/worlds/spar-audio.js'

function fixture(t) {
  const previous = globalThis.AudioContext
  const contexts = []
  class Node {
    connect(to) {
      this.out = to
      return to
    }
    disconnect() {
      this.out = null
    }
    start() {
      this.playing = true
    }
    stop() {
      this.playing = false
    }
    gain = {}
    playbackRate = {}
    pan = {}
    threshold = {}
    ratio = {}
  }
  globalThis.AudioContext = class {
    sources = []
    constructor() {
      contexts.push(this)
    }
    createDynamicsCompressor() {
      return new Node()
    }
    createStereoPanner() {
      return new Node()
    }
    createGain() {
      return new Node()
    }
    createBufferSource() {
      const source = new Node()
      this.sources.push(source)
      return source
    }
    createBuffer(channels, n, rate) {
      assert.equal(channels, 1)
      const data = new Float32Array(n)
      return { duration: n / rate, getChannelData: () => data }
    }
    async resume() {
      this.state = 'running'
    }
    async suspend() {
      this.state = 'suspended'
    }
    async close() {
      this.state = 'closed'
    }
  }
  t.after(() => {
    if (previous) globalThis.AudioContext = previous
    else delete globalThis.AudioContext
  })
  return contexts
}

function actor(x = 0, mass = 6) {
  return { position: { x, y: 0 }, time: 1, distance: 0, speed: 0, landing: 0, skid: 0, mass }
}
const hit = (id, time = 1, impulse = 9) => ({ id, time, impulse, x: -0.56, speed: 3 })

test('Rivals foley only plays new, recent impacts, never replays paused or pre-opt-in contacts', async (t) => {
  const contexts = fixture(t)
  const audio = createSparAudio()
  const sim = { actors: [actor()], impact: hit(1) }
  audio.update(sim, true)
  assert.equal(contexts.length, 0)
  assert.equal(await audio.enable(), true)
  const [ctx] = contexts,
    { sources } = ctx
  audio.update(sim, true)
  sim.impact = hit(2, 0.69)
  audio.update(sim, true)
  assert.equal(sources.length, 0)
  sim.impact = hit(3, 0.75, 3)
  audio.update(sim, true)
  assert.equal(sources.length, 2)
  const soft = sources[0].out.gain.value
  assert.ok(sources.every((s) => s.playing && s.out.out.pan.value < 0))
  sim.impact = null
  audio.update(sim, true)
  sim.impact = hit(3)
  audio.update(sim, true)
  assert.equal(sources.length, 2)
  sim.impact = hit(4)
  audio.update(sim, false)
  assert.equal(ctx.state, 'suspended')
  assert.ok(sources.every((s) => !s.playing && !s.out))
  audio.update(sim, true)
  assert.equal(ctx.state, 'running')
  assert.equal(sources.length, 2)
  sim.impact = hit(5, 1, 15)
  audio.update(sim, true)
  assert.equal(sources.length, 4)
  assert.ok(
    sources[2].out.gain.value > soft && sources[2].playbackRate.value < sources[0].playbackRate.value,
  )
  audio.dispose()
  assert.equal(ctx.state, 'closed')
  assert.ok(sources.every((s) => !s.playing && !s.out))
  assert.equal(await audio.enable(), false)
})

test('Paw weight, movement direction, landings, skids and breaths follow simulation time', async (t) => {
  const contexts = fixture(t)
  const audio = createSparAudio()
  const a = actor(-0.6, 3),
    b = actor(0.6, 12)
  const update = () => audio.update({ actors: [a, b] }, true)
  await audio.enable()
  const [{ sources }] = contexts
  update()
  assert.equal(sources.length, 0)
  a.speed = 1
  b.speed = -1
  a.distance = 0.32
  b.distance = -0.32
  a.time = b.time = 1.12
  update()
  assert.equal(sources.length, 2)
  assert.ok(sources[1].out.gain.value > sources[0].out.gain.value)
  assert.ok(sources[1].playbackRate.value < sources[0].playbackRate.value)
  assert.ok(sources[1].out.out.pan.value > 0)
  a.position.y = 0.1
  a.distance = 0.7
  a.skid = 0.4
  a.time = 1.24
  update()
  assert.equal(sources.length, 2)
  a.position.y = 0
  a.landing = 0.72
  a.time = 1.25
  update()
  update()
  assert.equal(sources.length, 5)
  a.skid = 0
  a.landing = 0.35
  a.time = 1.36
  update()
  assert.equal(sources.length, 6)
  assert.ok(sources.at(-1).buffer.duration > 0.4)
  for (const source of sources) {
    const data = source.buffer.getChannelData(0)
    assert.ok(data.every((x) => Number.isFinite(x) && Math.abs(x) <= 1))
    assert.ok(data.some((x) => Math.abs(x) > 0.1))
    assert.ok(data[0] === 0 && data.at(-1) === 0)
    source.onended()
    assert.equal(source.out, null)
  }
  audio.dispose()
})

test('Disabling or leaving Rivals while Web Audio is resuming cancels startup', async (t) => {
  const contexts = fixture(t)
  const audio = createSparAudio()
  const first = audio.enable()
  assert.equal(audio.enable(), first)
  audio.disable()
  assert.equal(await first, false)
  const second = audio.enable()
  audio.dispose()
  assert.equal(await second, false)
  assert.equal(contexts.length, 2)
  assert.ok(contexts.every((ctx) => ctx.state === 'closed' && !ctx.sources.length))
})

test('The first solver tick scales contact by both masses, with no second attack as impulse accumulates', async (t) => {
  const contexts = fixture(t)
  const audio = createSparAudio()
  await audio.enable()
  const [{ sources }] = contexts
  const sim = { actors: [actor(-0.2, 3), actor(0.2, 3)], impact: hit(1, 1, 0.1) }
  audio.update(sim, true)
  assert.equal(sources.length, 2)
  const small = sources[0].out.gain.value
  sim.impact.impulse = 7
  for (const a of sim.actors) a.time = 1.085
  audio.update(sim, true)
  assert.equal(sources.length, 2)
  for (const a of sim.actors) {
    a.mass = 12
    a.time = 1.25
  }
  sim.impact = hit(2, 1.25, 0.1)
  audio.update(sim, true)
  assert.equal(sources.length, 4)
  assert.ok(sources[2].out.gain.value > small)
  audio.dispose()
})

test('A grip triggers a single recorded cry, swing strain and a travelling howl on release', async (t) => {
  const contexts = fixture(t)
  const requests = []
  const original = globalThis.fetch
  t.after(() => {
    globalThis.fetch = original
  })
  globalThis.fetch = async (url) => {
    requests.push(url)
    return { ok: true, arrayBuffer: async () => url }
  }
  globalThis.AudioContext.prototype.decodeAudioData = async (path) => ({ path })
  const audio = createSparAudio()
  const sim = { actors: [actor(-0.3), actor(0.3)], grapple: null, release: null }
  const tick = (audible = true) => audio.update(sim, audible)
  tick()
  assert.equal(requests.length, 0)
  await audio.enable()
  await new Promise((resolve) => setTimeout(resolve, 0))
  const [{ sources }] = contexts
  assert.equal(new Set(requests).size, 4)
  sim.grapple = { id: 1, stage: 'bite', leader: 0, tension: 0 }
  tick()
  tick()
  assert.equal(sources.length, 2)
  assert.match(sources[1].buffer.path, /call-[abc]\.mp3$/)
  assert.ok(sources[1].out.out.pan.value > 0)
  sim.grapple.stage = 'swing'
  sim.grapple.tension = 45
  sim.actors[1].position.x = -0.5
  tick()
  tick()
  assert.ok(sources[1].out.out.pan.value < 0)
  assert.equal(sources.length, 3)
  sim.grapple = null
  sim.release = { id: 1, leader: 0, time: 1, speed: 2.05, flung: true }
  tick()
  tick()
  assert.equal(sources.length, 5)
  assert.match(sources[4].buffer.path, /long-call\.mp3$/)
  sim.grapple = { id: 2, stage: 'bite', leader: 1 }
  tick(false)
  tick()
  assert.equal(sources.length, 5)
  sim.grapple = { id: 3, stage: 'bite', leader: 1 }
  tick()
  assert.equal(sources.length, 7)
  assert.notEqual(sources[1].buffer.path, sources[6].buffer.path)
  audio.dispose()
})

test('Release after a broken grip cannot play a flight howl, and failed MP3 loads retain foley', async (t) => {
  const contexts = fixture(t)
  const original = globalThis.fetch
  t.after(() => {
    globalThis.fetch = original
  })
  globalThis.fetch = async () => {
    throw Error('Offline')
  }
  globalThis.AudioContext.prototype.decodeAudioData = async () => {}
  const audio = createSparAudio()
  await audio.enable()
  const sim = { actors: [actor(-0.4), actor(0.4)], grapple: { id: 4, leader: 0, stage: 'bite' } }
  audio.update(sim, true)
  sim.grapple = null
  sim.release = { id: 4, leader: 0, speed: 0.48, time: 1, flung: false, broken: true }
  audio.update(sim, true)
  assert.equal(contexts[0].sources.length, 3)
  assert.ok(contexts[0].sources.every((s) => s.buffer.duration < 1))
  audio.dispose()
})
