// Why is the man's F4 3.6-4.0 kHz in the closed form and 3.7-4.5 kHz by Burg on audio? Steady vowels (the trained shape,
// velum shut, LF pulse at 108 Hz, no noise, no movement) through Tract, plus the closed-form poles of the same areas.
//   node f4settle.mjs <out dir> [geometry]     -> <V>.wav (16 kHz) and peaks.json; then f4settle.py <out dir>
import { mkdirSync, writeFileSync } from 'node:fs'
import * as L from '../physics-20261221/lib.mjs'
import { Tract, sectionsFor, lfShape, lfValue } from '../../src/tract-core.js'
import { writeWav } from '../../tools/analysis.mjs'
const [out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const n = sectionsFor(15.8, L.FS), res = {}
const H = 48, h = Array.from({ length: 2 * H + 1 }, (_, i) => { const x = i - H, w = 0.5 + 0.5 * Math.cos((Math.PI * x) / (H + 1)), fc = 7600 / 48000; return w * (x ? Math.sin(2 * Math.PI * fc * x) / (Math.PI * x) : 2 * fc) })
for (const v of L.VOW) {
  const A = L.areasOf(L.stateOf(L.VT.groups.man[v].p), n), tr = new Tract(n, L.FS), sh = lfShape(0.65, 0.5)
  for (let r = 0; r < 2; r++) tr.setAreas(A, 0), tr.interpolate(1)
  const y = new Float32Array(L.FS / 2); let t = 0
  for (let i = 0; i < y.length; i++) { t += 108 / L.FS; if (t >= 1) t -= 1; const s = lfValue(sh, t); y[i] = tr.step(s, 0, 0) + tr.step(s, 0, 0) }
  const m = Math.floor(y.length / 3), z = new Float32Array(m); let pk = 1e-9
  for (let i = 0; i < m; i++) { let s = 0; for (let k = -H; k <= H; k++) { const j = 3 * i + k; if (j >= 0 && j < y.length) s += y[j] * h[k + H] } z[i] = s; pk = Math.max(pk, Math.abs(s)) }
  for (let i = 0; i < m; i++) z[i] *= 0.6 / pk
  writeWav(out + '/' + v + '.wav', z, 16000)
  res[v] = L.peaks(A, { fMax: 6000 }).map((p) => ({ f: Math.round(p.f), db: +p.db.toFixed(1), bw: Math.round(p.bw) }))
}
writeFileSync(out + '/peaks.json', JSON.stringify(res))
