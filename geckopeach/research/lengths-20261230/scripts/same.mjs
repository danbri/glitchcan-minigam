// Are the old persons the same, sample for sample? sha256 of each sound.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.*, new-voice-readers.*> > <list>    run it on the old and the new code, then diff
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, nets] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const T = Object.entries(JSON.parse(readFileSync(new URL('../../high-sounds-20261229/scripts/new-texts.json', import.meta.url)))).slice(0, 8)
const r = await renderer('new'), read = (f) => [readFileSync(`${nets}/${f}.json`, 'utf8'), readFileSync(`${nets}/${f}.bin`).buffer.slice(0)]
r.speaker.addRhythm('away', ...read('new-voice-away'))
r.speaker.addReadings(...read('new-voice-readers'))
const F = JSON.parse(readFileSync(new URL('forms-now.json', import.meta.url)))
for (const [i, [id, t]] of T.entries())
  for (const [name, person] of [...Object.entries(F), ...['present', 'lower', 'higher', 'woman'].map((n) => [n, n])])
    for (const folds of name.length < 8 && i % 4 === 0 ? ['none', 'breath', 'full'] : ['breath'])
      console.log(id, name, folds, createHash('sha256').update(new Uint8Array(r.say(t, { folds, person, ...(i % 3 ? {} : { rate: 1.15, pitch: 0.9 }) }).sound.buffer)).digest('hex').slice(0, 20))
