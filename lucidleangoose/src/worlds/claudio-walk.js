// A supervised run on the two sides of a single, surveyed footway.
// The survey supplies a desired direction. Actual travel integrates paw and contact forces.
import { makeRun } from './claudio-run.js'
import { lookout } from './claudio.js'

const { sin, cos, atan2, PI, hypot, min, max } = Math
const clamp = (v, a, b) => min(b, max(a, v))
export function parkWalk(map, ground, field) {
  // Locate the segment by coordinates, independent of source feature order.
  const road = map.roads.find(
    ([bridge, p]) => !bridge && p[0] === 1449 && p[1] === 1865 && p[2] === 1521 && p[3] === 1434,
  )
  if (!road) throw Error('Jubilee Park pavement has moved')
  const [x, z, X, Z] = road[1].map((v) => v / 10)
  const length = hypot(X - x, Z - z),
    u = (X - x) / length,
    v = (Z - z) / length
  const direction = atan2(u, v),
    mid = -4.35,
    radius = 0.57,
    begin = 6,
    run = length - 2 * begin,
    half = run + PI * radius
  function place(s, d) {
    const a = x + u * s - v * d,
      b = z + v * s + u * d
    return { x: a, z: b, y: ground.heightAt(a, b, 0, 3.98) }
  }
  function at(distance) {
    const rem = distance % (2 * half),
      m = rem < 0 ? rem + 2 * half : rem,
      back = m >= half,
      e = back ? -1 : 1,
      t = m % half
    const angle = max(0, t - run) / radius
    const along = (back ? length - begin : begin) + e * (min(t, run) + radius * sin(angle))
    return {
      ...place(along, mid + e * radius * cos(angle)),
      along,
      yaw: direction + (back ? PI : 0) + angle,
      bend: run - t,
      back,
    }
  }
  // Check both rails and end turns against the actual registered steps,
  // walls and trunks. Fail closed on a changed survey.
  for (let m = 0; m < 2 * half; m += 0.12) {
    const p = at(m)
    if (p.y < 4.09 || field.depth(p.x, p.z, 0.41) > 0)
      throw Error('Check Claudio’s pavement at ' + m.toFixed(1) + ' m')
  }
  const paved = (x, z) => ground.heightAt(x, z, 0, 3.98) >= 4.09
  return { at, place, mid, half, arc: PI * radius, direction, length, paved }
}

export function lineClear(field, a, b, margin = 0.08, trim = 0.5) {
  const len = hypot(b.x - a.x, b.z - a.z)
  for (let t = 0.14; t < len - trim; t += 0.16) {
    if (field.depth(a.x + ((b.x - a.x) * t) / len, a.z + ((b.z - a.z) * t) / len, margin) > 0) return false
  }
  return true
}

// Look for a conflict along the curve, including the trailing end of the
// body. Current motion only. Fast closing hazards get extra warning time.
export function conflicts(path, s, actors, cautious = false) {
  const t0 = s.distance ?? 0
  // All observers share this forecast. An earlier hit wins ties in actor order.
  const forecast = []
  const ref = (forecast[0] = path.at(t0))
  const dx = s.x - ref.x,
    dz = s.z - ref.z
  let danger = null,
    first = Infinity
  for (const a of actors) {
    const vx = a.vx || 0,
      vz = a.vz || 0
    const approach = hypot(vx, vz)
    // Compare a second, walking-speed pass. A stationary car still occupies
    // its whole footprint, but needs less reserve than a moving one.
    const buffer = cautious && a.label === 'Traffic' ? min(a.space ?? 1.25, 0.48 + 1.55 * approach) : a.space
    const r = a.r + (buffer ?? 1)
    if (hypot(a.x - s.x, a.z - s.z) > 11 + r + 2 * approach) continue
    for (let k = 0; k <= 20; k++) {
      const t = k / 10
      if (t >= first) break
      const speed = cautious ? min(1.1, s.speed + 1.7 * t) : min(3.8, s.speed + 1.7 * t)
      const q = (forecast[k] ??= path.at(t0 + t * speed))
      const rx = a.x + vx * t - q.x - dx * max(0, 1 - t),
        rz = a.z + vz * t - q.z - dz * max(0, 1 - t)
      const f = rx * sin(q.yaw) + rz * cos(q.yaw),
        side = rx * cos(q.yaw) - rz * sin(q.yaw)
      // When already beside somebody, allow motion out of their space.
      if (f < 0 && k === 0) break
      if (hypot(max(0, Math.abs(f) - 0.7), max(0, Math.abs(side) - 0.25)) < r + 0.16) {
        first = t
        danger = a
        break
      }
    }
  }
  return danger
}

// Can a stopped body be hit? Compare reachable refuges on this pavement
// against short, constant-velocity extrapolations. This sees observations,
// including multiple feet of one actor, without knowing its next command.
export function refuge(p, actors, path, field, current = 0) {
  if (!path.paved || p.bend < 0) return 0
  const d = sin(p.yaw),
    c = cos(p.yaw)
  const hazards = []
  for (const a of actors) {
    const x = a.x - p.x,
      z = a.z - p.z
    const vx = a.vx || 0,
      vz = a.vz || 0
    const t = clamp(-(x * vx + z * vz) / max(0.001, vx * vx + vz * vz), 0, 2.2)
    const f = d * (x + t * vx) + c * (z + t * vz)
    const along = max(0, Math.abs(f) - (a.reach ?? 0))
    if (along < a.r + 1.35) hazards.push({ f: along, side: c * (x + t * vx) - d * (z + t * vz), r: a.r })
  }
  function clearance(offset) {
    let gap = 0.36
    for (const h of hazards) gap = min(gap, hypot(max(0, Math.abs(h.f) - 0.65), offset - h.side) - h.r - 0.23)
    return gap
  }
  if (clearance(0) >= 0.24) return 0
  let best = clearance(0),
    shift = 0
  for (const side of [-1, 1])
    for (let i = 1; i <= 10; i++) {
      const offset = i * 0.15 * side,
        x = p.x + c * offset,
        z = p.z - d * offset
      if (!path.paved(x + c * 0.19 * side, z - d * 0.19 * side) || field.depth(x, z, 0.33) > 0) break
      const score = clearance(offset) - 0.055 * Math.abs(offset) - 0.09 * Math.abs(offset - current)
      if (score > best + 0.01) {
        best = score
        shift = offset
      }
    }
  return shift
}

export function outing(path, field) {
  const run = makeRun({ gate: 0 }),
    { s } = run,
    gaze = lookout()
  Object.assign(s, path.at(0), { distance: 0 })
  const memory = [],
    last = new Map()
  const trees = field.list
    .filter((a) => a.kind === 'trunk' && hypot(a.x - s.x, a.z - s.z) < 46)
    .map((a, i) => ({ x: a.x, z: a.z, id: 'tree' + i, label: 'Plane trees', salience: 0.65 }))
  let tick = 0,
    balance = 0,
    chosen = null,
    held = 0,
    look = 0,
    speed = 0,
    obstacle = null,
    stopUntil = 0,
    reason = '',
    pause = 0,
    gate = null,
    focus = null,
    offset = 0,
    hold = 0
  function think(actors) {
    const p = path.at(s.distance)
    const visitor = conflicts(path, s, actors)
    obstacle = visitor
    // Approach blind turns under control. The safety margin is separate
    // from the measured stopping response of this particular gait.
    const cruise = 3.45 + 0.33 * sin(s.distance * 0.34 + 0.2)
    speed = p.bend <= 0.65 ? 1.08 : min(cruise, Math.sqrt(1.08 ** 2 + 5.4 * (p.bend - 0.65)))
    reason = p.bend < 2.6 ? 'Turning' : 'Exploring'
    if (visitor) {
      if (s.speed <= 1.12 && !conflicts(path, s, actors, true)) {
        speed = min(speed, 1.1)
        reason = 'Passing slowly'
      } else {
        stopUntil = s.t + 0.38
        reason =
          visitor.label === 'Fox'
            ? 'Watching the fox'
            : visitor.label === 'Traffic'
              ? 'Traffic'
              : 'Giving way'
      }
    }
    if (s.t < stopUntil) {
      speed = 0
      if (!visitor) reason = 'Checking the way'
    }
    if (gate) {
      const gap = gate.distance - s.distance
      speed = min(speed, Math.sqrt(max(0, 5 * (gap - 2.45))))
      if (gap < 2.8) {
        speed = 0
        reason = 'Path closed'
      }
    }
    if (speed <= 1.1 || offset) {
      const shelter = refuge(p, actors, path, field, offset)
      if (shelter) {
        offset = shelter
        hold = s.t + 0.9
      } else if (s.t > hold) offset = 0
      if (offset) {
        speed = 0
        reason = 'Stepping aside'
      }
    }
    const samples = []
    for (const a of [...actors, ...trees]) {
      if (!a.label || a.label === 'Traffic' || s.t - (last.get(a.id) ?? -100) < 16) continue
      const dx = a.x - s.x,
        dz = a.z - s.z,
        forward = dx * sin(s.yaw) + dz * cos(s.yaw)
      if (forward < 0.15 || hypot(dx, dz) > 5.95 || !lineClear(field, s, a)) continue
      samples.push({
        id: a.id,
        point: [dx * cos(s.yaw) - dz * sin(s.yaw), a.label === 'Fox' ? -0.23 : 0.42, forward],
        salience: a.salience ?? 1,
        actor: a,
      })
    }
    const target = gaze(0.1, samples)
    focus = samples.find((q) => q.id === target.id)?.actor
    held = chosen === target.id ? held + 1 : 0
    chosen = target.id
    look = target.yaw
    if (focus && held >= 3 && (!memory.length || s.t - memory.at(-1).t > 3.5) && p.bend > 3) {
      const m = {
        id: chosen,
        label: focus.label,
        t: s.t,
        x: s.x,
        z: s.z,
        subject: [focus.x, focus.z],
        yaw: s.yaw + look,
      }
      last.set(chosen, s.t)
      memory.push(m)
      if (memory.length > 8) memory.shift()
      if (focus.label === 'Fox') pause = s.t + 0.9
    }
    if (s.t < pause && speed > 0) {
      speed = 0
      reason = 'Watching the fox'
    }
  }
  function recoil() {
    stopUntil = max(stopUntil, s.t + 0.32)
    speed = 0
    reason = 'Recovering'
  }
  function update(dt, sense) {
    balance += dt
    while (balance >= run.dt || tick === 0) {
      if (tick % 12 === 0) think(sense())
      run.stride(path.at, speed, look, speed === 0 ? 0.72 : 0, offset)
      // Muscle length depends on the last joint solve, so integrate it on the body clock.
      run.pose()
      balance -= run.dt
      tick++
    }
  }
  function barrier() {
    if (gate) {
      gate = null
      return
    }
    // The barrier spans both directions. If the outbound straight is too short,
    // put it on the return, behind the dog's current position in physical space.
    const { bend } = path.at(s.distance)
    const distance = s.distance + (bend >= 5 ? min(7, bend - 0.5) : bend + path.arc + max(5, bend + 3))
    const q = path.at(distance)
    gate = { ...path.place(q.along, path.mid), yaw: path.direction, distance }
  }
  return {
    path,
    run,
    update,
    barrier,
    recoil,
    memory,
    get obstacle() {
      return obstacle
    },
    get gate() {
      return gate
    },
    get focus() {
      return focus
    },
    get target() {
      return speed
    },
    get reason() {
      return reason
    },
  }
}
