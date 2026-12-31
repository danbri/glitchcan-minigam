// Copy of ../../learned-correction-20261230/scripts/persons.mjs that also loads the correction `sharp`.
// Persons of a page from text, through its own audio thread, with several noises.   node persons.mjs <folder of page.sh> <texts.json> <out folder> <noises 5,6,7,8> [persons]
//   -> <out>/<person>/<noise>/<id>.wav (16 kHz) and, for the first noise, <out>/<person>48/<id>.wav (48 kHz). man9correct: man9 with the learned correction. Prints the cost. RATE, PITCH: other speed and pitch.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const [page, input, out, noises, who = 'manplain,mancorrect,man9,man9correct'] = process.argv.slice(2)
const processors = {}; let port = null
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (n, c) => (processors[n] = c)
const FS = (globalThis.sampleRate = 48000)
const E = resolve(page) + '/engine/'
const tag = /geckospeach\.js(\?v=\w+)/.exec(readFileSync(E + 'new-voice.js', 'utf8'))[1]
const { NewSpeaker, NewVoice, PEOPLE } = await import(E + 'new-voice.js' + tag)
await import(E + 'new-voice-core.js' + tag)
const core = /geckospeach-core\.js\?v=\w+/.exec(readFileSync(E + 'new-voice-core.js', 'utf8'))[0]
const { Voice } = await import(E + core)
const Thread = processors['geckospeach-long']
const d = (f) => readFileSync(E + 'data/' + f)
const pair = (f) => [d(f + '.json').toString(), d(f + '.bin').slice().buffer]
const speaker = new NewSpeaker(...pair('new-voice'), d('words.txt').toString())
speaker.addReadings(...pair('new-voice-readers')); speaker.addLengths(...pair('new-voice-lengths')); speaker.addRhythm('away', ...pair('new-voice-away')); speaker.addCorrection(...pair('new-voice-correction'))
speaker.addReadings(...pair('new-voice-readers')); speaker.addLengths(...pair('new-voice-lengths')); speaker.addRhythm('away', ...pair('new-voice-away')); speaker.addCorrection(...pair('new-voice-correction-sharp'), 'sharp')
PEOPLE.man9correct = { ...PEOPLE.man9, correct: true }
let noise = 0, used = 0
const { nextShape } = Voice.prototype
Voice.prototype.nextShape = function () { if (this.sample === 0 && !this.moved) { this.moved = true; used++; for (let j = noise * 1e5; j--; ) this.random() } return nextShape.call(this) }
const H = 90
const taps = Float64Array.from({ length: 2 * H + 1 }, (_, i) => { const t = i - H; return (0.5 + 0.5 * Math.cos((Math.PI * t) / (H + 1))) * (t ? Math.sin((2 * Math.PI * 7700 * t) / FS) / (Math.PI * t) : (2 * 7700) / FS) })
const third = (x) => Float32Array.from({ length: Math.floor(x.length / 3) }, (_, i) => { let s = 0; for (let j = -H; j <= H; j++) s += taps[j + H] * (x[3 * i + j] || 0); return s })
function wav(x, fs) { const b = Buffer.alloc(58 + 4 * x.length); b.write('RIFF', 0); b.writeUInt32LE(50 + 4 * x.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(18, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(fs, 24); b.writeUInt32LE(4 * fs, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34); b.write('fact', 38); b.writeUInt32LE(4, 42); b.writeUInt32LE(x.length, 46); b.write('data', 50); b.writeUInt32LE(4 * x.length, 54); Buffer.from(x.buffer, x.byteOffset, 4 * x.length).copy(b, 58); return b }
function say(text, person) {
  const T = { audio: 0, network: 0 }
  globalThis.currentTime = 0
  const score = speaker.score(text, +(process.env.RATE || 1), +(process.env.PITCH || 1), person.startsWith('man9') ? 'breath' : 'none', person)
  const tracks = NewVoice.prototype.tracksOf.call({ speaker, ctx: { sampleRate: FS } }, score)
  let ended = false, more = true; const all = []
  port = { postMessage: (m) => (ended ||= m.type === 'ended') }
  const thread = new Thread({}); const post = (data) => thread.port.onmessage({ data: structuredClone(data) })
  post({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
  const next = (n) => { const t = performance.now(); const q = tracks.next(n); T.network += performance.now() - t; if (q) post({ type: 'piece', id: 1, ...q }); return q }
  next(14)
  while (!ended) {
    while (more && tracks.done * 0.01 < (all.length * 128) / FS + 0.6) more = next(10)
    const b = new Float32Array(128); const t = performance.now(); thread.process([], [[b]]); T.audio += performance.now() - t; all.push(b); globalThis.currentTime += 128 / FS
    if (all.length > 60000) throw new Error('no end')
  }
  const s = new Float32Array(all.length * 128); all.forEach((b, i) => s.set(b, 128 * i)); return [s, T]
}
const texts = Object.entries(JSON.parse(readFileSync(input, 'utf8')))
const cost = {}
for (const [id, text] of texts) for (const person of who.split(',')) for (noise of noises.split(',').map(Number)) {
  const [s, T] = say(text, person)
  if (s.some((v) => !Number.isFinite(v))) throw new Error('not finite ' + id + person)
  const c = (cost[person] ||= { audio: 0, network: 0, sound: 0 }); c.audio += T.audio; c.network += T.network; c.sound += s.length / 48
  mkdirSync(`${out}/${person}/${noise}`, { recursive: true }); writeFileSync(`${out}/${person}/${noise}/${id}.wav`, wav(third(s), 16000))
  if (noise === +noises.split(',')[0]) { mkdirSync(`${out}/${person}48`, { recursive: true }); writeFileSync(`${out}/${person}48/${id}.wav`, wav(s, FS)) }
}
console.log('noises set', used)
for (const [p, c] of Object.entries(cost)) console.log(p, (c.sound / 1000).toFixed(0), 's; audio thread', (c.audio / c.sound).toFixed(3), 'networks', (c.network / c.sound).toFixed(3), 'of real time')
