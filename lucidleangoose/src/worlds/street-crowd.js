// People on the pavements of a walking loop, on the shared character system (src/engine/characters/): the
// crowd of Crumble's walk (#crumble) and of the Moglob street
// (#moglob, Crumble's loop on the road network). Homes and workplaces are doors along the loop (fictional,
// not real addresses or tenants); spots on both pavements for a stroll; people walk along the loop's
// pavements, keep to their left, step round the big walkers of the world (Squibb, Crumble: `movers`), watch
// them and bounce off them. ?crowd=<n>: the number of people (default by device tier); ?people=0: none.
// Docs: docs/characters-20261215.md, section 10.
import { crumbleM } from './crumble-c-body.js'
import { Group, Vector3 } from 'three'
import { createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies, pxPerMetre } from '../engine/characters/body.js'
import { zoneOffsetMs } from '../engine/time-systems.js'
import { sharedGovernor } from '../engine/governor.js'

/** Options from the route hash: ?crowd=<n> (people), ?people=0 (none: null). */
export function streetCrowdOptions(hash = globalThis.location?.hash ?? '', tier = 'desktop') {
  const q = new URLSearchParams(String(hash).split('?')[1] ?? '')
  if (q.get('people') === '0' || q.get('crowd') === '0') return null
  const n = Number(q.get('crowd'))
  const T = streetTier(tier)
  return { ...T, tier, count: n > 0 ? Math.min(20000, Math.round(n)) : T.count }
}

/** People, CPU budget and rings for a device tier (governor.js TIERS). */
export function streetTier(tier = 'desktop') {
  if (tier === 'quest') return { count: 500, lod: { nearPx: 130, midPx: 44, farPx: 14, dotPx: 1, budgetMs: 1.5, secondary: 16, maxBand: 80, bodies: 2 } }
  if (/phone/.test(tier)) return { count: 300, lod: { nearPx: 120, midPx: 40, farPx: 12, dotPx: 1, budgetMs: 1.2, secondary: 12, maxBand: 50, bodies: 2 } }
  return { count: 1000, lod: { nearPx: 110, midPx: 36, farPx: 12, dotPx: 0.8, budgetMs: 2.5, secondary: 32, maxBand: 300, bodies: 6 } }
}

/** A closed polyline [[x, z], ...] (metres): cumulative lengths and projection of a point on it. */
export function loopOf(points) {
  const n = points.length
  const cum = [0]
  for (let i = 1; i <= n; i++) {
    const a = points[i - 1],
      b = points[i % n]
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const L = cum[n]
  /** Arc length (m) of the point of the loop nearest (x, z). */
  function project(x, z) {
    let best = 0,
      bd = Infinity
    for (let i = 0; i < n; i++) {
      const a = points[i],
        b = points[(i + 1) % n]
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      const l2 = dx * dx + dz * dz || 1e-9
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
      const d = Math.hypot(a[0] + dx * u - x, a[1] + dz * u - z)
      if (d < bd) (bd = d), (best = cum[i] + u * (cum[i + 1] - cum[i]))
    }
    return best
  }
  /** The point at arc length s, and the unit direction of the loop there. */
  function at(s) {
    s = ((s % L) + L) % L
    let i = 0
    while (i < n - 1 && cum[i + 1] < s) i++
    const a = points[i],
      b = points[(i + 1) % n]
    const l = cum[i + 1] - cum[i] || 1e-9
    const u = (s - cum[i]) / l
    return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, i }
  }
  // which side of the line is outside the loop: +1 its left, -1 its right (by the signed area, x east, z south)
  let area = 0
  for (let i = 0; i < n; i++) {
    const a = points[i],
      b = points[(i + 1) % n]
    area += a[0] * b[1] - b[0] * a[1]
  }
  return { points, cum, L, project, at, outside: area >= 0 ? 1 : -1 }
}

/**
 * The places of a loop: spots on both pavements every `spacing` m, `side` m off the loop's line; homes and
 * workplaces as doors a little farther out on the loop's outside (the inside of a walking loop is a park or a
 * block, not a row of doors), evenly along it. avoid(x, z) -> true for ground with no footway (a park's grass,
 * when the world has the data): no spot or door there. Pure data (no three.js).
 */
export function loopPlaces(loop, { spacing = 10, side = 4.5, homes = 8, works = 5, seed = 3, avoid = null } = {}) {
  const list = []
  const off = (s, k) => {
    const p = loop.at(s)
    // the left of the loop's direction is (dz, -dx) with x east and z south
    return [p.x + p.dz * k, p.z - p.dx * k]
  }
  let n = 0
  for (let s = 0; s < loop.L; s += spacing, n++) {
    const [x, z] = off(s, n % 2 ? side : -side)
    if (avoid?.(x, z)) continue
    list.push({ id: 'spot:' + n, kind: 'spot', x, z })
  }
  // a door at arc length s0 on the outside, moved along the loop off any avoided ground (kept where it was if none)
  const door = (s0) => {
    for (let j = 0; j < 12; j++) {
      const at = off(s0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 6, loop.outside * (side + 2.5))
      if (!avoid?.(at[0], at[1])) return at
    }
    return off(s0, loop.outside * (side + 2.5))
  }
  for (let k = 0; k < homes; k++) {
    const [x, z] = door(((k + 0.25 + 0.3 * ((seed * (k + 1) * 0.618) % 1)) / homes) * loop.L)
    list.push({ id: 'home:door-' + (k + 1), kind: 'home', x, z, door: true })
  }
  for (let k = 0; k < works; k++) {
    const [x, z] = door(((k + 0.7) / works) * loop.L)
    list.push({ id: 'work:door-' + (k + 1), kind: 'work', x, z, door: true })
  }
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity
  for (const [x, z] of loop.points) (x0 = Math.min(x0, x)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (z1 = Math.max(z1, z))
  return placeIndex(list, { x0, z0, x1, z1 })
}

/**
 * Waypoints along the loop's pavement on the walker's left, the shorter way round, then to the target. In the
 * last 12 m the walker keeps to the target's side (one crossing of the road, straight over it), and the last
 * leg goes square off the pavement to the door or spot: no line across the middle of a block or a park.
 */
export function loopRouteOf(loop, side = 4.5) {
  return (x0, z0, x1, z1) => {
    const s0 = loop.project(x0, z0),
      s1 = loop.project(x1, z1)
    let ds = (((s1 - s0) % loop.L) + loop.L) % loop.L
    const dir = ds <= loop.L / 2 ? 1 : -1
    if (dir < 0) ds = loop.L - ds
    // the target's side of the loop: +1 its left, -1 its right
    const e = loop.at(s1)
    const tside = (x1 - e.x) * e.dz - (z1 - e.z) * e.dx >= 0 ? 1 : -1
    const out = []
    // a waypoint every 8 m along the way (the loop's corners are kept by the projection of each)
    for (let s = 8; s < ds - 4; s += 8) {
      const p = loop.at(s0 + dir * s)
      // the walker's left (the loop's left going with it, its right against it); the target's side at the end
      const k = ds - s < 12 ? tside : dir
      out.push([p.x + k * p.dz * side, p.z - k * p.dx * side])
    }
    // the pavement square to the target, then the target
    out.push([e.x + tside * e.dz * side, e.z - tside * e.dx * side])
    out.push([x1, z1])
    return out
  }
}

/**
 * Mount the crowd. points: the loop in metres (x east, z south); groundAt(x, z) metres; movers() -> [{ id, x, z,
 * r, vx, vz }] in metres; scale: world units a metre (0.1); statics: the world's StaticField (engine/contact.js). Sets world.characterSystem (the tools read it) unless
 * the world already has one (the lantern market of ?chars=<n>). Returns { system, bodies, stats() } or null.
 */
export function mountStreetCrowd(world, { points, groundAt = () => 3.95, movers = () => [], options, scale = 0.1, seed = 31, name = 'street', avoid = null, statics = null, drawScale = null }) {
  if (!options || !points?.length || world.characterSystem) return null
  const loop = loopOf(points)
  const places = loopPlaces(loop, { seed, avoid })
  const system = createCharacters({
    count: options.count,
    seed,
    places,
    groundAt,
    startHour: 13,
    hoursPerSecond: 1 / 60,
    lod: options.lod,
    route: loopRouteOf(loop),
    // the world's static field (engine/contact.js): walls and trunks hold the people too
    statics,
  })
  const root = new Group()
  const { farPx, midPx } = system.lod
  root.name = 'Characters (' + name + ')'
  root.scale.setScalar(scale)
  const bodies = createBodies(system, { world, tier: options.tier ?? 'desktop' })
  root.add(bodies.root)
  world.add('characters', root)
  const eye = [0, 0, 0]
  const personBody = { x: 0, z: 0, r: 0.3, vx: 0, vz: 0 }
  let last = null,
    clockSeen = null,
    cpu = 0
  const v = new Vector3()
  world.animate((_, dt) => {
    const t0 = performance.now()
    // the world clock (set_time) sets the hour (Europe/London wall clock), then it runs at a game hour a minute
    const c = world.clock
    const key = c ? (c.instant ?? c.value ?? null) : null
    if (key !== clockSeen) {
      clockSeen = key
      if (c?.instant) {
        const ms = Date.parse(c.instant)
        system.setHour((((ms + zoneOffsetMs(ms, 'Europe/London')) / 3600000) % 24 + 24) % 24)
      } else if (c?.value === 'night') system.setHour(21)
      else if (c?.value === 'day') system.setHour(13)
    }
    const cam = globalThis.player?.camera
    let person = null
    if (cam) {
      cam.getWorldPosition(v)
      // on a mirrored Earth -1 the eye is on screen, the crowd in data space (moglob.js world.mirror)
      world.mirror?.toData(v)
      eye[0] = v.x / scale
      eye[1] = v.y / scale
      eye[2] = v.z / scale
      if (eye[1] - groundAt(eye[0], eye[2]) < 2.4) {
        personBody.vx = last ? (eye[0] - last[0]) / Math.max(dt, 1e-3) : 0
        personBody.vz = last ? (eye[2] - last[2]) / Math.max(dt, 1e-3) : 0
        personBody.x = eye[0]
        personBody.z = eye[2]
        person = personBody
      }
      last = [eye[0], eye[1], eye[2]]
    }
    if (drawScale) system.lod.farPx = Math.min(farPx * drawScale(), midPx)
    system.update(dt, { eye: cam ? eye : null, personBody: person, movers: movers(), pxPerM: pxPerMetre(cam) })
    bodies.update()
    world.revision++
    cpu = performance.now() - t0
  })
  world.cleanup(() => {
    system.dispose()
    bodies.dispose()
  })
  const toWorld = (m) => [m[0] * scale, m[1] * scale, m[2] * scale]
  world.characterSystem = {
    system,
    bodies,
    characters(n = 12) {
      const cam = globalThis.player?.camera
      const p = cam ? cam.getWorldPosition(new Vector3()) : new Vector3()
      return system.list(p.x / scale, p.z / scale, n).map((c) => ({ ...c, at: toWorld([c.metres[0], c.metres[1] + 1.6, c.metres[2]]) }))
    },
    find: (id) => system.find(id),
    steer: ({ id, ...rest }) => system.steer(id, rest),
    /** The steady CPU of the people (warm code, 72 Hz steps at the current eye): n steps, the median and p95 (ms). */
    bench(n = 300) {
      const s = system
      if (!s) return null
      const ms = [], band = []
      for (let i = 0; i < n; i++) {
        const a = performance.now()
        s.update(1 / 72, { eye: eye, pxPerM: pxPerMetre() })
        if (i < n / 3) continue
        ms.push(performance.now() - a)
        band.push(s.stats.bandMs)
      }
      ms.sort((a, b) => a - b)
      band.sort((a, b) => a - b)
      const q = (a, f) => Math.round(a[Math.min(a.length - 1, Math.floor(a.length * f))] * 100) / 100
      return { steps: ms.length, median_ms: q(ms, 0.5), p95_ms: q(ms, 0.95), band_median_ms: q(band, 0.5), near: s.stats.near, mid: s.stats.mid, far: s.stats.far, dot: s.stats.dot }
    },
    head(id) {
      const p = system.find(id)
      return p && !p.indoors ? toWorld([p.x, p.y + p.body.H * 0.93, p.z]) : null
    },
  }
  world.characterSystem.stats = () => out.stats()
  const out = {
    system,
    bodies,
    stats: () => {
      const s = system.stats
      return { people: system.people.length, cpu_ms: Math.round(cpu * 100) / 100, system_ms: Math.round(s.ms * 100) / 100, budget_ms: system.lod.budgetMs, near: s.near, bodies: s.bodies, mid: s.mid, far: s.far, dot: s.dot, hidden: s.hidden, indoors: s.indoors, bumps: s.bumps, levels_px: [Math.round(s.nearPx), Math.round(s.midPx), system.lod.farPx, system.lod.dotPx], rings_m: system.rings(), drawn: { ...bodies.counts } }
    },
  }
  return out
}

/** A mover from an object's position in metres, its velocity from the last call (m/s). */
export function moverOf(id, r, position) {
  let last = null,
    lastT = 0
  const m = { id, r, x: 0, z: 0, vx: 0, vz: 0 }
  return () => {
    const p = position()
    if (!p) return null
    const t = performance.now() / 1000
    if (last && t > lastT) {
      m.vx = (p[0] - last[0]) / (t - lastT)
      m.vz = (p[1] - last[1]) / (t - lastT)
    }
    m.x = p[0]
    m.z = p[1]
    last = [p[0], p[1]]
    lastT = t
    return m
  }
}

/**
 * The crowd of Crumble's walk (#crumble) on the Jubilee Park circuit (patrol-route.js); he is its mover.
 * (Squibb's patrol, #patrol, had one too: it is #moglob's street crowd now, worlds/moglob-patrol.js.)
 */
export function wharfCrowd(world, { route, tier = sharedGovernor().tier } = {}) {
  const pts = route.getSpacedPoints(240).slice(0, -1).map((p) => [p.x * 10, p.z * 10])
  const big = moverOf('crumble', crumbleM(3), () => (world.crumble ? [world.crumble.position.x, world.crumble.position.z] : null))
  return mountStreetCrowd(world, {
    points: pts,
    groundAt: () => 3.95,
    movers: () => {
      const m = big()
      return m ? [m] : []
    },
    options: streetCrowdOptions(undefined, tier),
    seed: 37,
    name: 'Crumble walk',
  })
}
