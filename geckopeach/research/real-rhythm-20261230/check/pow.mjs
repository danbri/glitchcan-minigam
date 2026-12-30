import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from './eng/tools/new-voice-render.mjs'
const K = new URL('.', import.meta.url).pathname, F = JSON.parse(readFileSync('/home/user/wt-rhythm2chk/geckopeach/research/real-rhythm-20261230/repair/forms.json')), T = JSON.parse(readFileSync(K + 'vctk.json'))
const buf = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const r = await renderer('new'); r.speaker.addRhythm('away', readFileSync(K + 'data/new-voice-away.json', 'utf8'), buf(K + 'data/new-voice-away.bin'))
let seed = 1; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), N = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
const MODES = { same: (i, v) => v, n15: (i, v) => v * Math.exp(0.15 * N()), n30: (i, v) => v * Math.exp(0.3 * N()), n45: (i, v) => v * Math.exp(0.45 * N()), half: (i, v) => Math.sqrt(v * 0.075), all: () => 0.075 }
for (const form of process.argv.slice(2)) for (const [m, f] of Object.entries(MODES)) {
  mkdirSync(`${K}pow/${form}-${m}`, { recursive: true }); seed = 7; globalThis.__len = (i, v) => Math.max(0.02, f(i, v))
  for (const [id, t] of Object.entries(T)) { const { sound, score } = r.say(t, { folds: 'breath', person: F[form] }); writeFileSync(`${K}pow/${form}-${m}/${id}.wav`, wav(sound, 48000)); writeFileSync(`${K}pow/${form}-${m}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 })))) }
  console.log(form, m)
}
