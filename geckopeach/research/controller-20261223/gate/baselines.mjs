// The two engine baselines of T20, from src/ of this checkout: live = the live man from text; planner = our rules at the recorded phone times and pitch (planB of tools/ceiling.mjs).
//   node baselines.mjs <ref.json> <ids.txt> <out dir>        48 kHz WAV, seed 7 (as diff/scripts/dump.mjs, conditions A and B)
import { readFileSync, mkdirSync } from 'node:fs'
import { planA, planB } from '../../../tools/ceiling.mjs'
import { Engine } from '../../../src/engine.js'
import { VOICES } from '../../../src/voices.js'
import { writeWav } from '../../../tools/analysis.mjs'
const [ref, ids, out] = process.argv.slice(2)
const want = new Set(readFileSync(ids, 'utf8').split(/\s+/))
for (const r of JSON.parse(readFileSync(ref, 'utf8'))) {
  if (!want.has(r.id)) continue
  for (const [c, f] of [['live', planA], ['planner', planB]]) {
    const sc = f(r)
    const e = new Engine(48000, VOICES.man, 7)
    e.play(sc)
    const y = new Float32Array(Math.ceil((sc.duration + 0.1) * 48000))
    for (let i = 0; i < y.length; i += 480) e.render(y, i, Math.min(480, y.length - i))
    mkdirSync(`${out}/${c}`, { recursive: true })
    writeWav(`${out}/${c}/${r.id}.wav`, y, 48000)
  }
}
