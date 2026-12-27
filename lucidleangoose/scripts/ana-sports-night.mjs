// One worker. Save candidates outside the app and keep the shipped controllers fixed.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { trial, scales, limits } from './ana-sports.mjs'
const file = process.argv[2],
  end = Number(process.argv[3]) * 1000
if (!file || !Number.isFinite(end)) throw Error('Supply a candidate path and an end time in Unix seconds')
const initial = JSON.parse(readFileSync('src/engine/ana/sports.json'))
const state = existsSync(file) ? JSON.parse(readFileSync(file)) : { n: 0, seed: 78124, elite: {} }
const u = () => (state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0) / 4294967296
function mutate(kind, p, width) {
  const k = kind === 'brake' ? 'run' : kind
  return p.map((x, j) => {
    const [lo, hi] = limits[k][j]
    return u() < 0.4 ? x : Math.max(lo, Math.min(hi, x + width * scales[k][j] * (u() + u() - 1)))
  })
}
function score(kind, p) {
  const results = []
  if (kind === 'run') {
    const options = { brace: initial.fall, at: p.at, brake: p.brake, stop: p.stop }
    for (const strength of [1, 0.99, 1.01]) {
      const r = trial(kind, p.run, Math.max(7, p.stop + 3), { ...options, strength })
      if (!Number.isFinite(r.x)) return -1000
      results.push(
        (r.up ? 7 : 0) + 2 * Math.min(3, r.x) + 0.14 * Math.min(16, r.steps) + Math.min(5, r.flight) - 3 * r.slip - 2 * r.side,
      )
      if (strength === 1 && (!r.up || r.flight < 2 || r.steps < 6)) return -1000
    }
  } else if (kind === 'fall') {
    for (const push of [
      [45, 0],
      [-45, 0],
      [0, 45],
      [0, -45],
      [40, 0],
      [-40, 0],
      [0, 40],
      [0, -40],
    ]) {
      const r = trial(kind, p.fall, 4, { push })
      if (!r.impact) return -1000
      const [head, impulse, body, spin] = r.impact
      results.push(-head / 1500 - impulse / 110 - body / 10000 - Math.max(0, body - 16000) / 2300 - spin / 18)
    }
  } else {
    for (const push of [
      [0, 0],
      [0, 6],
      [0, -6],
    ]) {
      const r = trial(kind, p.box, 5, { push, brace: initial.fall })
      if (!r.up || Math.min(...r.reaches) < 0.4) return -1000
      results.push(r.score)
    }
  }
  return results.reduce((a, b) => a + b) / results.length + 0.4 * Math.min(...results)
}
while (Date.now() < end) {
  const kind = ['run', 'run', 'fall', 'run', 'box', 'run'][state.n++ % 6]
  const group = (state.elite[kind] ??= [])
  const parent = group.length ? group[Math.floor(u() ** 2 * group.length)].p : initial
  const p = structuredClone(parent)
  if (group.length) {
    const width = kind === 'run' ? 0.0001 + 0.12 * u() ** 4 : 0.01 + 0.55 * u() ** 2
    const part = kind === 'run' && u() < 0.66 ? 'brake' : kind
    p[part] = mutate(part, p[part], width)
    if (kind === 'run' && u() < 0.3) p.stop = Math.max(p.at + 0.1, Math.min(8, p.stop + (Math.floor(u() * 12) - 4) / 240))
  }
  const reward = score(kind, p)
  if (!group.length || reward > group[0].reward) console.log(state.n, kind, reward)
  if (reward > -1000) {
    group.push({ reward, p })
    group.sort((a, b) => b.reward - a.reward)
    group.splice(6)
  }
  writeFileSync(file + '.partial', JSON.stringify(state))
  renameSync(file + '.partial', file)
}
