// Sentences as 16 kHz sound.   node say.mjs <page folder> <texts.json: {id: text}> <out folder> <person,person>   -> <out>/<person>/<id>.wav
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { load, third, wav } from './open.mjs'
const [page, input, out, persons] = process.argv.slice(2)
const e = await load(page)
for (const person of persons.split(',')) {
  mkdirSync(`${out}/${person}`, { recursive: true })
  for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) writeFileSync(`${out}/${person}/${id}.wav`, wav(third(e.sayAll(text, { person }, [1])[0]), 16000))
}
