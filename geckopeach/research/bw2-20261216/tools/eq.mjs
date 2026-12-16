// eq.mjs REPO '{"hfVisc":0.01}' : time-domain Tract impulse response against the closed form (transfer.js), man AA IY UW
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const [repo, visc] = process.argv.slice(2)
const G = join(repo, 'geckopeach/src')
const { Tract, ACOUSTIC, sectionsFor } = await import(join(G, 'tract-core.js'))
const ar = await import(join(G, 'articulators.js')); const { responseAt } = await import(join(G, 'transfer.js'))
const { paramsToState } = await import(join(G, 'fit.js'))
for (const [k, v] of Object.entries(JSON.parse(visc || "{}"))) ACOUSTIC[k] = v
const vt = JSON.parse(readFileSync(join(repo, 'geckopeach/data/vowels.json'), 'utf8'))
const FS = 48000, n = sectionsFor(15.8, FS)
for (const v of ['AA', 'IY', 'UW']) {
  const A = ar.diametersToAreas(ar.shapeDiameters(paramsToState(vt.groups.man[v].p), n))
  const tr = new Tract(n, FS); for (let r = 0; r < 2; r++) tr.setAreas(A, 0), tr.interpolate(1)
  const N = 1 << 14, y = new Float64Array(N)
  for (let i = 0; i < N; i++) y[i] = tr.step(i === 0 ? 1 : 0, 0, 0) + tr.step(0, 0, 0)
  const d = []
  for (let f = 100; f < 7000; f += 100) { let re = 0, im = 0; for (let i = 0; i < N; i++) (re += y[i] * Math.cos((-2 * Math.PI * f * i) / FS)), (im += y[i] * Math.sin((-2 * Math.PI * f * i) / FS)); d.push(20 * Math.log10(Math.hypot(re, im) / responseAt(A, f, FS))) }
  console.log(v, 'spread', (Math.max(...d) - Math.min(...d)).toFixed(4))
}
