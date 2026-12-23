// The live man from text with TRACT_KNOBS.noiseExact off and on (his gains were tuned with it off).  node live-switch.mjs <ref.json> <out dir>
import { readFileSync, mkdirSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { plan } from '../../../src/planner.js'
import { renderScore } from '../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { TRACT_KNOBS } from '../../../src/tract-core.js'
import { writeWav } from '../../../tools/analysis.mjs'
const g = new URL('../../../', import.meta.url).pathname, [ref, out] = process.argv.slice(2), V = VOICES.man
loadLexicon(readFileSync(g + 'data/cmudict.txt', 'utf8')); const TAB = vowelsFor(JSON.parse(readFileSync(g + 'data/vowels.json', 'utf8')), V)
for (const x of [0, 1]) { TRACT_KNOBS.noiseExact = x; mkdirSync(`${out}/man.exact${x}`, { recursive: true }); for (const r of JSON.parse(readFileSync(ref, 'utf8'))) writeWav(`${out}/man.exact${x}/${r.id}.wav`, renderScore(plan(textToPhrases(r.text), V, TAB), V, 48000, 7), 48000) }
