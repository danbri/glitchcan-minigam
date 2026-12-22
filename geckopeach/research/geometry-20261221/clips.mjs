// Before/after clips of the man voice: 6 sentences, present tract and man168, 48 kHz WAV.  node clips.mjs <dir>; ffmpeg makes the MP3s
import { renderText } from '../../tools/render.mjs'
import { writeWav } from '../../tools/analysis.mjs'
import { VOICES } from '../../src/voices.js'
const T = ['The birch canoe slid on the smooth planks.', 'Four hours of steady work faced us.', 'A large size in stockings is hard to sell.', 'We are open every Monday evening.', 'She called his name many times.', 'You must be home by noon, or all the food will be cold.']
const V = VOICES.man
for (const [name, g] of [['before', undefined], ['after', 'man168']]) {
  if (g) V.geometry = g; else delete V.geometry
  T.forEach((t, i) => { const y = renderText(t, 'man').audio; let p = 1e-9; for (const x of y) p = Math.max(p, Math.abs(x)); writeWav(`${process.argv[2]}/man-${i + 1}-${name}.wav`, y.map((x) => (x * 0.7) / p), 48000) })
}
