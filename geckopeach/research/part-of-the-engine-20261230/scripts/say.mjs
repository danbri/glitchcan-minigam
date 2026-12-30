// Our sound "heard" with both repairs of the stops: network of today, the teacher's true picture, times, closings and openings; the valve after the microphone filter.
//   node say.mjs <folder of a page with engine/data> <in.json of inputs.py, with stops> <woman|man> <out folder> <seed,seed,...> [ids]
// Writes <out>/<seed>/<id>.wav (48 kHz) and <out>/<id>.json { phones: [{ p, t0, t1, strong }] }. STOPS=rule and VALVE=first turn the repairs off.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav, tag } from '../../../tools/new-voice-render.mjs'
const [page, input, who, folder, seeds, ids = ''] = process.argv.slice(2)
const { VOWELS } = await import('../../../geckospeach.js' + tag)
const { Voice } = await import('../../../geckospeach-core.js' + tag)
const valveLast = process.env.VALVE === 'first' ? {} : { lastValve: true }
const person = who === 'woman' ? { rhythm: 'away', pitch: 1.78, reading: 'woman', ...valveLast } : { reading: 'man', ...valveLast }
const r = await renderer('new')
const data = (f) => { const b = readFileSync(`${page}/engine/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(`${page}/engine/data/${f}`, 'utf8')
r.speaker.addRhythm('away', text('new-voice-away.json'), data('new-voice-away.bin'))
r.speaker.addReadings(text('new-voice-readers.json'), data('new-voice-readers.bin'))
const HALF = 0.0125
const LATE = 0.004
let stops = null
let seed = 0
const { nextShape, valve } = Voice.prototype
Voice.prototype.nextShape = function () {
  if (seed && !this.otherNoise) for (let k = (this.otherNoise = seed * 1e5); k--; ) this.random()
  nextShape.call(this)
}
Voice.prototype.valve = function () {
  if (process.env.STOPS !== 'rule') this.score.stops = stops
  return valve.call(this)
}
const timer = r.speaker.timerOf(person)
const usual = timer.say
const D = JSON.parse(readFileSync(input))
for (const s of seeds.split(',')) {
  seed = +s
  mkdirSync(`${folder}/${s}`, { recursive: true })
  for (const [id, d] of Object.entries(D)) {
    if (ids && !ids.split(',').includes(id)) continue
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
    let said
    timer.say = function (...all) {
      const own = usual.apply(this, all)
      if (own.phones.length !== hers.length || own.phones.some(({ p }, i) => p !== hers[i].p)) throw new Error(`${id}: other sounds: ${own.phones.map((q) => q.p).join(' ')} | ${d.p.join(' ')}`)
      const voiced = Array.from({ length: Math.floor(d.dur / HALF) + 2 }, (_, i) => (d.hz[i] > 0 ? 1 : 0))
      const levels = hers.flatMap(({ t0, t1 }, i) => (level[i] === null ? [] : [[(t0 + t1) / 2, ((level[i] - mean) * 0.8686) / 2]]))
      return (said = { ...own, phones: hers.map((q, i) => ({ ...q, strong: own.phones[i].strong })), duration: d.dur, levels, closings: d.gci, voiced })
    }
    let Picture
    try {
      Picture = r.tracksOf(r.speaker.score(d.text, 1, 1, 'none', person)).mouths[0].picture.constructor
    } catch (e) {
      console.log('left out', e.message)
      continue
    }
    const { at: old } = Picture.prototype
    Picture.prototype.at = (i) => d.heard[Math.min(i, d.heard.length - 1)]
    const { sound } = r.say(d.text, { folds: 'none', person })
    Picture.prototype.at = old
    if (!sound.every(Number.isFinite)) throw new Error('not finite ' + id)
    writeFileSync(`${folder}/${s}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${folder}/${id}.json`, JSON.stringify({ phones: said.phones }))
  }
  console.log(who, 'seed', s, 'ready')
}
timer.say = usual
