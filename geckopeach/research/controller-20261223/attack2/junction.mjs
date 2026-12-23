// T2: a pressure source in series at a junction (my own algebra): p_right - p_left = P, flow equal on both sides. With no other wave: right-going p = P A1/(A1+A2), left-going p = -P A2/(A1+A2).
// One step of the engine's Tract with only the source, against this, for random areas and places.  node junction.mjs
import { Tract, TRACT_KNOBS } from '../../../src/tract-core.js'
let s = 1; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647)
for (const ex of [0, 1]) { TRACT_KNOBS.noiseExact = ex; let w = 0, wf = 0, N = 0
  for (let q = 0; q < 400; q++) { const n = 46, t = new Tract(n, 48000, {}), A = Array.from({ length: n }, () => 0.03 + 6 * rnd() ** 3); t.setAreas(A, 0, 0); t.interpolate(1)
    const no = new Set([t.velumAt, t.sideAt, t.latAt, ...t.wj]); let i; do i = 2 + Math.floor(rnd() * (n - 3)); while (no.has(i))
    t.step(0, 1, i); const g = (j) => (t.perSection ? t.gs[j] : t.loss), pr = t.R[i] / g(i) / Math.sqrt(A[i]), pl = t.L[i - 1] / g(i - 1) / Math.sqrt(A[i - 1]), a1 = A[i - 1], a2 = A[i]
    w = Math.max(w, Math.abs(pr - a1 / (a1 + a2)), Math.abs(pl + a2 / (a1 + a2))); wf = Math.max(wf, Math.abs(A[i] * pr + A[i - 1] * pl) / (A[i] * Math.abs(pr) + A[i - 1] * Math.abs(pl))); N++ }
  console.log('noiseExact', ex, 'n', N, 'largest error of the pressure waves (source = 1)', w.toExponential(2), ' largest break of the flow (0 to 1)', wf.toExponential(2)) }
