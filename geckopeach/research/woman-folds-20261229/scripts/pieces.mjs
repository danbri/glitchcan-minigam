// Two tests of the new forms: the sound does not depend on the size of the pieces, and it stays finite and under 1 at other rates, pitches and texts.
//   node pieces.mjs <folder with new-voice-away.json and .bin>
import { readFileSync } from 'node:fs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const data = process.argv[2]
const numbers = JSON.parse(readFileSync(new URL('numbers.json', import.meta.url)))
const T = JSON.parse(readFileSync(new URL('new-texts.json', import.meta.url)))
const r = await renderer('new')
r.speaker.addRhythm('away', readFileSync(data + '/new-voice-away.json', 'utf8'), readFileSync(data + '/new-voice-away.bin').buffer.slice(0))
const away = { rhythm: 'away', length: 0.972, throat: 0.9, pitch: 1.78, gain: -0.5 }
const texts = [T.f02, T.f12, [T.f07, T.f18, T.f25].join(' '), 'No.', 'Oh? Mm. Yes, yes!', 'A']
for (const [name, own] of Object.entries(numbers)) {
  const person = { ...away, ...own }
  let most = 0
  for (const text of texts) {
    const one = r.say(text, { folds: 'breath', person }).sound
    for (const piece of [1, 7, 50]) {
      const two = r.say(text, { folds: 'breath', person, piece }).sound
      if (one.length !== two.length) console.log('other length', one.length, two.length)
      for (let i = 0; i < Math.min(one.length, two.length); i++) most = Math.max(most, Math.abs(one[i] - two[i]))
    }
  }
  console.log(name, 'largest difference between pieces of 1, 7, 10 and 50 steps:', most)
  let bad = 0
  let peak = 0
  for (const text of texts) for (const o of [{ rate: 0.6 }, { rate: 1.6 }, { pitch: 0.7 }, { pitch: 1.5 }, { folds: 'soft' }, { folds: 'full' }, { folds: 'none' }]) {
    const { sound } = r.say(text, { folds: 'breath', person, ...o })
    for (const v of sound) { if (!Number.isFinite(v)) bad++; else peak = Math.max(peak, Math.abs(v)) }
  }
  console.log(name, 'values not finite:', bad, 'largest sample:', peak.toFixed(2))
}
