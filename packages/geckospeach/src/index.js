// The public interface of the package. The voice itself is geckopeach/src/net-player.js and what it imports; build.mjs
// joins them. README.md has the use, index.d.ts the types.
import { NetVoice } from 'gecko/net-player.js'
import { NetScore, fill } from 'gecko/net-voice.js'
import { ControlVoice } from 'gecko/control-voice.js'
import { withValues } from 'gecko/voice-values.js'
import { VOICES as TABLE, VOICE_KNOBS, vowelsFor } from 'gecko/voices.js'
import { SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS } from 'gecko/tract-core.js'
import { CONS_KNOBS } from 'gecko/phonemes.js'
import { OMEGA } from 'gecko/articulators.js'
import { useWorklet } from './assets.js'

export const SAMPLE_RATE = 48000
// rate and pitch: what a voice uses when the caller gives nothing. Man 3: the owner's choice by ear, as on the demo page.
export const voices = Object.freeze([
  Object.freeze({ id: 'man3', label: 'Man 3', rate: 1.3, pitch: 0.8 }),
  Object.freeze({ id: 'woman2', label: 'Woman 2 (trial)', rate: 1, pitch: 1 }),
])
const TABLES = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS, OMEGA } // as in net-worklet.js

function known(id) {
  if (!voices.some((v) => v.id === id)) throw new RangeError(`geckospeach: no voice "${id}" (${voices.map((v) => v.id).join(', ')})`)
  return id
}
function reading(id, opts) {
  const start = voices.find((v) => v.id === id)
  const { rate = start.rate, pitch = start.pitch, seed = 0 } = opts
  if (!(rate > 0 && rate < Infinity && pitch > 0 && pitch < Infinity)) throw new RangeError('geckospeach: rate and pitch are numbers over 0')
  return { rate, pitch, seed }
}
const phonesOf = (score) => score.segments.map((s) => ({ phone: s.p, start: s.t0, end: s.t1 }))

// Loads the files of a voice before they are necessary. No audio context, no tap.
export async function preload(voice = 'man3') {
  const f = NetVoice.preload(known(voice))
  await Promise.all([f.model, f.vowels, f.prosody, f.lexicon])
}

// Text -> samples, without a page and without an audio context.
export async function synthesize(text, { voice = 'man3', ...opts } = {}) {
  const r = reading(known(voice), opts)
  const f = NetVoice.preload(voice)
  const [model, table, prosody] = await Promise.all([f.model, f.vowels, f.prosody, f.lexicon])
  const v = Object.assign(Object.create(NetVoice.prototype), { model, prosody, voice: TABLE.man, vowels: vowelsFor(table, TABLE.man) })
  const score = v.score(String(text), r)
  if (!score.net) return { samples: new Float32Array(0), sampleRate: SAMPLE_RATE, duration: 0, phones: [] }
  const { sentences, total, gci } = score.net
  const net = new NetScore(model, sentences, total, gci, SAMPLE_RATE)
  const tracks = net.empty()
  for (let q; (q = net.next(50)); ) fill(tracks, net.names, q)
  const samples = withValues(TABLE.man, TABLES, () => {
    const c = new ControlVoice(SAMPLE_RATE, tracks)
    const y = new Float32Array(Math.floor(c.end * SAMPLE_RATE))
    c.render(y)
    return y
  })
  return { samples, sampleRate: SAMPLE_RATE, duration: samples.length / SAMPLE_RATE, phones: phonesOf(score) }
}

class Voice {
  #net
  #id
  #own // { rate, pitch } from the caller; undefined = the start value of the voice that speaks
  #change = 0
  #closed = false
  constructor(net, id, { rate, pitch, seed = 0 }) {
    this.#net = net
    this.#id = id
    this.#own = { rate, pitch }
    this.seed = seed
  }
  get rate() {
    return reading(this.#id, this.#own).rate
  }
  set rate(v) {
    reading(this.#id, { rate: v })
    this.#own.rate = v
  }
  get pitch() {
    return reading(this.#id, this.#own).pitch
  }
  set pitch(v) {
    reading(this.#id, { pitch: v })
    this.#own.pitch = v
  }
  get voice() {
    return this.#id
  }
  get context() {
    return this.#net.ctx
  }
  // The node before the safety limiter: connect an analyser here.
  get output() {
    return this.#net.output
  }
  get speaking() {
    return !!this.#net.playing
  }
  // Blocks of 128 samples of silence that were put in because the network was too slow for the sound.
  get gaps() {
    return this.#net.gaps
  }
  // Resolves when the sound ends, or at stop(), or when another speak() starts.
  async speak(text, { rate = this.rate, pitch = this.pitch, seed = this.seed } = {}) {
    if (this.#closed || this.context.state === 'closed') throw new Error('geckospeach: this voice is closed')
    const score = this.#net.score(String(text), reading(this.#id, { rate, pitch, seed }))
    await this.#net.play(score)
  }
  stop() {
    this.#net.stop()
  }
  // The next speak() uses the new voice.
  async setVoice(id) {
    const change = ++this.#change
    const model = await NetVoice.model(known(id))
    if (change !== this.#change) return // a later call has another voice
    this.#net.model = model
    this.#id = id
  }
  async close() {
    if (this.#closed) return
    this.#closed = true
    this.stop()
    this.#net.node.disconnect()
    this.#net.output.disconnect()
    if (this.#net.own && this.context.state !== 'closed') await this.#net.ctx.close()
  }
}

// Call this in the handler of a tap or a key, with no await before it: the audio context is made and started here.
export function createVoice({ voice = 'man3', context, destination, workletUrl, ...opts } = {}) {
  let ctx = context
  try {
    reading(known(voice), opts) // a wrong value stops here, before a context is made
    if (!ctx) {
      try {
        ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: SAMPLE_RATE })
      } catch {
        ctx = new AudioContext({ latencyHint: 'interactive' })
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  } catch (e) {
    return Promise.reject(e)
  }
  return (async () => {
    try {
      useWorklet(ctx, workletUrl)
      const net = await NetVoice.create({ context: ctx, destination, voice })
      net.own = !context
      await net.lexiconReady
      return new Voice(net, voice, opts)
    } catch (e) {
      if (!context) ctx.close().catch(() => {})
      throw e
    }
  })()
}
