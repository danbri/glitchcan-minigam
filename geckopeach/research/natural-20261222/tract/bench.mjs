// CPU cost, versions in turn, median of 15 runs of one sentence: node bench.mjs <export dir> <control dir> <id>
import { readFileSync } from 'node:fs'
import { load, render } from './render.mjs'
import { ControlVoice } from '../../../src/control-voice.js'
import { withVoice } from './values.mjs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { plan } from '../../../src/planner.js'
import { renderScore } from '../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
const [d, cd, id] = process.argv.slice(2), g = new URL('../../..', import.meta.url).pathname
loadLexicon(readFileSync(g + 'data/cmudict.txt', 'utf8')); const s = plan(textToPhrases('She had your dark suit in greasy wash water all year.'), VOICES.man, vowelsFor(JSON.parse(readFileSync(g + 'data/vowels.json', 'utf8')), VOICES.man))
const m = load(d, id), c = JSON.parse(readFileSync(`${cd}/${id}.json`)), cpu = (f) => { const t = process.cpuUsage(), n = f(), u = process.cpuUsage(t); return n / ((u.user + u.system) / 1e6) }
const rep = { values: true, noise: 'exact', place: 'frac', lag: 0, shape: 'art', block: 32 }
const V = { 'tract alone, as before': () => (render(m, {}), m.T / 200), 'tract alone, repaired': () => (render(m, rep), m.T / 200), 'whole voice: control-voice.js': () => withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(3 * 48000); v.render(y); return 3 }), 'whole voice: live man of today': () => renderScore(s, VOICES.man).length / 48000 }
const R = {}; for (let r = 0; r < 15; r++) for (const k in V) (R[k] ??= []).push(cpu(V[k]))
for (const k in R) { const q = R[k].sort((a, b) => a - b); console.log(k.padEnd(34), q[7].toFixed(1), 'x real time (best', q[14].toFixed(1) + ')') }
