// How far apart are the levels of the vowels in a sentence, present and new melody? They follow from the pitch (levelsOf in new-voice.js).   node levels.mjs <page> <texts.json>
import { readFileSync } from 'node:fs'
import { load } from '../../scripts/open.mjs'
const [page, input] = process.argv.slice(2)
const e = await load(page)
const T = Object.values(JSON.parse(readFileSync(input)))
const L = {}
for (const person of ['manboth', 'mantune', 'womanclear', 'womantune']) {
  L[person] = T.map((t) => { const s = e.speaker.score(t, 1, 1, 'none', person); while (s.more()); return s.sentences.flatMap((q) => q.levels.map((l) => 10 * l[1])) })
  const sd = L[person].map((v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0) / v.length))
  const low = L[person].map((v) => Math.min(...v))
  console.log(person, 'levels of the vowels, SD in a sentence', (sd.reduce((a, b) => a + b) / sd.length).toFixed(2), 'dB; softest', (low.reduce((a, b) => a + b) / low.length).toFixed(1), 'dB')
}
for (const [a, b] of [['manboth', 'mantune'], ['womanclear', 'womantune']]) { let [d, n] = [0, 0]; L[a].forEach((v, i) => v.forEach((x, k) => { d += (x - L[b][i][k]) ** 2; n++ })); console.log(a, b, 'difference of the levels, root mean square', Math.sqrt(d / n).toFixed(2), 'dB') }
