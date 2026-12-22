// Closed-form table of the trained candidates (cand/*.json) and of the shipped geometry: section 4 of the record.  node table.mjs
import { readFileSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import * as F from './fitgeo.mjs'
import { GEOMETRIES, LARYNX } from '../../src/articulators.js'
const VT = JSON.parse(readFileSync(new URL('../../data/vowels.json', import.meta.url))).groups, r1 = (x) => (+x).toFixed(1)
const row = (label, geom, vowels, c) => {
  const M = geom.modes, tab = {}, n = Math.round((geom.tractCm ?? 15.8) / F.S)
  for (const v of L.VOW) { const p = vowels[v].p; tab[v] = M ? [...M[0].map((_, j) => p[0] * M[0][j] + p[1] * M[1][j] + p[2] * M[2][j] + p[3] * M[3][j]), p[4], p[5]] : p }
  const g = { modeStart: 0.08, ...geom }, r = F.measure(tab, g, n, c)
  console.log(`| ${label} | ${r.err.map(r1).join(' ')} | ${r.B.join(' ')} | ${r.bands.slice(3).map((x) => Math.round(x)).join(' ')} | ${r1(r.hf)} | ${r.dA} | ${r.path.slice(0, 3).map(r1).join(' ')} |`)
}
console.log('| geometry | F1-F4 error (RMS %) | B1-B4 (Hz) | 2-2.5 2.5-3 3-3.5 3.5-4 4-5 5-6 6-8 kHz (dB) | HF error (dB) | log-area distance to the old shapes | path (%) |\n|---|---|---|---|---|---|---|')
row('present man (15.8 cm, larynx 2.05, piriform 6 sections, 0.9), F1-F3 fit', { tractCm: 15.8, larynx: LARYNX, side: { at: 0.14, len: 0.13, area: 0.6 }, rg: 0.9 }, VT.man, { f4: 'h95' })
for (const [k, l] of [['o4', 'the same tube, F4 (vowel means) in the fit'], ['g6h', '16.5 cm, larynx 2.6, piriform 5, 0.97, F4 means'], ['g4h', '16.8 cm, larynx 2.6, piriform 4, 0.97, F4 means'], ['g5h', '**16.8 cm, larynx 3.0, piriform 4, 0.97, F4 means**'], ['g5', '16.8 cm, larynx 3.0, piriform 4, 0.97, F4 3400 Hz'], ['g3h', '17.2 cm, larynx 3.0, piriform 4, 0.97, F4 means'], ['g3', '17.2 cm, larynx 3.0, piriform 4, 0.97, F4 3400 Hz'], ['g3n', 'the same, closed glottis 0.9'], ['h2', '17.2 cm, larynx 2.8 narrow (0.4-0.5), piriform 4, 0.97, F4 3400 Hz']]) {
  const c = JSON.parse(readFileSync(new URL('./cand/' + k + '.json', import.meta.url))); row(l, c.geometry, c.vowels, { f4: c.spec.f4 })
}
row('**man168** as shipped (16.8 cm, `viscous` 0.0015)', GEOMETRIES.man168, VT.man168, { f4: 'h95' })
