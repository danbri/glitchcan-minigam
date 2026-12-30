// Persons without the new options, other texts, rates, pitches, folds and sample rates than ../same.mjs: sha256, for two engines. Compare the lists with cmp.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.*>  > <list>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, data] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)))
const T = read('texts.json')
const { airreal, presentreal, presentreal2, presentfolds, presenthigh } = read('../../../real-readers-20261229/scripts/forms.json')
const P = { present: 'present', lower: 'lower', higher: 'higher', woman: 'woman', airreal, presentreal, presentreal2, presentfolds, presenthigh }
for (const fs of [48000, 24000]) {
  const r = await renderer('new', fs)
  r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
  for (const text of [`${T.v01} ${T.v29}`, T.v32, 'Seven thin men? No, ten!'])
    for (const [name, person] of Object.entries(P))
      for (const o of [{ folds: 'none' }, { folds: 'breath', rate: 1.2, pitch: 0.9 }, { folds: 'soft' }, { folds: 'full', rate: 0.8, pitch: 1.15 }])
        console.log(fs, text.slice(0, 12), name, JSON.stringify(o), createHash('sha256').update(new Uint8Array(r.say(text, { ...o, person }).sound.buffer.slice(0))).digest('hex'))
}
