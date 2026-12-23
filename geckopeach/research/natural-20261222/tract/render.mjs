// The controls and sources of export.py through the engine's time-domain tract, with switches for exchange tests.
//   node render.mjs <in dir> <out dir> '<json: {"name": {options}, ...}>' [id,id]
// Options (left: as td_render.mjs did it; right: repaired):  shape 'lin' | 'art' (areas from the 43 sections of the copy by straight lines | by the engine from the articulators);
//   block 240 | 32 (samples; articulators in straight lines between the 10 ms knots);  lag 240 | 0 (samples: the shape came 5 ms late);  noise 'old' | 'exact';  place 'round' | 'frac' | 'w';
//   lipsOnly: the hiss does not go out of the nose (as in the copy);  values false | true (the man's own table values: nasal level, side pocket of /l/);  smooth false | true;  floor 0 | 1;  n: another number of sections. Off in the last three = one tract as the live engine runs it.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { TractX } from './tractx.mjs'
import { withVoice } from './values.mjs'
import { TRACT_KNOBS, ACOUSTIC } from '../../../src/tract-core.js'
import { shapeDiameters, diametersToAreas } from '../../../src/articulators.js'
const [dir, out, js, ids] = process.argv.slice(2)
const KEYS = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg']
const OLD = { shape: 'lin', block: 240, lag: 240, noise: 'old', place: 'round', smooth: false, floor: 0, values: false }
export function load(dir, i) {
  const m = JSON.parse(readFileSync(`${dir}/${i}.json`)), b = readFileSync(`${dir}/${i}.bin`), d = new Float32Array(b.buffer, b.byteOffset, b.length / 4)
  let p = 0; for (const k in m.len) { m[k] = d.subarray(p, p + m.len[k]); p += m.len[k] }
  return m
}
export const render = (m, opt) => (opt.values ? withVoice(() => run(m, opt)) : run(m, opt))
function run(m, opt) {
  const o = { ...OLD, ...opt }, n = o.n || m.n, T = m.T, L = T * 240, B = o.block, K = m.len.q0
  TRACT_KNOBS.noiseExact = o.noise === 'exact' ? 1 : 0
  const tr = new TractX(n, 48000, { smooth: o.smooth, weights: o.place === 'w' }), tn = o.lipsOnly ? new TractX(n, 48000, { smooth: o.smooth, weights: o.place === 'w' }) : null, y = new Float32Array(L), A = new Float64Array(n), dm = new Float64Array(n), art = {}
  // value of a track at time t (samples). knots: 10 ms for articulators, 5 ms for frame tracks
  const at = (x, t, hop, off = 0, st = 1) => { const u = Math.max(0, t / hop), N = x.length / st, i = Math.min(N - 2, Math.floor(u)), f = Math.min(1, u - i); return x[i * st + off] * (1 - f) + x[(i + 1) * st + off] * f }
  const shape = (t) => {
    if (o.shape === 'lin') { for (let i = 0; i < n; i++) A[i] = at(m.Alin, t, 240, i, n) } else {
      for (const k of KEYS) art[k] = at(m[k], t, 480)
      shapeDiameters(art, n, dm); diametersToAreas(dm, A); for (let i = 0; i < n; i++) A[i] += 2.5e-5
    }
  }
  const c0 = process.cpuUsage()
  for (let s = 0; s < L; s += B) {
    const t = s + B - o.lag; shape(t); const v = at(m.velum, t, 240); const la = at(m.lat, t, 240); tr.target(A, v < 1e-4 ? 0 : v, la); if (tn) tn.target(A, v < 1e-4 ? 0 : v, la)
    let pl = (at(m.place, o.lag === 240 ? s : s + B / 2, 240) + 0.5) / m.n0 * n - 0.5; pl = Math.max(1, Math.min(n - 1, pl)); if (o.place === 'round') pl = Math.round(pl)
    if (tn) for (let i = 0; i < B; i++) { const q = s + i; tr.move((i + 1) / B); tn.move((i + 1) / B); tn.noiseStep(0, m.nt[q], pl); const a = tn.lipOut; tn.step(0, 0, 0)
      y[q] = 0.6 * (0.5 * (tr.step(m.src[q], 0, 0) + tr.step(m.src[q], 0, 0) + (a + tn.lipOut) * ACOUSTIC.outGain) + m.no[q] + m.bar[q]) } else
    for (let i = 0; i < B; i++) { const q = s + i; tr.move((i + 1) / B); y[q] = 0.6 * (0.5 * (tr.noiseStep(m.src[q], m.nt[q], pl) + tr.step(m.src[q], 0, 0)) + m.no[q] + m.bar[q]) }
  }
  const u = process.cpuUsage(c0); return { y, ms: (u.user + u.system) / 1000 }
}
if (js && process.argv[1].endsWith("render.mjs")) {
  const V = JSON.parse(js), all = readdirSync(dir).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4)).filter((i) => !ids || ids.split(',').includes(i))
  for (const v in V) { mkdirSync(`${out}/${v}`, { recursive: true }); let ms = 0, sec = 0
    for (const i of all) { const m = load(dir, i), r = render(m, V[v]); ms += r.ms; sec += m.T / 200; writeFileSync(`${out}/${v}/${i}.f32`, r.y); writeFileSync(`${out}/${v}/${i}.opt`, JSON.stringify({ ...OLD, ...V[v] })) }
    console.log(v, `${(sec * 1000 / ms).toFixed(1)} x real time`) }
}
