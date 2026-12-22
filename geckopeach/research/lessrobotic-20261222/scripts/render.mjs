// Renders sentences with the live man plus one named setting.
//   node render.mjs <items.json> <out dir> <settings.json> <name>      items: [{id, text}]
// Writes 48 kHz WAV (peak 0.7), items.json, planned.json (phone times) and raw.json (raw peak, vowel RMS, crest factor re the vowels).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { apply } from './apply.mjs'
import { renderText } from '../../../tools/render.mjs'
import { writeWav } from '../../../tools/analysis.mjs'
import { VOICES } from '../../../src/voices.js'
const [items, out, sfile, name] = process.argv.slice(2)
apply(VOICES.man, JSON.parse(readFileSync(sfile, 'utf8'))[name])
mkdirSync(out, { recursive: true })
const S = JSON.parse(readFileSync(items, 'utf8'))
const planned = {}
const raw = []
for (const it of S) {
  const { audio: a, score } = renderText(it.text, 'man', 48000, { seed: 1 })
  let pk = 1e-9, at = 0, e = 0, c = 0
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > pk) (pk = Math.abs(a[i])), (at = i / 48000)
  for (const s of score.segments) if (/^[AEIOU]/.test(s.p)) for (let i = Math.floor(s.t0 * 48000); i < s.t1 * 48000; i++) (e += a[i] ** 2), c++
  const v = Math.sqrt(e / c)
  const k = score.segments.findIndex((s) => at >= s.t0 && at < s.t1)
  raw.push({ id: it.id, peak: +pk.toFixed(4), vrms: +v.toFixed(5), crest: +(20 * Math.log10(pk / v)).toFixed(2), at: score.segments[k]?.p })
  writeWav(`${out}/${it.id}.wav`, a.map((x) => (x * 0.7) / pk), 48000)
  planned[it.id] = score.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) }))
}
writeFileSync(out + '/items.json', JSON.stringify(S))
writeFileSync(out + '/planned.json', JSON.stringify(planned))
writeFileSync(out + '/raw.json', JSON.stringify(raw))
const cr = raw.map((r) => r.crest)
console.log(name, S.length, 'max peak', Math.max(...raw.map((r) => r.peak)), 'max crest', Math.max(...cr), raw[cr.indexOf(Math.max(...cr))].at)
