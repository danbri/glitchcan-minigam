// Measure the finished skin of Ana and keep the numbers with a mark of the body file: node scripts/sdf-body/measures.mjs [head.json]. Writes src/engine/characters/ana-measures.json. Run it again when skin-shapes.js changes (tests/adult-check.test.js compares the mark).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { markOf } from '../../src/engine/ana/suit-body.js'
const here = fileURLToPath(new URL('.', import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'measures-')), head = process.argv[2] ?? here + '../../public/characters/ana-head.json', run = (c, ...a) => execFileSync(c, a, { cwd: here, encoding: 'utf8' })
run('node', here + 'shapes.mjs', dir + '/rest.json', 'rest'); run('python3', here + 'measure.py', dir + '/rest.json', head, dir + '/m.json')
const litres = Number(run('python3', here + 'volume.py', head, dir + '/rest.json').match(/whole body, l\s+([\d.]+)/)[1]), measures = JSON.parse(readFileSync(dir + '/m.json')); rmSync(dir, { recursive: true })
writeFileSync(here + '../../src/engine/characters/ana-measures.json', JSON.stringify({ about: 'Measured on the finished skin at rest by scripts/sdf-body/measures.mjs, mm and litres', species: 'human', form: 'F', age: 33, mark: markOf(), litres, measures }, null, 1) + '\n'); console.log(litres, measures)
