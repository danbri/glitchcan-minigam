// Drift City's people on the shared character system (src/engine/characters/): the people of #titancity since
// 2026-12-15 (they replace Drift's one-off walkers and the night-market opt-in; ?crowd=<n> sets the number). A district of 3 x 3 streaming blocks round the eye, in a local tangent frame at its
// centre: homes and workplaces of the lots (titan-people.js placesOf) as doors on the lots' pavements, the
// markets' tea stalls, and spots on the pavements for a stroll. People walk the pavement lines (a route
// along the street grid, as Drift's walkers), not through buildings. When the eye leaves the middle block
// the district is built again round the eye's block. Everybody is fictional. Docs: docs/characters-20261215.md,
// section 10.
import { Group, Quaternion, Vector3 } from 'three'
import { createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies } from '../engine/characters/body.js'
import { BLOCK_LOTS, planBlock } from './titan-city-plan.js'
import { PAVEMENT, placesOf } from './titan-people.js'
import { fromSphere, onSphere, tiltAt } from './titan-terrain.js'

/** People, CPU budget (ms a frame) and level-of-detail rings for a device tier (governor.js TIERS). */
export function crowdTier(tier = 'desktop', lite = false) {
  if (tier === 'quest') return { count: 800, radius: 2, lod: { near: 10, mid: 35, far: 120, dots: 900, budgetMs: 1.5, secondary: 16, maxBand: 80 } }
  if (/phone/.test(tier) || lite) return { count: 500, radius: 1, lod: { near: 8, mid: 30, far: 100, dots: 700, budgetMs: 1.2, secondary: 12, maxBand: 50 } }
  return { count: 2000, radius: 2, lod: { near: 14, mid: 50, far: 160, dots: 1500, budgetMs: 2.5, secondary: 32, maxBand: 300 } }
}

/** The pavement line nearest v (a street line k C, the pavement PAVEMENT off it on v's side). */
const pavementOf = (C, v) => {
  const k = Math.round(v / C)
  return k * C + (v >= k * C ? PAVEMENT : -PAVEMENT)
}

/**
 * A route along the pavements of Drift's street grid in a frame whose origin is Drift's local (mx, mz):
 * to the pavement line by the start, along it to the pavement line by the target, along that, then in.
 */
export function pavementRoute(C, mx = 0, mz = 0) {
  return (x0, z0, x1, z1) => {
    const za = pavementOf(C, z0 + mz) - mz,
      xb = pavementOf(C, x1 + mx) - mx,
      zb = pavementOf(C, z1 + mz) - mz
    const pts = [[x0, za], [xb, za], [xb, zb], [x1, z1]]
    const out = []
    for (const p of pts) {
      const q = out[out.length - 1] ?? [x0, z0]
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.6) out.push(p)
    }
    return out
  }
}

/**
 * The places of the district round block (bx0, bz0), in metres from its centre (mx, mz):
 * doors (home, work) on each lot's south pavement, spots on the pavements of every built lot, the tea stalls.
 * plans(bx, bz) -> planBlock(...) (the stream's plans when it has them). ground(x, z) in the same frame.
 */
export function titanDistrictPlaces(gen, bx0, bz0, { plans = (bx, bz) => planBlock(gen, bx, bz, { tubes: false }), ground = () => 0, radius = 1 } = {}) {
  const C = gen.C,
    S0 = BLOCK_LOTS * C
  const mx = (bx0 + 0.5) * S0,
    mz = (bz0 + 0.5) * S0
  const list = []
  for (let i = -radius; i <= radius; i++)
    for (let j = -radius; j <= radius; j++) {
      const pl = plans(bx0 + i, bz0 + j)
      if (!pl) continue
      const { homes, works } = placesOf(pl.lots)
      // a block with few homes (the neon strip, the financial core) gets flats over every third workplace, so
      // its people do not all share two doors
      if (homes.length < 4) homes.push(...works.filter((_, k) => k % 3 === 0))
      for (const [kind, ls] of [['home', homes], ['work', works]])
        for (const l of ls) list.push({ id: kind + ':' + l.id, kind, x: l.x - mx, z: (l.cz + 1) * C - PAVEMENT - mz, door: true })
      for (const l of pl.lots)
        if (l.h > 0) list.push({ id: 'spot:' + l.id, kind: 'spot', x: l.x - mx, z: l.cz * C + PAVEMENT - mz })
      // the aisles of the markets (stalls come six a lot, 3 by 2, 7 m apart): spots for a stroll among them
      for (let i = 0; i + 6 <= pl.stalls.length; i += 6) {
        const ax = pl.stalls[i + 1].x - mx,
          az = (pl.stalls[i].z + pl.stalls[i + 3].z) / 2 - mz
        for (const o of [-9, -4.5, 0, 4.5, 9]) list.push({ id: 'spot:' + pl.key + ':aisle' + i + ':' + o, kind: 'spot', x: ax + o, z: az, aisle: true })
      }
      pl.stalls.forEach((st, k) => {
        const x = st.x - mx,
          z = st.z - mz,
          fz = Math.abs(st.ry) < 1 ? 1 : -1, // row 0 faces +z, row 1 -z: both toward the aisle
          gy = ground(x, z),
          w = 4.1,
          d = 2.5
        list.push({
          id: 'stall:' + pl.key + ':' + k,
          kind: 'stall',
          x,
          z,
          face: fz > 0 ? 0 : Math.PI,
          width: w,
          front: [x, z + fz * (d / 2 + 0.55)],
          back: [x, z - fz * (d / 2 + 0.55)],
          box: [x - w / 2, z - d / 2, x + w / 2, z + d / 2],
          counter: [x - w / 2, gy, z - d / 2, x + w / 2, gy + 0.95, z + d / 2],
          // the markets' strings of lanterns stay in the block's own draw (titan-city.js): no second set here
          lanterns: [],
          hue: st.s,
        })
      })
    }
  const half = (radius + 0.5) * S0
  return { places: placeIndex(list, { x0: -half, z0: -half, x1: half, z1: half }), mx, mz, S0 }
}

/**
 * Mount the crowd on Drift City. ctx: { gen, root (scaled by scale), heightAt(x, z) (m above the sphere),
 * clock ({ look }), planOf(bx, bz) or null, tier, lite, count (0: the tier's), scale }.
 * Returns { update(dt), facade (world.characterSystem), stats(), walkingNear(x, z, r), dispose() }.
 */
export function mountTitanCrowd(world, { gen, root, heightAt, clock, planOf = null, tier = 'desktop', lite = false, count = 0, scale = 0.1, start = [-221, 48.4] }) {
  const T = crowdTier(tier, lite)
  const S0 = BLOCK_LOTS * gen.C
  let d = null // the district now: { bx, bz, mx, mz, g0, system, bodies, frame }
  let lastBuild = -Infinity
  let builds = 0
  const v = new Vector3()
  const eye = [0, 0, 0]
  let dormant = false
  const ms = { last: 0, smooth: 0 }

  function build(bx, bz, near = null) {
    const t0 = performance.now()
    drop()
    const mx0 = (bx + 0.5) * S0,
      mz0 = (bz + 0.5) * S0
    const g0 = heightAt(mx0, mz0)
    const ground = (x, z) => heightAt(mx0 + x, mz0 + z) - g0
    const { places, mx, mz } = titanDistrictPlaces(gen, bx, bz, { radius: (count || T.count) > 900 ? 2 : T.radius, plans: (i, j) => (planOf ? planOf(i, j) : planBlock(gen, i, j, { tubes: false })), ground })
    if (!places.byKind('home').length) {
      d = { bx, bz, mx, mz, g0, system: null }
      return
    }
    const system = createCharacters({
      count: count || T.count,
      // the same people for the same district
      seed: 1 + ((((bx * 73856093) ^ (bz * 19349663)) >>> 0) % 100000),
      places,
      groundAt: ground,
      startHour: clock.look === 'night' ? 21 : clock.look === 'dusk' ? 19 : 13,
      hoursPerSecond: 1 / 60,
      lod: T.lod,
      route: pavementRoute(gen.C, mx, mz),
      // most start near the eye (a market's aisles first), the rest anywhere on the district's pavements
      start: (k, r) => {
        const e = near ? [near[0] - mx, near[1] - mz] : [0, 0]
        const spots = places.byKind('spot')
        const close = spots.filter((s) => Math.hypot(s.x - e[0], s.z - e[1]) < (s.aisle ? 90 : 70))
        // about 200 start round the eye whatever the count (a busy street, not a jam); the rest anywhere
        if (!close.length || r(0) > Math.min(0.6, 200 / (count || T.count))) return null
        const s = close[Math.floor(r(1) * close.length)]
        return [s.x + (s.aisle ? (r(2) - 0.5) * 3 : 0), s.z + (s.aisle ? (r(3) - 0.5) * 3 : 0)]
      },
    })
    const bodies = createBodies(system)
    const frame = new Group()
    frame.name = 'Characters (Drift City)'
    frame.position.fromArray(onSphere(mx, mz, g0))
    frame.quaternion.copy(tiltAt(mx, mz, new Quaternion()))
    frame.add(bodies.root)
    root.add(frame)
    d = { bx, bz, mx, mz, g0, system, bodies, frame, look: clock.look, buildMs: performance.now() - t0 }
    builds++
  }
  function drop() {
    if (!d?.system) return
    d.frame.removeFromParent()
    d.system.dispose()
    d.bodies.dispose()
    d = null
  }

  function update(dt) {
    const t0 = performance.now()
    const cam = globalThis.player?.camera
    // the eye in Drift's local metres (x, z) and its height over the sphere
    let el = null
    if (cam) {
      root.updateWorldMatrix(true, false)
      const p = root.worldToLocal(cam.getWorldPosition(v))
      el = fromSphere([p.x, p.y, p.z])
    }
    const now = performance.now()
    if (!d) {
      // the first district: round the eye at street level, round the looked-at point from above
      let at = el ? [el.x, el.z] : start
      const tg = globalThis.player?.controls?.target
      if (el && tg && el.h - heightAt(el.x, el.z) > 150) {
        const t = fromSphere(root.worldToLocal(v.copy(tg)).toArray())
        at = [t.x, t.z]
      }
      build(...blockOf(at), at)
    }
    else if (el && el.h - heightAt(el.x, el.z) < 150 && now - lastBuild > 2000) {
      // the eye left the middle block (with 0.15 of a block of slack): build the district round it again
      const [bx, bz] = blockOf([el.x, el.z])
      const out = Math.max(Math.abs(el.x - d.mx), Math.abs(el.z - d.mz)) > S0 * 1.15
      if ((bx !== d.bx || bz !== d.bz) && out) {
        lastBuild = now
        build(bx, bz, [el.x, el.z])
      }
    }
    const s = d?.system
    if (!s) return
    // far away or high up (an aerial or orbital view): nobody can be seen; the district sleeps
    dormant = !!el && Math.hypot(el.x - d.mx, el.z - d.mz, el.h - d.g0) > T.lod.dots + 2.5 * S0
    d.frame.visible = !dormant
    if (dormant) {
      ms.last = performance.now() - t0
      return
    }
    if (d.look !== clock.look) {
      d.look = clock.look
      s.setHour(clock.look === 'night' ? 21 : clock.look === 'dusk' ? 19 : 13)
    }
    if (cam) {
      d.frame.updateWorldMatrix(true, false)
      const e = d.frame.worldToLocal(cam.getWorldPosition(v))
      eye[0] = e.x
      eye[1] = e.y
      eye[2] = e.z
    }
    s.update(dt ?? 0, { eye: cam ? eye : null })
    d.bodies.update()
    ms.last = performance.now() - t0
    ms.smooth = ms.smooth * 0.9 + ms.last * 0.1
  }
  const blockOf = ([x, z]) => [Math.floor(x / S0), Math.floor(z / S0)]
  const toWorld = (m) => {
    d.frame.updateWorldMatrix(true, false)
    return d.frame.localToWorld(v.set(m[0], m[1], m[2])).toArray()
  }
  const sys = () => {
    if (!d?.system) throw new Error('No people in Drift City near the view.')
    return d.system
  }
  // world.characterSystem: the tools (list_characters, steer_character, a camera's follows) read it
  const facade = {
    get system() {
      return d?.system ?? null
    },
    get bodies() {
      return d?.bodies ?? null
    },
    characters(n = 12) {
      if (!d?.system) return []
      const cam = globalThis.player?.camera
      let x = 0,
        z = 0
      if (cam) {
        d.frame.updateWorldMatrix(true, false)
        const e = d.frame.worldToLocal(cam.getWorldPosition(new Vector3()))
        x = e.x
        z = e.z
      }
      return d.system.list(x, z, n).map((c) => ({ ...c, at: toWorld([c.metres[0], c.metres[1] + 1.6, c.metres[2]]) }))
    },
    find: (id) => d?.system?.find(id) ?? null,
    stats: () => stats(),
    /** The steady CPU of the people (warm code, 72 Hz steps at the current eye): n steps, the median and p95 (ms). */
    bench(n = 300) {
      const s = d?.system
      if (!s) return null
      const ms = [], band = []
      for (let i = 0; i < n; i++) {
        const a = performance.now()
        s.update(1 / 72, { eye: eye })
        if (i < n / 3) continue
        ms.push(performance.now() - a)
        band.push(s.stats.bandMs)
      }
      ms.sort((a, b) => a - b)
      band.sort((a, b) => a - b)
      const q = (a, f) => Math.round(a[Math.min(a.length - 1, Math.floor(a.length * f))] * 100) / 100
      return { steps: ms.length, median_ms: q(ms, 0.5), p95_ms: q(ms, 0.95), band_median_ms: q(band, 0.5), near: s.stats.near, mid: s.stats.mid, far: s.stats.far, dot: s.stats.dot }
    },
    steer: ({ id, ...rest }) => sys().steer(id, rest),
    head(id) {
      const p = d?.system?.find(id)
      return p && !p.indoors ? toWorld([p.x, p.y + p.body.H * 0.93, p.z]) : null
    },
  }
  return {
    update,
    facade,
    /** People out of doors and walking (within r metres of Drift's local x, z when given). */
    walkingNear(x, z, r = Infinity) {
      if (!d?.system) return 0
      return d.system.people.filter((p) => !p.indoors && p.activity === 'walk' && Math.hypot(p.x + d.mx - x, p.z + d.mz - z) < r).length
    },
    stats,
    dispose: drop,
  }
  function stats() {
      const s = d?.system?.stats
      return {
        district: d ? [d.bx, d.bz] : null,
        builds,
        build_ms: d?.buildMs != null ? Math.round(d.buildMs) : null,
        dormant,
        people: d?.system?.people.length ?? 0,
        cpu_ms: Math.round(ms.last * 100) / 100,
        cpu_ms_smooth: Math.round(ms.smooth * 100) / 100,
        budget_ms: T.budgetMs,
        ...(s ? { near: s.near, mid: s.mid, far: s.far, dot: s.dot, hidden: s.hidden, indoors: s.indoors, rings_m: [Math.round(s.nearR), Math.round(s.midR), T.lod.far, T.lod.dots], system_ms: Math.round(s.ms * 100) / 100 } : {}),
        drawn: d?.bodies ? { ...d.bodies.counts } : null,
      }
  }
}
