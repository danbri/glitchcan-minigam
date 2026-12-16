import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [base, candidate] = process.argv.slice(2)
if (!base || !candidate) throw new Error('Usage: node person-body-turns.mjs BASE CANDIDATE')
const samples = [[42, 9], [47, 12], [53, 16], [58, 21], [62, 27], [67, 34], [71, 42], [76, 50], [83, 59], [88, 67], [94, 74], [98, 80]]
const cases = [[72, -0.6], [72, 0.6], [90, 0]]
const metrics = ['falls', 'assist', 'slipP50', 'touchdowns', 'toeP95', 'heelP50', 'peakRate', 'reversals', 'peakLoad', 'lightMs', 'slidingMs', 'sink']
console.log(['tree', 'seed', 'age', 'paceMultiplier', 'Hz', 'turnRadS', ...metrics].join(','))
for (const [tree, root] of [['base', base], ['candidate', candidate]]) {
  const moduleURL = path => pathToFileURL(resolve(root, path)).href
  const { measureContact } = await import(moduleURL('scripts/person-body-measure.mjs'))
  const { bodyParams } = await import(moduleURL('src/engine/characters/gait.js'))
  for (const [seed, age] of samples) {
    const body = bodyParams(seed, { age })
    for (const [hz, turn] of cases) {
      const result = measureContact(body, { speed: body.pace * 1.4, seconds: 4, warm: 1, dt: 1 / hz, turn, roll: true, loads: true })
      const values = { ...result, ...result.loads }
      console.log([tree, seed, age, 1.4, hz, turn, ...metrics.map(metric => values[metric])].join(','))
    }
  }
}
