// Condition B of the copy-synthesis study (planner on the recorded CMU ARCTIC bdl phone times and f0; tools/ceiling.mjs
// planB) rendered with engine knobs, so that freearea-cf.mjs framedist can measure /l/ and /r/ frames against the
// recording. Man voice. Record: docs/geckopeach-lateral-20261220.md.
//   node geckopeach/research/lateral-20261220/lat-render.mjs <dir from tools/ceiling-ref.py> <tag> '<knobs json>'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyKnobs } from '../../tools/knobs.mjs'
import { planB } from '../../tools/ceiling.mjs'
import { norm07 } from '../../tools/copysynth.mjs'
import { writeWav } from '../../tools/analysis.mjs'
import { renderScore } from '../../src/engine.js'
import { VOICES } from '../../src/voices.js'

const [dir, tag, kj] = process.argv.slice(2)
applyKnobs(JSON.parse(kj || '{}'))
const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
mkdirSync(join(dir, tag), { recursive: true })
for (const ref of refs) writeWav(join(dir, tag, ref.id + '.wav'), norm07(renderScore(planB(ref), VOICES.man, 48000)), 48000)
console.log(`${refs.length} files in ${join(dir, tag)}`)
