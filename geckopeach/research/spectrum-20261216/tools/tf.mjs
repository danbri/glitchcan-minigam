// Band levels of |H| (tract transfer, 48 kHz) averaged over trained vowels. usage: node tf.mjs <repo> voice [json overrides of ACOUSTIC/LARYNX]
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const [repo, voice='man', ov='{}'] = process.argv.slice(2)
const G = join(repo, 'geckopeach/src')
const tc = await import(join(G, 'tract-core.js'))
const ar = await import(join(G, 'articulators.js'))
const tr = await import(join(G, 'transfer.js'))
const { VOICES, vowelsFor } = await import(join(G, 'voices.js'))
const o = JSON.parse(ov)
for (const [k, v] of Object.entries(o)) { const [t, kk] = k.split('.'); ({ ACOUSTIC: tc.ACOUSTIC, LARYNX: ar.LARYNX })[t][kk] = v }
const vt = JSON.parse(readFileSync(join(repo, 'geckopeach/data/vowels.json'), 'utf8'))
const V = VOICES[voice], T = vowelsFor(vt, V), fs = 48000
const n = tc.sectionsFor(V.tractCm, fs)
const edges = [0,250,500,1000,1500,2000,2500,3000,3500,4000,5000,6000,8000]
const acc = new Float64Array(edges.length - 1)
const fine = []
for (const [name, e] of Object.entries(T)) {
  const s = { ...ar.NEUTRAL }; vt.params.forEach((k, i) => (s[k] = e.p[i]))
  const d = ar.shapeDiameters(s, n, undefined, V.pharynx ? { pharynx: V.pharynx } : null)
  const a = ar.diametersToAreas(d)
  const P = []; let tot = 0
  for (let f = 25; f < 8000; f += 25) { const h = tr.responseAt(a, f, fs) ** 2; P.push([f, h]); tot += h }
  for (let b = 0; b < acc.length; b++) { let s2 = 0; for (const [f, h] of P) if (f >= edges[b] && f < edges[b+1]) s2 += h; acc[b] += 10 * Math.log10(s2 / tot + 1e-12) }
  fine.push(P)
}
console.log(ov.padEnd(40).slice(0,40), [...acc].map((x) => (x / Object.keys(T).length).toFixed(1).padStart(6)).join(' '), 'n', n)
if (process.env.JSON) { const m = fine[0].map((_, i) => [fine[0][i][0], 10*Math.log10(fine.reduce((s, P) => s + P[i][1], 0) / fine.length)]); console.log(JSON.stringify(m)) }
if (process.env.FINE) { const m = fine[0].map((_, i) => [fine[0][i][0], fine.reduce((s, P) => s + 10*Math.log10(P[i][1]), 0) / fine.length]); for (let i = 0; i < m.length; i += 4) console.log(m[i][0], m[i][1].toFixed(1)) }
