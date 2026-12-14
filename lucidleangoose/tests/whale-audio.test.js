import assert from 'node:assert/strict'
import test from 'node:test'
import { createWhaleAudio } from '../src/whale-audio.js'

function fixture(t) {
  const previous = globalThis.AudioContext
  const sessions = []
  class Node {
    constructor() {
      for (const key of [
        'gain',
        'frequency',
        'Q',
        'pan',
        'delayTime',
        'threshold',
        'ratio',
        'attack',
        'release',
        'playbackRate',
      ]) {
        this[key] = {
          value: 1,
          setTargetAtTime(v) {
            assert.ok(Number.isFinite(v))
            this.value = v
          },
        }
      }
    }
    connect(to) {
      return to
    }
    disconnect() {
      this.disconnected = true
    }
    start() {
      this.playing = true
    }
    stop() {
      this.playing = false
    }
  }
  globalThis.AudioContext = class {
    currentTime = 0
    nodes = []
    constructor() {
      sessions.push(this)
    }
    createDynamicsCompressor() {
      return new Node()
    }
    createDelay() {
      return new Node()
    }
    createBiquadFilter() {
      return new Node()
    }
    createGain() {
      return new Node()
    }
    createStereoPanner() {
      return new Node()
    }
    createBufferSource() {
      const source = new Node()
      this.nodes.push(source)
      return source
    }
    createBuffer(ch, n, hz) {
      assert.equal(ch, 1)
      assert.ok(hz > 16000)
      const data = new Float32Array(n)
      return { getChannelData: () => data }
    }
    async suspend() {
      this.state = 'suspended'
    }
    async resume() {
      this.state = 'running'
    }
    async close() {
      this.state = 'closed'
    }
  }
  t.after(() => {
    if (previous) globalThis.AudioContext = previous
    else delete globalThis.AudioContext
  })
  return sessions
}

test('Fjord audio respects opt-in, pause, event edges, hidden whale and teardown', async (t) => {
  const contexts = fixture(t)
  const audio = createWhaleAudio()
  audio.update({ time: 0, events: ['impact'] })
  assert.equal(contexts.length, 0)
  assert.equal(await audio.enable(), true)
  const [c] = contexts
  assert.ok(c.nodes.length > 1 && c.nodes.every((n) => n.loop && n.playing))
  const n = c.nodes.length
  audio.update({ time: 1, events: ['impact'], paused: true })
  assert.equal(c.state, 'suspended')
  audio.update({ time: 2, events: ['breath'], visible: false })
  assert.equal(c.state, 'running')
  assert.equal(c.nodes.length, n)
  for (const [i, ev] of ['launch', 'impact', 'fluke', 'breath', 'call'].entries()) {
    audio.update({ time: 5 + i, pan: -0.4, range: 19, speed: 1.5, events: [ev] })
    audio.update({ time: 5.1 + i })
    assert.equal(c.nodes.length, n + i + 1)
    const data = c.nodes.at(-1).buffer.getChannelData(0)
    assert.ok(data.every(Number.isFinite))
    assert.ok(data.some((v) => Math.abs(v) > 0.02))
  }
  audio.disable()
  assert.equal(c.state, 'closed')
  assert.ok(c.nodes.every((n) => n.disconnected && !n.playing))
  assert.equal(await audio.enable(), true)
  assert.equal(contexts.length, 2)
  audio.dispose()
  assert.equal(contexts[1].state, 'closed')
  assert.equal(await audio.enable(), false)
})

test('Leaving Whale Sound while Web Audio is resuming cancels the pending graph', async (t) => {
  const sessions = fixture(t)
  const audio = createWhaleAudio()
  const started = audio.enable()
  assert.equal(audio.enable(), started)
  audio.dispose()
  assert.equal(await started, false)
  assert.equal(sessions.length, 1)
  assert.equal(sessions[0].state, 'closed')
  assert.equal(sessions[0].nodes.length, 0)
})
