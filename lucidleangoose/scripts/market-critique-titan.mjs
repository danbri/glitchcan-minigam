// Drift City's market (#titancity?place=market_1, phone tier) measured in Node for the second critique in
// docs/market-critique-20261216.md: the head's yaw against the body's heading (all kinds, walking and standing),
// how fast the body's heading and a carried box turn and how sharply the turn starts (angular acceleration), the
// carry pose's change a frame, and the share of people by kind. Set up as scripts/crowd-motion.mjs.
//   node scripts/market-critique-titan.mjs [seconds=60] [--json out.json]
// Skill: goose-crowds.
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS, planBlock } from '../src/worlds/titan-city-plan.js'
import { mountTitanCrowd } from '../src/worlds/titan-crowd.js'
import { onSphere } from '../src/worlds/titan-terrain.js'
import { J } from '../src/engine/characters/gait.js'
import { personSignals } from '../src/engine/characters/person-field.js'
import { writeFileSync } from 'node:fs'

const secs = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 60)
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null
const deg = 180 / Math.PI
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const gen = createDriftGen()
const S0 = BLOCK_LOTS * gen.C
const pl = { x: -221, z: 48.4 }
let m = null
for (let i = -1; i <= 1; i++)
  for (let j = -1; j <= 1; j++)
    for (const sg of planBlock(gen, Math.floor(pl.x / S0) + i, Math.floor(pl.z / S0) + j, { tubes: false }).signs)
      if (sg.kind === 'lanterns' && (!m || Math.hypot(sg.x - pl.x, sg.z - pl.z) < Math.hypot(m.x - pl.x, m.z - pl.z))) m = sg
const camera = new PerspectiveCamera(55, 390 / 844, 0.05, 8000)
globalThis.player = { camera, canvas: { clientHeight: 844, height: 844 } }
const root = new Group()
root.scale.setScalar(0.1)
const crowd = mountTitanCrowd({ renderedBy: 'webgpu' }, { gen, root, heightAt: () => 0, clock: { look: 'night' }, tier: 'phone', lite: true, scale: 0.1, start: [pl.x, pl.z] })
camera.position.fromArray(onSphere(m.x - 15.5, m.z + 1.3, 2.6)).multiplyScalar(0.1)
camera.lookAt(new Vector3().fromArray(onSphere(m.x + 6, m.z + 0.2, 1.5)).multiplyScalar(0.1))
camera.updateMatrixWorld()
const dt = 1 / 60
const q = (a, f) => {
  const s = [...a].sort((x, y) => x - y)
  return s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null
}
const headWalk = [], headStand = [], over55 = { walk: 0, stand: 0, n: 0 }
const rate = [], accel = [], carryJump = []
const kinds = {}
const last = new Map()
for (let f = 0; f < secs * 60 + 600; f++) {
  crowd.update(dt)
  const sys = crowd.facade.system
  if (!sys || f < 600) continue
  for (const p of sys.people) {
    if (p.indoors || !(p.lod === 'near' || p.lod === 'mid') || p.lastPose < 0) continue
    if (f === 600) kinds[p.dress.outfit] = (kinds[p.dress.outfit] ?? 0) + 1
    const sig = personSignals({}, p.world, p.body, { heading: p.heading, yaw: p.look.yaw, look: p.dress, palette: {}, t: sys.time ?? 0, speed: p.speed, seed: p.k, phase: p.phase })
    const rel = wrap((sig.headTurn[1] - sig.bodyTurn[1]) / deg) * deg
    const walking = p.speed > 0.3
    ;(walking ? headWalk : headStand).push(Math.abs(rel))
    over55.n++
    if (Math.abs(rel) > 55) over55[walking ? 'walk' : 'stand']++
    const o = last.get(p.k)
    if (o && o.f === f - 1) {
      const w = wrap(p.heading - o.h) / dt
      rate.push(Math.abs(w) * deg)
      if (o.w != null) accel.push(Math.abs(w - o.w) / dt * deg)
      // the wrists' jump a frame against the chest (the carry pose switching on or off in one frame)
      const wr = J.lWrist * 3, ch = J.chest * 3
      const rx = p.world[wr] - p.world[ch], ry = p.world[wr + 1] - p.world[ch + 1], rz = p.world[wr + 2] - p.world[ch + 2]
      if (o.rel && o.carry !== (p.carry ? 1 : 0)) carryJump.push(Math.hypot(rx - o.rel[0], ry - o.rel[1], rz - o.rel[2]) * 100)
      last.set(p.k, { f, h: p.heading, w, rel: [rx, ry, rz], carry: p.carry ? 1 : 0 })
    } else last.set(p.k, { f, h: p.heading, w: null, rel: null, carry: p.carry ? 1 : 0 })
  }
}
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10)
const out = {
  seconds: secs,
  kindsSeen: kinds,
  headYawDeg: { walkP50: r1(q(headWalk, 0.5)), walkP95: r1(q(headWalk, 0.95)), walkMax: r1(q(headWalk, 1)), standP95: r1(q(headStand, 0.95)), standMax: r1(q(headStand, 1)), over55Pct: r1((100 * (over55.walk + over55.stand)) / Math.max(1, over55.n)) },
  headingRateDegS: { p50: r1(q(rate, 0.5)), p95: r1(q(rate, 0.95)), max: r1(q(rate, 1)) },
  headingAccelDegS2: { p95: r1(q(accel, 0.95)), p99: r1(q(accel, 0.99)), max: r1(q(accel, 1)) },
  carrySwitchCm: { n: carryJump.length, max: r1(q(carryJump, 1)) },
}
console.log(JSON.stringify(out, null, 1))
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1))
process.exit(0)
