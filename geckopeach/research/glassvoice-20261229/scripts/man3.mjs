// Man 3 with the settings of our homepage (rate 1.3, pitch 0.8), by the homepage's own two files, in Node. Writes 48 kHz WAV files.
//   node man3.mjs <texts.json {id: text}> <out dir> [cpu]
// Times: `plan_ms` text to sounds, times and pitch; `first_piece_ms` until the audio thread has its first piece of control tracks (50 steps), plus the first block of sound;
// `tracks_ms` all control tracks (networks); `audio_ms` the audio thread.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadavg } from 'node:os'
import { writeWav } from '../../../tools/analysis.mjs'
let port = null
let Thread
globalThis.sampleRate = 48000
globalThis.currentTime = 0
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (_, C) => (Thread = C)
const { Speaker, Tracks } = await import('../../../geckospeach.js')
await import('../../../geckospeach-core.js')
const read = (f) => readFileSync(new URL('../../../data/' + f, import.meta.url))
const bin = read('man3.bin')
const speaker = new Speaker(read('man3.json').toString(), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), read('words.txt').toString())
const [textFile, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const clips = {}
// clock time, or with a third argument `cpu` processor time (as speed.mjs), the smallest of 3 runs
const cpu = process.argv[4] === 'cpu'
const now = () => { const c = process.cpuUsage(); return cpu ? (c.user + c.system) / 1e3 : performance.now() }
for (const [id, text] of Object.entries(JSON.parse(readFileSync(textFile)))) {
  const load = loadavg()[0]
  for (let run = cpu ? 3 : 1; run; run--) {
  let ended = false
  port = { postMessage: (m) => (ended ||= m.type === 'ended') }
  const a = now()
  const score = speaker.score(text, 1.3, 0.8)
  const b = now()
  const tracks = new Tracks(speaker, score, 48000)
  const thread = new Thread({})
  const send = (data) => thread.port.onmessage({ data })
  send({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
  let q = tracks.next(50)
  const first = now()
  for (; q; q = tracks.next(50)) send({ type: 'piece', id: 1, ...q })
  const c = now()
  const y = []
  while (!ended) { const block = new Float32Array(128); thread.process([], [[block]]); for (const v of block) y.push(v) }
  const d = now()
  writeWav(`${out}/${id}.wav`, Float32Array.from(y), 48000)
  const clip = { text, load: +load.toFixed(2), seconds: +(y.length / 48000).toFixed(2), plan_ms: +(b - a).toFixed(1), first_piece_ms: +(first - a).toFixed(1), tracks_ms: +(c - b).toFixed(1), audio_ms: +(d - c).toFixed(1), all_ms: +(d - a).toFixed(1) }
  if (!clips[id] || clip.all_ms < clips[id].all_ms) clips[id] = clip
  }
  console.log(id, JSON.stringify({ ...clips[id], text: undefined }))
}
writeFileSync(out + '/info.json', JSON.stringify({ about: 'man 3, geckospeach.js, rate 1.3, pitch 0.8, Node ' + process.version, clips }, null, 1))
