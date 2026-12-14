// Regenerate the bundled garden stamps from the Magpie CSV exports.
// Pass a path to the glitchcan-minigam checkout. Run from the project root.
import { readFile, writeFile } from 'node:fs/promises'
import { decodeSplatCsv, encodeSplat } from '../src/engine/splat-formats.js'
const root = process.argv[2]
if (!root) throw Error('Pass the path to glitchcan-minigam')
for (const name of ['fern', 'vine', 'hedge', 'canopy', 'pond']) {
  const text = await readFile(
    root + '/magpie/splatweb/third_party/dbdb-organic-csv/' + name + '.csv',
    'utf-8',
  )
  await writeFile(
    './public/magpie/' + name + '.splat',
    new Uint8Array(encodeSplat(decodeSplatCsv(text))),
  )
}
