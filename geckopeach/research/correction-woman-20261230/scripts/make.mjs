// Our sound for the learning (as ../../learned-correction-20261230/scripts/make.mjs, for a form of lib.mjs): the voice part alone and the noise part alone.
//   node make.mjs <page folder> <in.json> <form> <out> <true,text> <noises> [part k/n] [every: the picture of the network only for each n-th sentence]
// in.json: with a teacher (inputs.py, stops.py). Writes <out>/<true|text>/<id>.bin, .json, .ctl: see model.py `load`. WHOLE=1: also the whole sound with the first noise.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, FORMS, teach, third } from './lib.mjs'
const [page, input, form, folder, kinds, noises, part = '0/1', every = '1'] = process.argv.slice(2)
const FS = 48000
const e = await load(page, FS)
const { person: named, folds } = FORMS[form]
const person = typeof named === 'string' ? e.PEOPLE[named] : named
const teacher = teach(e, person)
function scoreOf(tracks) {
  const score = tracks.empty()
  const pieces = []
  for (let q = tracks.next(200); q; q = tracks.next(200)) pieces.push(structuredClone(q))
  const steps = pieces.at(-1).from + pieces.at(-1).count
  const long = (n, rest = 0) => new Float64Array(n).fill(rest)
  for (const name of tracks.names) score.tracks[name] = long(steps)
  const times = [...score.pulses.times]
  for (const q of pieces) { tracks.names.forEach((name, j) => score.tracks[name].set(q.rows.subarray(j * q.count, (j + 1) * q.count), q.from)); times.push(...q.times); score.stops.push(...q.stops) }
  for (const q of pieces) if (q.moved) q.moved.forEach((t, k) => (times[q.firstPulse + k] = t))
  Object.assign(score.pulses, { times: Float64Array.from(times), slack: long(times.length), level: long(times.length, -12), weights: long(5 * times.length) })
  for (const q of pieces) { score.pulses.slack.set(q.slack, q.firstPulse); score.pulses.level.set(q.level, q.firstPulse); score.pulses.weights.set(q.weights, 5 * q.firstPulse) }
  return { score, steps, names: tracks.names }
}
function sound(score, seconds, kind, noise) {
  const voice = new e.Voice(FS, { ...score, stops: score.stops.map((s) => ({ ...s })) })
  if (kind === 'voice') voice.random = () => 0
  else for (let k = noise * 1e5; k--; ) voice.random()
  if (kind === 'noise') voice.softer = { run: () => 0 }
  const n = Math.min(Math.floor(seconds * FS), Math.floor(voice.end * FS))
  const x = new Float32Array(Math.floor(seconds * FS))
  for (let i = 0; i < n; i++) x[i] = e.nextSample(voice)
  return third(x)
}
const [k, n] = part.split('/').map(Number)
let [left, done, seconds] = [0, 0, 0]
const began = performance.now()
for (const [q, [id, d]] of Object.entries(JSON.parse(readFileSync(input))).entries()) {
  if (q % n !== k) continue
  const wanted = kinds.split(',').filter((w) => (w !== 'text' || Math.floor(q / n) % every === 0) && !existsSync(`${folder}/${w}/${id}.json`))
  if (!wanted.length) continue
  try {
    for (const kind of wanted) {
      teacher.use(d, kind)
      const tracks = e.tracksOf(e.speaker.score(d.text, 1, 1, folds, person))
      const { picture, steps: long } = tracks.mouths[0]
      const { score, steps, names } = scoreOf(tracks)
      const shown = kind === 'true' ? d.heard : Array.from({ length: long }, (_, i) => Array.from(picture.at(i)))
      const parts = [sound(score, d.dur, 'voice'), ...noises.split(',').map((s) => sound(score, d.dur, 'noise', +s))]
      if (process.env.WHOLE) parts.push(sound(score, d.dur, 'whole', +noises.split(',')[0]))
      const all = new Int16Array(parts.length * parts[0].length)
      parts.forEach((x, j) => x.forEach((v, i) => (all[j * x.length + i] = Math.max(-32767, Math.min(32767, Math.round(8192 * v))))))
      mkdirSync(`${folder}/${kind}`, { recursive: true })
      writeFileSync(`${folder}/${kind}/${id}.bin`, Buffer.from(all.buffer))
      writeFileSync(`${folder}/${kind}/${id}.ctl`, Buffer.from(Float32Array.from([...shown.flat(), ...names.flatMap((name) => [...score.tracks[name]])]).buffer))
      const short = (x) => Array.from(x, (v) => +v.toFixed(4))
      writeFileSync(`${folder}/${kind}/${id}.json`, JSON.stringify({ n: parts[0].length, names, steps, rows: shown.length, times: Array.from(score.pulses.times, (v) => +v.toFixed(6)), slack: short(score.pulses.slack), level: short(score.pulses.level) }))
    }
    done++; seconds += d.dur
  } catch (err) { left++; if (left < 6) console.log('left out', id, err.message) }
  if (done % 50 === 0) console.log(part, done, 'ready', left, 'left out', (seconds / 60).toFixed(1), 'min of speech in', ((performance.now() - began) / 60000).toFixed(1), 'min')
}
console.log('END', part, done, 'ready', left, 'left out', (seconds / 60).toFixed(1), 'min of speech')
