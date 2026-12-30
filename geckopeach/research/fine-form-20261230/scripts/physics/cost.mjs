// Cost of the audio thread and equal pieces.   node cost.mjs <forms.json> <data folder> <texts.json> <runs>
// ms of work for 1 s of sound: the persons in turn, the least of all runs for each text (other programs disturb the clock). The two lists of forms: name and its person of today.
import { readFileSync } from 'node:fs'
import { renderer } from '../../../../tools/new-voice-render.mjs'
const [forms, data, texts, runs] = process.argv.slice(2)
const BASE = JSON.parse(readFileSync(new URL('people8.json', import.meta.url)))
const F = JSON.parse(readFileSync(forms))
const T = Object.values(JSON.parse(readFileSync(texts))).slice(0, 6)
const r = await renderer('new')
const get = (n) => [readFileSync(`${data}/new-voice-${n}.json`, 'utf8'), readFileSync(`${data}/new-voice-${n}.bin`).buffer.slice(0)]
r.speaker.addRhythm('away', ...get('away'))
r.speaker.addReadings(...get('readers'))
const P = Object.entries(F).flatMap(([n, { of, ...more }]) => [[of, BASE[of]], [n, { ...BASE[of], ...more }]])
const least = P.map(() => T.map(() => Infinity))
for (let k = 0; k < +runs; k++)
  for (const [t, text] of T.entries())
    for (const [i, [, person]] of P.entries()) {
      const { ms } = r.say(text, { folds: 'breath', person })
      least[i][t] = Math.min(least[i][t], (1000 * ms.audio) / ms.sound)
    }
for (const [i, [n]] of P.entries()) console.log(n, (least[i].reduce((a, b) => a + b) / T.length).toFixed(1), i % 2 ? 'ratio ' + (least[i].reduce((a, b) => a + b) / least[i - 1].reduce((a, b) => a + b)).toFixed(3) : '')
