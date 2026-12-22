// Add up the chance3 results of several seeds. node merge-chances.mjs <out.json> <chances.json>...   Guide: docs/people-body/ana-chances.md
import { readFileSync, writeFileSync } from 'node:fs'
const [out, ...files] = process.argv.slice(2), all = files.map(f => JSON.parse(readFileSync(f)))
if (new Set(all.map(a => a.policy_fnv)).size !== 1) throw Error('The files come from different networks')
if (new Set(all.map(a => a.seed)).size !== all.length) throw Error('A seed occurs twice')
const n = all.reduce((s, a) => s + a.rounds, 0), sum = who => all[0][who].map((_, i) => [0, 1, 4].map(k => all.reduce((s, a) => s + a[who][i][k], 0)))
writeFileSync(out, JSON.stringify({ policy_fnv: all[0].policy_fnv, tries: n, strength: [.5, 1.5, 11], rim: [.55, .8, 11], rubbish: [0, 2, 3], fields: ['won', 'fell', 'held'], practised: sum('practised'), script: sum('script') }) + '\n')
for (const who of ['practised', 'script']) { const v = sum(who); console.log(who, [0, 1, 2].map(j => { const l = v.slice(121 * j, 121 * j + 121).map(x => x[0] / n); return `rubbish ${j}: mean ${(100 * l.reduce((a, b) => a + b) / 121).toFixed(1)} %, max ${(100 * Math.max(...l)).toFixed(0)} %` }).join('; '), 'tries', n) }
