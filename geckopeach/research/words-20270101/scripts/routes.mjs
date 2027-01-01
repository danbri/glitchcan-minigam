// How each word of a list gets its sounds: in the list, by an ending, as British, by a beginning, as two words, by the letters.   node routes.mjs <engine folder> <words.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
const [folder, from, to] = process.argv.slice(2)
const file = (name) => readFileSync(folder + '/data/' + name)
const { Dictionary, readText } = await import(folder + '/geckospeach.js')
const { Words } = await import(folder + '/words.js')
const list = file('words.txt').toString()
const net = file('words-letters.bin')
const words = new Words(list, file('words-more.txt').toString(), net.buffer.slice(net.byteOffset, net.byteOffset + net.length))
const old = new Dictionary(list)
const oldSounds = (w) => (readText(w, old)[0]?.words || []).flatMap((x) => x.phones.map((p) => p.p + (p.stress ?? ''))).join(' ')
writeFileSync(to, JSON.stringify(JSON.parse(readFileSync(from)).map((w) => {
  const route = words.more.has(w) ? 'more' : words.repaired(w) ? 'repaired' : words.list.sounds(w) ? 'list' : words.ended(w) ? 'ending' : words.british(w) ? 'british' : words.begun(w) ? 'beginning' : words.joined(w) ? 'joined' : 'letters'
  return [w, route, words.sounds(w), words.read(w), oldSounds(w)]
})))
