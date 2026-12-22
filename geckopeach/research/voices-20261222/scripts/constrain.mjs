// Keeps the vowel shapes of a setting near the measured vowels: where F1, F2 or F3 of the closed form moves by more than <limit>, the
// offsets of that vowel are made smaller by one factor (the check of tools/check.mjs has the limit 15 %).
//   node constrain.mjs <voice> <confirm-<voice>.json> [limit 0.145]   changes the setting "new" in place
import { readFileSync, writeFileSync } from 'node:fs'
import { formantsOf } from '../../../src/fit.js'
import { sectionsFor } from '../../../src/tract-core.js'
const [voice, file, lim = '0.145'] = process.argv.slice(2)
const T = JSON.parse(readFileSync(new URL('../../../data/vowels.json', import.meta.url)))
const J = JSON.parse(readFileSync(file))
const n = sectionsFor(T.tractCm[voice], 48000)
for (const [v, row] of Object.entries(T.groups[voice])) {
  const off = [0, 1, 2, 3, 4, 5].map((i) => J.new[`SHAPE.${v}.${i}`] || 0)
  if (!off.some((x) => x)) continue
  const b = formantsOf(row.p, n, 48000, null)
  const move = (s) => {
    const a = formantsOf(row.p.map((x, i) => x + s * off[i]), n, 48000, null)
    return Math.max(...[0, 1, 2].map((k) => Math.abs(a[k] / b[k] - 1)))
  }
  let s = 1
  while (move(s) > +lim) s -= 0.01
  console.log(voice, v, 'largest move', (100 * move(1)).toFixed(1) + ' %', s < 1 ? `-> factor ${s.toFixed(2)}, ${(100 * move(s)).toFixed(1)} %` : '')
  if (s < 1) off.forEach((x, i) => x && (J.new[`SHAPE.${v}.${i}`] = +(s * x).toFixed(6)))
}
writeFileSync(file, JSON.stringify(J, null, 0).replace(/,"/g, ',\n"'))
