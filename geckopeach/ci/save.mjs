// The states of ended trainings, one folder for each job, with a list of sizes and sha256.   node save.mjs <state dir> <out>
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
const [from, out] = process.argv.slice(2)
const list = []
let bytes = 0
for (const name of readdirSync(from).sort()) {
  const files = []
  for (const f of readdirSync(`${from}/${name}`, { recursive: true, withFileTypes: true })) if (f.isFile()) {
    const path = `${f.parentPath}/${f.name}`
    const size = statSync(path).size
    if (size > 50e6) throw new Error(`${path}: ${size} bytes is too large for a branch`)
    files.push({ file: path.slice(`${from}/${name}/`.length), bytes: size, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') })
    bytes += size
  }
  const read = (f) => { try { return JSON.parse(readFileSync(`${from}/${name}/${f}`, 'utf8')) } catch { return {} } }
  const { name: of, ...more } = read('artifact.json')
  list.push({ name, leg: read('frame.json').leg ?? null, of, ...more, files })
  mkdirSync(out + '/weights', { recursive: true })
  cpSync(`${from}/${name}`, `${out}/weights/${name}`, { recursive: true })
}
if (!list.length) throw new Error('nothing to save')
writeFileSync(out + '/weights/list.json', JSON.stringify({ about: 'Newest state of each training (weights, optimiser, step number) in full precision, copied from the artifacts of GitHub, which expire. Made by geckopeach/ci/save.mjs on wip/geckospeach-ci. To go on with a training put the files of one folder into its <state> folder.', list }, null, 1) + '\n')
writeFileSync(out + '/result.json', JSON.stringify({ step: 1, hours: 0, measures: { trainings: list.length, bytes }, stopped: 'done: the states are on the branch ml/geckospeach-weights', notes: 'No training. ' + list.map((x) => `${x.name} leg ${x.leg}`).join(', ') }))
console.log(list.map((x) => `${x.name} leg ${x.leg}: ${x.files.map((f) => f.file + ' ' + f.bytes).join(', ')}`).join('\n'))
