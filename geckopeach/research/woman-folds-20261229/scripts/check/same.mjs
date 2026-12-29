// sha256 of the sound of all five persons that are live, by their names in PEOPLE, 4 choices of the folds, 3 pairs of rate and pitch, 4 texts; also the time that it costs.
//   node same.mjs <root with geckopeach/ made from the folder engine/ of a page, and tools/new-voice-render.mjs with the tag of that engine> > <list>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const { renderer, tag } = await import(process.argv[2] + '/geckopeach/tools/new-voice-render.mjs')
const { PEOPLE } = await import(process.argv[2] + '/geckopeach/new-voice.js' + tag)
const T = Object.entries(JSON.parse(readFileSync(new URL('texts-2.json', import.meta.url)))).filter((_, i) => i % 7 === 0)
const r = await renderer('new')
const data = process.argv[2] + '/geckopeach/data/new-voice-away'
r.speaker.addRhythm('away', readFileSync(data + '.json', 'utf8'), readFileSync(data + '.bin').buffer.slice(0))
console.error(Object.keys(PEOPLE).join())
for (const person of ['present', 'lower', 'higher', 'woman', 'away'])
  for (const folds of ['none', 'breath', 'soft', 'full'])
    for (const [rate, pitch] of [[1, 1], [1.4, 0.75], [0.7, 1.35]])
      for (const [id, text] of T) console.log(person, folds, rate, pitch, id, createHash('sha256').update(new Uint8Array(r.say(text, { person, folds, rate, pitch }).sound.buffer)).digest('hex').slice(0, 16))
