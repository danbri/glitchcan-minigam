// Whole sounds through the real audio thread, 16 kHz.
//   node say.mjs <page folder> <in.json: with a teacher (inputs.py, stops.py), or { id: text }> <form of lib.mjs> <out folder> <noises 1,2,3,4> [true|text|own] [correct: the correction `woman`, or `man`]
// true: the teacher's picture; text: the picture of the network; both with the teacher's times. own: text to speech, no teacher.
// Writes <out>/<noise>/<id>.wav, moved by 86 samples (her delay; 82 for the man), and prints the cost.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { load, FORMS, teach, third, wav } from './lib.mjs'
const [page, input, form, out, noises, kind = 'own', correct] = process.argv.slice(2)
const e = await load(page)
const { person: named, folds } = FORMS[form]
let person = typeof named === 'string' ? e.PEOPLE[named] : named
if (correct) person = { ...person, correct: correct === 'man' ? true : correct }
const LATE = form === 'manplain' ? 82 : 86
const teacher = kind === 'own' ? null : teach(e, person)
const D = JSON.parse(readFileSync(input))
for (const [id, d] of Object.entries(D)) {
  try {
    for (const noise of noises.split(',').map(Number)) {
      teacher?.use(d, kind)
      const y = third(e.say(d.text ?? d, { person, folds, noise }))
      const n = teacher ? Math.floor(d.dur * 16000) : y.length
      const z = new Float32Array(n)
      z.set(y.subarray(LATE, LATE + n))
      mkdirSync(`${out}/${noise}`, { recursive: true })
      writeFileSync(`${out}/${noise}/${id}.wav`, wav(z, 16000))
    }
  } catch (err) { console.log('left out', id, err.message) }
}
const { audio, network, sound } = e.ms
console.log(form, kind, correct ?? '', (sound / 1000).toFixed(1), 's; audio thread', (audio / sound).toFixed(3), 'networks', (network / sound).toFixed(3), 'of real time')
