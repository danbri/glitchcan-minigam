// The place of each sound, and what the network of the lengths sees.   node places.mjs <in.jsonl { id, reader, phrases, quiet }> <out.json> [out.f32: inputs of the network, one row for each sound] [length network: json bin of a voice, else the man]
// out: [{ id, reader, S: [{ p, w, s, r, st, ac, last, func, end, kind, usual }] }], one S for each sentence. usual: ln(length) of the network of today, without `slow`.
// r: 0 before the vowel, 1 vowel, 2 after it. last: last syllable before a pause. end: last syllable of the sentence. kind: noun, verb, ... as wordKind of geckospeach.js.
import { readFileSync, writeFileSync, openSync, writeSync, closeSync } from 'node:fs'
import { Sentence, withMatrices } from '../../../geckospeach.js?v=20261230rhythm'
import { readBothWays } from '../../../new-voice.js'
const [inp, out, bin, json, weights] = process.argv.slice(2), D = new URL('../../../data/', import.meta.url), file = bin && bin !== '-' ? openSync(bin, 'w') : null
const b = readFileSync(weights || new URL('new-voice.bin', D)), { timing } = withMatrices(readFileSync(json || new URL('new-voice.json', D), 'utf8'), b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
const O = readFileSync(inp, 'utf8').trim().split('\n').map((l) => {
  const q = JSON.parse(l), S = [], all = q.phrases.flatMap((p) => p.words.map((w, i) => ({ ...w, phones: w.phones.map(([p, stress]) => ({ p, stress })), end: i === p.words.length - 1 ? p.end : '' })))
  for (let word = 0; word < all.length; ) {
    let end = word
    while (end < all.length - 1 && (!all[end].end || all[end].end === ',')) end++
    const words = all.slice(word, end + 1), pauses = words.map((_, i) => +(i < words.length - 1 && q.quiet[word + i] >= 0.1)), s = new Sentence(words, pauses), X = s.phoneInputs()
    if (file) for (const x of X) writeSync(file, Buffer.from(Float32Array.from(x).buffer))
    const usual = readBothWays(timing.length, X).map(([v]) => +(Math.log(0.08) + 0.5 * v).toFixed(3)), n = s.syllables.length - 1, f = (g) => s.phones.map((x) => { const y = s.syllables[x.syllable]; return g(x, y) })
    S.push({ p: f((x) => x.p), w: f((x) => word + x.word), s: f((x) => x.syllable), r: f((x, y) => (y.vowel < 0 ? 0 : x.role)), st: f((x, y) => y.stress ?? 0), ac: f((x, y) => +y.accent), last: f((x, y) => +y.last), func: f((x) => +!!words[x.word].func), end: f((x) => +(x.syllable === n)), kind: f((x) => s.kinds[x.word].indexOf(1)), usual, words: words.map((w) => w.text), pauses, mark: words.at(-1).end, inputs: X[0].length })
    word = end + 1
  }
  return { id: q.id, reader: q.reader, S }
})
if (file) closeSync(file)
writeFileSync(out, JSON.stringify(O))
