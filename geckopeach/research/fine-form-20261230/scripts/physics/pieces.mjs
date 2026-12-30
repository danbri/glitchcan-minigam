// The same samples for pieces of 3, 10 and 37 steps, and at the second call?   node pieces.mjs <forms.json> <data folder> <texts.json>
import { readFileSync } from 'node:fs'
import { renderer } from '../../../../tools/new-voice-render.mjs'
const [forms, data, texts] = process.argv.slice(2)
const BASE = JSON.parse(readFileSync(new URL('people8.json', import.meta.url)))
const T = Object.values(JSON.parse(readFileSync(texts)))
const r = await renderer('new')
const get = (n) => [readFileSync(`${data}/new-voice-${n}.json`, 'utf8'), readFileSync(`${data}/new-voice-${n}.bin`).buffer.slice(0)]
r.speaker.addRhythm('away', ...get('away'))
r.speaker.addReadings(...get('readers'))
let bad = 0
for (const [name, { of, ...more }] of Object.entries(JSON.parse(readFileSync(forms))))
  for (const text of [T[0], T[6]])
    for (const o of [{}, { rate: 0.7, pitch: 0.8 }, { rate: 1.3, pitch: 1.3, folds: 'full' }]) {
      const say = (piece) => Buffer.from(r.say(text, { folds: 'breath', ...o, piece, person: { ...BASE[of], ...more } }).sound.buffer)
      const first = say(10)
      const same = [10, 3, 37].every((k) => first.equals(say(k)))
      bad += !same
      console.log(same ? 'ok  ' : 'BAD ', name, JSON.stringify(o), first.length / 4, 'samples')
    }
console.log(bad ? bad + ' different' : 'all equal')
