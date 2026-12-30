// Forms say texts through the audio thread -> wav files (48 kHz) with the times of the sounds.
//   node say.mjs <forms.json { name: { of: 'man8', ...changes } }> <folder with new-voice-away.* and new-voice-readers.*> <texts.json { id: text }> <folder> [forms ...]
// The persons of people-live-8 are in people8.json. The folds have the setting `breath`, as on the page.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../../tools/new-voice-render.mjs'
const [forms, data, texts, folder, ...names] = process.argv.slice(2)
const BASE = JSON.parse(readFileSync(new URL('people8.json', import.meta.url)))
const F = JSON.parse(readFileSync(forms))
const T = Object.entries(JSON.parse(readFileSync(texts)))
const r = await renderer('new')
const get = (n) => [readFileSync(`${data}/new-voice-${n}.json`, 'utf8'), readFileSync(`${data}/new-voice-${n}.bin`).buffer.slice(0)]
r.speaker.addRhythm('away', ...get('away'))
r.speaker.addReadings(...get('readers'))
for (const name of names.length ? names : Object.keys(F)) {
  mkdirSync(`${folder}/${name}`, { recursive: true })
  const { of, ...more } = F[name] ?? { of: name }
  const person = { ...BASE[of], ...more }
  let [work, long, peak] = [0, 0, 0]
  for (const [id, text] of T) {
    if (existsSync(`${folder}/${name}/${id}.wav`)) continue
    const { sound, score, ms } = r.say(text, { folds: 'breath', person })
    for (const v of sound) if (!Number.isFinite(v)) throw new Error(`not finite: ${name} ${id}`)
      else if (Math.abs(v) > peak) peak = Math.abs(v)
    work += ms.audio
    long += ms.sound
    writeFileSync(`${folder}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 }))))
  }
  if (long) console.log(name, 'audio thread', ((1000 * work) / long).toFixed(0), 'ms for 1 s of sound; largest sample', peak.toFixed(2))
}
