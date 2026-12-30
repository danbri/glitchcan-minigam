// Forms say texts, through the audio thread, as wav files (48 kHz) with the times of the sounds.
//   node say.mjs <forms.json { name: person }> <folder with new-voice-away.json and .bin> <texts.json { id: text }> <folder> <folds> [forms ...]
// -> <folder>/<form>/<id>.wav and <id>.json. Prints the work of the audio thread for one second of sound.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [forms, data, texts, folder, folds, ...names] = process.argv.slice(2)
const F = JSON.parse(readFileSync(forms))
const T = Object.entries(JSON.parse(readFileSync(texts))).map(([id, t]) => [id, Array.isArray(t) ? t[0] : t])
const r = await renderer('new')
r.speaker.addRhythm('away', readFileSync(`${data}/new-voice-away.json`, 'utf8'), readFileSync(`${data}/new-voice-away.bin`).buffer.slice(0))
if (existsSync(`${data}/new-voice-readers.json`)) r.speaker.addReadings(readFileSync(`${data}/new-voice-readers.json`, 'utf8'), readFileSync(`${data}/new-voice-readers.bin`).buffer.slice(0)) // for persons with `reading`
for (const name of names.length ? names : Object.keys(F)) {
  mkdirSync(`${folder}/${name}`, { recursive: true })
  let [work, long, peak] = [0, 0, 0]
  for (const [id, text] of T) {
    const { sound, score, ms } = r.say(text, { folds, person: F[name] })
    for (const v of sound) if (!Number.isFinite(v)) throw new Error(`not finite: ${name} ${id}`)
      else if (Math.abs(v) > peak) peak = Math.abs(v)
    work += ms.audio
    long += ms.sound
    writeFileSync(`${folder}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 }))))
  }
  console.log(name, 'audio thread', ((1000 * work) / long).toFixed(0), 'ms for 1 s of sound; largest sample', peak.toFixed(2))
}
