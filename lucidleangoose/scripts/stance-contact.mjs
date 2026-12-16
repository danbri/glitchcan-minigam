// Stance contact of a simulated anatomy (src/engine/characters/anatomy.js), any species: how far each SIMULATED limb
// end moves in the world while it is down, over the stride; touchdowns per stance; the trunk's height under its
// weight; CPU per frame. Before and after the stance solver (body.contact.solve): --spring runs the older penalty
// contacts. The ground moves at -speed under the treadmill (the anatomy's actor frame), so a world point is the end's
// actor-frame z plus speed x time. An end is down while it is within `touch` (default 1 % of the limb's length) of
// its support; a cycle runs from the middle of one swing to the middle of the next.
// Usage: node scripts/stance-contact.mjs crumble|loris|fox [--spring] [--seconds 8] [--out f.json]
// Record: docs/ground-contact-20261216.md. Skill: skills/whole-body/SKILL.md, "Stance contact".
import { writeFileSync } from 'node:fs'

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN)

/**
 * sim: an anatomy; step(dt, speed) advances it at speed (m/s); speed: the walk; nominal: the trunk height it should
 * hold (default body.trunk.height). Returns { slip (mean over the stride), slipMax, touchdowns, sag (of the leg
 * length), msPerFrame, stances }.
 */
export function measureStance(sim, { speed, seconds = 8, warm = 3, dt = 1 / 60, step = null, touch = 0.01, nominal = null } = {}) {
  const limbs = sim.limbs, body = sim.body, D = () => body.gait.duty
  const span = mean(limbs.map((l) => l.segments.reduce((a, g) => a + g.length, 0)))
  const near = touch * span
  const run = step ?? ((s, d, v) => s.step(d, { speed: v }))
  const cyc = limbs.map(() => null), slips = [], tds = [], heights = [], times = []
  const last = limbs.map((l) => l.phase)
  let t = 0
  const frames = Math.round((warm + seconds) / dt)
  for (let f = 0; f < frames; f++) {
    const t0 = performance.now()
    run(sim, dt, speed)
    const counting = f * dt >= warm
    if (counting) times.push(performance.now() - t0)
    t += dt
    if (counting) heights.push(sim.trunk.y)
    limbs.forEach((l, i) => {
      const mid = (1 + D()) / 2
      if ((l.phase - mid + 1) % 1 < (last[i] - mid + 1) % 1 - 0.5) {
        const c = cyc[i]
        if (c && c.counting && c.n >= 2) (slips.push(Math.hypot(c.x1 - c.x0, c.z1 - c.z0)), tds.push(c.touch))
        cyc[i] = null
      }
      last[i] = l.phase
      const down = l.end[1] <= (l.radius ?? 0) + l.support + near
      if (!down) {
        if (cyc[i]) cyc[i].down = false
        return
      }
      const x = l.end[0], z = l.end[2] + speed * t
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
  const stride = body.gait.stride
  const h0 = nominal ?? body.trunk.height
  const ms = [...times].sort((a, b) => a - b)
  return {
    speed,
    stride: +stride.toFixed(3),
    stances: slips.length,
    slip: +(mean(slips) / stride).toFixed(3),
    slipMax: +(Math.max(...slips) / stride).toFixed(3),
    touchdowns: +mean(tds).toFixed(2),
    trunkY: +mean(heights).toFixed(4),
    sag: +((h0 - mean(heights)) / span).toFixed(4),
    msPerFrame: +ms[Math.floor(ms.length / 2)].toFixed(3),
  }
}

/** Standing still: the trunk's sag under its weight and the spread of the limbs' loads. */
export function measureStand(sim, { seconds = 3, dt = 1 / 60, step = null, nominal = null } = {}) {
  const run = step ?? ((s, d) => s.step(d, { speed: 0 }))
  const span = mean(sim.limbs.map((l) => l.segments.reduce((a, g) => a + g.length, 0)))
  const hs = []
  for (let f = 0; f < seconds / dt; f++) {
    run(sim, dt, 0)
    if (f > 60) hs.push(sim.trunk.y)
  }
  const h0 = nominal ?? sim.body.trunk.height
  return { trunkY: +mean(hs).toFixed(4), sag: +((h0 - mean(hs)) / span).toFixed(4) }
}

const SUBJECTS = {
  async crumble(spring) {
    const { createCrumbleC, crumbleWalk, CRUMBLE_SOLVE } = await import('../src/worlds/crumble-c-body.js')
    return { make: () => createCrumbleC({ settle: 3, solve: spring ? false : CRUMBLE_SOLVE }), speeds: [0.5 * crumbleWalk, crumbleWalk, 1.5 * crumbleWalk] }
  },
  async loris(spring) {
    const { lorisSim, LORIS_SOLVE } = await import('../src/worlds/loris-body.js')
    return { make: () => lorisSim({ solve: spring ? false : LORIS_SOLVE }), speeds: [0.05, 0.1, 0.15] }
  },
  async fox(spring) {
    const { createFoxBody, FOX_SOLVE } = await import('../src/worlds/fox-body.js')
    const { Vector3 } = await import('three')
    return {
      make: () => {
        const actor = { position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0 }
        const fb = createFoxBody(actor, { seed: 3, plant: false, solve: spring ? false : FOX_SOLVE })
        fb.sim.fox = fb
        fb.sim.actor = actor
        return fb.sim
      },
      step: (sim, dt, v) => {
        sim.actor.speed = v
        sim.fox.step(dt)
      },
      speeds: [0.5, 1.2, 3, 4.5],
    }
  },
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d) => {
    const i = process.argv.indexOf(k)
    return i > 0 ? process.argv[i + 1] : d
  }
  const who = process.argv[2] ?? 'crumble'
  const spring = process.argv.includes('--spring')
  const s = await SUBJECTS[who](spring)
  const rows = []
  const stand = measureStand(s.make(), { step: s.step })
  rows.push({ subject: who, contacts: spring ? 'spring' : 'solved', standing: true, ...stand })
  console.log(`${who} (${spring ? 'spring contacts' : 'solved stance'}) standing: trunk ${stand.trunkY} m, sag ${stand.sag} of the leg`)
  for (const speed of s.speeds) {
    const r = measureStance(s.make(), { speed, step: s.step, seconds: +arg('--seconds', 8) })
    rows.push({ subject: who, contacts: spring ? 'spring' : 'solved', ...r })
    console.log(`${who} ${speed.toFixed(2)} m/s: slip ${r.slip} of the stride (max ${r.slipMax}), ${r.touchdowns} touchdowns a stance, sag ${r.sag} of the leg, ${r.msPerFrame} ms a frame, ${r.stances} stances`)
  }
  const out = arg('--out')
  if (out) writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
}
