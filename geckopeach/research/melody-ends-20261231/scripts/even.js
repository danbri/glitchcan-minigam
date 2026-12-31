// The repair by rule of the melody of statements (`even` in the data of a person). Our networks say each statement with the same slide and let each one
// fall at the end. Here the mean of what many readers do, less the mean of ours, is added at twelve positions, and the network of many readers
// decides which statements go up at the end. No chance decides: the same text at the same place gives the same melody.
// Why, and all numbers: research/melody-rule-20261231/README.md (the twelve numbers), research/melody-ends-20261231/README.md (the ends).
// EVEN: semitones. small: half of the correction of today's melody, for statements of one to three words. full: for the middle of today's melody and of
// the mean of the readings. wide: the melody that is left gets the old spread; down: the middle stays. ends: [most syllables, a statement goes up
// at its end if more than this share of the readings does, its least movement in the last syllable].
const EVEN = null
const SHORT = 3 // words
const UP = 1.9 // semitones over the lowest point of the last two syllables: a statement that does not go up stays under it

// s: Sentence; pitch: four values for each syllable, units of 3 semitones round the middle of the person; mean: ReaderMelody.mean() of this sentence -> the melody, repaired
export function evenMelody(s, pitch, reading, mean) {
  const { words, syllables } = s
  const last = syllables.length - 1
  if (words.at(-1).end === '?' || last < 1) return pitch
  const own = pitch.slice(-2).map((four) => Array.from(four, (v) => 3 * v))
  const { small, full, ends } = EVEN[reading]
  const short = words.length <= SHORT
  const out = corrected(s, short ? pitch : pitch.map((four, i) => Array.from(four, (v, j) => full.own * v + full.mean * mean[i][j] + full.shift / 3)), short ? small : full)
  const [, limit, least] = ends.find(([most]) => syllables.length <= most)
  const move = (four) => four[3] - four[0]
  const tilt = (by) => (out[last] = out[last].map((v, j) => v + by * (j / 3)))
  if (!short && mean.goesUp > limit) {
    const more = Math.max(0, least - move(out[last]))
    out[last] = out[last].map((v, j) => v + more * (j / 3 - 0.5))
  } else {
    // The correction can make the last syllable level, not rising. A rise that today's melody has stays.
    tilt(-Math.max(0, move(out[last]) - Math.max(0, move(own[1]))))
    if (!short) {
      const most = Math.max(UP, own[1][3] - Math.min(...own[0], ...own[1]))
      const before = Math.min(...out[last - 1])
      const over = () => out[last][3] - Math.min(before, ...out[last]) - most
      if (over() > 0) {
        const down = Math.min(over(), Math.max(0, Math.min(...out[last]) - before))
        out[last] = out[last].map((v) => v - down)
      }
      for (let k = 0; k < 4 && over() > 0; k++) {
        const low = Math.min(...out[last])
        const at = out[last].indexOf(low)
        tilt(-over() / (low <= before && at < 3 ? 1 - at / 3 : 1))
      }
    }
  }
  return out.map((four) => four.map((v) => v / 3))
}

// -> semitones
function corrected({ words, syllables }, pitch, n) {
  const last = syllables.length - 1
  // The parts between commas: [first syllable, last syllable]
  const cuts = syllables.flatMap((y, i) => (i < last && y.word !== syllables[i + 1].word && words[y.word].end === ',' ? [i] : []))
  const parts = [...cuts, last].map((to, k) => [k ? cuts[k - 1] + 1 : 0, to])
  return pitch.map((four, i) => {
    const k = parts.findIndex(([, to]) => i <= to)
    const [from, to] = parts[k]
    const { accent } = syllables[i]
    const level = (n.start[i] ?? 0) + (k ? n.afterComma[i - from] ?? 0 : 0) + (k < parts.length - 1 && i === to ? n.beforeComma : 0) + (i === last ? n.end : 0) +
      (parts.length > 1 && to > from ? n.line * ((i - from) / (to - from) - 0.5) : 0) + (accent ? n.strong : 0)
    const move = (i === last ? n.endMove : 0) + (accent ? n.strongMove : n.otherMove)
    return Array.from(four, (v, j) => n.middle + n.wide * (3 * v + n.amount * (level + move * (j / 3 - 0.5)) - n.middle - n.down))
  })
}
