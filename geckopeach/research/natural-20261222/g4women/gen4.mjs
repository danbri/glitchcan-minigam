// Times and pitch from the text alone for the sentences of a speaker's front.json.   node gen4.mjs <timing file> <front.json> <ids.json> <out.json> [set as JSON: values of choice] [{opts}]
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody } from '../../../src/prosody.js'
const [mod, front, ids, out, set, opt] = process.argv.slice(2), Q = JSON.parse(readFileSync(mod)), F = JSON.parse(readFileSync(front)), R = {}
Object.assign(Q.choice, JSON.parse(set || '{}'))
const P = new Prosody(Q), o = JSON.parse(opt || '{}')
for (const id of JSON.parse(readFileSync(ids))) { const r = P.one(F[id].w, o); R[id] = { p: r.phones.map((p) => p.p), t: r.phones.map((p) => [p.t0, p.t1]), dur: r.dur, breaks: r.breaks, y: r.knots, st: r.st.filter((_, i) => i % 1 === 0), pulses: r.pulses } }
writeFileSync(out, JSON.stringify(R))
