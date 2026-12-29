// Sentences by several persons, through the audio thread, as wav files (48 kHz):
//   node say.mjs <persons.json { name: person | name of PEOPLE }> <texts.json { id: text | [text, said] }> <folder> [folds=soft] [part k of n: 0/1]
// -> <folder>/<name>/<id>.wav, and the name "man3" = the voice of the homepage, and <id>.json with the times of the sounds.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [persons, texts, folder, folds = 'soft', part = '0/1'] = process.argv.slice(2)
const [k, n] = part.split('/').map(Number)
const T = Object.entries(JSON.parse(readFileSync(texts))).map(([id, t]) => [id, Array.isArray(t) ? t[0] : t])
const r = await renderer('new')
let today = null
for (const [name, person] of Object.entries(JSON.parse(readFileSync(persons))).filter((_, i) => i % n === k)) {
  mkdirSync(`${folder}/${name}`, { recursive: true })
  const old = name === 'man3'
  if (old) today ||= await renderer('today')
  for (const [id, text] of T) {
    const { sound, score } = (old ? today : r).say(text, old ? {} : { folds, person })
    if (!sound.every(Number.isFinite)) console.log('NOT FINITE', name, id)
    writeFileSync(`${folder}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 }))))
  }
  console.log(name)
}
