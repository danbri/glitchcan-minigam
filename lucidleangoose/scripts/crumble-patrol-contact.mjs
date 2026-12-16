// node scripts/crumble-patrol-contact.mjs [other lucidleangoose directory]
// Use --stress for abrupt treadmill starts. The patrol normally tops out at 1x.
// Track motion at the solver's tangent in the actor frame. The external route
// rotation and corrections from nearby bodies are separate sources of motion.
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { observeSteps, surfaceSpeed } from './crumble-contact.mjs'

const here = new URL('../', import.meta.url)
const round = x => +x.toFixed(3)

// Each rate in the probe is a divisor of 720. Verify the step size against
// the actual simulation clock so a clamp cannot masquerade as a slow walk.
function meter(sim, input, hz) {
  const hands = ['L', 'R'].map(side => {
    const limb = sim.limb('fore' + side)
    return { limb, side, held: !!limb.contact, elapsed: Infinity, early: 0 }
  })
  const ticksPerSecond = 720
  let time = sim.time, row
  observeSteps(sim, () => {
    const dt = sim.time - time
    time = sim.time
    if (Math.abs(dt * ticksPerSecond - 1) > 1e-6) throw Error('Unexpected integration step at ' + hz + ' Hz')
    let supported = false
    for (const h of hands) {
      const l = h.limb
      const first = l.contact && !h.held
      h.held = !!l.contact
      if (!l.contact) continue
      const force = l.force[1]
      if (force > 0) supported = true
      row.peakN = Math.max(row.peakN, force)
      row.impulseNs += force * dt
      if (first) {
        row.touchdowns++
        h.elapsed = h.early = 0
      }
      if (l.sliding) {
        const mmPerSecond = 1000 * surfaceSpeed(l, sim.trunk, input.speed)
        const mm = mmPerSecond * dt
        row.slideMm += mm
        if (first) {
          if (mm > 8) row.firstAbove8mm++
          if (mm > row.firstMaxMm) {
            row.firstMaxMm = mm
            row.worstHand = h.side
            row.worstTick = row.ticks + 1
          }
        }
        if (h.elapsed < 0.02) {
          h.early += mmPerSecond * Math.min(dt, 0.02 - h.elapsed)
          row.earlyMaxMm = Math.max(row.earlyMaxMm, h.early)
        }
      }
      h.elapsed += dt
    }
    if (!supported) row.unloadedTicks++
    row.ticks++
  })
  return (from, to, step) => {
    row = { hz, from, to, ticks: 0, unloadedTicks: 0, touchdowns: 0, peakN: 0, impulseNs: 0,
      firstAbove8mm: 0, firstMaxMm: 0, worstHand: null, worstTick: null, earlyMaxMm: 0, slideMm: 0 }
    for (let frame = Math.round(from * hz); frame < Math.round(to * hz); frame++) step(1 / hz)
    row.bodySeconds = round(row.ticks / ticksPerSecond)
    row.peakN = Math.round(row.peakN)
    row.impulseNs = Math.round(row.impulseNs)
    for (const k of ['firstMaxMm', 'earlyMaxMm', 'slideMm']) row[k] = round(row[k])
    return row
  }
}

export async function patrol(hz, root = here) {
  const { World } = await import(new URL('src/engine/world.js', root))
  const { startCrumble } = await import(new URL('src/worlds/crumble.js', root))
  const world = new World()
  try {
    startCrumble(world, undefined, undefined, { companion: false })
    const actor = world.crumble
    const sample = meter(actor.sim, actor, hz)
    const windows = []
    for (const [start, end] of [[0, 9.5], [9.5, 12.5], [12.5, 21]]) {
      const row = sample(start, end, dt => world.step(dt))
      windows.push({ ...row, routeM: round(actor.distance) })
    }
    return windows
  } finally {
    world.dispose()
  }
}

async function stress(hz, pace, root) {
  const { createCrumbleC, crumbleWalk } = await import(new URL('src/worlds/crumble-c-body.js', root))
  const { default: doc } = await import(new URL('public/wildlife/crumble.json', root), { with: { type: 'json' } })
  const sim = createCrumbleC({ settle: 2, body: doc.physics.anatomy, soft: doc.physics.soft })
  const input = { speed: pace * crumbleWalk }
  const sample = meter(sim, input, hz)
  return { pace, ...sample(0, 26, dt => sim.step(dt, input)) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const other = process.argv.slice(2).find(a => !a.startsWith('--'))
  const source = other ? pathToFileURL(resolve(other) + '/') : here
  const rows = []
  if (process.argv.includes('--stress')) {
    for (const pace of [1, 1.5]) for (const hz of [60, 72, 90]) rows.push(await stress(hz, pace, source))
  } else for (const hz of [6, 30, 60, 72, 90]) rows.push(...await patrol(hz, source))
  console.log(JSON.stringify({ solverHz: 720, rows }, null, 2))
}
