// The melody that the page gives when it makes its OWN times and pauses (text only; each sentence alone).   node page-times.mjs <page folder> <table.json> <sexes.json {reader: F or M}> <out.json>
// -> for each sentence of the table: rows of four pitch values (semitones round the person), or null if it can not be said
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [page, table, sexes, out] = process.argv.slice(2)
const e = await load(page), S = JSON.parse(readFileSync(table)).sentences, G = JSON.parse(readFileSync(sexes))
const R = S.map((q) => {
  const text = q.words.map((w, i) => w + q.ends[i]).join(' ')
  try {
    const score = e.speaker.score(text, 1, 1, 'none', G[q.reader] === 'F' ? 'womanclear' : 'manboth')
    while (score.more());
    const y = []
    for (const s of score.sentences) for (let i = 0; i < s.points.length; i += 4) y.push(s.points.slice(i, i + 4).map((p) => +(p[1] - s.shift).toFixed(2)))
    return y
  } catch { return null }
})
writeFileSync(out, JSON.stringify(R))
console.log(out, R.length, 'sentences, as many syllables as in the table', R.filter((y, j) => y && y.length === S[j].of.length).length)
