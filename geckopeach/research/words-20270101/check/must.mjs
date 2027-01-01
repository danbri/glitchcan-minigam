// Does the voice say the words of must-pass.txt right?   node must.mjs <page folder>   (the old form: node must.mjs <page folder> old)
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const F = resolve(process.argv[2]) + '/engine'
const { Dictionary, readText } = await import(F + '/geckospeach.js')
const { Words, readWords } = await import(F + '/words.js')
const list = readFileSync(F + '/data/words.txt', 'utf8')
const net = readFileSync(F + '/data/words-letters.bin')
const old = process.argv[3] === 'old'
const words = old ? new Dictionary(list) : new Words(list, readFileSync(F + '/data/words-more.txt', 'utf8'), net.buffer.slice(net.byteOffset, net.byteOffset + net.length))
const plain = (s) => s.replace(/[02]/g, '').replace(/\bIH\b/g, 'AH') // weak vowels: no fault
let right = 0, all = 0
for (const line of readFileSync(new URL('must-pass.txt', import.meta.url), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue
  const [text, word, sounds] = line.split('|').map((s) => s.trim())
  const found = (old ? readText : readWords)(text, words).flatMap((p) => p.words).filter((w) => w.text.toLowerCase() === word.toLowerCase())
  const said = found.length ? found.at(-1).phones.map((q) => q.p + (q.stress || '')).join(' ') : '(other words)'
  all++
  if (plain(said) === plain(sounds)) right++
  else console.log('WRONG', text, '|', word, said, '| right:', sounds)
}
console.log(right, 'of', all, 'right')
