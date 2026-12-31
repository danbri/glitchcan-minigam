// From ../../questions2-20261231/scripts/say.mjs (branch wip/geckospeach-ask2).
// As ../../reader-melody-20261231/scripts/say.mjs, but the 48 kHz sounds only with FULL=1 (they are large).   node say.mjs <page folder> <texts.json> <out> <noises> <person,person>      -> <out>/<person>/<noise>/<id>.wav (16 kHz), <out>/<person>48/<first noise>/<id>.wav
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, third, wav } from '../../reader-melody-20261231/scripts/open.mjs'
const [page, input, out, list, persons] = process.argv.slice(2)
const e = await load(page), noises = list.split(',').map(Number), T = JSON.parse(readFileSync(input))
for (const name of persons.split(',')) {
  const person = e.PEOPLE[name], late = (person.rhythm === 'away' ? 86 : 82) + (person.correct ? 683 : 0)
  if (!person) throw new Error('no person ' + name)
  for (const [id, text] of Object.entries(T)) {
    if (existsSync(`${out}/${name}/${noises.at(-1)}/${id}.wav`)) continue
    e.sayAll(text, { person, rate: +(process.env.RATE || 1), pitch: +(process.env.PITCH || 1), folds: 'none' }, noises).forEach((x, k) => {
      for (const [d, y, fs] of [[name, third(x).slice(late), 16000], ...(process.env.FULL && !k ? [[name + '48', x.slice(3 * late), 48000]] : [])]) { mkdirSync(`${out}/${d}/${noises[k]}`, { recursive: true }); writeFileSync(`${out}/${d}/${noises[k]}/${id}.wav`, wav(y, fs)) }
    })
  }
  console.log(name, Object.keys(T).length)
}
