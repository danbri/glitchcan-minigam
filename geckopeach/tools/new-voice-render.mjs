// The new voice (new-voice.js) and man 3 of today in Node, through the real audio thread: text -> samples, and wav files.
//   node geckopeach/tools/new-voice-render.mjs <texts.json { id: text }> <folder> [voice=new|today] [rate=1] [pitch=1] [fs=48000] [piece=10] [folds=none|breath|soft|full]
//   import { renderer } from './new-voice-render.mjs';  const r = await renderer('new');  r.say(text, { rate, pitch, folds }) -> { sound, score, ms }
// today: the same call with the voice of the homepage (start values: rate 1.3, pitch 0.8).
// In a browser too (tools/new-voice-check.mjs does that), without the wav files.
const node = globalThis.process?.versions?.node
const { readFileSync, writeFileSync, mkdirSync } = node ? await import('node:fs') : {}
const code = new URL('../', import.meta.url)
const read = async (f) => (node ? readFileSync(new URL('data/' + f, code)) : new Uint8Array(await (await fetch(new URL('data/' + f, code))).arrayBuffer()))
const processors = {}
let port = null
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (name, Class) => (processors[name] = Class)
export const tag = '?v=20261229womanfolds'
export const VOICES = {
  new: { data: 'new-voice', thread: 'geckospeach-long', rate: 1, pitch: 1 },
  today: { data: 'man3', thread: 'geckospeach', rate: 1.3, pitch: 0.8 },
}

export async function renderer(voice = 'new', fs = 48000) {
  const V = VOICES[voice]
  const { Speaker, Tracks } = await import(code + 'geckospeach.js' + tag)
  const { NewSpeaker, NewVoice } = await import(code + 'new-voice.js' + tag)
  await import(code + 'new-voice-core.js' + tag)
  const text = async (f) => new TextDecoder().decode(await read(f))
  const bytes = await read(V.data + '.bin')
  const all = [await text(V.data + '.json'), bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), await text('words.txt')]
  const speaker = voice === 'new' ? new NewSpeaker(...all) : new Speaker(...all)
  if (voice === 'new') speaker.addRhythm('woman', await text('new-voice-woman.json'), (await read('new-voice-woman.bin')).slice().buffer)
  const tracksOf = (score) => voice === 'new' ? NewVoice.prototype.tracksOf.call({ speaker, ctx: { sampleRate: fs } }, score) : new Tracks(speaker, score, fs)
  const say = (text, { rate = V.rate, pitch = V.pitch, folds, person, piece = 10, first = 14 } = {}) => {
    globalThis.sampleRate = fs
    globalThis.currentTime = 0
    const t = [performance.now()]
    const score = speaker.score(text, rate, pitch, folds, person)
    t.push(performance.now())
    if (!score.sentences.length) return { sound: new Float32Array(0), score, ms: {} }
    const tracks = tracksOf(score)
    let ended = false
    let fromThread = []
    port = { postMessage: (m) => (fromThread.push(m), (ended ||= m.type === 'ended')) }
    const thread = new processors[V.thread]({})
    const post = (data) => thread.port.onmessage({ data: structuredClone(data) })
    post({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
    let network = 0
    const next = (count) => {
      const began = performance.now()
      const q = tracks.next(count)
      network += performance.now() - began
      if (q) post({ type: 'piece', id: 1, ...q })
      return q
    }
    next(first)
    t.push(performance.now())
    const out = []
    let audio = 0
    let more = true
    while (!ended) {
      // as on the page: never much more than 0.6 s ahead, so that a sentence that comes too late is found
      while (more && tracks.done * 0.01 < (out.length * 128) / fs + 0.6) more = next(piece)
      const block = new Float32Array(128)
      const began = performance.now()
      thread.process([], [[block]])
      audio += performance.now() - began
      out.push(block)
      globalThis.currentTime += 128 / fs
      if (out.length > 400 * 600) throw new Error('no end: ' + text)
    }
    const sound = new Float32Array(out.length * 128)
    out.forEach((b, i) => sound.set(b, 128 * i))
    return { sound, score, tracks, fs, messages: fromThread, ms: { score: t[1] - t[0], first: t[2] - t[0], network, audio, sound: (1000 * sound.length) / fs } }
  }
  return { say, speaker, tracksOf }
}

export function wav(sound, fs) {
  const b = Buffer.alloc(58 + 4 * sound.length)
  b.write('RIFF', 0); b.writeUInt32LE(50 + 4 * sound.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(18, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(fs, 24); b.writeUInt32LE(4 * fs, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34); b.write('fact', 38); b.writeUInt32LE(4, 42); b.writeUInt32LE(sound.length, 46)
  b.write('data', 50); b.writeUInt32LE(4 * sound.length, 54)
  Buffer.from(sound.buffer, sound.byteOffset, 4 * sound.length).copy(b, 58)
  return b
}

if (node && process.argv[1] === new URL(import.meta.url).pathname) {
  const [texts, folder, ...more] = process.argv.slice(2)
  const o = Object.fromEntries(more.map((s) => s.split('=')))
  const fs = +(o.fs || 48000)
  const r = await renderer(o.voice || 'new', fs)
  const options = Object.fromEntries(['rate', 'pitch', 'piece'].filter((k) => o[k]).map((k) => [k, +o[k]]))
  if (o.folds) options.folds = o.folds
  mkdirSync(folder, { recursive: true })
  const sums = { network: 0, audio: 0, sound: 0 }
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(texts)))) {
    const { sound, ms } = r.say(text, options)
    writeFileSync(`${folder}/${id}.wav`, wav(sound, fs))
    for (const k in sums) sums[k] += ms[k]
    const peak = sound.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    console.log(id, `${(ms.sound / 1000).toFixed(2)} s; ms: score ${ms.score.toFixed(0)}, first piece after ${ms.first.toFixed(0)}, networks ${ms.network.toFixed(0)}, audio thread ${ms.audio.toFixed(0)}; peak ${peak.toFixed(3)}${sound.every(Number.isFinite) ? '' : ' NOT FINITE'}`)
  }
  console.log(`for 1 s of sound: networks ${((1000 * sums.network) / sums.sound).toFixed(0)} ms, audio thread ${((1000 * sums.audio) / sums.sound).toFixed(0)} ms`)
}
