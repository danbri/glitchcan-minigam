// T1: speech and song of all voices, this checkout against another one.  node samebytes.mjs <other geckopeach dir> [<this geckopeach dir>]
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const T = ['Six sharp fish scales shone in the shallow stream.', 'Judge Hughes chose the vision of the azure garage.', 'Why would the yellow wool mill loan me a lorry?', 'Bang! The big dog bit Peggy; Peggy bit back.', 'Nothing.', 'He thought the zebra was asleep, although the lion was not.']
const load = async (d) => { const m = (f) => import(pathToFileURL(`${d}/${f}`)); const [g, p, e, v] = await Promise.all(['src/g2p.js', 'src/planner.js', 'src/engine.js', 'src/voices.js'].map(m)); g.loadLexicon(readFileSync(d + '/data/cmudict.txt', 'utf8')); return { g, p, e, v, J: JSON.parse(readFileSync(d + '/data/vowels.json', 'utf8')) } }
const A = await load(process.argv[2]), B = await load(process.argv[3] ?? new URL('../../..', import.meta.url).pathname.replace(/\/$/, '')); let bad = 0, n = 0
const h = (y) => createHash('sha256').update(Buffer.from(y.buffer)).digest('hex').slice(0, 12)
for (const name of Object.keys(A.v.VOICES)) for (const t of T) for (const rate of [0.8, 1.3]) {
  const r = [A, B].map((M) => { const V = { ...M.v.VOICES[name] }; const s = M.p.plan(M.g.textToPhrases(t), V, M.v.vowelsFor(M.J, V), { rate }); return h(M.e.renderScore(s, V)) }); n++; if (r[0] !== r[1]) { bad++; console.log('DIFFERENT', name, rate, t, r) } }
console.log(n, 'speech renders,', bad, 'different; exports of the planner:', Object.keys(A.p).join(' '))
