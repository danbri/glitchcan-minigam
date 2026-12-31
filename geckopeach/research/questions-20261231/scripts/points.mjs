// The pitch points of the engine for many texts, no sound.   node points.mjs <page folder> <texts.json { id: text }> <out.json> <person,person>      RATE, PITCH
// -> { person: { id: [ for each sentence: { y: [[four points, semitones round the middle of the person] for each syllable], strong, times } ] } }
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from '../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, persons] = process.argv.slice(2)
const e = await load(page)
const T = JSON.parse(readFileSync(input))
const R = {}
for (const person of persons.split(',')) {
  const at = performance.now()
  R[person] = {}
  for (const [id, text] of Object.entries(T)) {
    let score
    try { score = e.speaker.score(text, +(process.env.RATE || 1), +(process.env.PITCH || 1), 'none', person); while (score.more()); } catch (error) { console.log(person, id, String(error).slice(0, 200)); continue }
    R[person][id] = score.sentences.map((s) => {
      const y = []
      for (let i = 0; i < s.points.length; i += 4) y.push(s.points.slice(i, i + 4).map((p) => +(p[1] - s.shift).toFixed(2)))
      return { y, end: s.phrases.at(-1).end, t: s.points.map((p) => +p[0].toFixed(3)), words: s.phrases.flatMap((p) => p.words.map((w) => w.text)) }
    })
  }
  console.log(person, Object.keys(R[person]).length, 'texts', Math.round(performance.now() - at), 'ms')
}
writeFileSync(out, JSON.stringify(R))
