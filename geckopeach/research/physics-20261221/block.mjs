// The control block (32 samples) against blocks of 8 and 2: log-band difference of the same sentence, noise sources off;
// and the steps in the voice amplitude. node block.mjs
import { textToPhrases } from '../../src/g2p.js'
import { plan } from '../../src/planner.js'
import { Engine } from '../../src/engine.js'
import { VOICES, vowelsFor } from '../../src/voices.js'
import { CONS_KNOBS as K } from '../../src/phonemes.js'
import { vowelTable } from '../../tools/render.mjs'
Object.assign(K, { fricGain: 0, burstGain: 0, aspGain: 0, floor: 0 })
const FS = 48000, V = { ...VOICES.man, aspiration: 0, jitter: 0, shimmer: 0 }
const sc = plan(textToPhrases('The birch canoe slid on the smooth planks.'), V, vowelsFor(vowelTable, V))
const render = (bl) => { const e = new Engine(FS, V); e.core.blockLen = bl; e.core.glottis.rng = () => 0; e.play(sc); const o = new Float32Array(Math.floor(sc.duration * FS)); e.render(o); return o }
const N = 1200, B = [[0, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000], [8000, 16000]]
const fr = (x, s) => { const p = B.map(() => 1e-14), M = 2048, re = new Float64Array(M), im = new Float64Array(M); for (let i = 0; i < N; i++) re[i] = x[s + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); fft(re, im); for (let k = 1; k < M / 2; k++) { const f = (k * FS) / M, b = B.findIndex(([l, h]) => f >= l && f < h); if (b >= 0) p[b] += re[k] ** 2 + im[k] ** 2 } return p.map((v) => 10 * Math.log10(v)) }
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]] } } for (let L = 2; L <= n; L <<= 1) { const a = (-2 * Math.PI) / L; for (let i = 0; i < n; i += L) for (let k = 0; k < L / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), u = i + k, w = u + L / 2, xr = re[w] * c - im[w] * s, xi = re[w] * s + im[w] * c; re[w] = re[u] - xr; im[w] = im[u] - xi; re[u] += xr; im[u] += xi } } }
const ref = render(2)
for (const bl of [32, 16, 8, 4]) {
  const y = render(bl), d = B.map(() => []), all = []
  let mx = -1e9; for (let s = 0; s + N < y.length; s += 480) mx = Math.max(mx, ...fr(ref, s))
  for (let s = 0; s + N < y.length; s += 480) { const a = fr(y, s), b = fr(ref, s); B.forEach((_, i) => { if (b[i] > mx - 60 || a[i] > mx - 60) d[i].push(Math.abs(a[i] - b[i])) }) }
  console.log('block', bl, 'median / 95th pct |dB| per band 0-.5-1-2-4-8-16 kHz:', d.map((q) => { const s = q.sort((x, z) => x - z); return s.length ? s[s.length >> 1].toFixed(1) + '/' + s[Math.floor(s.length * 0.95)].toFixed(1) : '-' }).join('  '))
}
