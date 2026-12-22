// F4 of the woman, boy and girl voices in closed form against the group means (Hillenbrand 1995, hillenbrand-f4.json).  node others.mjs
import { readFileSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import { VOICES } from '../../src/voices.js'
import { sectionsFor, sectionLength, sideSections } from '../../src/tract-core.js'
import { LARYNX, geometryOf } from '../../src/articulators.js'
const H = JSON.parse(readFileSync(new URL('../physics-20261221/hillenbrand-f4.json', import.meta.url))).groups
console.log(Object.keys(H))
for (const [v, h] of [['woman', 'w'], ['boy', 'b'], ['girl', 'g']]) {
  const V = VOICES[v], n = sectionsFor(V.tractCm, L.FS), geom = geometryOf(V), S = sectionLength(L.FS), e = [], out = []
  for (const w of L.VOW) { const pk = L.peaks(L.areasOf(L.stateOf(L.VT.groups[v][w].p), n, geom), { fMax: 7500, df: 10 }); const T = H[h]?.[w]; out.push(`${w} ${Math.round(pk[3].f)}(${(pk[3].db - pk[0].db).toFixed(0)})/${Math.round(pk[4]?.f)}(${(pk[4]?.db - pk[0].db).toFixed(0)})${T ? '/' + T[3] : ''}`); if (T) e.push(100 * Math.log(pk[3].f / T[3])) }
  console.log(v, n, 'sections, larynx tube', (LARYNX.len * n * S).toFixed(2), 'cm, piriform', sideSections(n) * S, 'cm |', out.join(' '), '| F4 error RMS %', e.length ? Math.sqrt(e.reduce((a, x) => a + x * x, 0) / e.length).toFixed(1) : '-', 'mean', e.length ? (e.reduce((a, x) => a + x, 0) / e.length).toFixed(1) : '-')
}
