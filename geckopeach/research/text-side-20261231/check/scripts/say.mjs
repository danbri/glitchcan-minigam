// The woman from text, as the persons of the page say it, and its two repairs apart.   node say.mjs <page folder> <texts.json> <now,stops,mid,half> <out> <noises>
// Writes <out>/<form>/<noise>/<id>.wav, 16 kHz, and for the first noise <out>/<form>-48/<id>.wav. now = womanplain, half = womanstops of the page.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, third, wav } from '../../scripts/lib.mjs'
const [page, input, forms, out, list] = process.argv.slice(2)
const e = await load(page)
e.speaker.addStops('woman', readFileSync(page + '/engine/data/new-voice-stops-woman.json', 'utf8'))
const { womanplain, womanstops } = e.PEOPLE
const FORMS = { now: womanplain, half: womanstops, stops: { ...womanplain, stops: 'woman' }, mid: { ...womanplain, melody: 0.5 } }
const [noises, late] = [list.split(',').map(Number), 86]
for (const form of forms.split(',')) {
  let [ms, sound] = [0, 0]
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) {
    if (existsSync(`${out}/${form}/${noises.at(-1)}/${id}.wav`)) continue
    const began = performance.now()
    const all = e.sayAll(text, { person: FORMS[form] }, noises)
    ms += performance.now() - began
    all.forEach((x, k) => {
      if (x.some((v) => !Number.isFinite(v))) throw new Error('not finite ' + id)
      sound += x.length / 48
      mkdirSync(`${out}/${form}/${noises[k]}`, { recursive: true })
      writeFileSync(`${out}/${form}/${noises[k]}/${id}.wav`, wav(third(x).slice(late), 16000))
      if (!k) { mkdirSync(`${out}/${form}-48`, { recursive: true }); writeFileSync(`${out}/${form}-48/${id}.wav`, wav(x.slice(3 * late), 48000)) }
    })
  }
  console.log(form, (ms / sound || 0).toFixed(3), 'of real time')
}
