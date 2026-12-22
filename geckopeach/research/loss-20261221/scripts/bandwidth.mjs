// Closed-form formants and half-power bandwidths (src/transfer.js) of the man's vowels: the present setting against the acoustic,
// tract-length and vowel-shape part of a setting. node bandwidth.mjs <settings.json> <name>   (static vowel targets, closed velum)
import { readFileSync } from 'node:fs'
import { responseAt } from '../../../src/transfer.js'
import { ACOUSTIC, sectionsFor } from '../../../src/tract-core.js'
import { shapeDiameters, diametersToAreas, NEUTRAL } from '../../../src/articulators.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { vowelTable } from '../../../tools/render.mjs'
const J = JSON.parse(readFileSync(process.argv[2]))[process.argv[3]]
const FS = 48000
function peaks(ph, kn) {
  const V = { ...VOICES.man, tractCm: kn['VOICE.tractCm'] ?? VOICES.man.tractCm }
  const keep = { ...ACOUSTIC }
  for (const k in kn) if (k.startsWith('ACOUSTIC.')) ACOUSTIC[k.slice(9)] = kn[k]
  const p = vowelsFor(vowelTable, VOICES.man)[ph].p.map((x, i) => x + (kn[`SHAPE.${ph}.${i}`] || 0))
  const s = [p[0], p[1], p[2], p[3], p[4], p[5] ?? NEUTRAL.lipLen, NEUTRAL.tipPlace, 0, NEUTRAL.bodyPlace, 0, 0]
  const A = diametersToAreas(shapeDiameters(s, sectionsFor(V.tractCm, FS), undefined, V.geom ?? null))
  const h = []
  for (let f = 100; f < 4500; f += 2) h.push(responseAt(A, f, FS) ** 2)
  Object.assign(ACOUSTIC, keep)
  const o = []
  for (let i = 1; i < h.length - 1 && o.length < 3; i++) if (h[i] > h[i - 1] && h[i] >= h[i + 1]) {
    let a = i, b = i
    while (a > 0 && h[a] > h[i] / 2) a--
    while (b < h.length - 1 && h[b] > h[i] / 2) b++
    o.push([100 + 2 * i, 2 * (b - a)])
  }
  return o
}
const m = [[], []]
for (const ph of 'IY IH EH AE AA AO UH UW AH ER'.split(' ')) {
  const r = [peaks(ph, {}), peaks(ph, J)]
  r.forEach((x, i) => m[i].push(x))
  console.log(ph, r.map((x) => x.map(([f, b]) => `${f}/${b}`).join(' ')).join('  ->  '))
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]
for (let q = 0; q < 3; q++) console.log(`median B${q + 1}`, ...m.map((x) => med(x.filter((v) => v[q]).map((v) => v[q][1]))))
