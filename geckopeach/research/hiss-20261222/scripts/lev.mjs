// Level table of renders with tools/hiss-levels.mjs (checked against tools/obstruents.py: medians equal within 0.5 dB), plus peaks.
//   node lev.mjs <repo> <voice> <items.json> <n> <out.json> [settings.json name]
// out: {sound: [[sentence, dB], ...], _raw: [[sentence, raw peak, crest dB, 'phones around the peak'], ...]}; table: levels.py
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { levels } from '../../../tools/hiss-levels.mjs'
import { apply } from './apply.mjs'
const [repo, voice, items, n, out, sf, sn] = process.argv.slice(2)
const g = (p) => import(pathToFileURL(repo + '/geckopeach/' + p).href)
const { renderText } = await g('tools/render.mjs')
const { VOICES } = await g('src/voices.js')
const NM = { S: 's', Z: 'z', SH: 'sh', ZH: 'zh', CH: 'ch', JH: 'jh', F: 'f', V: 'v', TH: 'th', DH: 'dh', HH: 'h' }
if (sf) apply(VOICES[voice], JSON.parse(readFileSync(sf, 'utf8'))[sn])
export function run(renderText, voice, S) {
  const D = { _raw: [] }
  for (const it of S) {
    const { audio, score } = renderText(it.text, voice, 48000, { seed: 7 })
    for (const t of levels(audio, 48000, score.segments)) {
      (D[NM[t.p] || t.p] ||= []).push([it.id, +t.level.toFixed(2)])
      if ('asp' in t) (D[t.p + 'a'] ||= []).push([it.id, +t.asp.toFixed(2)])
    }
    let pk = 0, at = 0, e = 0, c = 0
    for (let i = 0; i < audio.length; i++) if (Math.abs(audio[i]) > pk) (pk = Math.abs(audio[i])), (at = i / 48000)
    for (const s of score.segments) if (/^[AEIOU]/.test(s.p)) for (let i = Math.floor(s.t0 * 48000); i < s.t1 * 48000; i++) (e += audio[i] ** 2), c++
    const i = score.segments.findIndex((s) => at >= s.t0 && at < s.t1)
    D._raw.push([it.id, +pk.toFixed(3), +(20 * Math.log10(pk / Math.sqrt(e / c))).toFixed(2), [i - 1, i, i + 1].map((k) => score.segments[k]?.p || '-').join(' ')])
  }
  return D
}
const D = run(renderText, voice, JSON.parse(readFileSync(items, 'utf8')).slice(0, +n))
writeFileSync(out, JSON.stringify(D))
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))]
const pk = D._raw.map((r) => r[1]), cr = D._raw.map((r) => r[2])
console.log(voice, sn || 'live', 'n', pk.length, 'raw peak median', q(pk, 0.5), 'p95', q(pk, 0.95), 'max', q(pk, 1), '| crest median', q(cr, 0.5), 'p95', q(cr, 0.95), 'max', q(cr, 1), '| over 19 dB', cr.filter((x) => x > 19).length)
