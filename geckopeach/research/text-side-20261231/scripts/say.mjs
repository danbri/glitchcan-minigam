// The voices from text, with and without the repairs of this record.   node say.mjs <page folder> <texts.json { id: text }> <form,form> <out> <noises 1,2,3,4> [HIGH=1: also 48 kHz, in <out>/<form>-48]
// Writes <out>/<form>/<noise>/<id>.wav, 16 kHz, moved by the delay of the engine.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, PERSONS, third, wav } from './lib.mjs'
const [page, input, forms, out, noiseList] = process.argv.slice(2)
const man = { reading: 'man', lengths: 'man', chance: 'man', lastValve: true, correct: true }
const { person: body } = PERSONS.woman
const FORMS = {
  now: [body, 86], stops: [{ ...body, stops: 'woman' }, 86], melody: [{ ...body, melody: 1 }, 86], both: [{ ...body, stops: 'woman', melody: 1 }, 86],
  half: [{ ...body, melody: 0.5, stops: 'woman' }, 86], manhalf: [{ ...man, melody: 0.5, stops: 'man' }, 82],
  mannow: [man, 82], manstops: [{ ...man, stops: 'man' }, 82], manmelody: [{ ...man, melody: 1 }, 82], manboth: [{ ...man, stops: 'man', melody: 1 }, 82],
}
const e = await load(page)
for (const f of readdirSync(page + '/engine/data').filter((f) => /^new-voice-stops-/.test(f))) e.speaker.addStops(f.slice(16, -5), readFileSync(`${page}/engine/data/${f}`, 'utf8'))
const noises = noiseList.split(',').map(Number)
for (const form of forms.split(',')) {
  const [person, late] = FORMS[form]
  let [ms, sound] = [0, 0]
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
    if (existsSync(`${out}/${form}/${noises.at(-1)}/${id}.wav`)) continue
    const began = performance.now()
    const all = e.sayAll(text, { person }, noises)
    ms += performance.now() - began
    all.forEach((x, k) => {
      const y = third(x)
      sound += x.length / 48
      mkdirSync(`${out}/${form}/${noises[k]}`, { recursive: true })
      writeFileSync(`${out}/${form}/${noises[k]}/${id}.wav`, wav(y.slice(late), 16000))
      if (process.env.HIGH) { mkdirSync(`${out}/${form}-48/${noises[k]}`, { recursive: true }); writeFileSync(`${out}/${form}-48/${noises[k]}/${id}.wav`, wav(x.slice(3 * late), 48000)) }
    })
  }
  console.log(form, (ms / sound || 0).toFixed(3), 'of real time')
}
