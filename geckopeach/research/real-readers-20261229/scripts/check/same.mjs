// Persons without the new options: sha256 of the samples, engine of the live page (snapshots/people-live-6) against this branch; other rates, pitches and folds than ../same.mjs.
//   node same.mjs <root with geckopeach/> <folder with new-voice-away.*>  > <list>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const [root, data] = process.argv.slice(2)
const { renderer } = await import(root + '/geckopeach/tools/new-voice-render.mjs')
const T = JSON.parse(readFileSync(new URL('texts.json', import.meta.url)))
const forms = JSON.parse(readFileSync(new URL('../../../high-sounds-20261229/scripts/forms.json', import.meta.url)))
const P = { present: 'present', lower: 'lower', higher: 'higher', woman: 'woman', away: { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, gain: -0.5 }, air: forms.air, airhigh: forms.airhigh, presenthigh: forms.presenthigh }
for (const fs of [48000, 44100]) {
  const r = await renderer('new', fs)
  r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
  for (const id of ['q06', 'q13', 'q19', 'q24'])
    for (const [name, person] of Object.entries(P))
      for (const o of [{ folds: 'breath' }, { folds: 'soft', rate: 0.7, pitch: 1.3 }, { folds: 'full', rate: 1.4 }, { folds: 'none', pitch: 0.75 }])
        console.log(fs, id, name, JSON.stringify(o), createHash('sha256').update(new Uint8Array(r.say(T[id], { ...o, person }).sound.buffer)).digest('hex').slice(0, 16))
}
