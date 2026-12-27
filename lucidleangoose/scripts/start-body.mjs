// The body that Ana starts with: solves a design of the panel and writes src/engine/ana/start-body.json, so that the page does not solve at the start.
//   node scripts/start-body.mjs soft.35_muscle.200_...     without a design: solves the stored one again (after a change of the shapes or of the solver)
// Record: docs/people-body/body-design.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { designText, readDesign, solve } from '../src/engine/characters/body-design.js'
const file = new URL('../src/engine/ana/start-body.json', import.meta.url), text = process.argv[2] ?? JSON.parse(readFileSync(file, 'utf8')).design
const design = readDesign(text), round = (v) => (typeof v === 'number' ? +v.toFixed(4) : Array.isArray(v) ? v.map(round) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])))
writeFileSync(file, JSON.stringify({ design: designText(design), numbers: round(solve(design).numbers) }, null, 1) + '\n'); console.log(designText(design))
