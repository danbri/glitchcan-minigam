// The present live man on the same texts.  node man.mjs <texts.json> <out dir> [rate]
import { readFileSync, mkdirSync } from 'node:fs'
import { renderText } from '../../../tools/render.mjs'
import { writeWav } from '../../../tools/analysis.mjs'
const [texts, out, rate = '1'] = process.argv.slice(2); mkdirSync(out, { recursive: true }); let e = 0, n = 0
for (const [id, t] of Object.entries(JSON.parse(readFileSync(texts)))) { const { audio } = renderText(t, 'man', 48000, { rate: +rate }); for (const x of audio) { e += x * x; n++ } writeWav(`${out}/${id}.wav`, audio, 48000) }
console.log('man rate', rate, (n / 48000).toFixed(1), 's, rms', Math.sqrt(e / n).toFixed(3))
