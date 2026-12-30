// The steps from the teacher to our text to speech: see ../README.md, section 2.
//   node steps.mjs <folder of a page with engine/> <in.json of inputs.py> <woman|man> <out folder> [steps, e.g. heard,even] [ids, e.g. k1,k2] [person.json: { more numbers of the person }]
// Writes <out>/<step>/<id>.wav (48 kHz) and <id>.json { phones, closings, voiced }.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { renderer, wav, tag } from '../../../tools/new-voice-render.mjs'
const [page, input, who, folder, only = '', ids = '', extra = ''] = process.argv.slice(2)
const { readText, VOWELS } = await import('../../../geckospeach.js' + tag)
const { PEOPLE } = await import(pathToFileURL(`${page}/engine/new-voice.js`))
const more = extra ? JSON.parse(readFileSync(extra)) : {}
const full = who === 'woman' ? PEOPLE.woman8 : who === 'man' ? PEOPLE.man8 : PEOPLE[who]
const bare = who === 'woman' ? { rhythm: 'away', pitch: 1.78, reading: 'woman' } : { reading: 'man' } // the body and the filters that the networks learned
const folds = { ...bare }
for (const k of ['pulses', 'leak', 'creak']) if (full[k]) folds[k] = full[k]
const STEPS = {
  heard: { picture: 'true', closings: 'true', times: 'true', melody: 'true', person: bare, folds: 'none' },
  even: { picture: 'true', times: 'true', melody: 'true', person: bare, folds: 'none' },
  picture: { times: 'true', melody: 'true', person: bare, folds: 'none' },
  times: { melody: 'true', person: bare, folds: 'none' },
  melody: { person: bare, folds: 'none' },
  folds: { person: folds, folds: 'breath' },
  person: { person: full, folds: 'breath' },
  // only when asked: `even` with the folds of the person.json, to choose a repair at the teacher's times
  rough: { picture: 'true', times: 'true', melody: 'true', person: bare, folds: 'breath', asked: true },
}
const r = await renderer('new')
const data = (f) => { const b = readFileSync(`${page}/engine/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(`${page}/engine/data/${f}`, 'utf8')
r.speaker.addRhythm('away', text('new-voice-away.json'), data('new-voice-away.bin'))
r.speaker.addReadings(text('new-voice-readers.json'), data('new-voice-readers.bin'))
const HALF = 0.0125
const LATE = 0.004
const near = (known, t) => {
  const k = known.findIndex(([x]) => x > t)
  if (k <= 0) return (k ? known.at(-1) : known[0])[1]
  const [a, b] = [known[k - 1], known[k]]
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
}
const closingsOf = (hzAt, end) => {
  const c = [-0.02]
  while (c.at(-1) < end + 0.02) c.push(c.at(-1) + 1 / hzAt(c.at(-1)))
  return c
}
const D = JSON.parse(readFileSync(input))
for (const [name, step] of Object.entries(STEPS)) {
  if (only ? !only.split(',').includes(name) : step.asked) continue
  const person = { ...step.person, ...more }
  mkdirSync(`${folder}/${name}`, { recursive: true })
  const { speaker } = r
  const timer = speaker.timerOf(person)
  const usual = timer.say
  for (const [id, d] of Object.entries(D)) {
    if (ids && !ids.split(',').includes(id)) continue
    const hers = d.p.map((p, i) => ({ p, t0: d.t0[i], t1: d.t1[i] }))
    const pitch = d.hz.map((hz, i) => [(i + 0.5) * HALF - LATE, hz]).filter(([, hz]) => hz > 0)
    // level of each vowel, as text-20261229/scripts/feat.py inputs()
    const level = hers.map(({ p, t0, t1 }) => {
      if (!VOWELS.has(p)) return null
      const e = d.en.filter((_, i) => (i + 0.5) * HALF - LATE >= t0 + 0.2 * (t1 - t0) && (i + 0.5) * HALF - LATE <= t1 - 0.2 * (t1 - t0))
      return e.length ? e.reduce((a, b) => a + b) / e.length : d.en[Math.min(d.en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))]
    })
    const mean = level.filter((v) => v !== null).reduce((a, b) => a + b, 0) / level.filter((v) => v !== null).length
    let said
    timer.say = function (...all) {
      if (said) throw new Error('one sentence only: ' + id)
      const own = usual.apply(this, all)
      said = own
      if (step.melody !== 'true') return own
      const phones = step.times === 'true' ? hers : own.phones
      if (own.phones.length !== hers.length || own.phones.some(({ p }, i) => p !== hers[i].p)) throw new Error(id + ': other sounds')
      const map = step.times === 'true' ? null : [[0, 0], ...phones.flatMap(({ t0, t1 }, i) => [[t0 + 1e-6, hers[i].t0], [t1, hers[i].t1]]), [own.duration, d.dur]]
      const back = (t) => (map ? near(map, t) : t)
      const duration = map ? own.duration : d.dur
      const voiced = Array.from({ length: Math.floor(duration / HALF) + 2 }, (_, i) => (d.hz[Math.round((back((i + 0.5) * HALF - LATE) + LATE) / HALF - 0.5)] > 0 ? 1 : 0))
      const levels = phones.flatMap(({ t0, t1 }, i) => (level[i] === null ? [] : [[(t0 + t1) / 2, ((level[i] - mean) * 0.8686) / 2]]))
      const closings = step.closings === 'true' ? d.gci : closingsOf((t) => near(pitch, back(t)), duration)
      return (said = { ...own, phones: phones.map((q, i) => ({ ...q, strong: own.phones[i].strong })), duration, levels, closings, voiced })
    }
    const Picture = r.tracksOf(speaker.score(d.text, 1, 1, 'none', person)).mouths[0].picture.constructor
    said = null
    const { at } = Picture.prototype
    if (process.env.BANDS) {
      // only the picture of network T, for picture.py: BANDS=<file.json>
      const { picture, steps } = r.tracksOf(speaker.score(d.text, 1, 1, 'none', person)).mouths[0]
      const rows = Array.from({ length: Math.ceil(said.duration * 100) }, (_, i) => Array.from(picture.at(Math.min(i, steps - 1)), (v) => +v.toFixed(2)))
      ;(globalThis.bands ||= {})[id] = rows
      said = null
      continue
    }
    if (step.picture === 'true') Picture.prototype.at = (i) => d.heard[Math.min(i, d.heard.length - 1)]
    const { sound, score } = r.say(d.text, { folds: step.folds, person })
    Picture.prototype.at = at
    if (!sound.every(Number.isFinite)) throw new Error('not finite ' + id)
    writeFileSync(`${folder}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify({ phones: score.segments.map(({ p, t0, t1 }) => ({ p, t0: +t0.toFixed(4), t1: +t1.toFixed(4) })), closings: score.closings.map((t) => +t.toFixed(5)), voiced: said.voiced }))
    said = null
  }
  timer.say = usual
  if (process.env.BANDS) writeFileSync(process.env.BANDS, JSON.stringify(globalThis.bands))
  console.log(who, name, 'ready')
}
