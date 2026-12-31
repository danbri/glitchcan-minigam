// The repair by rule of the melody of statements (`even` in the data of a person: 1 = all of it, 0.5 = half): the mean of what many readers do, less the
// mean of ours, for twelve positions. No chance, no network. Why, and all numbers: research/melody-rule-20261231/README.md
// EVEN: semitones; movement: from the first to the last point of a syllable; wide: the melody that is left gets the old spread; down: the middle stays.
const EVEN = null

// s: Sentence; pitch: four values for each syllable, units of 3 semitones round the middle of the person -> the same, repaired
// mean: the mean of many drawings of reader-melody.js for this sentence, if the person uses it (`mean: true`).
export function evenMelody(s, pitch, { reading, amount = 1 }, mean) {
  const n = EVEN[reading][mean ? 'mp' : 'p']
  const { words, syllables } = s
  const last = syllables.length - 1
  if (words.at(-1).end === '?' || last < 1) return pitch
  if (mean) pitch = pitch.map((four, i) => Array.from(four, (v, j) => n.own * v + n.mean * mean[i][j] + n.shift / 3))
  // The parts between commas: [first syllable, last syllable]
  const cuts = syllables.flatMap((y, i) => (i < last && y.word !== syllables[i + 1].word && words[y.word].end === ',' ? [i] : []))
  const parts = [...cuts, last].map((to, k) => [k ? cuts[k - 1] + 1 : 0, to])
  const { wide, down } = n[amount]
  return pitch.map((four, i) => {
    const k = parts.findIndex(([, to]) => i <= to)
    const [from, to] = parts[k]
    const { accent } = syllables[i]
    const level = (n.start[i] ?? 0) + (k ? n.afterComma[i - from] ?? 0 : 0) + (k < parts.length - 1 && i === to ? n.beforeComma : 0) + (i === last ? n.end : 0) +
      (parts.length > 1 && to > from ? n.line * ((i - from) / (to - from) - 0.5) : 0) + (accent ? n.strong : 0)
    const move = (i === last ? n.endMove : 0) + (accent ? n.strongMove : n.otherMove)
    return Array.from(four, (v, j) => (n.middle + wide * (3 * v + amount * (level + move * (j / 3 - 0.5)) - n.middle - down)) / 3)
  })
}
