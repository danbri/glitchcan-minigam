// The engine of a page folder in Node: speaker, tracks, voice, the real audio thread; and how a teacher's times, closings, stops and picture go in.
//   import { load, FORMS, teach, third } from './lib.mjs'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
const processors = {}
let port = null
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (n, c) => (processors[n] = c)
const away = { rhythm: 'away', pitch: 1.78, reading: 'woman', lengths: 'woman', chance: 'woman', lastValve: true }
export const FORMS = {
  tube36: { person: away, folds: 'none' },
  body: { person: { ...away, length: 0.972, throat: 0.9 }, folds: 'none' },
  body34: { person: { ...away, length: 34 / 36, throat: 0.9 }, folds: 'none' },
  body33: { person: { ...away, length: 33 / 36, throat: 0.9 }, folds: 'none' },
  body32: { person: { ...away, length: 32 / 36, throat: 0.9 }, folds: 'none' },
  wide33: { person: { ...away, length: 33 / 36, throat: 1 }, folds: 'none' },
  narrow33: { person: { ...away, length: 33 / 36, throat: 0.8 }, folds: 'none' },
  woman9: { person: 'woman9', folds: 'breath' },
  manplain: { person: 'manplain', folds: 'none' },
}
const threads = {}
export async function load(page, fs = 48000) {
  const E = resolve(page) + '/engine/'
  const version = (file, name) => new RegExp(name.replace('.', '\\.') + '(\\?v=\\w+)?').exec(readFileSync(E + file, 'utf8'))?.[1] || ''
  const tag = version('new-voice.js', './geckospeach.js')
  const { NewSpeaker, NewVoice, PEOPLE } = await import(E + 'new-voice.js' + tag)
  const { VOWELS } = await import(E + 'geckospeach.js' + tag)
  delete processors['geckospeach-long']
  await import(E + 'new-voice-core.js' + tag)
  const Thread = (threads[E] ??= processors['geckospeach-long']) // Node reads a module only once
  const { Voice, nextSample } = await import(E + 'geckospeach-core.js' + version('new-voice-core.js', './geckospeach-core.js'))
  const { CorrectionNet, Corrector } = existsSync(E + 'correction.js') ? await import(E + 'correction.js' + version('new-voice.js', './correction.js')) : {}
  const d = (f) => readFileSync(E + 'data/' + f)
  const pair = (f) => [d(f + '.json').toString(), d(f + '.bin').slice().buffer]
  const speaker = new NewSpeaker(...pair('new-voice'), d('words.txt').toString())
  speaker.addReadings(...pair('new-voice-readers'))
  speaker.addLengths(...pair('new-voice-lengths'))
  speaker.addRhythm('away', ...pair('new-voice-away'))
  for (const [name, file] of [[true, 'new-voice-correction'], ['woman', 'new-voice-correction-woman']]) if (existsSync(E + `data/${file}.json`)) speaker.addCorrection(...pair(file), name)
  globalThis.sampleRate = fs
  const tracksOf = (score) => NewVoice.prototype.tracksOf.call({ speaker, ctx: { sampleRate: fs } }, score)
  const ms = { audio: 0, network: 0, sound: 0 }
  // text -> samples, as on the page. noise: n x 100,000 numbers of the noise are thrown away before the start.
  const say = (text, { person, folds = 'none', rate = 1, pitch = 1, noise = 0 }) => {
    globalThis.sampleRate = fs
    globalThis.currentTime = 0
    let began = performance.now()
    const score = speaker.score(text, rate, pitch, folds, person)
    const tracks = tracksOf(score)
    let ended = false
    let more = true
    port = { postMessage: (m) => (ended ||= m.type === 'ended') }
    const thread = new Thread({})
    const { nextShape } = Voice.prototype
    Voice.prototype.nextShape = function () { if (noise && !this.moved) { this.moved = true; for (let j = noise * 1e5; j--; ) this.random() } return nextShape.call(this) }
    const post = (data) => thread.port.onmessage({ data: structuredClone(data) })
    post({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
    ms.network += performance.now() - began
    const next = (n) => { const began = performance.now(); const q = tracks.next(n); ms.network += performance.now() - began; if (q) post({ type: 'piece', id: 1, ...q }); return q }
    next(14)
    const out = []
    while (!ended) {
      while (more && tracks.done * 0.01 < (out.length * 128) / fs + 0.6) more = next(10)
      const b = new Float32Array(128)
      began = performance.now()
      thread.process([], [[b]])
      ms.audio += performance.now() - began
      out.push(b)
      globalThis.currentTime += 128 / fs
      if (out.length > 60000) throw new Error('no end')
    }
    Voice.prototype.nextShape = nextShape
    const x = new Float32Array(out.length * 128)
    out.forEach((b, i) => x.set(b, 128 * i))
    ms.sound += (1000 * x.length) / fs
    return x
  }
  return { fs, speaker, tracksOf, say, ms, PEOPLE, VOWELS, Voice, nextSample, CorrectionNet, Corrector }
}
// 48 -> 16 kHz: a low pass at 7.7 kHz, its delay taken away
const H = 90
const taps = Float64Array.from({ length: 2 * H + 1 }, (_, i) => { const t = i - H; return (0.5 + 0.5 * Math.cos((Math.PI * t) / (H + 1))) * (t ? Math.sin((2 * Math.PI * 7700 * t) / 48000) / (Math.PI * t) : (2 * 7700) / 48000) })
export function third(x) {
  if (x.some((v) => !Number.isFinite(v))) throw new Error('not finite')
  return Float32Array.from({ length: Math.floor(x.length / 3) }, (_, i) => { let s = 0; for (let j = -H; j <= H; j++) s += taps[j + H] * (x[3 * i + j] || 0); return s })
}
// The next score() of this person speaks with the teacher's times, closings, levels and stops (d: one sentence of inputs.py + stops.py).
const HALF = 0.0125
const LATE = 0.004
export function teach(e, person) {
  const who = typeof person === 'string' ? e.PEOPLE[person] : person
  const timer = e.speaker.timerOf(who)
  const usual = timer.say
  let stops = null
  const { valve } = e.Voice.prototype
  e.Voice.prototype.valve = function () { if (stops) this.score.stops = stops; return valve.call(this) }
  let Picture = null
  let old = null
  return {
    // picture: 'true' = the teacher's own, else that of the network
    use(d, picture) {
      stops = d.stops
      const hers = d.p.map((p, i) => ({ p, t0: d.t0[i], t1: d.t1[i] }))
      const at = (i) => (i + 0.5) * HALF - LATE
      const level = hers.map(({ p, t0, t1 }) => {
        if (!e.VOWELS.has(p)) return null
        const v = d.en.filter((_, i) => at(i) >= t0 + 0.2 * (t1 - t0) && at(i) <= t1 - 0.2 * (t1 - t0))
        return v.length ? v.reduce((a, b) => a + b) / v.length : d.en[Math.min(d.en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))]
      })
      const known = level.filter((v) => v !== null)
      const mean = known.reduce((a, b) => a + b, 0) / known.length
      timer.say = function (...all) {
        const own = usual.apply(this, all)
        if (own.phones.length !== hers.length || own.phones.some(({ p }, i) => p !== hers[i].p)) throw new Error('other sounds')
        const voiced = Array.from({ length: Math.floor(d.dur / HALF) + 2 }, (_, i) => (d.hz[i] > 0 ? 1 : 0))
        const levels = hers.flatMap(({ t0, t1 }, i) => (level[i] === null ? [] : [[(t0 + t1) / 2, ((level[i] - mean) * 0.8686) / 2]]))
        return { ...own, phones: hers.map((q, i) => ({ ...q, strong: own.phones[i].strong })), duration: d.dur, levels, closings: d.gci, voiced }
      }
      if (!Picture) { Picture = e.tracksOf(e.speaker.score(d.text, 1, 1, 'none', person)).mouths[0].picture.constructor; old = Picture.prototype.at }
      Picture.prototype.at = picture === 'true' ? (i) => d.heard[Math.min(i, d.heard.length - 1)] : old
    },
    own() { stops = null; timer.say = usual; if (Picture) Picture.prototype.at = old },
  }
}
export function wav(x, fs) {
  const b = Buffer.alloc(58 + 4 * x.length)
  b.write('RIFF', 0); b.writeUInt32LE(50 + 4 * x.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(18, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(fs, 24); b.writeUInt32LE(4 * fs, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34); b.write('fact', 38); b.writeUInt32LE(4, 42); b.writeUInt32LE(x.length, 46)
  b.write('data', 50); b.writeUInt32LE(4 * x.length, 54)
  Buffer.from(x.buffer, x.byteOffset, 4 * x.length).copy(b, 58)
  return b
}
