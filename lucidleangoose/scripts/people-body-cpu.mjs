// CPU of the near people on the shared body engine (person-body.js) in Node, no GPU: Drift City's market crowd at
// market_1 as the page mounts it (mountTitanCrowd), the eye in the aisle (as tests/crowd-motion.test.js), at the
// quest, phone and desktop tiers; 72 Hz steps, 60 s measured after 10 s. Prints the crowd system's ms a frame
// (median, p95), the near band (stats.bandMs: poses, bodies, secondary physics, contacts), the bodies' own ms a
// frame, the near people and the bodies (mean), and the ms a body a frame.
//   node scripts/people-body-cpu.mjs [--seconds 60] [--out file.json]
// Run the same file in a checkout of an older commit for the before numbers (no bodies there: bodies 0).
// Record: docs/people-body-20261216.md. Skill: goose-crowds.
import { writeFileSync } from 'node:fs'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS, planBlock } from '../src/worlds/titan-city-plan.js'
import { mountTitanCrowd } from '../src/worlds/titan-crowd.js'
import { onSphere } from '../src/worlds/titan-terrain.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i > 0 ? process.argv[i + 1] : d
}
const SECONDS = +arg('seconds', 60)
const gen = createDriftGen()
const S0 = BLOCK_LOTS * gen.C
const pl = { x: -221, z: 48.4 }
let m = null
for (let i = -1; i <= 1; i++)
  for (let j = -1; j <= 1; j++)
    for (const sg of planBlock(gen, Math.floor(pl.x / S0) + i, Math.floor(pl.z / S0) + j, { tubes: false }).signs)
      if (sg.kind === 'lanterns' && (!m || Math.hypot(sg.x - pl.x, sg.z - pl.z) < Math.hypot(m.x - pl.x, m.z - pl.z))) m = sg
const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
const rows = {}
console.log('tier      median    p95   band  bodies_ms  near  bodies  ms_a_body  made_a_s')
for (const tier of ['quest', 'phone', 'desktop']) {
  const camera = new PerspectiveCamera(55, 390 / 844, 0.05, 8000)
  globalThis.player = { camera, canvas: { clientHeight: 844, height: 844 } }
  const root = new Group()
  root.scale.setScalar(0.1)
  const crowd = mountTitanCrowd({ renderedBy: 'webgpu' }, { gen, root, heightAt: () => 0, clock: { look: 'day' }, tier, scale: 0.1, start: [pl.x, pl.z] })
  camera.position.fromArray(onSphere(m.x - 15.5, m.z + 1.3, 2.6)).multiplyScalar(0.1)
  camera.lookAt(new Vector3().fromArray(onSphere(m.x + 6, m.z + 0.2, 1.5)).multiplyScalar(0.1))
  camera.updateMatrixWorld()
  const ms = [], band = []
  let bodyMs = 0, near = 0, bodies = 0, made = 0, n = 0
  for (let f = 0; f < 72 * (SECONDS + 10); f++) {
    // BODIES=0: the planner pose only, an A/B in one build
    if (process.env.BODIES && crowd.facade.system) crowd.facade.system.lod.bodies = Number(process.env.BODIES)
    const a = performance.now()
    crowd.update(1 / 72)
    const t = performance.now() - a
    if (f < 72 * 10) continue
    const s = crowd.facade.system.stats
    ms.push(t)
    band.push(s.bandMs)
    bodyMs += s.bodyMs ?? 0
    near += s.near
    bodies += s.bodies ?? 0
    made += s.bodiesMade ?? 0
    n++
  }
  crowd.dispose?.()
  ms.sort((x, y) => x - y)
  band.sort((x, y) => x - y)
  const r = { median: q(ms, 0.5), p95: q(ms, 0.95), band: q(band, 0.5), bodiesMs: bodyMs / n, near: near / n, bodies: bodies / n, madePerS: (made * 72) / n }
  r.msABody = r.bodies > 0 ? r.bodiesMs / r.bodies : 0
  rows[tier] = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, +v.toFixed(3)]))
  const f2 = (v, w = 7) => v.toFixed(2).padStart(w)
  console.log(tier.padEnd(8) + f2(r.median) + f2(r.p95) + f2(r.band) + f2(r.bodiesMs, 10) + f2(r.near, 6) + f2(r.bodies, 8) + f2(r.msABody, 10) + f2(r.madePerS, 10))
}
const f = arg('out', null)
if (f) writeFileSync(f, JSON.stringify({ date: new Date().toISOString(), seconds: SECONDS, node: process.version, rows }, null, 1) + '\n')
