// Pitch points of the engine for texts, also with other seeds of the 32 readings, or with more readings (tests B, D, G).   node points.mjs <page folder> <texts.json { id: text }> <out.json> <person,person> [seed,seed ...] [readings]
// -> { person or person#seed: { id: [{ y (semitones round the pitch of the person), t, end, words, up (share of the readings that go up) }] } }.  No seed: exactly the engine. The folder must be a copy: reader-melody.js gets a global seed once.
import { readFileSync, writeFileSync } from 'node:fs'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, persons, seeds = '', readings = ''] = process.argv.slice(2)
const f = page + '/engine/reader-melody.js', src = readFileSync(f, 'utf8')
if (seeds && !src.includes('globalThis.SEED')) {
  const now = src.replace('randomFrom(`mean ${place.index} `', "randomFrom((globalThis.SEED ?? '') + `mean ${place.index} `").replace('readings = 32) {', 'readings = globalThis.READINGS ?? 32) {').replace('return Object.assign(out, { goesUp: up.length / readings })', ';(globalThis.UPS ??= []).push(up.length / readings); return Object.assign(out, { goesUp: up.length / readings })')
  if (now.split('globalThis').length !== 4) throw new Error('not found')
  writeFileSync(f, now)
}
if (readings) globalThis.READINGS = +readings
const e = await load(page), T = JSON.parse(readFileSync(input)), R = {}
for (const person of persons.split(',')) for (const seed of ['', ...seeds.split(',').filter(Boolean)]) {
  globalThis.SEED = seed
  const r = (R[person + (seed && '#' + seed)] = {}), at = performance.now()
  for (const [id, text] of Object.entries(T)) {
    globalThis.UPS = []
    let score
    try { score = e.speaker.score(text, 1, 1, 'none', person); while (score.more()); } catch (error) { console.log(person, id, String(error).slice(0, 150)); continue }
    let k = 0
    r[id] = score.sentences.map((s) => {
      const y = []
      for (let i = 0; i < s.points.length; i += 4) y.push(s.points.slice(i, i + 4).map((p) => +(p[1] - s.shift).toFixed(3)))
      return { y, t: s.points.map((p) => +p[0].toFixed(3)), end: s.phrases.at(-1).end, words: s.phrases.flatMap((p) => p.words.map((w) => w.text)), up: globalThis.UPS.length === score.sentences.length ? globalThis.UPS[k++] : undefined }
    })
  }
  console.log(person, seed, Object.keys(r).length, 'texts', Math.round(performance.now() - at), 'ms')
}
writeFileSync(out, JSON.stringify(R))
