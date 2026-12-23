// SUPERSEDED by ../../tract/controls.py and live.mjs (the mouth comes 5 ms late here; docs/geckopeach-tract-20261223.md).
// The fitted shapes and sources through the engine's own time-domain Tract (src/tract-core.js).  node td_render.mjs <in.bin> <out.f32>
import { readFileSync, writeFileSync } from 'node:fs'
import { Tract, ACOUSTIC } from '../../../../src/tract-core.js'
const b = readFileSync(process.argv[2]); const d = new Float32Array(b.buffer, b.byteOffset, b.length / 4)
const T = d[0], n = d[1], L = T * 240
let p = 2; const take = (k) => d.subarray(p, (p += k))
const A = take(T * n), velum = take(T), lat = take(T), place = take(T), src = take(L), nt = take(L), no = take(L)
const tr = new Tract(n, 48000, {})
const y = new Float32Array(L)
const t0 = process.cpuUsage()
for (let k = 0; k < T; k++) {
  tr.setAreas(A.subarray(k * n, k * n + n), velum[k] < 1e-4 ? 0 : velum[k], lat[k])
  for (let i = 0; i < 240; i++) {
    const s = k * 240 + i
    tr.interpolate((i + 1) / 240)
    y[s] = 0.6 * (0.5 * (tr.step(src[s], nt[s], place[k]) + tr.step(src[s], 0, 0)) + no[s])
  }
}
const u = process.cpuUsage(t0), ms = (u.user + u.system) / 1000
writeFileSync(process.argv[3], y)
console.log(`${n} sections, ${(L / 48000).toFixed(2)} s of sound in ${ms.toFixed(0)} ms of CPU time, ${(L / 48 / ms).toFixed(1)} x real time (one core)`)
