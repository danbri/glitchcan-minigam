// The new man voice (2026-12-22: repairs + joint step, src/voice-man.js) in the man168 tract: F1-F4 and B1, B2 in closed form, with
// and without its shapeOffsets, against the same voice in its own tract.  node newman.mjs
import { VOICES, vowelsFor } from '../../src/voices.js'
import { vowelTable } from '../../tools/render.mjs'
import { formantsOf } from '../../src/fit.js'
import { sectionsFor } from '../../src/tract-core.js'
import { geometryOf } from '../../src/articulators.js'
const M = VOICES.man, G = { ...M, geometry: 'man168' }, G0 = { ...G, shapeOffsets: undefined }, FS = 48000
const f = (V) => { const g = geometryOf(V), n = sectionsFor(g?.tractCm ?? V.tractCm, FS), T = vowelsFor(vowelTable, V); return Object.fromEntries(Object.keys(T).map((v) => [v, formantsOf(T[v].p, n, FS, g, 4).map(Math.round)])) }
const a = f(M), b = f(G), c = f(G0), e = [[], []]
console.log('vowel | target F1-F3 | new man | man168 + shapeOffsets | man168, no offsets')
for (const v of Object.keys(a)) {
  console.log(v, vowelTable.groups.man[v].target.join('/'), '|', a[v].join('/'), '|', b[v].join('/'), '|', c[v].join('/'))
  ;[b, c].forEach((x, i) => e[i].push(...[0, 1, 2].map((k) => Math.log(x[v][k] / a[v][k]))))
}
console.log('RMS difference to the new man, F1-F3 %:', e.map((x) => (100 * Math.sqrt(x.reduce((s, y) => s + y * y, 0) / x.length)).toFixed(1)).join(' (offsets), '), '(none); sections', sectionsFor(M.tractCm, FS))
