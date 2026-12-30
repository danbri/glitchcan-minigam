// Our sound for the learning of the correction: the engine's voice part alone and its noise part alone (tube and folds are linear in their sources), from the true picture and from the picture of network T.
//   node make.mjs <folder of a page with engine/data> <in.json of inputs.py, with stops> <out folder> <true,text> <noises, e.g. 1,2> [part k/n]
// in.json can also be { id: text } with the picture kind `own`: text to speech, no teacher (own times, melody, closings and stops).
// Writes <out>/<picture>/<id>.bin (int16, 16 kHz, x 8192: voice, then one noise part for each number) <id>.json { n, names, steps, rows, times, slack, level, weights } and <id>.ctl (float32: the picture, rows x 40, then the tracks, names x steps).
// ENGINE=1: only the whole sound with the correction (data/new-voice-correction.*) inside the engine, before the tube: <out>/<noise>/<id>.wav, moved as in model.py (82 samples), so that score.py can compare it with apply.py.
// WHOLE=1: also the whole sound with noise 1, to check that voice + noise is the whole.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { renderer, tag, wav } from '../../../tools/new-voice-render.mjs'
import { CorrectionNet, Corrector } from '../../../correction.js'
const [page, input, folder, kinds, noises, part = '0/1'] = process.argv.slice(2)
const { VOWELS } = await import('../../../geckospeach.js' + tag)
const { Voice, nextSample } = await import('../../../geckospeach-core.js' + tag)
const person = { reading: 'man', lastValve: true }
const FS = 48000
const r = await renderer('new', FS)
const data = (f) => { const b = readFileSync(`${page}/engine/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
r.speaker.addReadings(readFileSync(`${page}/engine/data/new-voice-readers.json`, 'utf8'), data('new-voice-readers.bin'))
globalThis.sampleRate = FS
const HALF = 0.0125
const LATE = 0.004
// 48 -> 16 kHz: a low pass at 7.6 kHz, its delay taken away
const H = 90
const taps = Float64Array.from({ length: 2 * H + 1 }, (_, i) => { const t = i - H; const w = 0.5 + 0.5 * Math.cos((Math.PI * t) / (H + 1)); return w * (t ? Math.sin((2 * Math.PI * 7700 * t) / FS) / (Math.PI * t) : (2 * 7700) / FS) })
const third = (x) => Float32Array.from({ length: Math.floor(x.length / 3) }, (_, i) => { let s = 0; for (let j = -H; j <= H; j++) s += taps[j + H] * (x[3 * i + j] ?? 0); return s })
let stops = null
const { valve } = Voice.prototype
Voice.prototype.valve = function () { if (stops) this.score.stops = stops; return valve.call(this) }
// The whole score at once, then one voice for each part.
function scoreOf(tracks) {
  const score = tracks.empty()
  const pieces = []
  for (let q = tracks.next(200); q; q = tracks.next(200)) pieces.push(structuredClone(q))
  const steps = pieces.at(-1).from + pieces.at(-1).count
  const long = (n, rest = 0) => new Float64Array(n).fill(rest)
  for (const name of tracks.names) score.tracks[name] = long(steps)
  const times = [...score.pulses.times]
  for (const q of pieces) { tracks.names.forEach((name, j) => score.tracks[name].set(q.rows.subarray(j * q.count, (j + 1) * q.count), q.from)); times.push(...q.times); score.stops.push(...q.stops) }
  Object.assign(score.pulses, { times: Float64Array.from(times), slack: long(times.length), level: long(times.length, -12), weights: long(5 * times.length) })
  for (const q of pieces) { score.pulses.slack.set(q.slack, q.firstPulse); score.pulses.level.set(q.level, q.firstPulse); score.pulses.weights.set(q.weights, 5 * q.firstPulse) }
  return { score, steps, names: tracks.names }
}
function sound(score, seconds, kind, noise) {
  const voice = new Voice(FS, { ...score, stops: score.stops.map((s) => ({ ...s })) })
  if (kind === 'voice') voice.random = () => 0
  else for (let k = noise * 1e5; k--; ) voice.random()
  if (kind === 'noise') voice.softer = { run: () => 0 }
  const n = Math.min(Math.floor(seconds * FS), Math.floor(voice.end * FS))
  const x = new Float32Array(Math.floor(seconds * FS))
  for (let i = 0; i < n; i++) x[i] = nextSample(voice)
  return third(x)
}
const timer = r.speaker.timerOf(person)
const usual = timer.say
const D = JSON.parse(readFileSync(input))
const [k, n] = part.split('/').map(Number)
let left = 0; let done = 0; const began = performance.now(); let seconds = 0
const net = process.env.ENGINE && new CorrectionNet(JSON.parse(readFileSync(new URL('../../../data/new-voice-correction.json', import.meta.url), 'utf8')), new Int8Array(readFileSync(new URL('../../../data/new-voice-correction.bin', import.meta.url)).slice().buffer))
let [work, made] = [0, 0]
function engine(id, shown, { score, steps }, seconds) {
  const c = new Corrector(net)
  for (let i = 0; i < steps; i++) c.addStep(shown[Math.min(i, shown.length - 1)], (name) => score.tracks[name][i])
  score.pulses.times.forEach((t, j) => c.addPulse(t, score.pulses.slack[j], score.pulses.level[j]))
  const numbers = c.next(true)
  for (const noise of noises.split(',')) {
    const voice = new Voice(FS, { ...score, person: { ...score.person, correct: true }, stops: score.stops.map((s) => ({ ...s })) })
    voice.correction.add(numbers)
    for (let j = +noise * 1e5; j--; ) voice.random()
    const x = new Float32Array(Math.floor(seconds * FS))
    const began = performance.now()
    for (let i = 0; i < Math.min(x.length, Math.floor(voice.end * FS)); i++) x[i] = nextSample(voice)
    work += performance.now() - began; made += seconds
    const y = third(x); const z = new Float32Array(y.length); z.set(y.subarray(82))
    if (z.some((v) => !Number.isFinite(v))) throw new Error('not finite')
    mkdirSync(`${folder}/${noise}`, { recursive: true })
    writeFileSync(`${folder}/${noise}/${id}.wav`, wav(z, 16000))
  }
  console.log(id, 'audio thread', (work / made / 1000).toFixed(3), 'of real time')
}
function write(id, kind, shown, { score, steps, names }, seconds) {
  if (net) return engine(id, shown, { score, steps }, seconds)
  const parts = [sound(score, seconds, 'voice'), ...noises.split(',').map((s) => sound(score, seconds, 'noise', +s))]
  if (process.env.WHOLE) parts.push(sound(score, seconds, 'whole', 1))
  const all = new Int16Array(parts.length * parts[0].length)
  parts.forEach((x, j) => x.forEach((v, i) => { if (!Number.isFinite(v)) throw new Error('not finite'); all[j * x.length + i] = Math.max(-32767, Math.min(32767, Math.round(8192 * v))) }))
  mkdirSync(`${folder}/${kind}`, { recursive: true })
  writeFileSync(`${folder}/${kind}/${id}.bin`, Buffer.from(all.buffer))
  writeFileSync(`${folder}/${kind}/${id}.ctl`, Buffer.from(Float32Array.from([...shown.flat(), ...names.flatMap((name) => [...score.tracks[name]])]).buffer))
  const short = (x) => Array.from(x, (v) => +v.toFixed(4))
  writeFileSync(`${folder}/${kind}/${id}.json`, JSON.stringify({ n: parts[0].length, names, steps, rows: shown.length, times: Array.from(score.pulses.times, (v) => +v.toFixed(6)), slack: short(score.pulses.slack), level: short(score.pulses.level), weights: short(score.pulses.weights) }))
}
if (kinds === 'own') {
  for (const [id, text] of Object.entries(D)) {
    const said = r.speaker.score(text, 1, 1, 'none', person)
    const tracks = r.tracksOf(said)
    const mouths = tracks.mouths.slice()
    const { add } = tracks
    tracks.add = function (s) { add.call(this, s); mouths.push(this.mouths.at(-1)) }
    const all = scoreOf(tracks)
    const shown = Array.from({ length: all.steps }, (_, i) => { const q = said.sentences.findLastIndex((s) => s.at <= i); return Array.from(mouths[q].picture.at(Math.min(i - said.sentences[q].at, mouths[q].steps - 1))) })
    write(id, 'own', shown, all, all.steps * 0.01)
  }
  process.exit()
}
for (const [id, d] of Object.entries(D).filter((_, i) => i % n === k)) {
  if (kinds.split(',').every((q) => existsSync(`${folder}/${q}/${id}.json`))) continue
  if (process.env.UNTIL && performance.now() - began > 60000 * process.env.UNTIL) break
  stops = d.stops
  const hers = d.p.map((p, i) => ({ p, t0: d.t0[i], t1: d.t1[i] }))
  const at = (i) => (i + 0.5) * HALF - LATE
  const level = hers.map(({ p, t0, t1 }) => {
    if (!VOWELS.has(p)) return null
    const e = d.en.filter((_, i) => at(i) >= t0 + 0.2 * (t1 - t0) && at(i) <= t1 - 0.2 * (t1 - t0))
    return e.length ? e.reduce((a, b) => a + b) / e.length : d.en[Math.min(d.en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))]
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
  try {
    for (const kind of kinds.split(',')) {
      const tracks = r.tracksOf(r.speaker.score(d.text, 1, 1, 'none', person))
      const { picture, steps: long } = tracks.mouths[0]
      const Picture = picture.constructor
      const { at: old } = Picture.prototype
      let shown
      if (kind === 'true') { Picture.prototype.at = (i) => d.heard[Math.min(i, d.heard.length - 1)]; shown = d.heard }
      const { score, steps, names } = scoreOf(tracks)
      if (kind !== 'true') shown = Array.from({ length: long }, (_, i) => Array.from(picture.at(i)))
      Picture.prototype.at = old
      write(id, kind, shown, { score, steps, names }, d.dur)
    }
    done++; seconds += d.dur
  } catch (e) { left++; if (left < 6) console.log('left out', id, e.message) }
  if (done % 25 === 0) console.log(part, done, 'ready', left, 'left out', (seconds / 60).toFixed(1), 'min of speech in', ((performance.now() - began) / 60000).toFixed(1), 'min')
}
console.log('END', part, done, 'ready', left, 'left out', (seconds / 60).toFixed(1), 'min of speech')
