// Level table of renders with tools/hiss-levels.mjs (checked against tools/obstruents.py: medians equal within 0.5 dB), plus peaks.
//   node lev.mjs <repo> <voice> <items.json> <n> <out.json> [settings.json name]
// out: {sound: [[sentence, dB], ...], _raw: [[sentence, raw peak, crest dB, 'phones around the peak'], ...]}; table: levels.py
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { runLev } from './levcore.mjs'
import { apply } from './apply.mjs'
const [repo, voice, items, n, out, sf, sn] = process.argv.slice(2)
const g = (p) => import(pathToFileURL(repo + '/geckopeach/' + p).href)
const { renderText } = await g('tools/render.mjs')
const { VOICES } = await g('src/voices.js')
if (sf) apply(VOICES[voice], JSON.parse(readFileSync(sf, 'utf8'))[sn])
const D = runLev(renderText, voice, JSON.parse(readFileSync(items, 'utf8')).slice(0, +n))
writeFileSync(out, JSON.stringify(D))
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))]
const pk = D._raw.map((r) => r[1]), cr = D._raw.map((r) => r[2])
console.log(voice, sn || 'live', 'n', pk.length, 'raw peak median', q(pk, 0.5), 'p95', q(pk, 0.95), 'max', q(pk, 1), '| crest median', q(cr, 0.5), 'p95', q(cr, 0.95), 'max', q(cr, 1), '| over 19 dB', cr.filter((x) => x > 19).length)
