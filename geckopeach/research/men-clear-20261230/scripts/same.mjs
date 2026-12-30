// Persons without the new options: sha256 of the samples, for two engines. Compare the two lists with cmp.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.*>  > <list>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, data] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)))
const T = Object.values(read('new-texts.json'))
const { airreal, presentreal, presentreal2, presentfolds, presenthigh } = read('../../real-readers-20261229/scripts/forms.json')
const P = { present: 'present', lower: 'lower', higher: 'higher', woman: 'woman', airreal, presentreal, presentreal2, presentfolds, presenthigh }
for (const fs of [48000, 44100]) {
  const r = await renderer('new', fs)
  r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
  for (const text of [T[3], T[17], T[31]])
    for (const [name, person] of Object.entries(P))
      for (const o of [{ folds: 'breath' }, { folds: 'soft', rate: 0.7, pitch: 1.3 }, { folds: 'full', rate: 1.4 }, { folds: 'none', pitch: 0.75 }])
        console.log(fs, T.indexOf(text), name, JSON.stringify(o), createHash('sha256').update(new Uint8Array(r.say(text, { ...o, person }).sound.buffer.slice(0))).digest('hex'))
}
