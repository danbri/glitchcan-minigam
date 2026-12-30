// The new forms: the same sound for all sizes of the pieces; finite and under 1 at other rates, pitches, folds, texts and sample rates.
//   node pieces.mjs <folder with new-voice-away.json and .bin>
import { readFileSync } from 'node:fs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const data = process.argv[2]
const F = JSON.parse(readFileSync(new URL('forms.json', import.meta.url)))
const T = JSON.parse(readFileSync(new URL('new-texts.json', import.meta.url)))
const texts = [T.m02, [T.m15, T.m27, T.m05].join(' '), 'Yes.', 'Shh. She sees six ships!', 'A']
for (const fs of [48000, 44100, 24000]) {
  const r = await renderer('new', fs)
  r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
  for (const name of ['presentclear', 'presentclearfolds', 'lowerclear', 'higherclear']) {
    const person = F[name]
    let [most, bad, peak] = [0, 0, 0]
    for (const text of texts) {
      const one = r.say(text, { folds: 'breath', person }).sound
      if (fs === 48000) for (const piece of [1, 7, 50]) {
        const two = r.say(text, { folds: 'breath', person, piece }).sound
        if (one.length !== two.length) console.log('other length', one.length, two.length)
        for (let i = 0; i < Math.min(one.length, two.length); i++) most = Math.max(most, Math.abs(one[i] - two[i]))
      }
      for (const o of [{}, { rate: 0.6 }, { rate: 1.6 }, { pitch: 0.7 }, { pitch: 1.5 }, { folds: 'soft' }, { folds: 'full' }, { folds: 'none' }])
        for (const v of r.say(text, { folds: 'breath', person, ...o }).sound) { if (!Number.isFinite(v)) bad++; else peak = Math.max(peak, Math.abs(v)) }
    }
    console.log(fs, name, 'largest difference between pieces of 1, 7, 10 and 50 steps:', most, 'not finite:', bad, 'largest sample:', peak.toFixed(2))
  }
}
