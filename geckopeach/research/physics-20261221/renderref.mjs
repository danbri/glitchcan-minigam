// Render the sentences of <dir>/ref.json (tools/ceiling-ref.py) with the man voice: A (own timing) or Bt (bdl's phone
// times, rule pitch), as 16 kHz WAV plus <out>/ref.json with the planned phone times. node renderref.mjs <dir> A|Bt <out> [knobs json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { planA, planB } from '../../tools/ceiling.mjs'
import { renderScore } from '../../src/engine.js'
import { VOICES } from '../../src/voices.js'
import { applyKnobs } from '../../tools/knobs.mjs'
import { writeWav } from '../../tools/analysis.mjs'
const [dir, cond, out, kj] = process.argv.slice(2)
if (kj) applyKnobs(JSON.parse(kj))
mkdirSync(out, { recursive: true })
// 48 -> 16 kHz: windowed-sinc low-pass at 7.6 kHz
const H = 48, h = Array.from({ length: 2 * H + 1 }, (_, i) => { const x = i - H, w = 0.5 + 0.5 * Math.cos((Math.PI * x) / (H + 1)), fc = 7600 / 48000; return w * (x ? Math.sin(2 * Math.PI * fc * x) / (Math.PI * x) : 2 * fc) })
const res = []
for (const r of JSON.parse(readFileSync(dir + '/ref.json'))) {
  const sc = cond === 'A' ? planA(r) : planB(r, true), y = renderScore(sc, VOICES.man, 48000)
  const m = Math.floor(y.length / 3), z = new Float32Array(m); let pk = 1e-9
  for (let i = 0; i < m; i++) { let s = 0; for (let k = -H; k <= H; k++) { const j = 3 * i + k; if (j >= 0 && j < y.length) s += y[j] * h[k + H] } z[i] = s; pk = Math.max(pk, Math.abs(s)) }
  for (let i = 0; i < m; i++) z[i] *= 0.6 / pk
  writeWav(out + '/' + r.id + '.wav', z, 16000)
  res.push({ id: r.id, wav: r.id + '.wav', phones: sc.segments.map((s) => ({ p: s.p, t0: s.t0, t1: s.t1, word: s.word })) })
}
writeFileSync(out + '/ref.json', JSON.stringify(res)); console.log(cond, res.length)
