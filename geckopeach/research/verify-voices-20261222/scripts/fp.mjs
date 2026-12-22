// node fp.mjs <treeroot> <settings.json> <voice> <sentences.json(list str)> <seeds>  -> {name:[seed][i]} fp+dur
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
const [root, st, voice, sf, seeds, out] = process.argv.slice(2)
const p = spawn('node', [root + '/geckopeach/research/loss-20261221/scripts/worker.mjs'], { stdio: ['pipe', 'pipe', 'inherit'] })
const it = createInterface({ input: p.stdout })[Symbol.asyncIterator]()
const ST = JSON.parse(readFileSync(st)), S = JSON.parse(readFileSync(sf)), o = {}
for (const n in ST) { o[n] = []; for (const seed of seeds.split(',')) { const r = []
  for (const text of S) { p.stdin.write(JSON.stringify({ cmd: 'plan', knobs: ST[n], text, voice, seed: +seed }) + '\n'); const a = JSON.parse((await it.next()).value); if (a.error) throw a.error; r.push([a.fp, a.dur]) }
  o[n].push(r) } }
writeFileSync(out, JSON.stringify(o)); p.stdin.end()
