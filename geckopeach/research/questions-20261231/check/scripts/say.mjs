// Sounds, sentence times, pitch points and a hash of the samples.   node say.mjs <page folder> <texts.json> <out folder> <noises> <person,person>    FULL=1: also 48 kHz of the first noise; KEEP=0: hashes only
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { load, third, wav } from '../../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, list, persons] = process.argv.slice(2)
const e = await load(page), T = JSON.parse(readFileSync(input)), noises = list.split(',').map(Number)
const o = { rate: +(process.env.RATE || 1), pitch: +(process.env.PITCH || 1) }
for (const person of persons.split(',')) {
  const p = e.PEOPLE[person], late = (p.rhythm === 'away' ? 86 : 82) + (p.correct ? 683 : 0), R = {}
  for (const [id, text] of Object.entries(T)) {
    const score = e.speaker.score(text, o.rate, o.pitch, 'none', person)
    while (score.more());
    const all = e.sayAll(text, { person, folds: 'none', ...o }, noises)
    R[id] = { hash: all.map((x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)), sentences: score.sentences.map((s) => ({ at: s.at * 0.01, to: s.at * 0.01 + s.duration, last: s.phrases.at(-1).end, points: s.points.map(([t, v]) => [+(s.at * 0.01 + t).toFixed(3), +v.toFixed(2)]) })), phones: score.segments.map(({ p, t0, t1 }) => [p, +t0.toFixed(3), +t1.toFixed(3)]) }
    if (process.env.KEEP !== '0') all.forEach((x, k) => {
      const d = `${out}/${person}/${noises[k]}`; mkdirSync(d, { recursive: true }); writeFileSync(`${d}/${id}.wav`, wav(third(x).slice(late), 16000))
      if (process.env.FULL && !k) { mkdirSync(`${out}/${person}48/${noises[k]}`, { recursive: true }); writeFileSync(`${out}/${person}48/${noises[k]}/${id}.wav`, wav(x.slice(3 * late), 48000)) }
    })
  }
  mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${person}.json`, JSON.stringify(R)); console.log(person, Object.keys(R).length)
}
