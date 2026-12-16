// fb.mjs REPO voice 'knobjson': F1-F3 and -3 dB bandwidths of the closed form for trained vowels (+ a lip closure)
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const [repo, voice, kj] = process.argv.slice(2)
const G = join(repo, 'geckopeach/src')
const tc = await import(join(G, 'tract-core.js'))
for (const [k, v] of Object.entries(JSON.parse(kj || '{}'))) { const [t, f] = k.split('.'); tc[t][f] = v }
const ar = await import(join(G, 'articulators.js')); const { responseAt } = await import(join(G, 'transfer.js'))
const { paramsToState } = await import(join(G, 'fit.js'))
const { VOICES } = await import(join(G, 'voices.js'))
const vt = JSON.parse(readFileSync(join(repo, 'geckopeach/data/vowels.json'), 'utf8'))
const FS = 48000, n = tc.sectionsFor(VOICES[voice].tractCm, FS)
const rows = []
for (const v of ['IY', 'IH', 'EH', 'AE', 'AA', 'AO', 'UW', 'ER', 'CLOSE']) {
  const p = paramsToState(vt.groups[voice][v === 'CLOSE' ? 'AA' : v].p)
  if (v === 'CLOSE') p.lipAp = 0.05
  const A = ar.diametersToAreas(ar.shapeDiameters(p, n))
  const fr = [], db = []
  for (let f = 60; f < 5000; f += 2) fr.push(f), db.push(20 * Math.log10(responseAt(A, f, FS)))
  const out = []
  for (let i = 1; i < db.length - 1 && out.length < 3; i++) if (db[i] > db[i - 1] && db[i] >= db[i + 1]) {
    let l = i, r = i; while (l > 0 && db[l] > db[i] - 3) l--; while (r < db.length - 1 && db[r] > db[i] - 3) r++
    out.push(`${fr[i]}/${fr[r] - fr[l]}`)
  }
  rows.push(v.padEnd(5) + out.join('  '))
}
console.log(rows.join('\n'))
