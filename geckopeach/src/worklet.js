// Geckopeach AudioWorklet: runs the engine on the audio thread.
// Messages in:  { type: 'voice', voice }  { type: 'backend', backend }  { type: 'play', score }  { type: 'stop' }
//               (backend: 'tube' (default), 'formant' or 'hybrid'; see engine.js and formant.js)
// Messages out: { type: 'state', diam, label, f0, n }  (about 30 per second)
//               { type: 'ended' }  { type: 'load', ms }  (render time per second of audio)
import { Engine } from './engine.js'

class GeckoPeachProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super()
    const voice = options.processorOptions.voice
    this.engine = new Engine(sampleRate, voice, (Math.random() * 1e9) | 0, options.processorOptions.backend || 'tube')
    this.post = 0
    this.busy = 0
    this.rendered = 0
    this.wasPlaying = false
    this.port.onmessage = (e) => {
      const m = e.data
      if (m.type === 'voice') this.engine.setVoice(m.voice, (Math.random() * 1e9) | 0)
      else if (m.type === 'backend') this.engine.setBackend(m.backend, (Math.random() * 1e9) | 0)
      else if (m.type === 'play') this.engine.play(m.score, 0.02)
      else if (m.type === 'stop') this.engine.stop()
    }
  }
  process(inputs, outputs) {
    const out = outputs[0][0]
    if (!out) return true
    const t = globalThis.performance ? performance.now() : 0
    this.engine.render(out)
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out)
    if (globalThis.performance) {
      this.busy += performance.now() - t
      this.rendered += out.length
      if (this.rendered >= sampleRate) {
        this.port.postMessage({ type: 'load', ms: this.busy })
        this.busy = 0
        this.rendered = 0
      }
    }
    this.post += out.length
    if (this.post >= sampleRate / 30) {
      this.post = 0
      const e = this.engine
      this.port.postMessage({ type: 'state', diam: Float32Array.from(e.diam), velum: e.art.x[10], label: e.label, f0: e.f0, voicing: e.src.voicing })
    }
    if (this.wasPlaying && !this.engine.playing) this.port.postMessage({ type: 'ended' })
    this.wasPlaying = this.engine.playing
    return true
  }
}

registerProcessor('geckopeach', GeckoPeachProcessor)
