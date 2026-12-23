// Features of the effort network and contexts of the consonants by the page's own code.   node efeats.mjs <front.json> <breaks.json> <in.json {id: {sdur, y, t}}> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { analyse, effortFeatures, dipContext } from '../../../src/prosody.js'
const [F, B, Q] = process.argv.slice(2, 5).map((p) => JSON.parse(readFileSync(p))), r = (v) => +v.toFixed(5)
writeFileSync(process.argv[5], JSON.stringify(Object.fromEntries(Object.entries(Q).map(([i, q]) => [i, { x: effortFeatures(analyse(F[i].w, B[i]), q.sdur, q.y).map((x) => x.map(r)), dip: dipContext(analyse(F[i].w, B[i]), q.t.map(([t0, t1]) => ({ t0, t1 }))) }]))))
