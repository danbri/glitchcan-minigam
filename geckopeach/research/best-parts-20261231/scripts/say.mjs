// The forms of ../README.md from text, through the real audio thread of a page folder; the networks work one time for all noises of the engine.
//   node say.mjs <page folder> <texts.json { id: text }> <out> <noises 5,6,7,8> <form,form>      RATE, PITCH: other speed and pitch.   MORE='{ "name": person }': other forms
//   -> <out>/<form>/<noise>/<id>.wav (16 kHz) and <out>/<form>48/<noise>/<id>.wav (48 kHz, only the first two noises). All forms start at the same place: the delay of the filter is taken away. Prints the cost.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, third, wav } from '../../text-side-20261231/scripts/lib.mjs'
const [page, input, out, noiseList, forms] = process.argv.slice(2)
export const FORMS = { plain: 'manplain', today: 'mancorrect', sharp: 'mansharp', stops: 'manstops', melody: 'manmelody', both: 'manboth', wplain: 'womanplain', wstops: 'womanstops', wboth: 'womanboth', wclear: 'womanclear', w9: 'woman9', ...JSON.parse(process.env.MORE || '{}') }
const e = await load(page)
const D = page + '/engine/data/'
for (const f of readdirSync(D).filter((f) => /^new-voice-stops-/.test(f))) e.speaker.addStops(f.slice(16, -5), readFileSync(D + f, 'utf8'))
e.speaker.addCorrection(readFileSync(D + 'new-voice-correction-sharp.json').toString(), readFileSync(D + 'new-voice-correction-sharp.bin').slice().buffer, 'sharp')
if (forms === 'times') { // only the times of the sounds: node say.mjs <page> <texts> <out.json> - times  (person: WHO)
  const J = {}
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) J[id] = e.speaker.score(text, 1, 1, 'none', process.env.WHO).segments.map(({ p, t0, t1 }) => [p, +t0.toFixed(4), +t1.toFixed(4)])
  writeFileSync(out, JSON.stringify(J))
  process.exit()
}
const noises = noiseList.split(',').map(Number)
for (const form of forms.split(',')) {
  const person = typeof FORMS[form] === 'string' ? e.PEOPLE[FORMS[form]] : FORMS[form]
  if (!person) throw new Error('no form ' + form)
  const late = (person.rhythm === 'away' ? 86 : 82) + (person.correct ? 683 : 0) // samples at 16 kHz
  let [ms, sound] = [0, 0]
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
    if (existsSync(`${out}/${form}/${noises.at(-1)}/${id}.wav`)) continue
    const began = performance.now()
    const all = e.sayAll(text, { person, rate: +(process.env.RATE || 1), pitch: +(process.env.PITCH || 1), folds: form === 'w9' ? 'breath' : 'none' }, noises)
    ms += performance.now() - began
    all.forEach((x, k) => {
      sound += x.length / 48
      for (const [folder, y, fs] of [[form, third(x).slice(late), 16000], [form + '48', x.slice(3 * late), 48000]]) {
        if (fs === 48000 && k > 1) continue
        mkdirSync(`${out}/${folder}/${noises[k]}`, { recursive: true })
        writeFileSync(`${out}/${folder}/${noises[k]}/${id}.wav`, wav(y, fs))
      }
    })
  }
  console.log(form, (ms / sound || 0).toFixed(3), 'of real time')
}
