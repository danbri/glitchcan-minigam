// The wavenumber of a Turing pattern, for the hair shader (field-shader.js,
// finish 9 'hair'): a Gray-Scott reaction-diffusion run in the labyrinth regime
// (Pearson 1993: Du = .16, Dv = .08, F = .037, k = .06, dt = 1) on a periodic
// 96 x 96 grid, then the radial power spectrum of v. The shader sums plane waves
// on the ring of the peak (the linear stage of the instability) and rescales the
// grid so that one period is .9 m on the giant: k_c = 2 pi / .9 = 7 rad/m.
//   node scripts/fields/turing-kc.mjs
// Docs: docs/crumble-c-anatomy-20261215.md.
const N = 96,
  steps = 8000
const Du = 0.16,
  Dv = 0.08,
  F = 0.037,
  K = 0.06
let u = new Float64Array(N * N).fill(1),
  v = new Float64Array(N * N)
let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
for (let i = 0; i < 40; i++) {
  const cx = Math.floor(rand() * N),
    cy = Math.floor(rand() * N)
  for (let y = -3; y <= 3; y++)
    for (let x = -3; x <= 3; x++) {
      const j = ((cy + y + N) % N) * N + ((cx + x + N) % N)
      u[j] = 0.5
      v[j] = 0.25
    }
}
let u2 = new Float64Array(N * N),
  v2 = new Float64Array(N * N)
for (let s = 0; s < steps; s++) {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x
      const l = y * N + ((x + N - 1) % N),
        r = y * N + ((x + 1) % N),
        t = ((y + N - 1) % N) * N + x,
        b = ((y + 1) % N) * N + x
      const lu = u[l] + u[r] + u[t] + u[b] - 4 * u[i],
        lv = v[l] + v[r] + v[t] + v[b] - 4 * v[i]
      const uvv = u[i] * v[i] * v[i]
      u2[i] = u[i] + Du * lu - uvv + F * (1 - u[i])
      v2[i] = v[i] + Dv * lv + uvv - (F + K) * v[i]
    }
  ;[u, u2] = [u2, u]
  ;[v, v2] = [v2, v]
}
let mean = 0
for (const x of v) mean += x / (N * N)
// radial power spectrum by a direct DFT (rows, then columns)
const re = new Float64Array(N * N),
  im = new Float64Array(N * N)
const cosT = Array.from({ length: N }, (_, k) => Math.cos((2 * Math.PI * k) / N)),
  sinT = Array.from({ length: N }, (_, k) => Math.sin((2 * Math.PI * k) / N))
for (let y = 0; y < N; y++)
  for (let k = 0; k < N; k++) {
    let a = 0,
      b = 0
    for (let x = 0; x < N; x++) {
      const val = v[y * N + x] - mean,
        m = (k * x) % N
      a += val * cosT[m]
      b -= val * sinT[m]
    }
    re[y * N + k] = a
    im[y * N + k] = b
  }
const power = new Float64Array(N)
const count = new Float64Array(N)
for (let k = 0; k < N; k++)
  for (let ky = 0; ky < N; ky++) {
    let a = 0,
      b = 0
    for (let y = 0; y < N; y++) {
      const m = (ky * y) % N
      a += re[y * N + k] * cosT[m] + im[y * N + k] * sinT[m]
      b += im[y * N + k] * cosT[m] - re[y * N + k] * sinT[m]
    }
    const fx = k > N / 2 ? k - N : k,
      fy = ky > N / 2 ? ky - N : ky
    const ring = Math.round(Math.hypot(fx, fy))
    if (ring < N / 2) {
      power[ring] += a * a + b * b
      count[ring]++
    }
  }
let best = 1
for (let r = 2; r < N / 2; r++) if (power[r] / count[r] > power[best] / count[best]) best = r
const period = N / best
const range = [Math.min(...v), Math.max(...v)].map((x) => +x.toFixed(3))
console.log(
  JSON.stringify({ grid: N, steps, v: range, peakRing: best, periodCells: +period.toFixed(2), kcPerCell: +((2 * Math.PI) / period).toFixed(3), shader: { periodMetres: 0.9, kcPerMetre: +((2 * Math.PI) / 0.9).toFixed(2) } }),
)
