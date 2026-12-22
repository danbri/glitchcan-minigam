// Static vowels of the man voice in closed form: F1-F5 and bandwidths against Hillenbrand 1995 F4, Fant 1972 and
// Hawks and Miller 1995 bandwidths; band levels under the engine's LF source against CMU ARCTIC bdl (vowel frames,
// docs/geckopeach-spectrum-20261216.md); ablation of the larynx tube and of the piriform branch.
//   node static.mjs [man|woman]
import { writeFileSync } from 'node:fs'
import * as L from './lib.mjs'
import { ACOUSTIC, sectionsFor } from '../../src/tract-core.js'
import { VOICES } from '../../src/voices.js'
const g = process.argv[2] || 'man'
const V = VOICES[g], n = sectionsFor(V.tractCm, L.FS), H = L.H95[{ man: 'm', woman: 'w' }[g]]
const f0 = V.f0, harm = L.lfHarm(V.Rd, 0.5, f0, Math.floor(7900 / f0))
const fant = (F) => [15 * (500 / F[0]) ** 2 + 20 * (F[0] / 500) ** 0.5 + 5 * (F[0] / 500) ** 2, 22 + 16 * (F[0] / 500) ** 2 + 12000 / (F[2] - F[1]), 25 * (F[0] / 500) ** 2 + 4 * (F[1] / 500) ** 2 + (10 * F[2]) / (F[3] - F[2])]
const rows = []
const sum = L.BANDS.map(() => 0)
for (const v of L.VOW) {
  const A = L.areasOf(L.stateOf(L.VT.groups[g][v].p), n)
  const pk = L.peaks(A)
  const b = L.bandPower(A, harm, f0); const t = b.reduce((a, c) => a + c, 0); b.forEach((x, i) => (sum[i] += x / t))
  rows.push({ v, F: pk.slice(0, 6).map((p) => L.r0(p.f)), B: pk.slice(0, 6).map((p) => L.r0(p.bw)), dB: pk.slice(0, 6).map((p) => +(p.db - pk[0].db).toFixed(1)), H: H[v].slice(0, 5), fantB: fant(H[v]).map(L.r0), lip: +(L.VT.groups[g][v].p[4]).toFixed(2) })
}
console.log('vowel | engine F1-F6 | B | peak dB re F1 | Hillenbrand F1-F4 (SD F4) | Fant B1-B3 | lip d')
for (const r of rows) console.log(r.v, '|', r.F.join(' '), '|', r.B.join(' '), '|', r.dB.join(' '), '|', r.H.slice(0, 4).join(' ') + ' (' + r.H[4] + ')', '|', r.fantB.join(' '), '|', r.lip)
const e4 = rows.map((r) => (100 * (r.F[3] - r.H[3])) / r.H[3])
console.log('F4 error %:', rows.map((r, i) => r.v + ' ' + e4[i].toFixed(1)).join(', '), ' median', L.med(e4).toFixed(1), 'median engine F4', L.med(rows.map((r) => r.F[3])), 'H95', L.med(rows.map((r) => r.H[3])))
const BDL = [null, null, null, -17.9, -15.1, -15.3, -17.2, -27.0, -33.8, -35.1]
console.log('bands kHz  ', L.BANDS.map((b) => b[0] / 1000 + '-' + b[1] / 1000).join('  '))
console.log('engine dB  ', L.toDb(sum).map((x) => x.toFixed(1)).join('  '), ' | bdl', BDL.slice(3).join(' '))
const abl = {}
const variants = { base: {}, noPiri: { sideArea: 0 }, noWall: { wall: 0 }, noVisc: { viscous: 0 } }
for (const [k, o] of Object.entries(variants)) {
  const s = { ...ACOUSTIC }; Object.assign(ACOUSTIC, o)
  const p = L.BANDS.map(() => 0)
  for (const v of L.VOW) { const b = L.bandPower(L.areasOf(L.stateOf(L.VT.groups[g][v].p), n), harm, f0); const t = b.reduce((a, c) => a + c, 0); b.forEach((x, i) => (p[i] += x / t)) }
  Object.assign(ACOUSTIC, s)
  abl[k] = L.toDb(p).map((x) => +x.toFixed(1)); console.log(k.padEnd(8), abl[k].join('  '))
}
writeFileSync(new URL(`./static-${g}.json`, import.meta.url), JSON.stringify({ rows, bands: L.BANDS, engine: L.toDb(sum), bdl: BDL, abl }, null, 0) + '\n')
