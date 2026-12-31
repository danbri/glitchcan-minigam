import { trial } from './ana-sports.mjs'
import { readFileSync } from 'node:fs'
const { fall: brace } = JSON.parse(readFileSync('src/engine/ana/sports.json'))
const p = JSON.parse(readFileSync(process.argv[3], 'utf8').split('\n')[+process.argv[2]].split(' ').at(-1))
let seed = 895 + Number(process.argv[2]),
  top = []
const u = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const sd = [
  0.05, 0.12, 0.13, 0.12, 0.16, 0.18, 0.16, 0.12, 0.1, 0.13, 0.12, 65, 4, 0.35, 0.08, 0.05, 0.3, 0.08, 0.03, 80, 3, 36, 0.17,
  0.14,
]
for (let i = 0; i < Number(process.argv[4] || 450); i++) {
  const parent = top[Math.floor(u() ** 2 * top.length)]
  const fresh = i < 40 || u() < 0.15
  const a = fresh ? p : parent.brake
  const spread = fresh ? 1.5 : u() ** 2 * 0.6 + 0.002
  const brake = a.map((v, j) => (u() < 0.35 ? v : v + sd[j] * spread * (u() - 0.5)))
  const at = fresh ? Math.round((1.3 + u() * 1.05) * 240) / 240 : parent.at
  const stop = Math.round(240 * (fresh ? at + 0.28 + u() * 0.85 : parent.stop + 0.5 * spread * (u() - 0.5))) / 240
  if (stop <= at + 0.1) continue
  const r = trial('run', p, stop + 4, { brace, brake, at, stop })
  const score = r.x + 2.4 * r.flight + 0.18 * r.steps + Math.min(r.t, stop + 1.5) - 2 * r.side - 3 * r.slip + (r.up ? 7 : 0)
  if (!top.length || score > top[0].score)
    console.log(i, score, at, stop, r.up, r.t, r.flight, r.steps, r.x, r.slip, JSON.stringify(brake))
  top.push({ score, brake, at, stop })
  top.sort((x, y) => y.score - x.score)
  top = top.slice(0, 6)
}
