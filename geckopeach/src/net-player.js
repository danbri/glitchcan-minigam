// The network voice on a page: text -> spoken words (spoken.js, g2p.js) -> its own times and pitch (net-timing.js) -> network,
// on the page's thread in small pieces -> sound on the audio thread (net-worklet.js). The same interface as GeckoPeach (geckopeach.js), without song.
//
//   const v = await NetVoice.create()     // in a click: the audio context must start there
//   await v.lexiconReady
//   await v.speak('Hello there.')
//
// The sound can start when the first 0.3 s of tracks are ready; the rest follows while it speaks.
import { loadLexicon, textToPhrases, lexiconSize, wordVariants } from './g2p.js'
import { spoken } from './spoken.js'
import { Prosody } from './prosody.js'
import { timedSentences } from './net-timing.js'
import { VOICES, vowelsFor } from './voices.js'
import { NetModel, NetScore } from './net-voice.js'

const base = new URL('../', import.meta.url)
const RATE = 48000 // the tube has a whole number of sections: 46 at 48 kHz is the trained length within 0.1 %
const WEIGHTS = 'data/net-man2.bin'
let loaded = null
const FIRST = 30 // steps of 10 ms in the first piece
const PIECE = 10
const SPARE = 20
const BUFFER = 4 // seconds of tracks ahead of the sound

export class NetVoice {
  static create(opts = {}) {
    const v = new NetVoice()
    return v.init(opts)
  }
  // Loads the network, the vowel table and the dictionary before the first press (no audio context needed).
  static preload(weights = WEIGHTS) {
    if (loaded && loaded.weights === weights) return loaded
    const made = {}
    const get = (f, as) => fetch(new URL(f, base)).then((r) => (r.ok ? r[as]() : Promise.reject(new Error(f + ': ' + r.status))))
    const o = {
      weights,
      // The model of a voice, made one time; all voices are in one file.
      model: get(weights, 'arrayBuffer').then((b) => (name) => {
        const m = (made[name || ''] ||= new NetModel(b, name))
        m.parts(RATE)
        return m
      }),
      vowels: get('data/vowels.json', 'json'),
      prosody: get('data/prosody-man.json', 'json').then((q) => new Prosody(q)),
      lexicon: lexiconSize() ? Promise.resolve(lexiconSize()) : get('data/cmudict.txt', 'text').then(loadLexicon),
    }
    const fail = () => loaded === o && (loaded = null) // the next press tries again
    for (const p of [o.model, o.vowels, o.prosody, o.lexicon]) p.catch(fail)
    return (loaded = o)
  }
  async init({ context, destination, voice, weights = WEIGHTS, gain = 1.2 } = {}) {
    let ctx = context
    if (!ctx) {
      try {
        ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: RATE })
      } catch {
        ctx = new AudioContext({ latencyHint: 'interactive' }) // then the tube is up to 0.6 % longer or shorter
      }
    }
    this.ctx = ctx
    this.voice = VOICES.man // its planner and tables: the network of all voices learned with them
    this.onstate = null
    this.load = 0
    this.gaps = 0
    this.id = 0
    const files = NetVoice.preload(weights)
    this.lexiconReady = files.lexicon
    const [model, table, prosody] = await Promise.all([files.model, files.vowels, files.prosody, ctx.audioWorklet.addModule(new URL('./net-worklet.js', import.meta.url))])
    this.models = model
    this.setVoice(voice)
    this.prosody = prosody
    this.vowels = vowelsFor(table, this.voice)
    this.node = new AudioWorkletNode(ctx, 'geckopeach-net', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { voice: { values: this.voice.values } } })
    this.output = ctx.createGain()
    this.output.gain.value = gain
    const limiter = ctx.createDynamicsCompressor() // a safety limiter only, as in geckopeach.js
    limiter.threshold.value = -3
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.002
    limiter.release.value = 0.1
    this.node.connect(this.output).connect(limiter).connect(destination || ctx.destination)
    this.node.port.onmessage = ({ data: m }) => this.message(m)
    return this
  }
  // 'man' or 'woman' (the names in the network file). The next text uses it.
  setVoice(name) {
    this.model = this.models(name)
  }
  message(m) {
    const p = this.playing
    if (m.type === 'load') this.load = m.ms / 1000
    else if (m.type === 'started') this.startedAt = m.at
    else if (m.type === 'state' && p && m.id === p.id) {
      p.t = m.t
      this.wake()
      const g = p.score.net.gci
      while (p.k + 2 < g.length && g[p.k + 1] <= m.t) p.k++
      const s = p.score.segments.find((s) => m.t >= s.t0 && m.t < s.t1)
      if (this.onstate) this.onstate({ ...m, label: s ? s.p : '', f0: 1 / (g[p.k + 1] - g[p.k]) })
    } else if (m.type === 'ended' && p && m.id === p.id) {
      this.gaps += m.gaps
      this.finish()
    }
  }
  wake() {
    if (this.waiting) this.waiting()
    this.waiting = null
  }
  finish() {
    const p = this.playing
    this.playing = null
    this.wake()
    if (p) p.done()
  }
  // Text -> score with phones and times (segments), without sound. opts: { rate, pitch, seed }, 1 = the voice's own; another
  // seed gives another reading, the same text and seed always sound the same.
  score(text, opts = {}) {
    const phrases = textToPhrases(spoken(text, (w) => wordVariants(w).length > 0))
    if (!phrases.length) return { segments: [], duration: 0 }
    const net = timedSentences(this.prosody, phrases, this.voice, this.vowels, this.model.reading(opts))
    return { segments: net.segments, duration: net.duration, net }
  }
  async play(score) {
    if (this.ctx.state !== 'running') this.ctx.resume()
    this.finish()
    if (!score.net) return
    const { sentences, total, gci } = score.net
    const net = new NetScore(this.model, sentences, total, gci, this.ctx.sampleRate)
    const p = (this.playing = { id: ++this.id, score, t: 0, k: 0 })
    const ended = new Promise((r) => (p.done = r))
    const post = (q) => q && this.node.port.postMessage({ type: 'piece', id: p.id, q }, [q.tracks.buffer, q.Rd.buffer, q.logA.buffer, q.W.buffer])
    this.node.port.postMessage({ type: 'play', id: p.id, c: net.empty(), names: net.names, total })
    // A slow page thread gets a longer start: SPARE times the work of one PIECE, so a pause of the page makes no gap.
    // The sound starts with the first message, so both pieces are ready before it.
    const t = performance.now()
    const first = net.next(FIRST)
    const work = ((performance.now() - t) * PIECE) / FIRST // ms for one piece
    const more = net.next(Math.min(200, Math.ceil((SPARE * work) / 10)))
    post(first)
    post(more)
    // Pieces with a rest between them, so the page stays usable. A message channel, because browsers slow timers of a hidden page.
    const ch = new MessageChannel()
    ch.port1.onmessage = () => {
      if (this.playing !== p) return ch.port1.close()
      if (net.done / 100 > p.t + BUFFER) this.waiting = () => ch.port2.postMessage(0)
      else {
        const q = net.next(PIECE)
        post(q)
        if (q) ch.port2.postMessage(0)
        else ch.port1.close()
      }
    }
    ch.port2.postMessage(0)
    return ended
  }
  speak(text, opts = {}) {
    return this.play(this.score(text, opts))
  }
  stop() {
    this.node.port.postMessage({ type: 'stop' })
    this.finish()
  }
}
