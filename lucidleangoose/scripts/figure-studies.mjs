// Bake the field documents and studio cameras. Run from lucidleangoose.
import { writeFileSync } from 'node:fs'
import { compileField } from '../src/engine/field-program.js'
import { greeting } from './fields/greeting.mjs'

const dir = 'docs/studies/05-figures/'
const shots = []
function model(name, doc) {
  const path = dir + name + '.json'
  const text = JSON.stringify(doc, (_, v) => typeof v === 'number' ? +v.toFixed(6) : v)
  const program = compileField(JSON.parse(text))
  console.log(name, program.count, 'shapes in', program.visibleGroups.length, 'regions')
  writeFileSync(path, text + '\n')
  return path
}
for (const view of ['surface', 'fat', 'muscle', 'skeleton']) {
  const doc = model(view, greeting(view))
  const shot = { name: view, doc, target: [-0.1, 0.91, 0], dist: 4.12, az: 0, el: 1, fov: 28, height: 1.82, ground: false }
  shots.push(shot)
  if (view === 'surface') {
    shots.push({ ...shot, name: 'turn', az: -33, el: -3, target: [-0.02, 0.94, 0] })
    shots.push({ ...shot, name: 'palm', az: 18, el: 6, target: [-0.815, 1.642, 0.145], dist: 0.86 })
  }
}
writeFileSync(dir + 'shots.json', JSON.stringify({ study: '05-figures', sizePx: [760, 890], shots }, null, 2) + '\n')
