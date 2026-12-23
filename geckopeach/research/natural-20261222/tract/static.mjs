// Impulse responses of the engine's Tract for constant shapes: voice source, and hiss source at each section 22..n-1, old and exact.  node static.mjs <js.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { Tract, TRACT_KNOBS } from '../../../src/tract-core.js'
import { withVoice } from './values.mjs'
const J = JSON.parse(readFileSync(process.argv[2])), n = J.consts.n, L = 6144, out = []
withVoice(() => { for (const s of J.shapes) {
  const run = (g, at) => { const t = new Tract(n, 48000, {}); t.setAreas(s.areas, s.velum, s.lat); t.interpolate(1); const y = []
    for (let i = 0; i < L; i++) { const x = i ? 0 : 1; y.push(+(0.5 * (t.step(g ? x : 0, g ? 0 : x, at) + t.step(g ? x : 0, 0, 0))).toPrecision(8)) } return y }
  const r = { name: s.name, areas: s.areas, velum: s.velum, lat: s.lat, voice: run(1, 0), old: {}, exact: {} }
  for (const at of [26, 32, 35, 36, 37, 38, 39, 40, 41]) for (const k of ['old', 'exact']) { TRACT_KNOBS.noiseExact = k === 'exact' ? 1 : 0; r[k][at] = run(0, at) }
  TRACT_KNOBS.noiseExact = 0; out.push(r)
} })
writeFileSync(process.argv[3], JSON.stringify(out))
