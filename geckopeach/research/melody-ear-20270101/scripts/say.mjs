// The forms of ../README.md through the real audio thread of the engine copy of engine.py.
//   node say.mjs numbers <page> <texts.json { id: text }> <out.json>                       -> { person: { id: [one entry for each sentence: phones, points, pitch, pauses, levels ...] } }
//   node say.mjs sounds <page> <texts.json> <forms.json> <out> <noises 5,6> [form,form]     forms.json: { form: { person, given: { id: { phones, pauses, pitch } } } }   -> <out>/<form>/<noise>/<id>.wav (16 kHz), <form>48 (48 kHz)
//   Also <out>/<form>.json: what the engine used for each text.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { load, third, wav } from '../../reader-melody-20261231/scripts/open.mjs'
const [what, page, input, ...more] = process.argv.slice(2)
const e = await load(page)
const T = JSON.parse(readFileSync(input))
const LATE = (person) => (person.rhythm === 'away' ? 86 : 82) + (person.correct ? 683 : 0) // samples at 16 kHz: the delay of the filter
const tidy = (s) => JSON.parse(JSON.stringify(s, (k, v) => (typeof v === 'number' ? +v.toFixed(6) : v)))
// Runs work() while the sentences of this person take the numbers of `given`; returns what the engine made for each sentence.
function withGiven(person, given, work) {
  const timer = e.speaker.timerOf(person)
  const said = []
  const usual = timer.say
  timer.say = function (...all) { const r = usual.apply(this, all); said.push(r); return r }
  timer.given = given
  try { work() } finally { delete timer.say; if (timer.say !== usual) timer.say = usual; delete timer.given }
  return said
}
if (what === 'numbers') {
  const out = {}
  for (const who of ['womanask2', 'manask2']) for (const [id, text] of Object.entries(T)) {
    const said = withGiven(e.PEOPLE[who], undefined, () => e.speaker.score(text, 1, 1, 'none', e.PEOPLE[who]).duration)
    ;(out[who] ??= {})[id] = said.map((s) => tidy({ ...s.given, phones: s.phones, points: s.points, pauses: s.pauses, levels: s.levels, duration: s.duration, voiced: s.voiced }))
  }
  writeFileSync(more[0], JSON.stringify(out))
} else {
  const [forms, out, noiseList, only] = more
  const F = JSON.parse(readFileSync(forms))
  const noises = noiseList.split(',').map(Number)
  for (const form of only ? only.split(',') : Object.keys(F)) {
    const person = e.PEOPLE[F[form].person]
    const late = LATE(person)
    const used = existsSync(`${out}/${form}.json`) ? JSON.parse(readFileSync(`${out}/${form}.json`)) : {}
    for (const [id, text] of Object.entries(T)) {
      if (existsSync(`${out}/${form}/${noises.at(-1)}/${id}.wav`)) continue
      let all
      const said = withGiven(person, F[form].given?.[id], () => (all = e.sayAll(text, { person, folds: 'none' }, noises)))
      used[id] = said.map((s) => tidy({ pitch: s.given.pitch, phones: s.phones, points: s.points, pauses: s.pauses, levels: s.levels, duration: s.duration, voiced: s.voiced }))
      all.forEach((x, k) => {
        for (const [folder, y, fs] of [[form, third(x).slice(late), 16000], [form + '48', x.slice(3 * late), 48000]]) {
          if (fs === 48000 && k) continue // 48 kHz: only the first noise
          mkdirSync(`${out}/${folder}/${noises[k]}`, { recursive: true })
          writeFileSync(`${out}/${folder}/${noises[k]}/${id}.wav`, wav(y, fs))
        }
      })
      writeFileSync(`${out}/${form}.json`, JSON.stringify(used))
    }
    console.log(form, 'ready')
  }
}
