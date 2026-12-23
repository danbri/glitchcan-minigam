// The live man from text for a ref.json (planA, seed 7, as gate/baselines.mjs).  node livetext.mjs <ref.json> <out dir>
import { readFileSync, mkdirSync } from 'node:fs'
import { planA } from '../../../tools/ceiling.mjs'
import { Engine } from '../../../src/engine.js'
import { VOICES } from '../../../src/voices.js'
import { writeWav } from '../../../tools/analysis.mjs'
const [ref, out] = process.argv.slice(2); mkdirSync(out, { recursive: true })
for (const r of JSON.parse(readFileSync(ref, 'utf8'))) { const s = planA(r), e = new Engine(48000, VOICES.man, 7); e.play(s); const y = new Float32Array(Math.ceil((s.duration + 0.1) * 48000)); for (let i = 0; i < y.length; i += 480) e.render(y, i, Math.min(480, y.length - i)); writeWav(`${out}/${r.id}.wav`, y, 48000); console.log(r.id, s.duration.toFixed(3)) }
