// budget.mjs REPO voice ['knobs json'] : closed-form F1-F4 and -3 dB B1-B3 per trained vowel, then the share of
// each loss (B with all losses minus B with that loss off), and Fant 1972 / Hawks-Miller 1995 at the same formants.
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const [repo, voice, kj] = process.argv.slice(2)
const G = join(repo, 'geckopeach/src')
const tc = await import(join(G, 'tract-core.js'))
for (const [k, v] of Object.entries(JSON.parse(kj || '{}'))) { const [t, f] = k.split('.'); tc[t][f] = v }
const ar = await import(join(G, 'articulators.js')); const { responseAt, DEFAULTS } = await import(join(G, 'transfer.js'))
const { paramsToState } = await import(join(G, 'fit.js'))
const { VOICES } = await import(join(G, 'voices.js'))
const vt = JSON.parse(readFileSync(join(repo, 'geckopeach/data/vowels.json'), 'utf8'))
const FS = 48000, n = tc.sectionsFor(VOICES[voice].tractCm, FS)
const geom = VOICES[voice].pharynx ? { pharynx: VOICES[voice].pharynx } : null
function peaks(A, o) {
  const fr = [], db = []
  for (let f = 60; f < 5500; f += 1) fr.push(f), db.push(20 * Math.log10(responseAt(A, f, FS, o)))
  const out = []
  for (let i = 1; i < db.length - 1 && out.length < 4; i++) if (db[i] > db[i - 1] && db[i] >= db[i + 1]) {
    let l = i, r = i; while (l > 0 && db[l] > db[i] - 3) l--; while (r < db.length - 1 && db[r] > db[i] - 3) r++
    out.push([fr[i], fr[r] - fr[l]])
  }
  return out
}
const AC = tc.ACOUSTIC, save = { ...AC }
const variants = {
  all: () => {},
  flat: () => { AC.loss = 1 },
  visc: () => { AC.viscous = 0 },
  wall: () => { AC.wall = 0 },
  side: () => { AC.sideArea = 0 },
}
const fant = (F) => [15 * (500 / F[0]) ** 2 + 20 * (F[0] / 500) ** 0.5 + 5 * (F[0] / 500) ** 2,
  22 + 16 * (F[0] / 500) ** 2 + 12000 / (F[2] - F[1]), 25 * (F[0] / 500) ** 2 + 4 * (F[1] / 500) ** 2 + 10 * F[2] / (F[3] - F[2])]
const S = 1 + 0.25 * (VOICES[voice].f0 - 132) / 88
const hm = (F) => { const c = F < 500 ? [165.327516, -6.73636734e-1, 1.80874446e-3, -4.52201682e-6, 7.49514e-9, -4.91916954e-12] : [15.8146139, 8.10159009e-2, -9.79728215e-5, 5.28725064e-8, -1.07099364e-11, 7.80165218e-16]; return S * c.reduce((s, k, i) => s + k * F ** i, 0) }
const rows = [], acc = {}
const V = Object.keys(vt.groups[voice]).filter((v) => /^[A-Z]{2}$/.test(v))
for (const v of V) {
  const p = paramsToState(vt.groups[voice][v].p)
  const A = ar.diametersToAreas(ar.shapeDiameters(p, n, undefined, geom))
  const res = {}
  for (const [k, fn] of Object.entries(variants)) { Object.assign(AC, save); fn(); res[k] = peaks(A, DEFAULTS) }
  Object.assign(AC, save)
  res.rad = peaks(A, { ...DEFAULTS, lipReflection: -0.9999 })
  res.glot = peaks(A, { ...DEFAULTS, glottalReflection: 0.9999 })
  const F = res.all.map((x) => x[0]), B = res.all.map((x) => x[1])
  if (F.length < 4) continue
  const r = { v, F, B, fant: fant(F).map(Math.round), hm: F.slice(0, 3).map((f) => Math.round(hm(f))) }
  for (const k of ['flat', 'visc', 'wall', 'side', 'rad', 'glot']) r[k] = [0, 1, 2].map((i) => (res[k][i] ? B[i] - res[k][i][1] : NaN))
  rows.push(r)
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] }
console.log(`${voice}: vowel  F1-F4 | B1-B3 | Fant72 | H&M95 | shares B(all)-B(without): flat visc wall side rad glot`)
for (const r of rows) console.log(`${r.v} ${r.F.join(' ')} | ${r.B.join(' ')} | ${r.fant.join(' ')} | ${r.hm.join(' ')} | ` + ['flat', 'visc', 'wall', 'side', 'rad', 'glot'].map((k) => r[k].join('/')).join(' '))
const m = (f) => [0, 1, 2].map((i) => med(rows.map((r) => f(r)[i])))
console.log(`MEDIAN B ${m((r) => r.B).join(' ')} | Fant ${m((r) => r.fant).join(' ')} | HM ${m((r) => r.hm).join(' ')} | ` + ['flat', 'visc', 'wall', 'side', 'rad', 'glot'].map((k) => k + ' ' + m((r) => r[k]).join('/')).join(' '))
