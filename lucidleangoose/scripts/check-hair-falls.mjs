// Ana falls for real (the solver of the push task) and lies still for 2 s: does her hair lie on the ground? 12 falls: four directions, three pushes.
// node scripts/check-hair-falls.mjs [folder: lucidleangoose of another version]   Lessons: skill faces, "Hair on the ground". Record: docs/people-body/hair.md.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { hairModel } from './hair-model.mjs'

const folder = resolve(process.argv[2] ?? new URL('..', import.meta.url).pathname), { Motion, POINTS: P } = await import(pathToFileURL(folder + '/docs/studies/faces/hair.js')), h = 1 / 60
const DIRECTIONS = { front: [1, 0], back: [-1, 0], right: [0, 1], left: [0, -1] }, PUSHES = [50, 60, 70] // N s; +x is in front of her, +z at her right side
const wasm = readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url))

/** The head and the chest of her body in a fall: [H, C] at 60 a second, until she lay still for 2 s (or 9 s), and the time when the head came to rest. */
export async function fall([x, z], size) {
  const w = (await WebAssembly.instantiate(wasm, {})).instance.exports, NB = 17
  w.ana_who(0); w.ana_body(2); w.ana_stand(1); w.ana_steps(0); w.ana_tick(120); w.ana_push(x * size, z * size)
  const rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map((k) => w.ana_rest(b, k))), film = []; let still = 0
  const link = (l, b) => { const o = 12 * b, r = rest[b], v = (k) => l[o + k] - l[o + 3 + 3 * k] * r[0] - l[o + 4 + 3 * k] * r[1] - l[o + 5 + 3 * k] * r[2]; return [l[o + 3], l[o + 6], l[o + 9], 0, l[o + 4], l[o + 7], l[o + 10], 0, l[o + 5], l[o + 8], l[o + 11], 0, v(0), v(1), v(2), 1] }
  for (let k = 0; k < 540 && still < 2; k++) {
    const at = w.ana_tick(4), s = new Float32Array(w.memory.buffer, at, 512).slice(), l = s.subarray(4, 4 + 12 * NB), H = link(l, 16), was = film.at(-1)?.[0]
    const move = was ? Math.hypot(...[0, 1, 2].map((q) => H[12 + q] + H[4 + q] * 1.6 - was[12 + q] - was[4 + q] * 1.6)) / h : 1; still = s[1] > 0 && move < 0.02 ? still + h : 0; film.push([H, link(l, 1)])
  }
  return film
}
/** Hair in a fall. Returns numbers in mm and %. */
export async function lies(model, film, every = 24) {
  const { g, strand } = model, m = new Motion(g); m.floor = 0; let was = null, cost = 0; const shake = []
  for (const [k, [H, C]] of film.entries()) {
    const t0 = performance.now(); m.step(h, H, C, [0, 0, 0], 0); cost += performance.now() - t0
    if (k >= film.length - 60) { let far = 0; const now = new Float32Array(m.out.length); for (let o = 0; o < now.length; o += 3) for (let r = 0; r < 3; r++) now[o + r] = H[r] * m.out[o] + H[4 + r] * m.out[o + 1] + H[8 + r] * m.out[o + 2] + H[12 + r]; if (was) { const d = []; for (let o = 0; o < now.length; o += 3) d.push(Math.hypot(now[o] - was[o], now[o + 1] - was[o + 1], now[o + 2] - was[o + 2]) * 1000); d.sort((a, b) => a - b); shake.push(d[Math.floor(0.99 * d.length)]) } was = now }
  }
  const [H] = film.at(-1), up = [H[1], H[5], H[9]], pose = { G: { ...g, rest: m.out }, lie: [...up, H[13]] }, free = { ...pose, lie: null }, y = (p) => p[0] * up[0] + p[1] * up[1] + p[2] * up[2] + H[13]
  let all = 0, under = 0, deep = 0, bare = 0, inside = 0, stands = 0, near = 0, low = 1, clamped = 1, lying = 0; const round = new Float32Array(12), c = g.centre, axis = (r, p) => H[r] * p[0] + H[4 + r] * p[1] + H[8 + r] * p[2]
  for (let n = 0; n < g.N; n += every) {
    const end = (g.b[8 * n + 7] / 255) * g.clumps[16 * g.a[4 * n + 3] + 7]
    for (let k = 1; k <= 12; k++) {
      const t = (k / 12) * end, q = strand(pose, n, t), v = y(q.p), u = y(strand(free, n, t).p), d = g.head.at(...q.p), rise = (y(q.next) - v) / (Math.hypot(...q.p.map((a, i) => q.next[i] - a)) || 1)
      all++; under += v < 0; deep += v < -0.003; bare += u < -0.003; inside += d < -0.003 - 0; low = Math.min(low, v); clamped = Math.min(clamped, u); if (v < 0.12 && d > 0.012) { near++; stands += rise > 0.5; const e = q.p.map((a, i) => a - c[i]), X = axis(0, e), Z = axis(2, e); if (v < 0.06 && Math.hypot(X, Z) > 0.1) { round[Math.floor((Math.atan2(Z, X) / 6.2832 + 0.5) * 11.999)]++; lying++ } }
    }
  }
  const o = { under: (100 * under) / all, 'more than 3 mm under': (100 * deep) / all, lowest: 1000 * low, 'guides alone, more than 3 mm under': (100 * bare) / all, 'lowest of these': 1000 * clamped, 'in the head': (100 * inside) / all, 'points up': (100 * stands) / Math.max(1, near), 'twelfths of the circle with hair': round.filter((n) => n > 0.02 * lying).length, 'shake, mm in a picture': Math.max(...shake), 'ms a picture': cost / film.length }
  return { o, m, H, pose }
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const model = await hairModel(folder), list = []
  for (const [name, d] of Object.entries(DIRECTIONS)) for (const size of PUSHES) { const film = await fall(d, size), { o, H } = await lies(model, film); list.push(o); console.log(name.padEnd(6), size, (film.length / 60).toFixed(1) + ' s', 'head up ' + [H[1], H[5], H[9]].map((v) => v.toFixed(2)).join(' '), 'y ' + (H[13] + 1.6 * H[5]).toFixed(3), Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(2)).join('; ')) }
}
