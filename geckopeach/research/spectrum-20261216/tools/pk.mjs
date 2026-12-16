import { join } from 'node:path'
import { readFileSync } from 'node:fs'
const [repo, voice='man', ov='{}'] = process.argv.slice(2)
const G = join(repo, 'geckopeach/src')
const tc = await import(join(G, 'tract-core.js')); const ar = await import(join(G, 'articulators.js')); const tr = await import(join(G, 'transfer.js'))
const { VOICES, vowelsFor } = await import(join(G, 'voices.js'))
for (const [k, v] of Object.entries(JSON.parse(ov))) { const [t, kk] = k.split('.'); ({ ACOUSTIC: tc.ACOUSTIC, LARYNX: ar.LARYNX })[t][kk] = v }
const vt = JSON.parse(readFileSync(join(repo, 'geckopeach/data/vowels.json'), 'utf8'))
const V = VOICES[voice], T = vowelsFor(vt, V), fs = 48000, n = tc.sectionsFor(V.tractCm, fs)
for (const [name, e] of Object.entries(T)) {
  const s = { ...ar.NEUTRAL }; vt.params.forEach((k, i) => (s[k] = e.p[i]))
  const a = ar.diametersToAreas(ar.shapeDiameters(s, n, undefined, V.pharynx ? { pharynx: V.pharynx } : null))
  const c = []; for (let f = 50; f < 7000; f += 10) c.push([f, 20 * Math.log10(tr.responseAt(a, f, fs))])
  const pk = [], dp = []
  for (let i = 1; i < c.length - 1; i++) { if (c[i][1] > c[i-1][1] && c[i][1] >= c[i+1][1]) pk.push(c[i][0] + ':' + c[i][1].toFixed(0)); if (c[i][1] < c[i-1][1] && c[i][1] <= c[i+1][1]) dp.push(c[i][0] + ':' + c[i][1].toFixed(0)) }
  console.log(name, 'P', pk.join(' '), '| V', dp.join(' '))
  if (name === 'AH' && process.env.AREAS) console.log([...a].map((x) => x.toFixed(2)).join(' '))
}
