// Persons of a page from text, through its own audio thread, with a repair of the correction to try.
//   node say.mjs <folder of page.sh> <texts.json> <out folder> <noises 5,6,7,8> <name=person[:repair]> ...
//   -> <out>/<name>/<noise>/<id>.wav (16 kHz, 16 bits, moved by 82 samples), <out>/<name>48/<id>.wav (48 kHz, first noise), <out>/times/<id>.json (the sounds). Prints the cost.
// persons: manplain, mancorrect, mansharp, man9 ... repair: the name of a function in repairs.mjs (changes Corrector). Why: ../README.md
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
const [page, input, out, noises, ...forms] = process.argv.slice(2)
const processors = {}; let port = null
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (n, c) => (processors[n] = c)
const FS = (globalThis.sampleRate = 48000)
const E = resolve(page) + '/engine/'
const tag = /geckospeach\.js(\?v=\w+)/.exec(readFileSync(E + 'new-voice.js', 'utf8'))[1]
const { NewSpeaker, NewVoice, PEOPLE } = await import(E + 'new-voice.js' + tag)
await import(E + 'new-voice-core.js' + tag)
const { Voice } = await import(E + /geckospeach-core\.js\?v=\w+/.exec(readFileSync(E + 'new-voice-core.js', 'utf8'))[0])
const { Corrector } = await import(E + /correction\.js(\?v=\w+)?/.exec(readFileSync(E + 'new-voice.js', 'utf8'))[0])
const { REPAIRS } = await import('./repairs.mjs').catch(() => ({ REPAIRS: {} }))
const Thread = processors['geckospeach-long']
const d = (f) => readFileSync(E + 'data/' + f)
const pair = (f) => [d(f + '.json').toString(), d(f + '.bin').slice().buffer]
const speaker = new NewSpeaker(...pair('new-voice'), d('words.txt').toString())
speaker.addReadings(...pair('new-voice-readers')); speaker.addLengths(...pair('new-voice-lengths')); speaker.addRhythm('away', ...pair('new-voice-away'))
speaker.addCorrection(...pair('new-voice-correction')); speaker.addCorrection(...pair('new-voice-correction-sharp'), 'sharp')
PEOPLE.manclose = { ...PEOPLE.manplain, sharp: speaker.correctionOf({ correct: 'sharp' }).sharp } // only the sharp closing of the folds, no network
let noise = 0
const { nextShape } = Voice.prototype
Voice.prototype.nextShape = function () { if (this.sample === 0 && !this.moved) { this.moved = true; for (let j = noise * 1e5; j--; ) this.random() } return nextShape.call(this) }
const { numbersOf } = Corrector.prototype
const H = 90
const taps = Float64Array.from({ length: 2 * H + 1 }, (_, i) => { const t = i - H; return (0.5 + 0.5 * Math.cos((Math.PI * t) / (H + 1))) * (t ? Math.sin((2 * Math.PI * 7700 * t) / FS) / (Math.PI * t) : (2 * 7700) / FS) })
const third = (x) => Float32Array.from({ length: Math.floor(x.length / 3) - 82 }, (_, i) => { let s = 0; for (let j = -H; j <= H; j++) s += taps[j + H] * (x[3 * (i + 82) + j] || 0); return s })
function wav(x, fs) { const b = Buffer.alloc(44 + 2 * x.length); b.write('RIFF', 0); b.writeUInt32LE(36 + 2 * x.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(fs, 24); b.writeUInt32LE(2 * fs, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * x.length, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + 2 * i)); return b }
export function say(text, person, repair) {
  const T = { audio: 0, network: 0 }
  globalThis.currentTime = 0
  const score = speaker.score(text, 1, 1, person.startsWith('man9') ? 'breath' : 'none', person)
  Corrector.prototype.numbersOf = repair ? REPAIRS[repair](numbersOf, score) : numbersOf
  const tracks = NewVoice.prototype.tracksOf.call({ speaker, ctx: { sampleRate: FS } }, score)
  let ended = false, more = true, start = 0; const all = []
  port = { postMessage: (m) => { ended ||= m.type === 'ended'; if (m.type === 'start') start = m.start } }
  const thread = new Thread({}); const post = (data) => thread.port.onmessage({ data: structuredClone(data) })
  post({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
  const next = (n) => { const t = performance.now(); const q = tracks.next(n); T.network += performance.now() - t; if (q) post({ type: 'piece', id: 1, ...q }); return q }
  next(14)
  while (!ended) {
    while (more && tracks.done * 0.01 < (all.length * 128) / FS + 0.6) more = next(10)
    const b = new Float32Array(128); const t = performance.now(); thread.process([], [[b]]); T.audio += performance.now() - t; all.push(b); globalThis.currentTime += 128 / FS
    if (all.length > 60000) throw new Error('no end')
  }
  const s = new Float32Array(all.length * 128); all.forEach((b, i) => s.set(b, 128 * i)); return [s.subarray(Math.round(start * FS)), T, score] // the thread waits until the correction is there
}
const cost = {}; let peak = 0
for (const [id, text] of Object.entries(JSON.parse(readFileSync(input, 'utf8')))) for (const form of forms) for (noise of noises.split(',').map(Number)) {
  const [name, what] = form.split('='); const [person, repair] = what.split(':')
  const [s, T, score] = say(text, person, repair)
  if (s.some((v) => !Number.isFinite(v))) throw new Error('not finite ' + id + name)
  peak = s.reduce((m, v) => Math.max(m, Math.abs(v)), peak)
  const c = (cost[name] ||= { audio: 0, network: 0, sound: 0 }); c.audio += T.audio; c.network += T.network; c.sound += s.length / 48
  mkdirSync(`${out}/${name}/${noise}`, { recursive: true }); writeFileSync(`${out}/${name}/${noise}/${id}.wav`, wav(third(s), 16000))
  if (noise !== +noises.split(',')[0]) continue
  mkdirSync(`${out}/${name}48`, { recursive: true }); writeFileSync(`${out}/${name}48/${id}.wav`, wav(s.subarray(246), FS))
  mkdirSync(`${out}/times`, { recursive: true }); writeFileSync(`${out}/times/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1, strong, word }) => [p, +t0.toFixed(4), +t1.toFixed(4), strong || 0, word ?? -1])))
}
for (const [p, c] of Object.entries(cost)) console.log(p, (c.sound / 1000).toFixed(0), 's; audio thread', (c.audio / c.sound).toFixed(3), 'networks', (c.network / c.sound).toFixed(3), 'of real time; highest sample', peak.toFixed(2))
