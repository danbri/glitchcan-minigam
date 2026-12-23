// node render.mjs <engine dir> <voice> <items.json> <out dir> [settings.json name]      48 kHz WAV, peak 0.7, and the planner's phone times
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [eng, voice, items, out, sfile, sname] = process.argv.slice(2)
const g = (p) => import(pathToFileURL(eng + '/geckopeach/' + p).href)
const { renderText } = await g('tools/render.mjs')
const { writeWav } = await g('tools/analysis.mjs')
if (sfile) {
  const { VOICES } = await g('src/voices.js')
  const V = VOICES[voice]
  V.values = { ...V.values }
  for (const [k, x] of Object.entries(JSON.parse(readFileSync(sfile, 'utf8'))[sname])) {
    const [t, f] = k.split('.')
    if (t === 'VOICE') V[f] = x
    else if (V.plan?.[t] && f in V.plan[t]) V.plan[t][f] = x
    else V.values[k] = x
  }
}
mkdirSync(out, { recursive: true })
const ph = {}
for (const it of JSON.parse(readFileSync(items, 'utf8'))) {
  const { audio: a, score } = renderText(it.text, voice, 48000, { seed: 7 })
  let pk = 1e-9
  for (const x of a) pk = Math.max(pk, Math.abs(x))
  writeWav(`${out}/${it.id}.wav`, a.map((x) => (x * 0.7) / pk), 48000)
  ph[it.id] = score.segments.map((s) => [s.p, +s.t0.toFixed(4), +s.t1.toFixed(4)])
}
writeFileSync(out + '/phones.json', JSON.stringify(ph))
