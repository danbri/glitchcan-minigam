// A form says the texts at the times, melody and vowel levels of another speaker, with her picture or that from text: for chain.py.
//   node at-her-times.mjs <forms.json> <folder of make.py> <form> <pulses|heard|text> <in.json of chain.py> <out folder>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav, tag } from '../../../tools/new-voice-render.mjs'
const [forms, data, name, how, texts, folder] = process.argv.slice(2)
const { readText, planned, VOICED, VOWELS } = await import('../../../geckospeach.js' + tag)
const { sound, person } = JSON.parse(readFileSync(forms))[name]
const r = await renderer('new')
if (sound) r.speaker.addRhythm(name, readFileSync(`${data}/new-voice-${name}.json`, 'utf8'), readFileSync(`${data}/new-voice-${name}.bin`).buffer.slice(0))
const HALF = 0.0125
const LATE = 0.004
const TEN = 10 // semitones between her and the voice that the networks know (tools/make-new-voice-data.py, WHIGHER)
mkdirSync(folder, { recursive: true })
for (const [id, d] of Object.entries(JSON.parse(readFileSync(texts)))) {
  const phones = d.p.map((p, i) => ({ p, t0: d.t0[i], t1: d.t1[i] }))
  const higher = person.pitch / 1.78 // a person with another pitch than hers
  const known = d.hz.map((hz, i) => [(i + 0.5) * HALF - LATE, hz * higher]).filter(([, hz]) => hz > 0)
  const hzAt = (t) => {
    const k = known.findIndex(([x]) => x > t)
    if (k <= 0) return (k ? known.at(-1) : known[0])[1]
    const [a, b] = [known[k - 1], known[k]]
    return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
  }
  let closings = [-0.02]
  while (closings.at(-1) < d.dur + 0.02) closings.push(closings.at(-1) + 1 / hzAt(closings.at(-1)))
  let voiced = d.hz.map((hz) => (hz > 0 ? 1 : 0))
  if (how === 'pulses') closings = d.gci
  // the level of each vowel as in feat.py inputs()
  const levels = []
  phones.forEach(({ p, t0, t1 }) => {
    if (!VOWELS.has(p)) return
    const e = d.en.filter((_, i) => (i + 0.5) * HALF - LATE >= t0 + 0.2 * (t1 - t0) && (i + 0.5) * HALF - LATE <= t1 - 0.2 * (t1 - t0))
    const near = d.en[Math.min(d.en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))]
    levels.push([(t0 + t1) / 2, e.length ? e.reduce((a, b) => a + b) / e.length : near])
  })
  const mean = levels.reduce((a, [, v]) => a + v, 0) / levels.length
  for (const l of levels) l[1] = ((l[1] - mean) * 0.8686) / 2
  const said = { phones, duration: d.dur, levels, shift: TEN + 12 * Math.log2(higher), closings, voiced }
  const who = sound ? { ...person, rhythm: name } : person
  // a score of the page with this one sentence in place of its own ones
  const speaker = r.speaker
  const timer = speaker.timers[who.rhythm]
  const say = timer.say
  let first = true
  timer.say = () => {
    if (!first) throw new Error('one sentence only')
    first = false
    return said
  }
  const text = d.text.replace(/[.?!](?=\s)/g, ',') // one sentence for the page: the pauses come from the times
  const phrases = readText(text, speaker.dictionary)
  if (phrases.flatMap((p) => p.words.flatMap((w) => w.phones)).length !== phones.length) throw new Error(id + ': other sounds')
  const picture = how === 'text' ? d.text_picture : d.heard
  const Picture = r.tracksOf(speaker.score(text, 1, 1, 'none', who)).mouths[0].picture.constructor
  first = true
  const at = Picture.prototype.at
  if (how !== 'text') Picture.prototype.at = (i) => picture[Math.min(i, picture.length - 1)]
  const { sound: y } = r.say(text, { folds: 'none', person: who })
  Picture.prototype.at = at
  timer.say = say
  writeFileSync(`${folder}/${id}.wav`, wav(y, 48000))
}
