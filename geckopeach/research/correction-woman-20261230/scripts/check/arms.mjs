// The arms of check.md through the real audio thread.
//   node arms.mjs <page folder> <in.json with a teacher | { id: text }> <out> <noises 5,6,7,8> <true|own> <arm,arm,...> [ids]
//   -> <out>/<arm>/<noise>/<id>.wav (16 kHz, delay taken away); FULL=1: also <out>/<arm>48/<id>.wav, 48 kHz, first noise. Prints the cost. RATE, PITCH: other speed and pitch (own only).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { load, FORMS, teach, third, wav } from '../lib.mjs'
const [page, input, out, noises, kind, names, only] = process.argv.slice(2)
const e = await load(page)
const file = (f) => readFileSync(new URL('../../../../data/new-voice-correction' + f, import.meta.url))
const add = (name, from, change = {}) => e.speaker.addCorrection(JSON.stringify({ ...JSON.parse(file(from + '.json').toString()), ...change }), file(from + '.bin').slice().buffer, name)
const S = JSON.parse(file('-sharp.json').toString())
const balance = { pulses: S.pulses, noise: S.noise, sharp: S.sharp }
add(true, ''); add('sharp', '-sharp'); add('woman', '-woman')
add('still', '-sharp', { much: 1e-9 }); add('closing', '-sharp', { much: 1e-9, pulses: 0, noise: 0 }); add('oldnet', '', balance); add('nonoise', '-sharp', { noise: -30 / 8.6859 })
const man = e.PEOPLE.manplain
const { person: body } = FORMS.body
const { person: body33 } = FORMS.body33
// Her pulses are higher: the closing counts the period (as new-voice.js does for the whole engine).
for (const [name, dB, dN] of [['wsharp', 3, -12], ['wsharp6', 0, -6], ['wclose', 0, 0]]) add(name, '-woman', { sharp: S.sharp, pulses: dB / 8.6859, noise: dN / 8.6859 })
// The same with the closing that belongs to HER folds (new-voice-away.json, voice.folds).
const hers = JSON.parse(readFileSync(page + '/engine/data/new-voice-away.json', 'utf8')).voice.folds
for (const [name, dB, dN] of [['hclose', 0, 0], ['hsharp', 3, -12]]) add(name, '-woman', { sharp: { loud: 2, early: S.sharp.early, sizes: hers.sizes, period: hers.period }, pulses: dB / 8.6859, noise: dN / 8.6859 })
const ARMS = { plain: [man], today: [{ ...man, correct: true }], ...Object.fromEntries(['sharp', 'still', 'closing', 'oldnet', 'nonoise'].map((c) => [c, [{ ...man, correct: c }]])),
  body: [body], body33: [body33], frozen: [{ ...body33, correct: 'woman' }], woman9: ['woman9', 'breath'], ...Object.fromEntries(['wsharp', 'wsharp6', 'wclose', 'hclose', 'hsharp'].map((c) => [c, [{ ...body33, correct: c }]])) }
const D = Object.entries(JSON.parse(readFileSync(input))).filter(([id]) => !only || only.split(',').includes(id))
// With the repair of melody and stops of research/text-side-20261231 (only if the page folder has it).
if (e.speaker.addStops) {
  e.speaker.addStops('woman', readFileSync(page + '/engine/data/new-voice-stops-woman.json').toString())
  const repair = { stops: 'woman', melody: 0.5 }
  ARMS.wrepair = [{ ...body, ...repair }]; ARMS.wboth = [{ ...body33, correct: 'woman', ...repair }]
}
for (const arm of names.split(',')) {
  const [person, folds = 'none'] = ARMS[arm]
  const late = (['body', 'body33', 'frozen', 'woman9'].includes(arm) || 'wh'.includes(arm[0]) ? 86 : 82) + (person.correct ? 683 : 0) // the filter of a correction needs 683 samples more
  const teacher = kind === 'own' ? null : teach(e, person)
  for (const k in e.ms) e.ms[k] = 0
  for (const [id, d] of D) for (const noise of noises.split(',').map(Number)) {
    teacher?.use(d, kind)
    const x = e.say(d.text ?? d, { person, folds, noise, rate: +(process.env.RATE || 1), pitch: +(process.env.PITCH || 1) })
    const y = third(x)
    const n = teacher ? Math.floor(d.dur * 16000) : y.length
    const z = new Float32Array(n); z.set(y.subarray(late, late + n))
    mkdirSync(`${out}/${arm}/${noise}`, { recursive: true }); writeFileSync(`${out}/${arm}/${noise}/${id}.wav`, wav(z, 16000))
    if (process.env.FULL && noise === +noises.split(',')[0]) { mkdirSync(`${out}/${arm}48`, { recursive: true }); writeFileSync(`${out}/${arm}48/${id}.wav`, wav(x, 48000)) }
  }
  teacher?.own()
  const { audio, network, sound } = e.ms
  console.log(arm, kind, (sound / 1000).toFixed(1), 's; audio thread', (audio / sound).toFixed(3), 'networks', (network / sound).toFixed(3), 'of real time')
}
