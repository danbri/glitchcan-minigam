// The words and sounds that an engine folder reads from texts.   node front.mjs <engine folder> <in.json: a list of texts> <out.json> [old]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const [folder, from, to, old] = process.argv.slice(2)
const { Dictionary, readText } = await import(folder + '/geckospeach.js')
const file = (name) => readFileSync(folder + '/data/' + name)
const list = file('words.txt').toString()
let read = (text) => readText(text, dictionary)
let dictionary = new Dictionary(list)
if (!old && existsSync(folder + '/words.js')) {
  const { Words, readWords } = await import(folder + '/words.js')
  const net = file('words-letters.bin')
  dictionary = new Words(list, file('words-more.txt').toString(), net.buffer.slice(net.byteOffset, net.byteOffset + net.length))
  read = (text) => readWords(text, dictionary)
}
const t0 = performance.now()
const out = JSON.parse(readFileSync(from)).map((text) =>
  read(text).map(({ words, end }) => ({ end, words: words.map((w) => [w.text, w.phones.map((p) => p.p + (p.stress ?? '')).join(' '), +!!w.func]) })))
console.error(`${out.length} texts in ${(performance.now() - t0).toFixed(0)} ms`)
writeFileSync(to, JSON.stringify(out))
