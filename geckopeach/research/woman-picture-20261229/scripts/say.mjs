// The forms of forms.json say texts, through the audio thread, as wav files (48 kHz), like ../../identity-20261229/scripts/say.mjs:
//   node say.mjs <forms.json> <folder of make.py> <texts.json { id: text | [text, said] }> <folder> <folds> [forms ...]
// -> <folder>/<form>/<id>.wav, <id>.json with the times of the sounds; prints the strengths of the pulses in the vowels (ln: middle, 90 %).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav, tag as TAG } from '../../../tools/new-voice-render.mjs'
const [forms, data, texts, folder, folds, ...names] = process.argv.slice(2)
const F = JSON.parse(readFileSync(forms))
const T = Object.entries(JSON.parse(readFileSync(texts))).map(([id, t]) => [id, Array.isArray(t) ? t[0] : t])
const r = await renderer('new')
// the strengths of the pulses, as the audio thread gets them
const { NewVoice } = await import('../../../new-voice.js' + TAG)
const old = NewVoice.prototype.tracksOf
let levels = []
NewVoice.prototype.tracksOf = function (score) {
  const tracks = old.call(this, score)
  const next = tracks.next.bind(tracks)
  tracks.next = (n) => {
    const piece = next(n)
    if (piece) levels.push(...piece.level)
    return piece
  }
  return tracks
}
for (const name of names.length ? names : Object.keys(F)) {
  const { sound, person } = F[name]
  if (sound) r.speaker.addRhythm(name, readFileSync(`${data}/new-voice-${name}.json`, 'utf8'), readFileSync(`${data}/new-voice-${name}.bin`).buffer.slice(0))
  mkdirSync(`${folder}/${name}`, { recursive: true })
  levels = []
  for (const [id, text] of T) {
    const { sound: y, score } = r.say(text, { folds, person: sound ? { ...person, rhythm: name } : person })
    if (!y.every(Number.isFinite)) console.log('NOT FINITE', name, id)
    writeFileSync(`${folder}/${name}/${id}.wav`, wav(y, 48000))
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 }))))
  }
  levels.sort((a, b) => a - b)
  console.log(name, 'strengths', [0.5, 0.9].map((q) => levels[Math.floor(q * levels.length)]?.toFixed(2)))
}
