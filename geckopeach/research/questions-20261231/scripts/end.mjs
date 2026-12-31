// The last syllables of one-sentence texts: sounds with times, and the pitch points.   node end.mjs <page folder> <texts.json> <out.json> <person,person>
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from '../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, persons] = process.argv.slice(2)
const e = await load(page), T = JSON.parse(readFileSync(input)), R = {}
for (const person of persons.split(',')) {
  R[person] = {}
  for (const [id, text] of Object.entries(T)) {
    const score = e.speaker.score(text, 1, 1, 'none', person)
    while (score.more());
    const s = score.sentences.at(-1)
    R[person][id] = { at: s.at * 0.01, segments: score.segments.slice(-9).map(({ p, t0, t1 }) => [p, +t0.toFixed(3), +t1.toFixed(3)]), points: s.points.slice(-12).map(([t, v]) => [+(s.at * 0.01 + t).toFixed(3), +v.toFixed(1)]), middle: +(s.points.map((p) => p[1]).sort((a, b) => a - b)[s.points.length >> 1]).toFixed(1) }
  }
}
writeFileSync(out, JSON.stringify(R))
