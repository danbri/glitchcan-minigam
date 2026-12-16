// Stance slip of the fox body (src/worlds/fox-body.js): how far each paw moves in the world while it is on the
// ground, over the stride, at walk, trot and gallop, for the duel fox (size 1) and a pack fox (size 4: simulated at
// size 1 in Froude time, drawn 4 times larger). The actor moves at a constant speed along +Z; a paw's world place is
// the actor's place plus size x the paw (the limb's end in the anatomy's frame), as sparring.js draws it.
// Usage: node scripts/fox-slip.mjs [--seconds 6] [--out f.json]. Skill: skills/tetrapods/SKILL.md ("The fox").
import { Vector3 } from 'three'
import { createFoxBody } from '../src/worlds/fox-body.js'

export function stanceSlip({ size = 1, simSpeed, seconds = 6, seed = 3, warm = 2, dt = 1 / 60 } = {}) {
  const speed = simSpeed * Math.sqrt(size)
  const actor = { position: new Vector3(), velocity: new Vector3(0, 0, speed), speed, size, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed })
  const limbs = fb.sim.limbs
  // per limb and gait cycle: the paw's place on every frame it touches the ground; the slip of that cycle is the
  // horizontal extent of those places (a bounce that sets the paw down elsewhere counts too)
  const cyc = limbs.map(() => null)
  const slips = [],
    contacts = []
  const close = (i) => {
    const c = cyc[i]
    if (c && c.counting && c.n >= 2) {
      slips.push(Math.hypot(c.x1 - c.x0, c.z1 - c.z0))
      contacts.push(c.touch)
    }
    cyc[i] = null
  }
  const last = limbs.map((l) => l.phase)
  const total = Math.round((warm + seconds) / dt)
  for (let f = 0; f < total; f++) {
    actor.position.z += speed * dt
    fb.step(dt)
    const counting = f * dt >= warm
    // a cycle runs from the middle of one swing to the middle of the next, so it holds one stance (a paw that
    // lands early, before the gait's stance begins, stays in the stance it starts)
    const mid = (1 + fb.body.gait.duty) / 2
    limbs.forEach((l, i) => {
      const was = (last[i] - mid + 1) % 1,
        now = (l.phase - mid + 1) % 1
      if (now < was - 0.5) close(i)
      last[i] = l.phase
      if (!l.contact) {
        if (cyc[i]) cyc[i].down = false
        return
      }
      const x = size * l.end[0],
        z = actor.position.z + size * l.end[2]
      const c = (cyc[i] ??= { x0: x, x1: x, z0: z, z1: z, n: 0, touch: 0, down: false, counting })
      c.x0 = Math.min(c.x0, x)
      c.x1 = Math.max(c.x1, x)
      c.z0 = Math.min(c.z0, z)
      c.z1 = Math.max(c.z1, z)
      c.n++
      if (!c.down) c.touch++
      c.down = true
    })
  }
  const stride = fb.body.gait.stride * size
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN)
  return {
    size,
    simSpeed,
    speed,
    gait: fb.goals.gait,
    stride: +stride.toFixed(3),
    stances: slips.length,
    slip: +(mean(slips) / stride).toFixed(3),
    slipMax: +(Math.max(...slips) / stride).toFixed(3),
    touchdowns: +mean(contacts).toFixed(2),
    trunkY: +fb.sim.trunk.y.toFixed(3),
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d) => {
    const i = process.argv.indexOf(k)
    return i > 0 ? process.argv[i + 1] : d
  }
  const seconds = +arg('--seconds', 6)
  const rows = []
  for (const size of [1, 4])
    for (const simSpeed of [0.5, 1.2, 3]) {
      const r = stanceSlip({ size, simSpeed, seconds })
      rows.push(r)
      console.log(
        `size ${size} speed ${r.speed.toFixed(2)} m/s (${r.gait}): slip ${r.slip} of the stride (max ${r.slipMax}), ${r.stances} stances, ${r.touchdowns} touchdowns each, stride ${r.stride} m, trunk ${r.trunkY} m`,
      )
    }
  const out = arg('--out')
  if (out) (await import('node:fs')).writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
}
