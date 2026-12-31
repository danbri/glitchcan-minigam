// What the engine knows of each statement before the repair: words, syllables, today's melody, the mean of the 32 readings, how much each reading goes up at the end.   node dump.mjs <page folder made ready for it> <texts.json { id: text }> <out.json lines> <person,person>
import { readFileSync, openSync, writeSync } from 'node:fs'
import { load } from '../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, persons] = process.argv.slice(2)
const e = await load(page), T = JSON.parse(readFileSync(input)), file = openSync(out, 'w'), r = (y) => y && Array.from(y, (v) => Array.from(v, (x) => +(3 * x).toFixed(3)))
for (const name of persons.split(',')) {
  const person = { ...e.PEOPLE[name], even: 1, mean: true }, at = performance.now()
  for (const [id, text] of Object.entries(T)) {
    let n = 0
    globalThis.dump = ({ words, of, accent, p, m, vote }) => writeSync(file, JSON.stringify({ person: name, id, n: n++, words, of, accent, p: r(p), m: r(m), vote: vote?.map((v) => +v.toFixed(2)) }) + '\n')
    try { const s = e.speaker.score(text, 1, 1, 'none', person); while (s.more()); } catch (error) { console.log(name, id, String(error).slice(0, 100)) }
  }
  console.log(name, Object.keys(T).length, 'texts', Math.round(performance.now() - at), 'ms')
}
