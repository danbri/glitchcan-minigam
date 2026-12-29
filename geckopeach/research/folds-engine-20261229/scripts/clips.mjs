// WAV files of the texts of ../../training-20261228/scripts/texts.json, for the machine judges.   node clips.mjs <out> <ids: f1,f2 or f = all with this letter> [voice rate pitch]     -> <out>/<repair>/<id>.wav
import { readFileSync, mkdirSync } from 'node:fs'
import { control, sound } from './parts.mjs'
import { writeWav } from '../../../tools/analysis.mjs'
const [out, ids, voice = 'man3', rate = 1.3, pitch = 0.8] = process.argv.slice(2)
const texts = JSON.parse(readFileSync(new URL('../../training-20261228/scripts/texts.json', import.meta.url)))
for (const repair of [0, 1, 2]) {
  mkdirSync(`${out}/${repair}`, { recursive: true })
  for (const id of ids.length === 1 ? Object.keys(texts).filter((k) => k[0] === ids) : ids.split(',')) writeWav(`${out}/${repair}/${id}.wav`, sound(control(voice, texts[id], { rate: +rate, pitch: +pitch, repair }).c), 48000)
}
