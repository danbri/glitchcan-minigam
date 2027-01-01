// The words and sounds that an engine folder reads from texts.   node front.mjs <engine folder> <in.json: a list of texts> <out.json>
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const [folder, from, to] = process.argv.slice(2)
const { Dictionary, readText } = await import(folder + '/geckospeach.js')
const list = new Dictionary(readFileSync(folder + '/data/words.txt', 'utf8'))
const read = existsSync(folder + '/words.js') ? (await import(folder + '/words.js')).readWords : readText
const t0 = performance.now()
const out = JSON.parse(readFileSync(from)).map((text) =>
  read(text, list).map(({ words, end }) => ({ end, words: words.map((w) => [w.text, w.phones.map((p) => p.p + (p.stress ?? '')).join(' '), +!!w.func]) })))
console.error(`${out.length} texts in ${(performance.now() - t0).toFixed(0)} ms`)
writeFileSync(to, JSON.stringify(out))
