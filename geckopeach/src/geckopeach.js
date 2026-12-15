// Geckopeach: physically modelled speech and song in the browser.
//
//   import { GeckoPeach } from './src/geckopeach.js'
//   const gp = await GeckoPeach.create({ voice: 'woman' })   // after a user gesture
//   GeckoPeach.create({ backend: 'formant' })  // acoustics: 'tube' (default), 'formant' (Klatt), 'hybrid'
//   await gp.speak('Hello there.')
//   await gp.sing([{ lyric: 'la', midi: 67, beats: 1 }], { bpm: 100 })
//
// The sound is computed on the audio thread (worklet.js -> engine.js ->
// tract-core.js). Nothing is pre-recorded. Design: docs/geckopeach-20261215.md.
import { loadLexicon, textToPhrases, wordPhones, lexiconSize } from './g2p.js'
import { plan, planSong } from './planner.js'
import { VOICES, vowelsFor } from './voices.js'
import { BACKENDS } from './formant.js'

const base = new URL('../', import.meta.url)

export class GeckoPeach {
  static async create(opts = {}) {
    const gp = new GeckoPeach()
    await gp.init(opts)
    return gp
  }
  async init({ context, voice = 'man', lexicon = true, destination, backend = 'tube' } = {}) {
    this.ctx = context || new AudioContext({ latencyHint: 'interactive' })
    await this.ctx.audioWorklet.addModule(new URL('./worklet.js', import.meta.url))
    const vowelsP = fetch(new URL('data/vowels.json', base)).then((r) => r.json())
    const lexP = lexicon ? fetch(new URL('data/cmudict.txt', base)).then((r) => r.text()) : Promise.resolve('')
    this.vowels = await vowelsP
    this.voiceName = voice
    this.backend = backend
    this.node = new AudioWorkletNode(this.ctx, 'geckopeach', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { voice: VOICES[voice], backend } })
    this.output = this.ctx.createGain()
    // Raw worklet peaks are 0.38-0.66 (2026-12-15); gain 1.2 keeps them under 0.8.
    // The compressor is a safety limiter only: hard knee, high ratio, fast attack.
    this.output.gain.value = 1.2
    const limiter = this.ctx.createDynamicsCompressor()
    limiter.threshold.value = -3
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.002
    limiter.release.value = 0.1
    this.node.connect(this.output).connect(limiter).connect(destination || this.ctx.destination)
    this.onstate = null
    this.load = 0
    this._ended = null
    this.node.port.onmessage = (e) => {
      const m = e.data
      if (m.type === 'state' && this.onstate) this.onstate(m)
      else if (m.type === 'load') this.load = m.ms / 1000
      else if (m.type === 'ended' && this._ended) {
        const r = this._ended
        this._ended = null
        r()
      }
    }
    // The lexicon is 3.3 MB of text; speech works on rules until it arrives.
    this.lexiconReady = lexP.then((t) => t && loadLexicon(t))
    return this
  }
  get voices() {
    return Object.keys(VOICES)
  }
  setVoice(name) {
    this.voiceName = name
    this.node.port.postMessage({ type: 'voice', voice: VOICES[name] })
  }
  // Acoustic backend: 'tube' (the waveguide, default), 'formant' (Klatt
  // cascade/parallel, src/formant.js) or 'hybrid'. The score is the same.
  setBackend(name) {
    this.backend = name
    this.node.port.postMessage({ type: 'backend', backend: name })
  }
  get backends() {
    return BACKENDS
  }
  // Text -> score, without playing. Useful for showing phones and timing.
  score(text, opts = {}) {
    const v = VOICES[this.voiceName]
    return plan(textToPhrases(text), v, vowelsFor(this.vowels, v), opts)
  }
  play(score) {
    if (this.ctx.state !== 'running') this.ctx.resume()
    if (this._ended) this._ended()
    this.node.port.postMessage({ type: 'play', score })
    return new Promise((r) => (this._ended = r))
  }
  speak(text, opts = {}) {
    return this.play(this.score(text, opts))
  }
  sing(notes, opts = {}) {
    const v = VOICES[this.voiceName]
    return this.play(planSong(notes, v, vowelsFor(this.vowels, v), wordPhones, opts))
  }
  stop() {
    this.node.port.postMessage({ type: 'stop' })
    if (this._ended) {
      this._ended()
      this._ended = null
    }
  }
  get lexiconWords() {
    return lexiconSize()
  }
}

export { VOICES, textToPhrases }
