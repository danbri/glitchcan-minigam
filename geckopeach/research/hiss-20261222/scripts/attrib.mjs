// Which fitted values make the hiss loud? Puts back one value (or one group) of the joint step at a time and measures the levels again.
//   node attrib.mjs <repo of the voice before> <voice> <items.json> <n sentences> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { renderText } from '../../../tools/render.mjs'
import { tables } from '../../../tools/knobs.mjs'
import { levels } from '../../../tools/hiss-levels.mjs'
import { VOICES } from '../../../src/voices.js'
import * as TUNED from '../../../src/voices.js'
const [old, voice, items, n, out] = process.argv.slice(2)
const O = (await import(pathToFileURL(old + '/geckopeach/src/voices.js').href)).VOICES[voice]
const OT = (await import(pathToFileURL(old + '/geckopeach/tools/knobs.mjs').href)).tables
const { [voice.toUpperCase() + '_TUNED']: T } = await import(`../../../src/voice-${voice}.js`)
const V = VOICES[voice]
const S = JSON.parse(readFileSync(items, 'utf8')).slice(0, +n)
const K = ['S', 'Z', 'SH', 'CH', 'JH', 'F', 'V', 'TH', 'DH', 'T', 'K', 'P', 'D']
const measure = () => {
  const D = {}
  let pk = 0
  for (const it of S) {
    const r = renderText(it.text, voice, 48000, { seed: 7 })
    for (const t of levels(r.audio, 48000, r.score.segments)) (D[t.p] ||= []).push(t.level)
    for (const x of r.audio) pk = Math.max(pk, Math.abs(x))
  }
  const m = Object.fromEntries(K.map((k) => [k, D[k] ? +(D[k].reduce((a, b) => a + b, 0) / D[k].length).toFixed(2) : null]))
  m.peak = +pk.toFixed(2)
  return m
}
const undo = []
const put = (o, k, x) => {
  const had = k in o
  const v = o[k]
  undo.push(() => (had ? (o[k] = v) : delete o[k]))
  x === undefined ? delete o[k] : (o[k] = x)
}
const V0 = { ...V, values: V.values }
const revert = {}
for (const k of Object.keys(T.voice || {})) revert['VOICE.' + k] = () => put(V, k, O[k])
for (const k of Object.keys(T.source || {})) revert['SRC.' + k] = () => put(V.source, k, O.source?.[k])
for (const [t, o] of Object.entries(T.plan || {})) for (const k of Object.keys(o)) revert[t + '.' + k] = () => put(V.plan[t], k, O.plan[t][k])
for (const k of Object.keys(T.values || {})) {
  const [t, f] = k.split('.')
  revert[k] = () => {
    const x = { ...V.values }
    delete x[k]
    if (OT[t] && f in OT[t] && OT[t][f] !== tables[t]?.[f]) x[k] = OT[t][f]
    put(V, 'values', x)
  }
}
revert['SHAPES'] = () => put(V, 'shapeOffsets', undefined)
const live = measure()
console.log('live', JSON.stringify(live))
const res = { live }
const groups = {}
for (const k of Object.keys(revert)) (groups[k.startsWith('CONS_KNOBS') ? 'all CONS_KNOBS' : 'all ' + k.split('.')[0]] ||= []).push(k)
groups.everything = Object.keys(revert)
const run = (name, ks) => {
  for (const k of ks) revert[k]()
  res[name] = measure()
  while (undo.length) undo.pop()()
}
for (const [g, ks] of Object.entries(groups)) run(g, ks), console.log(g, JSON.stringify(res[g]))
for (const k of Object.keys(revert)) if (/^(CONS_KNOBS|VOICE|SRC|SOURCE|SHAPES|GESTURE|PLACE|VOICE_KNOBS|ART)/.test(k)) run(k, [k])
writeFileSync(out, JSON.stringify(res))
for (const s of K) {
  const r = Object.entries(res).filter(([k]) => k.includes('.')).map(([k, v]) => [k, live[s] - v[s]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 7)
  console.log(s, live[s], r.map(([k, d]) => k.replace('CONS_KNOBS.', '') + ' ' + (d > 0 ? '+' : '') + d.toFixed(1)).join(', '))
}
