// Stance slip of the fox (src/worlds/fox-body.js): how far each DRAWN paw moves in the world while it touches the
// ground, over the stride, at the walk-trot, trot and gallop, for the duel fox (size 1) and a pack fox (size 4:
// simulated at size 1 in Froude time, drawn 4 times larger). The actor runs at a constant speed, straight or on a
// circle; a paw's world place is the drawn field's point (fox.json rest point + the body's channel, as sparring.js
// draws it: actor place, yaw, size). A paw touches when it is within 5 mm x size of the ground. Per limb and gait
// cycle (middle of one swing to the middle of the next) the slip is the horizontal extent of its touching places.
// Usage: node scripts/fox-slip.mjs [--seconds 6] [--turn 0.5] [--out f.json]. Skill: skills/tetrapods/SKILL.md.
import { Vector3 } from 'three'
import { createFoxBody, FOX_REST } from '../src/worlds/fox-body.js'
import { sparDocument } from '../src/worlds/spar-body.js'

const PARAMS = Object.fromEntries(Object.entries(sparDocument(0).params).map(([k, v]) => [k, v.value]))
const PAWS = [
  ['leftHindPaw', 'HindPaw', 1],
  ['leftForePaw', 'ForePaw', 1],
  ['rightHindPaw', 'HindPaw', -1],
  ['rightForePaw', 'ForePaw', -1],
]

export function stanceSlip({ size = 1, simSpeed, seconds = 6, seed = 3, warm = 2, dt = 1 / 60, turn = 0 } = {}) {
  const speed = simSpeed * Math.sqrt(size)
  const actor = { position: new Vector3(), velocity: new Vector3(), speed, size, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed })
  // limb order of the anatomy (hindL, foreL, hindR, foreR) and the drawn paws
  const limbs = fb.sim.limbs
  const paw = limbs.map((l) => PAWS.find((p) => p[2] === l.side && p[1] === (l.fore ? 'ForePaw' : 'HindPaw')))
  const cyc = limbs.map(() => null)
  const slips = [],
    touches = []
  const close = (i) => {
    const c = cyc[i]
    if (c && c.counting && c.n >= 2) {
      slips.push(Math.hypot(c.x1 - c.x0, c.z1 - c.z0))
      touches.push(c.touch)
    }
    cyc[i] = null
  }
  const last = limbs.map((l) => l.phase)
  let touching = 0,
    frames = 0
  const total = Math.round((warm + seconds) / dt)
  for (let f = 0; f < total; f++) {
    actor.yaw += turn * dt
    actor.position.x += speed * Math.sin(actor.yaw) * dt
    actor.position.z += speed * Math.cos(actor.yaw) * dt
    fb.step(dt)
    const ch = fb.channels(PARAMS)
    const counting = f * dt >= warm
    const mid = (1 + fb.body.gait.duty) / 2
    const cy = Math.cos(actor.yaw),
      sy = Math.sin(actor.yaw)
    limbs.forEach((l, i) => {
      // a cycle runs from the middle of one swing to the middle of the next: it holds one stance
      if ((l.phase - mid + 1) % 1 < (last[i] - mid + 1) % 1 - 0.5) close(i)
      last[i] = l.phase
      const [key, rest, side] = paw[i]
      const o = ch[key]
      const lx = size * side * (o[0] + FOX_REST[rest][0] * side),
        ly = o[1],
        lz = size * (o[2] + FOX_REST[rest][2])
      if (ly > 0.005) {
        if (cyc[i]) cyc[i].down = false
        return
      }
      if (counting) touching++
      const x = actor.position.x + cy * lx + sy * lz,
        z = actor.position.z - sy * lx + cy * lz
      const c = (cyc[i] ??= { x0: x, x1: x, z0: z, z1: z, n: 0, touch: 0, down: false, counting })
      c.x0 = Math.min(c.x0, x)
      c.x1 = Math.max(c.x1, x)
      c.z0 = Math.min(c.z0, z)
      c.z1 = Math.max(c.z1, z)
      c.n++
      if (!c.down) c.touch++
      c.down = true
    })
    if (counting) frames += limbs.length
  }
  const stride = fb.body.gait.stride * size
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN)
  return {
    size,
    simSpeed,
    speed: +speed.toFixed(2),
    turn,
    gait: fb.goals.gait,
    stride: +stride.toFixed(3),
    stances: slips.length,
    slip: +(mean(slips) / stride).toFixed(3),
    slipMax: +(Math.max(...slips) / stride).toFixed(3),
    touchdowns: +mean(touches).toFixed(2),
    duty: +(touching / frames).toFixed(2),
    trunkY: +fb.sim.trunk.y.toFixed(3),
  }
}

export const CASES = [1, 4].flatMap((size) => [0.5, 1.2, 3, 4.5].map((simSpeed) => ({ size, simSpeed })))

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d) => {
    const i = process.argv.indexOf(k)
    return i > 0 ? process.argv[i + 1] : d
  }
  const seconds = +arg('--seconds', 6),
    turn = +arg('--turn', 0)
  const rows = []
  for (const c of CASES) {
    const r = stanceSlip({ ...c, seconds, turn })
    rows.push(r)
    console.log(
      `size ${r.size} ${r.speed} m/s (${r.gait}${turn ? `, turning ${turn} rad/s` : ''}): slip ${r.slip} of the stride (max ${r.slipMax}), ${r.stances} stances, ${r.touchdowns} touchdowns each, paws down ${r.duty} of the time, stride ${r.stride} m, trunk ${r.trunkY} m`,
    )
  }
  const out = arg('--out')
  if (out) (await import('node:fs')).writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
}
