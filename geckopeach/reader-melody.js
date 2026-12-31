// More inputs for the melody of many readers (`tune` in the data of a person): what kind of words these are, how usual they are, which were said
// before, and the place of the sentence in its paragraph. The network, and why: research/reader-melody-20261231/README.md
import { kindsOfParts } from './geckospeach.js?v=20261231melody1'

const cap = (v, most) => Math.min(v, most) / most
const one = (test) => (test ? 1 : 0)
// "walks", "walked", "walking" count as one word that was said before.
const stem = (w) => w.toLowerCase().replace(/'s$|'$/, '').replace(/(ies|ied)$/, 'y').replace(/(?<=...)(ing|ed|es|s|e)$/, '')

// table: { words, log (how usual, log10 of the count in a million), rare (the same for all other words), code (numbers: what kind of word) }
export class WordTable {
  constructor({ words, log, rare, code }) {
    this.at = new Map(words.map((w, i) => [w, i]))
    this.none = [0, 0, ...code[0].map(() => 0)]
    this.rows = code.map((c, i) => [1, (log[i] - 2) / 1.5, ...c])
    this.rare = [0, (rare - 2) / 1.5, ...code[0].map(() => 0)]
  }
  of(word) {
    if (!word) return this.none
    const w = word.text.toLowerCase()
    return this.rows[this.at.get(w) ?? this.at.get(w.replace(/'s$/, ''))] ?? this.rare
  }
}

// s: Sentence; inputs: its pitchInputs(); place: { index: number of the sentence in its paragraph, count: sentences of the paragraph,
// said: Set of the words before }. It adds the words of this sentence to `said`.
export function moreInputs(s, inputs, table, { index = 0, count = 1, said = new Set() }) {
  const { words, syllables } = s
  const old = words.map((w) => {
    if (w.func) return 0
    const known = said.has(stem(w.text))
    said.add(stem(w.text))
    return one(known)
  })
  const ofWord = words.map((w) => table.of(w))
  const place = [one(index === 0), cap(index, 3), one(index === count - 1), cap(count - 1 - index, 3), one(count === 1), cap(count, 6), count > 1 ? index / (count - 1) : 0]
  return s.melodyInputs(inputs, kindsOfParts(words)).map(({ x }, i) => {
    const w = syllables[i].word
    return [...x, old[w], old[w + 1] ?? 0, ...ofWord[w], ...(ofWord[w - 1] ?? table.none), ...(ofWord[w + 1] ?? table.none), ...place]
  })
}
