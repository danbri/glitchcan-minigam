// Our engine with our lengths and levels, network T and stops by rule; only the melody changes.   node arms.mjs <page folder> <melodies of people.py> <out> <noises> <letters>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, PERSONS, byRule, setParts, third, wav } from '../../scripts/lib.mjs'
const [page, input, out, list, letters] = process.argv.slice(2)
const e = await load(page)
const { person, late } = PERSONS.woman
const noises = list.split(',').map(Number)
const J = JSON.parse(readFileSync(input))
const set = setParts(e, person, Object.values(J)[0].text)
for (const k of letters.split(',')) {
  for (const [id, { o, text, hz }] of Object.entries(J)) {
    if (existsSync(`${out}/${k}/${noises.at(-1)}/${id}.wav`)) continue
    const { phones, duration, voiced, levels } = o
    set({ phones, duration, voiced, levels, closings: byRule(hz[k], duration).closings, picture: null })
    const all = e.sayAll(text, { person }, noises)
    set(null)
    all.forEach((x, n) => { mkdirSync(`${out}/${k}/${noises[n]}`, { recursive: true }); writeFileSync(`${out}/${k}/${noises[n]}/${id}.wav`, wav(third(x).slice(late), 16000)) })
  }
  console.log(k)
}
