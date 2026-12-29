// Are the other persons the same, sample for sample? sha256 of the sound of 6 persons, 4 choices of the folds, 9 texts.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.json and .bin> > <list>      run it on the old and the new code, then diff
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, data] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const T = Object.entries(JSON.parse(readFileSync(new URL('new-texts.json', import.meta.url)))).slice(0, 9)
const r = await renderer('new')
r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
const forms = JSON.parse(readFileSync(new URL('forms.json', import.meta.url)))
const air = forms.air // the form of ../../woman-folds-20261229
T.forEach(([id, t], i) => {
  for (const person of ['present', 'lower', 'higher', 'woman', { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, gain: -0.5 }, air])
    for (const folds of ['none', 'breath', 'soft', 'full']) {
      const o = { folds, person, ...(i % 3 ? {} : { rate: 1.15, pitch: 0.9 }) }
      console.log(id, person.pulses ? 'air' : person.rhythm || person, folds, createHash('sha256').update(new Uint8Array(r.say(t, o).sound.buffer)).digest('hex').slice(0, 16))
    }
})
