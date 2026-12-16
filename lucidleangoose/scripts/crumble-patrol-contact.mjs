// node scripts/crumble-patrol-contact.mjs [other lucidleangoose directory]
// Use --minute to follow all four limbs through three stops at 6/60/72/90 Hz.
// --stops splits the same minute and identifies single-foot support while both hands are unloaded.
// Use --stress for abrupt treadmill starts. The patrol normally tops out at 1x.
// Track motion at the solver's tangent in the actor frame. The external route
// rotation and corrections from nearby bodies are separate sources of motion.
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { observeSteps, surfaceSpeed } from './crumble-contact.mjs'

const here = new URL('../', import.meta.url)
const round = x => +x.toFixed(3)

// A gap counts only if the same continuous contact carries load again.
function pairMeter(sim, input, hz, pair, minute) {
  const limbs = ['L', 'R'].map(side => {
    const limb = sim.limb(pair + side)
    return { limb, side, held: !!limb.contact, elapsed: Infinity, early: 0, loaded: limb.contact && limb.force[1] > 0, gap: 0 }
  })
  const worst = minute ? 'worstSide' : 'worstHand'
  let row
  function tick(dt) {
    let supported = false
    for (const h of limbs) {
      const l = h.limb
      const first = l.contact && !h.held
      h.held = !!l.contact
      if (!l.contact) {
        h.loaded = false
        h.gap = 0
        continue
      }
      const force = l.force[1]
      if (force > 0) {
        supported = h.loaded = true
        if (minute && h.gap) {
          row.loadInterruptions++
          row.interruptedTicks += h.gap
          h.gap = 0
        }
      } else if (minute && h.loaded) h.gap++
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
        if (minute) row.sideMm[h.side] += mm
        if (first) {
          if (mm > 8) row.firstAbove8mm++
          if (mm > row.firstMaxMm) {
            row.firstMaxMm = mm
            row[worst] = h.side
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
  }
  function start(from, to) {
    row = { ...(!minute && { hz, from, to }), ticks: 0, unloadedTicks: 0, touchdowns: 0, peakN: 0, impulseNs: 0,
      firstAbove8mm: 0, firstMaxMm: 0, [worst]: null, worstTick: null, earlyMaxMm: 0, slideMm: 0 }
    if (minute) Object.assign(row, { loadInterruptions: 0, interruptedTicks: 0, sideMm: { L: 0, R: 0 } })
  }
  function finish() {
    row.bodySeconds = round(row.ticks / 720)
    if (minute) {
      row.sideMm.L = round(row.sideMm.L)
      row.sideMm.R = round(row.sideMm.R)
    }
    row.peakN = Math.round(row.peakN)
    row.impulseNs = Math.round(row.impulseNs)
    for (const k of ['firstMaxMm', 'earlyMaxMm', 'slideMm']) row[k] = round(row[k])
    return row
  }
  return { start, tick, finish }
}

// Each rate in the probe is a divisor of 720. Verify the step size against
// the actual simulation clock so a clamp cannot masquerade as a slow walk.
function meter(sim, input, hz, minute = false, stops = false) {
  const fore = pairMeter(sim, input, hz, 'fore', minute)
  const hind = minute ? pairMeter(sim, input, hz, 'hind', true) : null
  const ticksPerSecond = 720
  const limbs = stops && ['foreL', 'foreR', 'hindL', 'hindR'].map(name => sim.limb(name))
  const loaded = l => l.contact && l.force[1] > 0
  let single
  let time = sim.time
  observeSteps(sim, () => {
    const dt = sim.time - time
    time = sim.time
    if (Math.abs(dt * ticksPerSecond - 1) > 1e-6) throw Error('Unexpected integration step at ' + hz + ' Hz')
    fore.tick(dt)
    hind?.tick(dt)
    if (stops && !loaded(limbs[0]) && !loaded(limbs[1])) {
      const left = loaded(limbs[2]), right = loaded(limbs[3])
      if (left && !right) single.L++
      if (right && !left) single.R++
    }
  })
  return (from, to, step) => {
    if (stops) single = { L: 0, R: 0 }
    fore.start(from, to)
    hind?.start(from, to)
    for (let frame = Math.round(from * hz); frame < Math.round(to * hz); frame++) step(1 / hz)
    if (!hind) return fore.finish()
    const hands = fore.finish(), feet = hind.finish()
    if (hands.ticks !== Math.round((to - from) * ticksPerSecond)) throw Error('Patrol missed body time')
    if (stops) feet.soleSupportTicks = single
    return { hz, from, to, fore: hands, hind: feet }
  }
}

export async function patrol(hz, root = here, minute = false, stops = false) {
  if (stops) minute = true
  const { World } = await import(new URL('src/engine/world.js', root))
  const { startCrumble } = await import(new URL('src/worlds/crumble.js', root))
  const world = new World()
  try {
    startCrumble(world, undefined, undefined, { companion: false })
    const actor = world.crumble
    const sample = meter(actor.sim, actor, hz, minute, stops)
    const windows = [], intervals = [[0, 9.5], [9.5, 12.5], [12.5, 21]]
    if (stops) intervals.push([21, 28.5], [28.5, 31.5], [31.5, 47.5], [47.5, 50.5], [50.5, 60])
    else if (minute) intervals.push([21, 60])
    const dust = minute && world.objects.get('crumble').getObjectByName('Crumble · dust')
    const left = actor.sim.limb('foreL'), right = actor.sim.limb('foreR')
    let frame = 0, cue = 0, firstLoad = null, lastCount = 0, lastHeavy = false
    for (const [start, end] of intervals) {
      const stomps = []
      const row = sample(start, end, dt => {
        world.step(dt)
        if (!minute) return
        frame++
        if (actor.heavy && !lastHeavy) {
          cue = frame
          firstLoad = null
        }
        if (cue && (left.force[1] > 0 || right.force[1] > 0)) firstLoad ??= frame
        // Ordinary landings start at 15 fragments. A stomp starts at 64.
        if (dust.count > 20 && lastCount <= 20) {
          stomps.push({ cue, firstLoad, burst: frame, handN: [Math.round(left.force[1]), Math.round(right.force[1])] })
        }
        lastHeavy = actor.heavy
        lastCount = dust.count
      })
      if (minute) row.stomps = stomps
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
  const stops = process.argv.includes('--stops')
  if (stops || process.argv.includes('--minute')) {
    for (const hz of [6, 60, 72, 90]) rows.push(...await patrol(hz, source, true, stops))
  } else if (process.argv.includes('--stress')) {
    for (const pace of [1, 1.5]) for (const hz of [60, 72, 90]) rows.push(await stress(hz, pace, source))
  } else for (const hz of [6, 30, 60, 72, 90]) rows.push(...await patrol(hz, source))
  console.log(JSON.stringify({ solverHz: 720, rows }, null, 2))
}
