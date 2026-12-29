// Episodic cross-entropy search on the exact browser solver.
import { readFileSync } from 'node:fs'
const module = new WebAssembly.Module(readFileSync('docs/studies/ana-push/walk-paths.wasm'))
const seeds = {
  run: [
    1.38, 0.14, 0.32, 0.05, 0.48, 0.24, 0.34, -0.15, 0.13, 0.21, 0.25, 370, 18, -0.82, 0.11, 0.09, 0.6, 0.15, 0.005, 410, 13,
    230, 0.24, 0.45,
  ],
  fall: [0.82, 12, 4, 0, 12, 8, 5, 1],
  box: [0.72, 0.67, 0.99, 0.21, 0.1, 2.25, 2, 24, 18, 8],
}
export const scales = {
  run: [
    0.12, 0.09, 0.1, 0.13, 0.12, 0.15, 0.14, 0.1, 0.09, 0.12, 0.12, 75, 5, 0.4, 0.09, 0.075, 0.3, 0.1, 0.045, 80, 4, 42, 0.23,
    0.16,
  ],
  fall: [0.045, 18, 6, 9, 25, 22, 14, 0.6],
  box: [0.08, 0.16, 0.21, 0.1, 0.18, 0.22, 0.23, 12, 8, 5],
}
export const limits = {
  run: [
    [1.12, 1.9],
    [-0.2, 0.65],
    [0.09, 0.85],
    [-0.45, 0.55],
    [0.13, 1.1],
    [-0.55, 0.8],
    [-0.3, 0.95],
    [-0.52, 0.46],
    [-0.48, 0.4],
    [-0.4, 0.4],
    [-0.45, 0.5],
    [140, 680],
    [7, 45],
    [-2, 2],
    [-0.25, 0.45],
    [-0.2, 0.45],
    [-0.8, 2],
    [-0.45, 0.55],
    [-0.13, 0.22],
    [115, 760],
    [4, 37],
    [50, 380],
    [0, 1],
    [0.12, 0.85],
  ],
  fall: [
    [0.62, 0.96],
    [-35, 55],
    [-12, 22],
    [-24, 27],
    [-50, 90],
    [-55, 90],
    [-38, 40],
    [0, 4],
  ],
  box: [
    [0.53, 0.92],
    [0.3, 1.4],
    [0.4, 1.6],
    [0.04, 0.6],
    [-0.4, 0.8],
    [1.7, 2.5],
    [1.3, 2.6],
    [8, 62],
    [8, 44],
    [-6, 25],
  ],
}
export function trial(
  kind,
  p,
  seconds,
  { brake, at = Infinity, brace, trace = false, push = [0, 0], strength = 1, stop = Infinity } = {},
) {
  const w = new WebAssembly.Instance(module, {}).exports
  w.ana_body(2)
  w.ana_stand(strength)
  const ptr = kind === 'fall' ? w.brace_policy() : w.drill_policy()
  new Float64Array(w.memory.buffer, ptr, p.length).set(p)
  if (brace) {
    const b = w.brace_policy()
    new Float64Array(w.memory.buffer, b, 8).set(brace)
  }
  w.drill_mode({ box: 2, run: 1, fall: 0 }[kind])
  let flight = 0,
    longest = 0,
    air = 0,
    steps = 0,
    last = -1,
    slip = 0,
    side = 0,
    x = 0,
    up = true,
    t = 0,
    score = 0,
    loaded = 0,
    low = 0
  const reaches = [0, 0],
    lift = [0, 0]
  const stride = kind === 'run' ? 1 : 4,
    hz = 240 / stride
  for (let i = 0; i < seconds * hz; i++) {
    if (i === Math.round(0.6 * hz)) w.ana_push(...push)
    if (brake && i === Math.round(at * hz)) new Float64Array(w.memory.buffer, w.drill_policy(), brake.length).set(brake)
    if (i === Math.round(stop * hz)) w.drill_mode(0)
    const offset = w.ana_tick(stride),
      s = new Float32Array(w.memory.buffer, offset, 512)
    t = (i + 1) / hz
    if (!s[3]) return { score: -1000, up: false }
    up = up && !s[1]
    const loads = [w.walk_load(0), w.walk_load(1)]
    if (trace && i % Math.round(hz / 10) === 0)
      console.log(
        t.toFixed(2),
        ...Array.from([s[4], s[5], s[6], s[20], s[148], s[149], s[184], s[185]], (v) => v.toFixed(2)),
        loads.map(Math.round),
      )
    if (kind === 'fall') continue
    if (!up || s[5] < 0.76 || Math.abs(s[6]) > 0.65) {
      up = false
      break
    }
    side = Math.max(side, Math.abs(s[6]))
    x = Math.min(s[4], 0.5 * (s[148] + s[184]) + 0.04)
    slip += w.walk_slip() / hz
    if (kind === 'box') {
      for (const [n, arm] of [
        [0, 4],
        [1, 9],
      ]) {
        const j = 4 + 12 * arm
        const dx = s[j] + (n ? 0.265 * s[j + 4] * -1 : 0) - s[16],
          dy = s[j + 1] - (n ? 0.265 * s[j + 7] : 0)
        const phase = Math.max(0, t - 0.55) / p[0]
        const hit = Math.floor(phase) % 2 === n ? Math.sin(Math.PI * phase) ** 4 : 0
        reaches[n] = Math.max(reaches[n], dx)
        score -= (Math.abs(dx - (0.25 + 0.34 * hit)) + 1.5 * Math.abs(dy - 1.47)) / hz
      }
      continue
    }
    if (loads[0] + loads[1] < 1) {
      air++
      longest = Math.max(longest, air)
    } else {
      if (air >= 6) flight++
      air = 0
    }
    for (let n = 0; n < 2; n++) {
      if (loads[n] < 10) lift[n]++
      else if (loads[n] > 120) {
        if (lift[n] >= 14 && n !== last) {
          steps++
          last = n
        }
        lift[n] = 0
      }
    }
    loaded += Number(Math.max(...loads) > 120) / hz
    low += Math.max(0, 0.86 - s[5]) / hz
    score += (1.1 - 1.4 * Math.abs(s[6]) - 0.45 * Math.abs(s[20])) / hz
  }
  const impact = Array.from(new Float64Array(w.memory.buffer, w.impact(), 4))
  if (kind === 'fall') {
    const [peak, impulse, body, spin] = impact
    score = -(peak / 3000 + impulse / 20 + body / 18000 + spin / 30)
  } else if (kind === 'box') score += t * 2 - 3 * side - 2 * slip + Math.min(...reaches)
  else
    score +=
      Math.min(x, 2.7 * t) * 4 + 0.42 * steps + 0.57 * Math.min(flight, steps) - 1.6 * slip - 2 * side - 6 * low + (up ? 4 : 0)
  return { score, up, t, x, side, steps, flight, longest: longest / hz, slip, loaded, impact, reaches }
}
if (process.argv[1]?.endsWith('ana-sports.mjs')) {
  const kind = process.argv[2] || 'run'
  let mean = process.env.INIT ? JSON.parse(process.env.INIT) : seeds[kind],
    sd = scales[kind].map((x) => x * Number(process.env.WIDTH || 1))
  let seed = Number(process.env.SEED || 89123)
  const u = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u())
  const dirs = [
    [45, 0],
    [-45, 0],
    [0, 45],
    [0, -45],
  ]
  if (!process.argv[3])
    console.log(trial(kind, mean, Number(process.env.TIME || 4), { trace: true, push: kind === 'fall' ? dirs[0] : [0, 0] }))
  let champion = null
  for (let g = 0; g < Number(process.argv[3]); g++) {
    const seconds = kind === 'fall' ? 3 : kind === 'box' ? 3.6 : Number(process.env.TIME || Math.min(7, 2.3 + 0.066 * g))
    const pop = []
    for (let k = 0; k < 14; k++) {
      const parent = champion && k < 8 ? champion : mean
      const p = parent.map((m, i) =>
        Math.min(limits[kind][i][1], Math.max(limits[kind][i][0], m + (k ? sd[i] * normal() * (k < 5 ? 0.1 : 1) : 0))),
      )
      const trials = (kind === 'fall' ? dirs : [[0, 0]]).map((push) => trial(kind, p, seconds, { push }))
      const score = trials.reduce((a, r) => a + r.score, 0) / trials.length + Math.min(...trials.map((r) => r.score)) * 0.25
      pop.push({ p, score, r: trials[0] })
    }
    pop.sort((a, b) => b.score - a.score)
    const best = pop[0],
      r = best.r
    champion = best.p
    console.log(
      g,
      best.score.toFixed(4),
      r.t.toFixed(2),
      r.x.toFixed(2),
      r.steps,
      r.flight,
      r.slip.toFixed(2),
      JSON.stringify(best.p),
    )
    const top = pop.slice(0, 4)
    mean = mean.map((v, i) => {
      const avg = top.reduce((a, b) => a + b.p[i], 0) / top.length
      const dev = Math.sqrt(top.reduce((a, b) => a + (b.p[i] - avg) ** 2, 0) / top.length)
      sd[i] = 0.35 * sd[i] + 0.65 * dev + 0.024 * scales[kind][i]
      return 0.15 * v + 0.85 * avg
    })
  }
}
