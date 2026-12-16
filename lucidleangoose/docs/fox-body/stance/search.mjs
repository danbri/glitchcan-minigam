// random search, then local refinement around the best; 3 processes at a time
import { execFile } from 'node:child_process'
import { appendFileSync } from 'node:fs'
const EV = '/tmp/claude-0/s/318319656172/scratchpad/fox/evalone.mjs', LOG = process.argv[2]
const N = +(process.argv[3] || 60), PAR = 3
let seed = +(process.argv[4] || 7)
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const U = (a, b) => +(a + (b - a) * rnd()).toFixed(3)
function sample() {
  const o = {}
  o.touch = { at: 0.72, wait: 0.05, down: 1.8 }
  if (rnd() < 0.8) o.touch = { at: U(0.5, 0.9), wait: rnd() < 0.5 ? 0 : U(0, 0.06), down: U(0, 2) }
  if (rnd() < 0.7) o.swingServo = U(2, 15)
  if (rnd() < 0.6) o.swingNull = U(0, 0.3)
  o.lead = U(0, 0.2)
  o.peak = U(0.3, 0.6)
  o.lift = U(0.15, 0.4)
  o.swingReach = U(0.2, 0.5)
  if (rnd() < 0.4) o.release = U(0.5, 0.95)
  if (rnd() < 0.5) o.swingReflex = U(0.5, 1.5)
  o.reflex = U(0.3, 1)
  o.trunkDamping = U(10, 30)
  o.swingDamping = U(0, 6)
  return o
}
const run = (o) => new Promise((res) => execFile('node', [EV, JSON.stringify(o)], { cwd: '/home/user/glitchcan-minigam/lucidleangoose', maxBuffer: 1e7 }, (e, out) => {
  const line = (out || '').trim().split('\n').pop()
  try { const r = JSON.parse(line); appendFileSync(LOG, line + '\n'); res(r) } catch { appendFileSync(LOG, JSON.stringify({ over: o, error: String(e).slice(0, 200) }) + '\n'); res(null) }
}))
const BASE = process.env.BASE ? JSON.parse(process.env.BASE) : null
function perturb() {
  const o = JSON.parse(JSON.stringify(BASE))
  const k = Object.keys(o).filter((x) => x !== 'touch')
  for (const key of k) if (rnd() < 0.4) o[key] = +(o[key] * (0.8 + 0.4 * rnd())).toFixed(3)
  if (o.touch && rnd() < 0.5) for (const q of ['at', 'wait', 'down']) o.touch[q] = +(o.touch[q] * (0.85 + 0.3 * rnd())).toFixed(3)
  return o
}
const queue = BASE ? [BASE, ...Array.from({ length: N }, perturb)] : [{}, ...Array.from({ length: N }, sample)]
async function worker() { while (queue.length) await run(queue.shift()) }
await Promise.all(Array.from({ length: PAR }, worker))
