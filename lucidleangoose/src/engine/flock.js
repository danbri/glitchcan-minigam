// A flock of any species in any world: the three rules of boids (Reynolds 1987: separation, alignment, cohesion)
// over each bird's nearest few neighbours (a topological neighbourhood, as starlings keep about seven: Ballerini et
// al. 2008), plus a goal (a thermal to circle, a roost, a point to follow), obstacles to avoid (a signed distance
// function: the building), threats to flee, wind and rising air, and alarm that spreads from bird to bird and fades,
// so a flock scatters at a blow and regroups after it. Each bird is a point with a velocity, its speed held between
// a minimum (it must fly) and a maximum, its turn limited by an acceleration; its wing effort (for the drawing's
// beat) is the power the step asked for. Struct of arrays (Float32Array), a uniform grid for the neighbours: about a
// thousand birds on a CPU; past that the same rules move to a compute shader (docs/rooftop-stand-20261215.md,
// section 6). No three.js.

const { hypot, sqrt, max, min, exp, cos, sin, PI, floor, atan2 } = Math

/** Herring gulls (Larus argentatus): 1.1 kg, span 1.4 m, glide 8 to 15 m/s, flap to 18; a turn of about 1 g. */
export const GULL = Object.freeze({
  speed: Object.freeze([7, 11, 19]),
  accel: 9,
  neighbours: 7,
  view: 14,
  space: 2.2,
  weights: Object.freeze({ separation: 9, alignment: 1.2, cohesion: 0.5, goal: 1, avoid: 30, threat: 26, wind: 1 }),
  // seconds for alarm to fade; how much of a neighbour's alarm a bird takes on per second
  calm: 4,
  contagion: 1.6,
})

/** A small pseudo-random generator (mulberry32): the same seed gives the same flock. */
export function rng(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A flock. options: count, species (GULL), seed, at ([x, y, z] the start's centre) and spread (m), goal (a function
 * (i, p, out3) writing the steering acceleration toward the bird's goal, or an orbit: { centre [x, y, z], radius,
 * height (band, m), turn (+1 anticlockwise seen from above, -1 clockwise) }), avoid ((x, y, z) -> signed distance,
 * with avoidNormal (x, y, z, out3)), wind ((x, y, z, out3) -> the air's velocity, rising air in out3[1]).
 */
export function createFlock({ count = 24, species = GULL, seed = 7, at = [0, 0, 0], spread = 20, goal = null, avoid = null, avoidNormal = null, wind = null } = {}) {
  const r = rng(seed)
  const n = count
  const p = new Float32Array(n * 3),
    v = new Float32Array(n * 3),
    alarm = new Float32Array(n),
    effort = new Float32Array(n),
    bank = new Float32Array(n),
    phase = new Float32Array(n),
    // a bird batted out of the air tumbles for a moment (seconds left), then flies again
    tumble = new Float32Array(n),
    // each bird's own preferred band in the orbit (a flock in a thermal is a stack, not a ring)
    level = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const a = r() * 2 * PI,
      d = spread * sqrt(r())
    p[i * 3] = at[0] + d * cos(a)
    p[i * 3 + 1] = at[1] + (r() - 0.5) * spread * 0.4
    p[i * 3 + 2] = at[2] + d * sin(a)
    const s = species.speed[1]
    v[i * 3] = -s * sin(a)
    v[i * 3 + 2] = s * cos(a)
    phase[i] = r() * 2 * PI
    level[i] = r() - 0.5
  }
  // a bird with a seek point (not NaN) leaves the goal and flies at it at its top speed: a mobbing pass at an
  // intruder, a dive at food. The caller sets and clears it (seek[i * 3] = NaN).
  const seek = new Float32Array(n * 3).fill(NaN)
  const flock = { n, p, v, alarm, effort, bank, phase, tumble, level, seek, species, goal, threats: [], time: 0, stats: { ms: 0 } }
  const acc = new Float32Array(3),
    tmp = [0, 0, 0],
    air = [0, 0, 0]
  // a uniform grid on x, z for the neighbours (cells the size of the view)
  const grid = new Map()
  function build() {
    grid.clear()
    const c = species.view
    for (let i = 0; i < n; i++) {
      const k = floor(p[i * 3] / c) * 73856093 + floor(p[i * 3 + 2] / c) * 19349663
      let list = grid.get(k)
      if (!list) grid.set(k, (list = []))
      list.push(i)
    }
  }
  const near = new Int32Array(32),
    nearD = new Float32Array(32)
  // the k nearest within view (an insertion sort into a short list)
  function neighbours(i) {
    const c = species.view,
      k = species.neighbours
    const x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2]
    let m = 0
    const gx = floor(x / c),
      gz = floor(z / c)
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const list = grid.get((gx + a) * 73856093 + (gz + b) * 19349663)
        if (!list) continue
        for (const j of list) {
          if (j === i) continue
          const d = hypot(p[j * 3] - x, p[j * 3 + 1] - y, p[j * 3 + 2] - z)
          if (d > c) continue
          if (m < k) {
            near[m] = j
            nearD[m] = d
            m++
          } else if (d < nearD[m - 1]) {
            near[m - 1] = j
            nearD[m - 1] = d
          } else continue
          for (let q = m - 1; q > 0 && nearD[q] < nearD[q - 1]; q--) {
            const tj = near[q],
              td = nearD[q]
            near[q] = near[q - 1]
            nearD[q] = nearD[q - 1]
            near[q - 1] = tj
            nearD[q - 1] = td
          }
        }
      }
    return m
  }
  function orbit(i, out) {
    const g = flock.goal
    const x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2]
    const dx = x - g.centre[0],
      dz = z - g.centre[2]
    const d = hypot(dx, dz) || 1
    // circle at the radius, at the bird's level in the band; the tangent's way round is the thermal's turn
    const turn = g.turn ?? 1
    const tx = (-dz / d) * turn,
      tz = (dx / d) * turn
    const s = species.speed[1]
    const radial = (g.radius - d) / max(g.radius, 1)
    const wantY = g.centre[1] + level[i] * (g.height ?? 10)
    out[0] = (tx * s + (dx / d) * radial * s * 1.5 - v[i * 3]) * 0.8
    out[1] = (wantY - y) * 0.3 - v[i * 3 + 1] * 0.6
    out[2] = (tz * s + (dz / d) * radial * s * 1.5 - v[i * 3 + 2]) * 0.8
  }

  /**
   * One step. threats: [{ p [x, y, z], v [x, y, z], radius (m: within it a bird is alarmed), strength (0..1) }]
   * (a dragon passing, a swatting hand); alarm spreads from there.
   */
  function step(dt, threats = flock.threats) {
    const t0 = performance.now()
    flock.time += dt
    build()
    const w = species.weights
    const [vmin, vcruise, vmax] = species.speed
    for (let i = 0; i < n; i++) {
      const i3 = i * 3
      const x = p[i3],
        y = p[i3 + 1],
        z = p[i3 + 2]
      acc[0] = acc[1] = acc[2] = 0
      if (tumble[i] > 0) {
        // batted: no steering, it falls and spins until it catches the air again
        tumble[i] -= dt
        acc[1] = -9.81 * 0.6
        effort[i] = 1
      } else {
        // the three rules over the nearest few
        const m = neighbours(i)
        let sx = 0,
          sy = 0,
          sz = 0,
          ax = 0,
          ay = 0,
          az = 0,
          cx = 0,
          cy = 0,
          cz = 0,
          heard = 0
        const space = species.space * (1 + alarm[i])
        for (let q = 0; q < m; q++) {
          const j = near[q],
            j3 = j * 3,
            d = nearD[q] || 1e-3
          if (d < space * 2) {
            const f = (space * 2 - d) / (space * 2) / d
            sx += (x - p[j3]) * f
            sy += (y - p[j3 + 1]) * f
            sz += (z - p[j3 + 2]) * f
          }
          ax += v[j3]
          ay += v[j3 + 1]
          az += v[j3 + 2]
          cx += p[j3]
          cy += p[j3 + 1]
          cz += p[j3 + 2]
          heard = max(heard, alarm[j])
        }
        if (m) {
          acc[0] += w.separation * sx + w.alignment * (ax / m - v[i3]) * 0.5 + w.cohesion * (cx / m - x) * 0.2 * (1 - 0.6 * alarm[i])
          acc[1] += w.separation * sy + w.alignment * (ay / m - v[i3 + 1]) * 0.5 + w.cohesion * (cy / m - y) * 0.2 * (1 - 0.6 * alarm[i])
          acc[2] += w.separation * sz + w.alignment * (az / m - v[i3 + 2]) * 0.5 + w.cohesion * (cz / m - z) * 0.2 * (1 - 0.6 * alarm[i])
        }
        // alarm: caught from the neighbours, then fading
        // (a bird takes on most of what it hears, not all of it, so the flock's alarm fades as a whole)
        const heardOf = 0.8 * heard
        const caught = heardOf > alarm[i] ? alarm[i] + species.contagion * dt * (heardOf - alarm[i]) : 0
        alarm[i] = max(alarm[i] * exp(-dt / species.calm), min(1, caught))
        // the goal (weaker while alarmed: a scared flock leaves the thermal, then comes back to it)
        if (seek[i3] === seek[i3]) {
          const dx = seek[i3] - x,
            dy = seek[i3 + 1] - y,
            dz = seek[i3 + 2] - z
          const d = hypot(dx, dy, dz) || 1
          const s = species.speed[2]
          acc[0] += ((dx / d) * s - v[i3]) * 1.2
          acc[1] += ((dy / d) * s - v[i3 + 1]) * 1.2
          acc[2] += ((dz / d) * s - v[i3 + 2]) * 1.2
        } else if (flock.goal) {
          if (typeof flock.goal === 'function') flock.goal(i, [x, y, z], tmp)
          else orbit(i, tmp)
          const gw = w.goal * (1 - 0.8 * alarm[i])
          acc[0] += gw * tmp[0]
          acc[1] += gw * tmp[1]
          acc[2] += gw * tmp[2]
        }
        // threats: flee from where the threat will be, and be alarmed by it
        // (a bird on a seek pass is committed to it: it does not shy from the threats until the pass ends)
        for (const th of seek[i3] === seek[i3] ? [] : threats) {
          const lead = 0.6
          const dx = x - (th.p[0] + th.v[0] * lead),
            dy = y - (th.p[1] + th.v[1] * lead),
            dz = z - (th.p[2] + th.v[2] * lead)
          const d = hypot(dx, dy, dz) || 1e-3
          if (d > th.radius * 2) continue
          const k = (th.strength ?? 1) * (1 - d / (th.radius * 2))
          alarm[i] = max(alarm[i], min(1, k * 1.5))
          const f = (w.threat * k) / d
          acc[0] += dx * f
          acc[1] += dy * f + 2 * k
          acc[2] += dz * f
        }
        // obstacles: push out along the distance field's normal within a margin that grows with speed
        if (avoid) {
          const sp = hypot(v[i3], v[i3 + 1], v[i3 + 2])
          // (a bird on a seek pass keeps a tight margin: it means to come close)
          const margin = seek[i3] === seek[i3] ? 2.5 + 0.2 * sp : 4 + 0.8 * sp
          const ahead = 0.7
          const d = avoid(x + v[i3] * ahead, y + v[i3 + 1] * ahead, z + v[i3 + 2] * ahead)
          if (d < margin) {
            avoidNormal(x, y, z, tmp)
            const k = w.avoid * (1 - d / margin) ** 2
            acc[0] += tmp[0] * k
            acc[1] += tmp[1] * k
            acc[2] += tmp[2] * k
          }
        }
      }
      // limits: the turn (the acceleration) and the speed
      const al = hypot(acc[0], acc[1], acc[2])
      const amax = species.accel * (1 + 0.8 * alarm[i])
      if (al > amax && tumble[i] <= 0) {
        acc[0] *= amax / al
        acc[1] *= amax / al
        acc[2] *= amax / al
      }
      // the air: a bird in the air moves with the wind, and rising air lifts it (soaring costs no beat)
      if (wind) wind(x, y, z, air)
      else air[0] = air[1] = air[2] = 0
      let vx = v[i3] + acc[0] * dt,
        vy = v[i3 + 1] + acc[1] * dt,
        vz = v[i3 + 2] + acc[2] * dt
      let sp = hypot(vx, vy, vz) || 1e-3
      const top = vmax * (1 + 0.15 * alarm[i])
      if (tumble[i] <= 0) {
        const s = sp < vmin ? vmin / sp : sp > top ? top / sp : 1
        vx *= s
        vy *= s
        vz *= s
        sp *= s
      }
      // the effort a beat must give: a climb against the rising air, a speed above the glide, a hard turn
      const climb = vy - air[1] * w.wind
      const e = max(0, climb / 3) + max(0, (sp - vcruise) / (vmax - vcruise)) + al / (species.accel * 3) + 0.6 * alarm[i]
      effort[i] += (min(1, e) - effort[i]) * (1 - exp(-dt * 4))
      v[i3] = vx
      v[i3 + 1] = vy
      v[i3 + 2] = vz
      p[i3] += (vx + air[0] * w.wind) * dt
      p[i3 + 1] += (vy + air[1] * w.wind) * dt
      p[i3 + 2] += (vz + air[2] * w.wind) * dt
      // the bank of a coordinated turn: the sideways acceleration over g
      const hx = vx / sp,
        hz = vz / sp
      const lateral = acc[0] * hz - acc[2] * hx
      bank[i] += (atan2(lateral, 9.81) - bank[i]) * (1 - exp(-dt * 5))
      phase[i] += dt * 2 * PI * (2.6 + 1.2 * effort[i])
    }
    flock.stats.ms = performance.now() - t0
  }

  /** Alarm every bird within radius of a point (a roar, a blow), at a strength 0..1. */
  function startle(at, radius, strength = 1) {
    for (let i = 0; i < n; i++) {
      const d = hypot(p[i * 3] - at[0], p[i * 3 + 1] - at[1], p[i * 3 + 2] - at[2])
      if (d < radius) alarm[i] = max(alarm[i], strength * (1 - (0.5 * d) / radius))
    }
  }
  /** A bird struck: a change of velocity, a tumble of `seconds`, full alarm. */
  function bat(i, dv, seconds = 1.2) {
    v[i * 3] += dv[0]
    v[i * 3 + 1] += dv[1]
    v[i * 3 + 2] += dv[2]
    tumble[i] = seconds
    alarm[i] = 1
  }
  /** The birds within radius of a point: indices. */
  function within(at, radius) {
    const out = []
    for (let i = 0; i < n; i++) if (hypot(p[i * 3] - at[0], p[i * 3 + 1] - at[1], p[i * 3 + 2] - at[2]) < radius) out.push(i)
    return out
  }
  /** How spread the flock is: the mean distance from its centre (m), and its mean alarm. */
  function shape() {
    let cx = 0,
      cy = 0,
      cz = 0,
      a = 0
    for (let i = 0; i < n; i++) {
      cx += p[i * 3]
      cy += p[i * 3 + 1]
      cz += p[i * 3 + 2]
      a += alarm[i]
    }
    cx /= n
    cy /= n
    cz /= n
    let s = 0
    for (let i = 0; i < n; i++) s += hypot(p[i * 3] - cx, p[i * 3 + 1] - cy, p[i * 3 + 2] - cz)
    return { centre: [cx, cy, cz], spread: s / n, alarm: a / n }
  }
  return Object.assign(flock, { step, startle, bat, within, shape })
}
