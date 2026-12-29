// The parts of the pitch of each syllable, so that grid.py can join them with any gain and size.   node parts.mjs <timing file> <front.json> <ids.json> <out.json> <seed>
// out: {id: {t: phone times, y: usual pitch, c: line of the place, r: real deviation, m: pitch of a comma or a question or null, mid}}
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody, analyse, pitchFeatures, placeFeatures, signature } from '../../../src/prosody.js'
const [mod, front, ids, out, seed] = process.argv.slice(2), F = JSON.parse(readFileSync(front)), P = new Prosody(JSON.parse(readFileSync(mod))), R = {}, q = P.q
for (const id of JSON.parse(readFileSync(ids))) {
  const y = [], keep = P.f0.run.bind(P.f0), tn = P.tune.bind(P); let tune, A
  P.f0.run = (x) => { const v = keep(x); y.push(Array.from(v)); return v }
  P.tune = (a, ...z) => ((A = a), (tune = tn(a, ...z)))
  const r = P.one(F[id].w, { seed: +seed })
  P.f0.run = keep; P.tune = tn
  R[id] = { t: r.phones.map((p) => [p.t0, p.t1]), b: r.breaks, y, c: q.base && placeFeatures(A).map((x) => [0, 1, 2, 3].map((j) => q.base.b[j] + x.reduce((a, v, k) => a + v * q.base.w[k][j], 0))), r: r.donors.map((d) => [3, 4, 5, 6].map((c) => P.R(d, c))), m: tune.Y.map((v) => v && Array.from(v)), z: r.knots.map((k) => k[1]) }
}
writeFileSync(out, JSON.stringify(R))
