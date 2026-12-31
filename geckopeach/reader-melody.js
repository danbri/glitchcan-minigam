// More inputs for the melody of many readers (`tune` in the data of a person): what kind of words these are, how usual they are, which were said
// before, and the place of the sentence in its paragraph. The network, and why: research/reader-melody-20261231/README.md
import { clip, kindsOfParts, layer, sum } from './geckospeach.js?v=20261231melody1'

const cap = (v, most) => Math.min(v, most) / most
const one = (test) => (test ? 1 : 0)
// "walks", "walked", "walking" count as one word that was said before.
const stem = (w) => w.toLowerCase().replace(/'s$|'$/, '').replace(/(ies|ied)$/, 'y').replace(/(?<=...)(ing|ed|es|s|e)$/, '')

// table: { words, log (how usual, log10 of the count in a million), rare (the same for all other words), code (numbers: what kind of word) }
export class WordTable {
  constructor({ words, log, rare, code }) {
    if (typeof words === 'string') words = words.split(' ')
    if (!Array.isArray(code)) code = words.map((_, i) => Array.from({ length: code.rows }, (_, k) => code.values[k * code.cols + i])) // from the file of the voice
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

// The melody of one reading of a sentence. A network that learned the mean of many readers says each sentence with the same slide. This one learned
// how readers differ: `enc` reads the text in both directions, `dec` goes from syllable to syllable, knows the pitch of the syllables before, and
// gives for each one a mixture of possible heights; one of them is drawn. The same text always gives the same reading.
const HALF = [[0.5, 0.5, 0.5, 0.5], [-0.6708, -0.2236, 0.2236, 0.6708], [0.5, -0.5, -0.5, 0.5], [-0.2236, 0.6708, -0.6708, 0.2236]] // level, slope, bend, rest -> four points
const part = (v) => 1 / (1 + Math.exp(-v))
const tanh = (matrix, x) => layer(matrix, x).map(Math.tanh)
export class ReaderMelody {
  // numbers: { enc (as the other networks that read both ways), dec: { input, gates, state, h1, p0, h2, p1, h3, p2 }, words, chance, chanceInside, readings }
  constructor(numbers, readBothWays) {
    Object.assign(this, numbers, { readBothWays, table: new WordTable(numbers.words) })
  }
  // -> for each syllable four values, units of 3 semitones round the middle of the person. paragraph: { index, count, said, before: [height, end] or undefined }.
  // random: numbers from 0 to 1. female: 1 or 0.
  melody(s, inputs, paragraph, random, female) {
    const before = paragraph.before
    const own = [female, before ? 1 : 0, ...(before ?? [0, 0]).map((v) => clip(v, -3, 3))]
    const rows = moreInputs(s, inputs, this.table, paragraph).map((x) => [...x, ...own])
    const seen = this.readBothWays(this.enc, rows)
    const all = Array.from({ length: this.readings }, () => this.draw(seen, random)).sort((a, b) => a.likely - b.likely)
    const { out } = all[Math.floor(all.length / 2)] // not the most usual one, not the strangest one
    paragraph.index++
    this.heard(out, paragraph)
    return out
  }
  // The next sentence of the paragraph hears the height and the end of this one.
  heard(out, paragraph) {
    const height = out.map((y) => sum(y) / 4)
    paragraph.before = [sum(height) / height.length, sum(height.slice(-2)) / Math.min(2, height.length)]
  }
  draw(seen, random) {
    const { dec, chance, chanceInside } = this
    const normal = (most) => clip(Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()), -most, most)
    const size = dec.state.rows
    let memory = new Float64Array(size)
    let [y, last, likely] = [[0, 0, 0, 0], 0, 0]
    // One value of a mixture of n normal distributions: numbers = their weights (ln), middles and widths (ln).
    const pick = (numbers, n, much) => {
      const weights = Array.from(numbers.slice(0, n), (v) => v / much ** 2)
      const top = Math.max(...weights)
      let left = random() * weights.reduce((a, v) => a + Math.exp(v - top), 0)
      let k = 0
      while (k < n - 1 && (left -= Math.exp(weights[k] - top)) > 0) k++
      return numbers[n + k] + much * Math.exp(Math.max(-2.5, numbers[2 * n + k])) * normal(2.5)
    }
    const out = seen.map((e, i) => {
      const input = layer(dec.input, [...e, ...y, last, i ? 0 : 1])
      const gate = layer(dec.gates, memory).map((v, k) => part(v + input[k]))
      const taken = layer(dec.state, memory.map((v, k) => v * gate[size + k]))
      memory = memory.map((v, k) => (1 - gate[k]) * v + gate[k] * Math.tanh(input[2 * size + k] + taken[k]))
      const h = tanh(dec.h1, [...memory, ...e])
      const levels = layer(dec.p0, h)
      const level = clip(pick(levels, 4, chance), -7, 7)
      likely += chances(levels, 4, level)
      const slope = pick(layer(dec.p1, tanh(dec.h2, [...h, level])), 3, chanceInside)
      const q = layer(dec.p2, tanh(dec.h3, [...h, level, slope]))
      const c = [level, slope, ...[0, 1].map((k) => q[k] + chanceInside * Math.exp(Math.max(-3, q[2 + k])) * normal(2))]
      last = sum(y) / 4
      return (y = [0, 1, 2, 3].map((k) => c.reduce((a, v, j) => a + v * HALF[j][k], 0)))
    })
    return { out, likely }
  }
}
// ln of how probable v is in a mixture
function chances(numbers, n, v) {
  const parts = Array.from({ length: n }, (_, k) => {
    const width = Math.max(-2.5, numbers[2 * n + k])
    return [numbers[k], numbers[k] - width - 0.5 * ((v - numbers[n + k]) / Math.exp(width)) ** 2]
  })
  const all = (k) => Math.log(parts.reduce((a, p) => a + Math.exp(p[k]), 0))
  return all(1) - all(0)
}
