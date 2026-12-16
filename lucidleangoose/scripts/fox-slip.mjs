// Stance slip of the fox (src/worlds/fox-body.js): how far each DRAWN paw moves in the world while it touches the
// ground, over the stride, at the walk-trot, trot and gallop, for the duel fox (size 1) and a pack fox (size 4:
// simulated at size 1 in Froude time, drawn 4 times larger). The actor runs at a constant speed, straight or on a
// circle; a paw's world place is the drawn field's point (fox.json rest point + the body's channel, as sparring.js
// draws it: actor place, yaw, size). A paw touches when it is within 5 mm x size of the ground. Per limb and gait
// cycle (middle of one swing to the middle of the next) the slip is the horizontal extent of its touching places.
// Also: how far the drawn paw is from the simulated one (mean and p95, world metres).
// --fight: also the duel and the encounter (fightSlip).
// Usage: node scripts/fox-slip.mjs [--seconds 6] [--turn 0.5] [--fight] [--sim] [--spring] [--out f.json]. Skill: skills/tetrapods/SKILL.md.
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

// Track one fox's paws after each step and report repeated entries when a cycle closes.
function pawTracker(fb, actor, onRepeat) {
  const limbs = fb.sim.limbs
  const paw = limbs.map((l) => PAWS.find((p) => p[2] === l.side && p[1] === (l.fore ? 'ForePaw' : 'HindPaw')))
  const cyc = limbs.map(() => null)
  const slips = [],
    touches = [],
    gaps = [],
    intervals = []
  // per touching interval (the paw down without a break): its horizontal extent; for the fight, where a standing
  // fox's gait clock stops and a cycle has no end
  const iv = limbs.map(() => null)
  const closeIv = (i) => {
    const c = iv[i]
    if (c && c.counting && c.n >= 2) intervals.push({ slip: Math.hypot(c.x1 - c.x0, c.z1 - c.z0), stride: c.stride })
    iv[i] = null
  }
  const close = (i, frame) => {
    const c = cyc[i]
    if (c && c.counting && c.n >= 2) {
      slips.push(Math.hypot(c.x1 - c.x0, c.z1 - c.z0))
      touches.push(c.touch)
      if (onRepeat && c.touch > 1) onRepeat({ paw: paw[i][0], limb: i, entries: c.entries, closed: frame })
    }
    cyc[i] = null
  }
  const last = limbs.map((l) => l.phase)
  let touching = 0,
    frames = 0
  function track(counting, frame) {
    const size = actor.size ?? 1
    const ch = fb.channels(PARAMS)
    const mid = (1 + fb.body.gait.duty) / 2
    const cy = Math.cos(actor.yaw),
      sy = Math.sin(actor.yaw)
    // the gap between the drawn paw and the simulated one (fox-body.js keeps the simulated end while it poses)
    if (counting && fb.plant)
      limbs.forEach((l, i) => {
        const st = fb.plant[i]
        if (st.posed) gaps.push(size * Math.hypot(l.end[0] - st.end[0], l.end[1] - st.end[1], l.end[2] - st.end[2]))
      })
    limbs.forEach((l, i) => {
      // a cycle runs from the middle of one swing to the middle of the next: it holds one stance
      if ((l.phase - mid + 1) % 1 < (last[i] - mid + 1) % 1 - 0.5) close(i, frame)
      last[i] = l.phase
      const [key, rest, side] = paw[i]
      const o = ch[key]
      const lx = size * side * (o[0] + FOX_REST[rest][0]),
        lz = size * (o[2] + FOX_REST[rest][2])
      // touching: the drawn pad within 5 mm (x size) of the ground under the actor
      if (o[1] > 0.005 || fb.goals.airborne) {
        if (cyc[i]) cyc[i].down = false
        closeIv(i)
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
      if (!c.down) {
        c.touch++
        if (onRepeat) (c.entries ??= []).push({ frame, channelY: o[1] })
      }
      c.down = true
      const d = (iv[i] ??= { x0: x, x1: x, z0: z, z1: z, n: 0, counting, stride: fb.body.gait.stride * size })
      d.x0 = Math.min(d.x0, x)
      d.x1 = Math.max(d.x1, x)
      d.z0 = Math.min(d.z0, z)
      d.z1 = Math.max(d.z1, z)
      d.n++
    })
    if (counting) frames += limbs.length
  }
  return { track, slips, touches, gaps, intervals, duty: () => touching / frames }
}
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN)
const p95 = (a) => (a.length ? [...a].sort((p, q) => p - q)[Math.floor(0.95 * (a.length - 1))] : 0)

export function stanceSlip({ size = 1, simSpeed, seconds = 6, seed = 3, warm = 2, dt = 1 / 60, turn = 0, opts = {}, observe } = {}) {
  const speed = simSpeed * Math.sqrt(size)
  const actor = { position: new Vector3(), velocity: new Vector3(), speed, size, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed, ...opts })
  const t = pawTracker(fb, actor, observe?.repeat)
  const afterStep = observe?.setup?.(fb)
  const total = Math.round((warm + seconds) / dt)
  for (let f = 0; f < total; f++) {
    actor.yaw += turn * dt
    actor.position.x += speed * Math.sin(actor.yaw) * dt
    actor.position.z += speed * Math.cos(actor.yaw) * dt
    fb.step(dt)
    afterStep?.(f)
    t.track(f * dt >= warm, f)
  }
  const stride = fb.body.gait.stride * size
  return {
    size,
    simSpeed,
    speed: +speed.toFixed(2),
    turn,
    gait: fb.goals.gait,
    stride: +stride.toFixed(3),
    stances: t.slips.length,
    slip: +(mean(t.slips) / stride).toFixed(3),
    slipMax: +(Math.max(...t.slips) / stride).toFixed(3),
    touchdowns: +mean(t.touches).toFixed(2),
    duty: +t.duty().toFixed(2),
    trunkY: +fb.sim.trunk.y.toFixed(3),
    gap: +mean(t.gaps || []).toFixed(3) || 0,
    gap95: +p95(t.gaps).toFixed(3),
  }
}

/**
 * The real fight (spar-physics.js: the duel or the encounter's seven pack foxes, with shoves, skids, turns on the
 * spot and leaps). Per touch (the paw down without a break: a standing fox's gait clock stops, so a cycle has no
 * end): its horizontal extent, in metres and over the stride (the gait's stride at the time x size). A paw that
 * touches while the fight slides the whole fox (a skid, a shove) moves with it: that is in the number.
 */
export async function fightSlip({ duel = true, seconds = 20, warm = 2, opts = {} } = {}) {
  const { createMelee, createSparring, packRoster } = await import('../src/worlds/spar-physics.js')
  const sim = duel ? createSparring() : createMelee(packRoster(7))
  const foxes = duel ? sim.actors : sim.foxes
  const bodies = foxes.map((f, i) => createFoxBody(f, { seed: i + 1, ...opts }))
  const trackers = bodies.map((b, i) => pawTracker(b, foxes[i]))
  for (let f = 0; f < (warm + seconds) * 60; f++) {
    sim.step(1 / 60)
    bodies.forEach((b, i) => {
      b.step(1 / 60)
      trackers[i].track(f >= warm * 60)
    })
  }
  const all = trackers.flatMap((t) => t.intervals)
  const m = all.map((x) => x.slip),
    r = all.map((x) => x.slip / x.stride)
  return { duel, foxes: foxes.length, stances: all.length, slipMetres: +mean(m).toFixed(3), slipP95: +p95(m).toFixed(3), slip: +mean(r).toFixed(3), slipRatioP95: +p95(r).toFixed(3) }
}

export const CASES = [1, 4].flatMap((size) => [0.5, 1.2, 3, 4.5].map((simSpeed) => ({ size, simSpeed })))

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d) => {
    const i = process.argv.indexOf(k)
    return i > 0 ? process.argv[i + 1] : d
  }
  const seconds = +arg('--seconds', 6),
    turn = +arg('--turn', 0)
  // --sim: the simulated paws (no drawn planting, fox-body.js plantPaws off); --spring: the older penalty contacts
  const opts = { ...(process.argv.includes('--sim') ? { plant: false } : {}), ...(process.argv.includes('--spring') ? { solve: false } : {}) }
  const rows = []
  for (const c of CASES) {
    const r = stanceSlip({ ...c, seconds, turn, opts })
    rows.push(r)
    console.log(
      `size ${r.size} ${r.speed} m/s (${r.gait}${turn ? `, turning ${turn} rad/s` : ''}): slip ${r.slip} of the stride (max ${r.slipMax}), ${r.stances} stances, ${r.touchdowns} touchdowns each, paws down ${r.duty} of the time, stride ${r.stride} m, drawn paw from the simulated one ${r.gap} m (p95 ${r.gap95})`,
    )
  }
  if (process.argv.includes('--fight'))
    for (const duel of [true, false]) {
      const r = await fightSlip({ duel, opts })
      rows.push(r)
      console.log(`${duel ? 'duel' : 'encounter'} (${r.foxes} foxes, 20 s): slip ${r.slip} of the stride (p95 ${r.slipRatioP95}), ${r.slipMetres} m per touch (p95 ${r.slipP95}), ${r.stances} touches`)
    }
  const out = arg('--out')
  if (out) (await import('node:fs')).writeFileSync(out, JSON.stringify(rows, null, 1) + '\n')
}
