// Times and pitch from the text with src/prosody.js, for say.py.   node gen.mjs <prosody-man.json> <front.json> <ids.txt> <out.json> [options as JSON: {seed, spread, choice: {...}, irr: {...}, only}]
// only: 'pitch' = the lengths of the recording and our pitch; 'times' = our lengths and the pitch of the recording (needs irrin-like data in opts.rec)
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody } from '../../../src/prosody.js'
const [mod, front, ids, out, o] = process.argv.slice(2), Q = JSON.parse(readFileSync(mod)), F = JSON.parse(readFileSync(front)), opt = JSON.parse(o || '{}'), R = {}
Object.assign(Q.choice, opt.choice || {}); Object.assign(Q.irr, opt.irr || {})
delete opt.irr
const P = new Prosody(Q), r4 = (v) => +v.toFixed(5)
for (const id of readFileSync(ids, 'utf8').split(/\s+/).filter(Boolean)) {
  const w = F[id].w, r = P.one(w, opt)
  R[id] = { text: F[id].text, phrased: w.map((q, i) => q.t + (i === w.length - 1 ? q.end || '.' : r.breaks[i] ? ',' : '')).join(' '), phones: r.phones.map((p) => ({ p: p.p, t0: r4(p.t0), t1: r4(p.t1) })), gci: r.pulses.map((v) => +v.toFixed(6)), dur: r4(r.dur), breaks: r.breaks, knots: r.knots.map((k) => k.map(r4)), donors: r.donors }
}
writeFileSync(out, JSON.stringify(R))
