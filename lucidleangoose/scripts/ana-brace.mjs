import { trial } from './ana-sports.mjs'
import { readFileSync } from 'node:fs'
let seed = 799
const u = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
let elite = [{ p: JSON.parse(readFileSync('src/engine/ana/sports.json')).fall, score: 50 }]
for (let i = 0; i < 160; i++) {
  const p = elite[Math.floor(u() ** 2 * elite.length)].p.map((x, j) => x + (u() - 0.5) * [0.025, 14, 4, 6, 16, 14, 12, 1][j])
  let cost = 0,
    rs = []
  for (const push of [
    [0, 40],
    [0, 45],
    [-45, 0],
    [45, 0],
    [0, -45],
    [-40, 0],
    [0, -40],
    [40, 0],
  ]) {
    const [h, l, b, s] = trial('fall', p, 3.4, { push }).impact
    cost += h / 3000 + l / 140 + b / 10500 + s / 30 + Math.max(0, b - 16000) / 2200
    rs.push([Math.round(h), Math.round(b)])
    if (h > 4000 || b > 23500 || cost > elite[0].score + 4) break
  }
  if (rs.length < 8) continue
  if (cost < elite[0].score) console.log(i, cost, JSON.stringify(rs), JSON.stringify(p))
  elite.push({ p, score: cost })
  elite.sort((a, b) => a.score - b.score)
  elite = elite.slice(0, 6)
}
