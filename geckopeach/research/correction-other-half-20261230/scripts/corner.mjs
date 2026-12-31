// The sharp closing of the folds alone, through the same tube, for the sentences of ../../learned-correction-20261230/scripts/make.mjs (a copy of it, with less).
//   node corner.mjs <folder of a page with engine/data> <in.json> <out folder> <true,text> [part k/n]     -> <out>/<picture>/<id>.cor (int16, 16 kHz, x 8192, not moved)
// The closing is the option `corners` of the engine (class Closing: harmonics 25 to 200 of each pulse). What it adds = the voice part with it - the voice part without it.
// ROOT=<folder of make.mjs>: takes the voice part from there and does not make it again (two times faster).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { renderer, tag, wav } from '../../../tools/new-voice-render.mjs'
const [page, input, folder, kinds, part = '0/1'] = process.argv.slice(2)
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
const CORNERS = { early: 0.056, sizes: [457.845, 66.224, 42.527, -34.79, 213.682], period: 0.0088, alone: false, full: 15.2, breath: [2.454, 1.894], breathEarly: 0, hissBeats: true, afterFilter: true, gains: {} } // as in new-voice.js
function write(id, kind, shown, { score }, seconds) {
  const known = process.env.ROOT && readFileSync(`${process.env.ROOT}/${kind}/${id}.bin`); const without = known ? Float64Array.from({ length: Math.floor(Math.floor(seconds * FS) / 3) }, (_, i) => known.readInt16LE(2 * i) / 8192) : sound(score, seconds, 'voice'); const x = sound({ ...score, corners: CORNERS }, seconds, 'voice')
  mkdirSync(`${folder}/${kind}`, { recursive: true })
  writeFileSync(`${folder}/${kind}/${id}.cor`, Buffer.from(Int16Array.from(x, (v, i) => { if (!Number.isFinite(v)) throw new Error('not finite'); return Math.max(-32767, Math.min(32767, Math.round(8192 * (v - without[i])))) }).buffer))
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
  if (kinds.split(',').every((q) => existsSync(`${folder}/${q}/${id}.cor`))) continue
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
