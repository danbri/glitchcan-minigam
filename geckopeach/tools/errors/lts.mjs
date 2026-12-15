// Letter-to-sound for words not in CMUdict (tools/errors/classes.py): stdin words -> JSON {word: "PH1 PH2"}.
// stdin: words one per line -> JSON {word: "PH1 PH2 ..."} via engine letterToSound
import { readFileSync } from 'node:fs'
const g = await import(process.argv[2] + '/geckopeach/src/g2p.js')
const out = {}
for (const w of readFileSync(0, 'utf8').split('\n').filter(Boolean))
  out[w] = g.letterToSound(w).map((x) => x.p + (x.stress == null ? '' : x.stress)).join(' ')
console.log(JSON.stringify(out))
