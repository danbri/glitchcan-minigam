// Train a full candidate for the man: fitgeo.mjs (12 steady shapes, 4 modes), then the 20 % and 80 % shapes (F1-F3 of
// data/hillenbrand1995-trajectories.json, the same F4 target) with a pull towards the steady shape, durations kept.
//   node traingeo.mjs <name> [more names]      -> cand/<name>.json {geometry, vowels}; names: GEO of fitgeo.mjs
import { writeFileSync, readFileSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import * as F from './fitgeo.mjs'
import { formantsOf } from '../../src/fit.js'
import { DEFAULTS } from '../../src/transfer.js'
const TR = JSON.parse(readFileSync(new URL('../../data/hillenbrand1995-trajectories.json', import.meta.url))).groups.man
const r6 = (a) => a.map((x) => +x.toFixed(6))
for (const name of process.argv.slice(2)) {
  const c = F.GEO[name], r = F.fitGeo({ name, ...c }, console.log), { g, n, M } = r
  const ex = (p) => [...M[0].map((_, j) => p[0] * M[0][j] + p[1] * M[1][j] + p[2] * M[2][j] + p[3] * M[3][j]), p[4], p[5]]
  const geometry = { ...g, larynx: Object.fromEntries(Object.entries(g.larynx).map(([k, v]) => [k, +v.toFixed(5)])), side: Object.fromEntries(Object.entries(g.side).map(([k, v]) => [k, +v.toFixed(5)])), modeStart: +g.modeStart.toFixed(5), modes: M.map((x) => x.map((v) => +v.toFixed(5))), nominalCm: 15.8 }
  const vowels = {}, o = { ...DEFAULTS, geom: g }
  for (const v of L.VOW) {
    const p = r.q4[v], T = F.target(v, c), row = { p: r6(p), target: T, got: formantsOf(r6(p), n, L.FS, geometry, 4).map(Math.round) }
    row.errPct = row.got.map((x, k) => +(100 * (x / T[k] - 1)).toFixed(1)); row.durMs = TR[v].durMs
    for (const [key, t3] of [['p20', TR[v].onset20], ['p80', TR[v].offset80]]) {
      const T4 = [...t3, T[3]]
      const loss = (q) => {
        const f = F.forms(F.areaK(ex(q), g, n), o); let e = 0
        for (let k = 0; k < 4; k++) e += F.W[k] * Math.log(f[k] / T4[k]) ** 2
        for (let k = 0; k < 6; k++) e += 0.01 * (q[k] - p[k]) ** 2
        return e + 10 * Math.max(0, q[4] - 2.8, 0.25 - q[4]) ** 2 + 100 * Math.max(0, 0.04 - q[5], q[5] - 0.16) ** 2
      }
      const q = F.nm(loss, p, [0.03, 0.03, 0.03, 0.03, 0.05, 0.004], 400).x
      q[4] = Math.max(0.25, Math.min(2.8, q[4])); q[5] = Math.max(0.04, Math.min(0.16, q[5]))
      row[key] = r6(q); row[key + 'Got'] = formantsOf(row[key], n, L.FS, geometry, 4).map(Math.round)
    }
    vowels[v] = row
    console.log('  ', v, 'target', T.join('/'), 'got', row.got.join('/'), '| 20 %', TR[v].onset20.join('/'), row.p20Got.join('/'), '| 80 %', TR[v].offset80.join('/'), row.p80Got.join('/'))
  }
  writeFileSync(new URL('./cand/' + name + '.json', import.meta.url), JSON.stringify({ name, spec: c, geometry, vowels }) + '\n')
}
