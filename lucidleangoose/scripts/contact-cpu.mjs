// The steady CPU of the contact layer (engine/contact.js) at 1, 10, 100 and 1,000 bodies, on the static field of
// #moglob round Canary Wharf (the London world's footprints and park trees from public/london): bodies walk at
// 1.4 m/s in a 400 m square round the eye, one step a frame at 72 Hz, warm code. Two near bands: every body near
// (the worst case) and the default 120 m. Prints a JSON table.
// Run: node scripts/contact-cpu.mjs [--frames 400]. docs/agent-physics-20261215.md, section 1.
import fs from 'node:fs'
import { createContactWorld, StaticField } from '../src/engine/contact.js'

const ROOT = new URL('..', import.meta.url).pathname
const frames = Number(process.argv[process.argv.indexOf('--frames') + 1]) || 400
const map = JSON.parse(fs.readFileSync(ROOT + 'public/london/map.json'))
const ctx = JSON.parse(fs.readFileSync(ROOT + 'public/london/context.json'))
const statics = new StaticField({ cell: 4 })
const centre = [-30, 140]
const inside = (x, z) => (x - centre[0]) ** 2 + (z - centre[1]) ** 2 < 1300 ** 2
for (const b of map.buildings)
  if (inside(b[4][0] / 10, b[4][1] / 10))
    statics.addRing(
      b[4].map((v) => v / 10),
      0.4,
      null,
      'building',
    )
for (const b of ctx.buildings ?? [])
  if (inside(b[2][0] / 10, b[2][1] / 10))
    statics.addRing(
      b[2].map((v) => v / 10),
      0.4,
      null,
      'building',
    )
for (const [p] of map.parks)
  for (let i = 0; i < p.length; i += 2)
    if (inside(p[i] / 10, p[i + 1] / 10))
      statics.addCircle(p[i] / 10, p[i + 1] / 10, 0.4, null, 'trunk', 8)

let seed = 7
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const kinds = ['person', 'person', 'person', 'fox', 'cab', 'parkie']
function run(n, nearRadius) {
  const world = createContactWorld({ statics, nearRadius })
  const bodies = []
  if (n >= 1) bodies.push(world.add({ id: 'crumble', kind: 'crumble', x: centre[0], z: centre[1] }))
  for (let i = bodies.length; i < n; i++) {
    const a = rand() * Math.PI * 2
    bodies.push(
      world.add({
        id: 'b' + i,
        kind: kinds[i % kinds.length],
        x: centre[0] + (rand() - 0.5) * 400,
        z: centre[1] + (rand() - 0.5) * 400,
        yaw: a,
      }),
    )
  }
  const eye = [centre[0], 1.7, centre[1]]
  const ms = []
  let events = 0,
    near = 0
  for (let f = 0; f < frames; f++) {
    for (const b of bodies) {
      const v = b.kind === 'crumble' ? 3.8 : b.kind === 'cab' ? 8 : 1.4
      b.yaw += (rand() - 0.5) * 0.05
      b.vx = Math.sin(b.yaw) * v
      b.vz = Math.cos(b.yaw) * v
      b.x += b.vx / 72
      b.z += b.vz / 72
      // keep them in the square
      if (Math.abs(b.x - centre[0]) > 200 || Math.abs(b.z - centre[1]) > 200) b.yaw += Math.PI
    }
    const t = performance.now()
    world.step(1 / 72, { eye })
    if (f >= frames / 4) {
      ms.push(performance.now() - t)
      events += world.stats.events
      near += world.stats.near
    }
  }
  ms.sort((a, b) => a - b)
  const q = (p) => +ms[Math.floor(p * (ms.length - 1))].toFixed(4)
  return {
    bodies: n,
    nearRadius,
    near: Math.round(near / ms.length),
    median_ms: q(0.5),
    p95_ms: q(0.95),
    events_per_frame: +(events / ms.length).toFixed(2),
  }
}
const rows = []
for (const nearRadius of [Infinity, 120])
  for (const n of [1, 10, 100, 1000]) rows.push(run(n, nearRadius))
console.log(JSON.stringify({ statics: statics.size, frames, node: process.version, rows }, null, 1))
