// The persons of today must not change: sha256 of the samples, for two engines. Compare the two lists with cmp.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.* and new-voice-readers.*> > <list>
// The older persons: ../../../men-clear-20261230/scripts/same.mjs
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, data] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)))
const [P, T] = [read('people8.json'), Object.values(read('clip-texts.json'))]
for (const fs of [48000, 44100]) {
  const r = await renderer('new', fs)
  const get = (n) => [readFileSync(`${data}/new-voice-${n}.json`, 'utf8'), readFileSync(`${data}/new-voice-${n}.bin`).buffer.slice(0)]
  r.speaker.addRhythm('away', ...get('away'))
  r.speaker.addReadings(...get('readers'))
  for (const [i, text] of T.slice(0, 3).entries())
    for (const [name, person] of Object.entries(P))
      for (const o of [{ folds: 'breath' }, { folds: 'soft', rate: 0.7, pitch: 1.3 }, { folds: 'full', rate: 1.3 }, { folds: 'none', pitch: 0.8 }])
        console.log(fs, i, name, JSON.stringify(o), createHash('sha256').update(new Uint8Array(r.say(text, { ...o, person }).sound.buffer.slice(0))).digest('hex'))
}
