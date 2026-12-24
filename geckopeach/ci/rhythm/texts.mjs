// Texts for the labels, with the words and phones of our own front end.   node texts.mjs <cache folder> <out.jsonl> <part 0..> <parts> <share of the Wikipedia sentences, 0 to 1> [most]
// Source: Common Voice, server/data/en (CC0 1.0), one fixed commit: the sentences that people gave, and wiki.en.txt (single sentences taken from Wikipedia by the project).
// 3 to 28 words, no digit, each word in CMUdict, no sentence of exclude.txt.gz or ../texts.json. The order and the part come from a hash of the words, so each runner finds the same texts.
// id = h (held out, one in 20) or c, then 12 characters of the hash.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { loadLexicon, textToPhrases, wordVariants } from '../../src/g2p.js'
import { spoken } from '../../src/spoken.js'
const [cache, out, part, parts, share, most = Infinity] = process.argv.slice(2), COMMIT = '913cb7a6eedc177d07eeef9b3ea3191072d5baaf'
const FILES = ['sentence-collector', 'DNGros', 'RLarissa', 'activate', 'ajaydee', 'bavencope', 'elleo', 'est31', 'james_fortune', 'jf99', 'kieran_drew', 'mlennox', 'pro.gadget', 'reinhart1010', 'thehowl', 'tlcoles', ...(+share > 0 ? ['wiki.en'] : [])]
const here = (p) => new URL(p, import.meta.url), key = (s) => s.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
mkdirSync(cache, { recursive: true })
async function get(name) {
  const f = `${cache}/${name}.txt`
  for (let k = 0; !existsSync(f); k++) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/common-voice/common-voice/${COMMIT}/server/data/en/${name}.txt`)
      if (!r.ok) throw new Error(name + ' ' + r.status)
      writeFileSync(f + '.part', Buffer.from(await r.arrayBuffer())); renameSync(f + '.part', f)
    } catch (e) { if (k > 4) throw e; await new Promise((z) => setTimeout(z, 5000 * (k + 1))) }
  }
  return readFileSync(f, 'utf8')
}
const no = new Set(gunzipSync(readFileSync(here('exclude.txt.gz'))).toString().split('\n')), own = JSON.parse(readFileSync(here('../texts.json')))
for (const t of [...Object.values(own.clips), ...Object.values(own.words)]) no.add(key(t))
const L = [], seen = new Set()
for (const name of FILES) for (const line of (await get(name)).split('\n')) {
  const t = line.replace(/’/g, "'").replace(/[“”"‘]/g, '').replace(/\s+/g, ' ').trim(), k = key(t), n = k.split(' ').length
  if (n < 3 || n > 28 || !/^[A-Za-z][A-Za-z',;: -]*[.?!]$/.test(t) || /(^|\s)'|'(\s|[.,?!]|$)/.test(t) || no.has(k) || seen.has(k)) continue
  seen.add(k)
  const h = createHash('sha1').update(k).digest('hex'), v = parseInt(h.slice(0, 8), 16)
  if ((name === 'wiki.en' && parseInt(h.slice(8, 16), 16) / 2 ** 32 >= +share) || v % +parts !== +part) continue
  L.push([(parseInt(h.slice(16, 24), 16) % 20 ? 'c' : 'h') + h.slice(28, 40), h, t])
}
L.sort((a, b) => (a[1] < b[1] ? -1 : 1))
loadLexicon(readFileSync(here('../../data/cmudict.txt')).toString())
const f = openSync(out, 'w'); let n = 0
for (const [id, , text] of L) {
  if (n >= +most) break
  let p; try { p = textToPhrases(spoken(text, (w) => wordVariants(w).length > 0)) } catch { continue }
  if (!p.length || p.some((q) => q.words.some((w) => w.source === 'rules'))) continue
  writeSync(f, JSON.stringify({ id, text, phrases: p.map((q) => ({ end: q.end, words: q.words.map((w) => ({ text: w.text, func: +!!w.func, phones: w.phones.map((x) => [x.p, x.stress ?? null]) })) })) }) + '\n'); n++
}
closeSync(f); console.log(`texts: ${seen.size} sentences fit by form, ${L.length} in part ${part} of ${parts}, ${n} with all words in the dictionary`)
