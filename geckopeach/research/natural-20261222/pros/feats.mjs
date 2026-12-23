// Features for the training, by the code that runs in the browser (src/prosody.js).   node feats.mjs <front.json> <breaks.json> <out.json>
// breaks.json: {id: [0 | 1 for each word]} (pauses of the recordings).  The pitch features hold no lengths here: the trainer puts them in (columns PL .. PL + 2).
import { readFileSync, writeFileSync } from 'node:fs'
import { signature, analyse, phoneFeatures, pitchFeatures, pauseFeatures } from '../../../src/prosody.js'
const F = JSON.parse(readFileSync(process.argv[2])), B = JSON.parse(readFileSync(process.argv[3])), o = {}
for (const [id, b] of Object.entries(B)) { const A = analyse(F[id].w, b); o[id] = { syl: A.syl, ph: A.ph, dur: phoneFeatures(A), f0: pitchFeatures(A, A.syl.map(() => 0.18)), pause: pauseFeatures(F[id].w), sig: signature(A) } }
writeFileSync('sig.json', JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.sig]))))
writeFileSync(process.argv[4], JSON.stringify(o))
