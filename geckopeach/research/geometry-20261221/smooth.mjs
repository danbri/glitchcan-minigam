// Smoothness of a vowel table: RMS log-area difference between neighbouring vowels and between the steady and the 20 %, 80 %
// shapes (past the larynx tube), and the formants half way between all pairs.  node smooth.mjs <geometry name or man> ...
import { readFileSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import { GEOMETRIES, LARYNX } from '../../src/articulators.js'
import { sectionsFor } from '../../src/tract-core.js'
import { formantsOf } from '../../src/fit.js'
const T = JSON.parse(readFileSync(new URL('../../data/vowels.json', import.meta.url))).groups
const PAIRS = 'IY-IH IH-EY EY-EH EH-AE AE-AA AA-AO AO-OW OW-UW UW-UH UH-AH AH-ER AH-AA'.split(' ')
for (const g of process.argv.slice(2)) {
  const geom = GEOMETRIES[g] || null, n = sectionsFor(geom?.tractCm ?? 15.8, L.FS), X = geom?.larynx || LARYNX, t = T[g]
  const A = (p) => L.areasOf(L.stateOf(p), n, geom), d = (p, q) => { const a = A(p), b = A(q); let s = 0, c = 0; for (let i = 0; i < n; i++) if ((i + 0.5) / n > X.len + X.ramp) (s += Math.log(a[i] / b[i]) ** 2), c++; return Math.sqrt(s / c) }
  const rms = (a) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length), P = PAIRS.map((k) => { const [a, b] = k.split('-'); return d(t[a].p, t[b].p) })
  const V = Object.keys(t), mid = [[], [], []]
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const f = [t[V[i]].p, t[V[j]].p, t[V[i]].p.map((x, k) => (x + t[V[j]].p[k]) / 2)].map((p) => formantsOf(p, n, L.FS, geom)); for (let k = 0; k < 3; k++) mid[k].push(100 * Math.log(f[2][k] / Math.sqrt(f[0][k] * f[1][k]))) }
  console.log(g.padEnd(8), 'neighbours', PAIRS.map((k, i) => k + ' ' + P[i].toFixed(2)).join(', '), '| RMS', rms(P).toFixed(3), '| steady to 20 %', rms(V.map((v) => d(t[v].p, t[v].p20))).toFixed(3), 'to 80 %', rms(V.map((v) => d(t[v].p, t[v].p80))).toFixed(3), '| half-way F1-F3, % from the mean', mid.map((m) => rms(m).toFixed(1)).join(' '))
}
