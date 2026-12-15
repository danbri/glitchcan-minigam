import { crumbleM } from '../worlds/crumble-c-body.js'
// One contact layer for the agents of a world: every character and vehicle is a
// body (circles on the ground plane, in the body's own frame, with a height and
// a mass from its size and density), and the static colliders come from the
// world's data (building footprints as wall segments, tree trunks as circles,
// stalls and benches as boxes, quays as segments). A grid is the broadphase.
// Bodies near the eye get full contact (positional correction by mass,
// closing speed, impulse, an event to each owner); far bodies get none, and
// their owners keep clear of the statics at the route level (planRoute: a
// lateral offset along a route, chosen once, because statics do not move).
// The crowd's people use the same static field (crowd.js) and see the other
// bodies as movers. No three.js: Node tests and benches run it.
// Metres, kilograms, seconds; x east, z south (the scene frame).
// Design and measurements: docs/agent-physics-20261215.md.

const { sqrt, floor, min, max, abs, sin, cos, PI } = Math

/** Densities, kg/m^3. A body's mass is density x fill x the volume of its capsule (massOf). */
export const DENSITY = Object.freeze({ flesh: 1040, robot: 450, car: 160, wood: 700 })

/**
 * Mass of a body part from its size: a cylinder of a radius and height, times its density and the share of that
 * cylinder the body fills (a person fills about a fifth of the cylinder round them; a fox, a tenth of the one round
 * its trunk and legs: the legs are thin and the air under the belly is empty). Checked against real masses in
 * tests/agent-physics.test.js (people 60 to 90 kg, red foxes 5 to 8 kg, Crumble's anatomy 4.0e5 kg).
 */
export function massOf(height, radius, density = DENSITY.flesh, fill = 1) {
  return density * fill * PI * radius * radius * height
}

/**
 * Body shapes by kind: parts ([x, z, r, lo, hi] circles in the body frame, +z forward, from lo to hi metres above
 * the ground; lo, hi default 0 and the height), height, density and fill. Sizes from the
 * models: the crowd's person (crowd radius 0.25 m, 1.6 to 1.9 m tall), the sparring fox (0.6 m long, shoulder
 * 0.35 m; red foxes weigh 5 to 8 kg), Crumble (crumble-c-body.js: shoulders 5.6 m either side, hind hips 3.6 m,
 * fore limbs at z +4.4, hind at -5.0, head to +9.8, all at the first build's 19 m and scaled by CRUMBLE_SIZE to
 * 12.7 m to the top of the back; 4.0e5 kg in its anatomy),
 * a cab (London taxi, 4.6 x 1.8 m, about 1,500 kg) and a Parkie (about 1.6 m, a hollow robot).
 */
export const SHAPES = Object.freeze({
  person: Object.freeze({ parts: [[0, 0, 0.25]], height: 1.75, density: DENSITY.flesh, fill: 0.2 }),
  fox: Object.freeze({
    parts: [
      [0, 0.12, 0.17],
      [0, -0.14, 0.15],
    ],
    height: 0.4,
    density: DENSITY.flesh,
    fill: 0.1,
  }),
  // Crumble's trunk (three circles from his belly up, 4 m: people and foxes pass under it) and his four hands and feet
  // (from the ground to 7 m; crumble.js moves them to the anatomy's limb ends each frame). The mass is the trunk's
  // three slices; the limbs are inside it.
  // Numbers as measured at his first 19 m, scaled to CRUMBLE_SIZE (2/3: 12.7 m; belly 4 m up).
  crumble: Object.freeze({
    parts: [
      [0, 4.6, 6.2, 6, 19],
      [0, -1.2, 6.6, 6, 19],
      [0, -5.4, 5.4, 6, 19],
      [5.6, 6, 1.3, 0, 7, 0],
      [-5.6, 6, 1.3, 0, 7, 0],
      [3.6, -6, 1.2, 0, 7, 0],
      [-3.6, -6, 1.2, 0, 7, 0],
    ].map(([x, z, r, lo, hi, w]) => Object.freeze([...crumbleM([x, z, r, lo, hi]), ...(w === undefined ? [] : [w])])),
    height: crumbleM(19),
    density: DENSITY.flesh,
    fill: 0.195,
  }),
  cab: Object.freeze({
    parts: [
      [0, 1.4, 0.95],
      [0, 0, 0.95],
      [0, -1.4, 0.95],
    ],
    height: 1.8,
    density: DENSITY.car,
    fill: 0.6,
  }),
  parkie: Object.freeze({ parts: [[0, 0, 0.35]], height: 1.6, density: DENSITY.robot, fill: 0.55 }),
  // Bramble, the street donkey (about 1.9 m nose to tail, 1.2 m at the withers; a donkey weighs 180 to 250 kg)
  donkey: Object.freeze({
    parts: [
      [0, 0.45, 0.32],
      [0, -0.45, 0.32],
    ],
    height: 1.3,
    density: DENSITY.flesh,
    fill: 0.23,
  }),
})

/** The mass of a kind from its shape: the sum over its parts of capsule masses of the kind's height. */
export function shapeMass(kind) {
  const s = SHAPES[kind]
  if (!s) throw new Error('Unknown body kind ' + kind)
  // parts with a sixth entry 0 are inside another part (Crumble's limbs): no mass of their own
  return s.parts.reduce((m, [, , r, , , w = 1]) => m + w * massOf(s.height, r, s.density, s.fill), 0)
}

// ---------------------------------------------------------------- statics

/**
 * Static colliders on a grid of `cell` metres: boxes (axis-aligned), circles (trunks), segments with a thickness
 * (walls, building edges, quays). Shared by the contact world and the crowd.
 */
export class StaticField {
  constructor({ cell = 4 } = {}) {
    this.cell = cell
    this.list = []
    this.cells = new Map()
    this.stamp = 0
  }
  get size() {
    return this.list.length
  }
  #insert(st, x0, z0, x1, z1) {
    const c = this.cell
    for (let ix = floor((x0 - 1) / c); ix <= floor((x1 + 1) / c); ix++)
      for (let iz = floor((z0 - 1) / c); iz <= floor((z1 + 1) / c); iz++) this.#put(ix, iz, st)
  }
  #put(ix, iz, st) {
    const k = ix * 100003 + iz
    let a = this.cells.get(k)
    if (!a) this.cells.set(k, (a = []))
    if (a[a.length - 1] !== st) a.push(st)
  }
  #add(st) {
    st.mark = 0
    this.list.push(st)
    return st
  }
  addBox(x0, z0, x1, z1, id = null, kind = 'stall') {
    const st = this.#add({
      type: 'box',
      kind,
      x0: min(x0, x1),
      z0: min(z0, z1),
      x1: max(x0, x1),
      z1: max(z0, z1),
      id,
      hi: Infinity,
    })
    this.#insert(st, st.x0, st.z0, st.x1, st.z1)
    return st
  }
  /** hi: the top (a trunk's tree height): a body part wholly above it passes over. */
  addCircle(x, z, r, id = null, kind = 'trunk', hi = Infinity) {
    const st = this.#add({ type: 'circle', kind, x, z, r, id, hi })
    this.#insert(st, x - r, z - r, x + r, z + r)
    return st
  }
  /** A wall from (ax, az) to (bx, bz), t metres thick (half either side). */
  addSegment(ax, az, bx, bz, t = 0.3, id = null, kind = 'wall') {
    const dx = bx - ax,
      dz = bz - az
    const len = sqrt(dx * dx + dz * dz)
    if (len < 1e-6) return this.addCircle(ax, az, t / 2, id, kind)
    const st = this.#add({
      type: 'segment',
      kind,
      ax,
      az,
      bx,
      bz,
      dx: dx / len,
      dz: dz / len,
      len,
      r: t / 2,
      id,
      hi: Infinity,
    })
    // rasterise along the segment (a long diagonal wall does not fill its whole bounding box)
    const c = this.cell,
      steps = Math.ceil(len / (c * 0.5))
    for (let i = 0; i <= steps; i++) {
      const x = ax + (dx * i) / steps,
        z = az + (dz * i) / steps
      for (const ox of [-1, 0, 1])
        for (const oz of [-1, 0, 1]) this.#put(floor(x / c) + ox, floor(z / c) + oz, st)
    }
    return st
  }
  /** A closed footprint (x0, z0, x1, z1, ... metres) as its edge segments. */
  addRing(ring, t = 0.3, id = null, kind = 'building') {
    const n = ring.length / 2
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      this.addSegment(ring[2 * i], ring[2 * i + 1], ring[2 * j], ring[2 * j + 1], t, id, kind)
    }
  }
  /** The statics in the cell of (x, z) (people: radius under a cell). */
  near(x, z) {
    return this.cells.get(floor(x / this.cell) * 100003 + floor(z / this.cell)) ?? NONE
  }
  /** Visit each static within r of (x, z) once: fn(st). */
  around(x, z, r, fn) {
    const c = this.cell,
      mark = ++this.stamp
    for (let ix = floor((x - r) / c); ix <= floor((x + r) / c); ix++)
      for (let iz = floor((z - r) / c); iz <= floor((z + r) / c); iz++) {
        const a = this.cells.get(ix * 100003 + iz)
        if (!a) continue
        for (const st of a) {
          if (st.mark === mark) continue
          st.mark = mark
          fn(st)
        }
      }
  }
  /**
   * The push that takes a circle (x, z, r) out of one static: { nx, nz, depth } (normal out of the static), or
   * null when clear. A centre inside a box leaves by its nearest side.
   */
  static push(st, x, z, r, out = {}) {
    let px,
      pz,
      pr = 0
    if (st.type === 'box') {
      px = max(st.x0, min(x, st.x1))
      pz = max(st.z0, min(z, st.z1))
    } else if (st.type === 'circle') {
      px = st.x
      pz = st.z
      pr = st.r
    } else {
      const t = max(0, min(st.len, (x - st.ax) * st.dx + (z - st.az) * st.dz))
      px = st.ax + st.dx * t
      pz = st.az + st.dz * t
      pr = st.r
    }
    const ex = x - px,
      ez = z - pz
    const d2 = ex * ex + ez * ez,
      rr = r + pr
    if (d2 >= rr * rr) return null
    const d = sqrt(d2)
    if (d > 1e-6) {
      out.nx = ex / d
      out.nz = ez / d
      out.depth = rr - d
      return out
    }
    if (st.type === 'box') {
      const sides = [x - st.x0, st.x1 - x, z - st.z0, st.z1 - z]
      let m = 0
      for (let i = 1; i < 4; i++) if (sides[i] < sides[m]) m = i
      out.nx = m === 0 ? -1 : m === 1 ? 1 : 0
      out.nz = m === 2 ? -1 : m === 3 ? 1 : 0
      out.depth = r + sides[m]
      return out
    }
    // on the centre line of a wall or a trunk's centre: out along the wall's normal (or east)
    out.nx = st.type === 'segment' ? -st.dz : 1
    out.nz = st.type === 'segment' ? st.dx : 0
    out.depth = rr
    return out
  }
  /** The deepest overlap of a circle with the statics, 0 when clear. */
  depth(x, z, r) {
    let worst = 0
    const o = {}
    this.around(x, z, r + 1, (st) => {
      const p = StaticField.push(st, x, z, r, o)
      if (p && p.depth > worst) worst = p.depth
    })
    return worst
  }
}
const NONE = []

// ---------------------------------------------------------------- route-level avoidance

/**
 * Plan a closed route round the statics for a body: the route resampled every `step` metres, each sample moved
 * along the route's normal by an offset from -maxOffset to +maxOffset (`res` metres apart), chosen by dynamic programming:
 * the least overlap with the statics, then the least offset, with the offset changing by at most `slew` metres a
 * sample (a walker cannot jump sideways). The body is `parts` ([x, z, r] circles in its frame, +z forward, set
 * along the route at each sample: a long body's ends swing out on a bend) or one circle of `radius`. Returns
 * { points, offsets, blocked (samples where no offset is clear), before (samples overlapping on the original
 * line), samples }.
 */
export function planRoute(
  points,
  field,
  {
    radius = 6,
    parts = null,
    maxOffset = 12,
    step = 2,
    slew = 1,
    res = 0.5,
    passes = 3,
    closed = true,
  } = {},
) {
  const line = resample(points, step, closed)
  const n = line.length,
    K = Math.round(maxOffset / res) * 2 + 1,
    mid = (K - 1) / 2
  const body = parts ?? [[0, 0, radius]]
  const cost = new Float32Array(n * K)
  let before = 0
  for (let i = 0; i < n; i++) {
    const [x, z, nx, nz] = line[i]
    // the route's direction: forward (ux, uz); the body's right is -normal
    const ux = nz,
      uz = -nx
    for (let k = 0; k < K; k++) {
      const o = (k - mid) * res
      let d = 0
      for (const [bx, bz, r] of body) {
        // body frame (+x right, +z forward) to the ground: right = (-nx, -nz)
        const px = x + nx * o - nx * bx + ux * bz,
          pz = z + nz * o - nz * bx + uz * bz
        d = max(d, field.depth(px, pz, r))
      }
      cost[i * K + k] = d > 0 ? 100 + 50 * d : 0.02 * abs(o)
      if (k === mid && d > 0) before++
    }
  }
  // Viterbi along the route: best[i][k] = cost + min over |k - j| <= slew of best[i-1][j]
  const best = new Float32Array(n * K),
    from = new Int16Array(n * K)
  const S = max(1, Math.round(slew / res))
  const offsets = new Float32Array(n)
  function solve() {
    for (let k = 0; k < K; k++) best[k] = cost[k] + 0.5 * res * abs(k - mid)
    for (let i = 1; i < n; i++)
      for (let k = 0; k < K; k++) {
        let b = Infinity,
          f = k
        for (let j = max(0, k - S); j <= min(K - 1, k + S); j++) {
          const v = best[(i - 1) * K + j] + 0.01 * res * abs(j - k)
          if (v < b) ((b = v), (f = j))
        }
        best[i * K + k] = cost[i * K + k] + b
        from[i * K + k] = f
      }
    let k = 0
    for (let j = 1; j < K; j++) if (best[(n - 1) * K + j] < best[(n - 1) * K + k]) k = j
    for (let i = n - 1; i >= 0; i--) {
      offsets[i] = (k - mid) * res
      k = from[i * K + k]
    }
  }
  const at = (i) => {
    const [x, z, nx, nz] = line[(i + n) % n]
    const o = offsets[(i + n) % n]
    return [x + nx * o, z + nz * o]
  }
  // The body follows the planned line, whose heading differs from the road's where the offset changes: check each
  // sample with the planned line's own heading, make the overlapping choices dear, and solve again.
  for (let pass = 0; pass < passes; pass++) {
    solve()
    let bad = 0
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i)
      const p0 = at(closed || i > 0 ? i - 1 : i),
        p1 = at(closed || i < n - 1 ? i + 1 : i)
      let ux = p1[0] - p0[0],
        uz = p1[1] - p0[1]
      const l = sqrt(ux * ux + uz * uz) || 1
      ux /= l
      uz /= l
      let d = 0
      for (const [bx, bz, r] of body)
        d = max(d, field.depth(x + uz * bx + ux * bz, z - ux * bx + uz * bz, r))
      if (d <= 0) continue
      bad++
      const k = Math.round(offsets[i] / res) + mid
      cost[i * K + k] += 100 + 50 * d
    }
    if (!bad) break
  }
  let blocked = 0
  const out = line.map((_, i) => {
    if (cost[i * K + Math.round(offsets[i] / res) + mid] >= 100) blocked++
    return at(i)
  })
  return { points: out, offsets, blocked, before, samples: n }
}

/** Points every `step` metres along a polyline, each [x, z, nx, nz] with the left normal. */
export function resample(points, step = 2, closed = true) {
  const P = points.map((p) => [p[0], p.length > 2 ? p[2] : p[1]])
  if (closed) P.push(P[0])
  const out = []
  let carry = 0
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1]
    const dx = bx - ax,
      dz = bz - az,
      len = sqrt(dx * dx + dz * dz)
    if (len < 1e-6) continue
    const ux = dx / len,
      uz = dz / len
    for (let s = carry; s < len; s += step) out.push([ax + ux * s, az + uz * s, -uz, ux])
    carry = (carry - len) % step
    if (carry < 0) carry += step
  }
  return out
}

// ---------------------------------------------------------------- the contact world

/**
 * The bodies of a world. add({ id, kind, mass, parts, x, z, yaw, vx, vz, kinematic, always, onContact }) returns
 * the body; its owner writes x, z, yaw, vx, vz each frame before step and reads x, z after (the correction).
 * parts: [[x, z, r], ...] in the body frame (+z forward), default from SHAPES[kind]; mass default shapeMass(kind).
 * kinematic: moved only by its owner (its share of a correction is dropped; the other body takes its own share by
 * mass), still gets events. always: full contact at any distance. y: the height of the body's frame (metres, default
 * 0, the ground): its parts' lo and hi are above it, so a flying body (a dragon, a gull, a swatting hand on a roof)
 * meets another only where their heights overlap; its owner writes y with x and z.
 */
export function createContactWorld({
  statics = new StaticField(),
  nearRadius = 80,
  cell = 8,
  bumpSpeed = 0.3,
} = {}) {
  const bodies = []
  const byId = new Map()
  const stats = { bodies: 0, near: 0, pairs: 0, contacts: 0, statics: 0, events: 0, ms: 0 }
  let events = []
  let time = 0
  const o = {}

  function add(spec) {
    const shape = SHAPES[spec.kind] ?? null
    const height = spec.height ?? shape?.height ?? 1.7
    // [x, z, r, lo, hi]
    const parts = (spec.parts ?? shape?.parts ?? [[0, 0, 0.5]]).map((p) =>
      p.length === 1 ? [0, 0, p[0], 0, height] : [p[0], p[1], p[2], p[3] ?? 0, p[4] ?? height],
    )
    const b = {
      id: spec.id,
      kind: spec.kind ?? 'body',
      mass: spec.mass ?? (shape ? shapeMass(spec.kind) : 70),
      height,
      parts,
      // the bounding circle round the body's origin
      bound: parts.reduce((r, [x, z, pr]) => max(r, sqrt(x * x + z * z) + pr), 0),
      x: spec.x ?? 0,
      y: spec.y ?? 0,
      z: spec.z ?? 0,
      yaw: spec.yaw ?? 0,
      vx: spec.vx ?? 0,
      vz: spec.vz ?? 0,
      kinematic: !!spec.kinematic,
      always: !!spec.always,
      statics: spec.statics !== false,
      active: true,
      near: false,
      onContact: spec.onContact ?? null,
      // world positions of the parts, this frame
      px: new Float64Array(parts.length),
      pz: new Float64Array(parts.length),
      // the correction applied this step (metres) and the last contact
      dx: 0,
      dz: 0,
      last: null,
    }
    if (byId.has(b.id)) remove(b.id)
    bodies.push(b)
    byId.set(b.id, b)
    return b
  }
  function remove(id) {
    const b = byId.get(id)
    if (!b) return
    byId.delete(id)
    bodies.splice(bodies.indexOf(b), 1)
  }
  function place(b) {
    const s = sin(b.yaw),
      c = cos(b.yaw)
    for (let i = 0; i < b.parts.length; i++) {
      const [x, z] = b.parts[i]
      // body frame +x right... +z forward: world = (x cos + z sin, -x sin + z cos)
      b.px[i] = b.x + x * c + z * s
      b.pz[i] = b.z - x * s + z * c
    }
  }
  function emit(ev) {
    events.push(ev)
    const a = byId.get(ev.a),
      b = typeof ev.b === 'string' ? byId.get(ev.b) : null
    a?.onContact?.(ev, b, +1)
    b?.onContact?.(ev, a, -1)
    if (a) a.last = ev
    if (b) b.last = ev
  }

  /** Resolve contacts among bodies near the eye ([x, y, z]) and with the statics; returns this step's events. */
  function step(dt, { eye = null, iterations = 2 } = {}) {
    const t0 = performance.now()
    time += dt
    events = []
    const ex = eye?.[0] ?? 0,
      ez = eye?.[2] ?? 0
    const R2 = nearRadius * nearRadius
    const near = []
    for (const b of bodies) {
      b.dx = b.dz = 0
      const d2 = (b.x - ex) ** 2 + (b.z - ez) ** 2
      b.near = b.active && (b.always || !eye || d2 < (nearRadius + b.bound) ** 2 || d2 < R2)
      if (b.near) near.push(b)
    }
    stats.near = near.length
    // broadphase: a hash grid over the near bodies' bounding circles (big bodies in every cell they cover)
    const grid = new Map()
    for (let i = 0; i < near.length; i++) {
      const b = near[i]
      for (let ix = floor((b.x - b.bound) / cell); ix <= floor((b.x + b.bound) / cell); ix++)
        for (let iz = floor((b.z - b.bound) / cell); iz <= floor((b.z + b.bound) / cell); iz++) {
          const k = ix * 100003 + iz
          let a = grid.get(k)
          if (!a) grid.set(k, (a = []))
          a.push(i)
        }
    }
    let pairs = 0,
      contacts = 0,
      staticHits = 0
    const seen = new Set()
    for (let it = 0; it < iterations; it++) {
      for (const b of near) place(b)
      seen.clear()
      for (const list of grid.values()) {
        for (let m = 0; m < list.length; m++)
          for (let n = m + 1; n < list.length; n++) {
            const i = min(list[m], list[n]),
              j = max(list[m], list[n])
            const key = i * 65536 + j
            if (seen.has(key)) continue
            seen.add(key)
            const a = near[i],
              b = near[j]
            if (a.kinematic && b.kinematic && it > 0) continue
            pairs++
            const rr0 = a.bound + b.bound
            if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 >= rr0 * rr0) continue
            // the deepest pair of parts
            let best = 0,
              bx = 0,
              bz = 0,
              cx = 0,
              cz = 0
            for (let p = 0; p < a.parts.length; p++)
              for (let q = 0; q < b.parts.length; q++) {
                // parts at different heights pass (a fox under Crumble's belly)
                if (a.y + a.parts[p][3] >= b.y + b.parts[q][4] || b.y + b.parts[q][3] >= a.y + a.parts[p][4]) continue
                const dx = b.px[q] - a.px[p],
                  dz = b.pz[q] - a.pz[p]
                const rr = a.parts[p][2] + b.parts[q][2]
                const d2 = dx * dx + dz * dz
                if (d2 >= rr * rr) continue
                const d = sqrt(d2) || 1e-6
                const pen = rr - d
                if (pen > best) {
                  best = pen
                  bx = d2 ? dx / d : 1
                  bz = d2 ? dz / d : 0
                  cx = a.px[p] + bx * a.parts[p][2]
                  cz = a.pz[p] + bz * a.parts[p][2]
                }
              }
            if (best <= 0) continue
            contacts++
            // shares by mass; a kinematic body's share is dropped (its owner moves it), so a light kinematic body
            // (a cab) barely moves a heavy one (Crumble), and a heavy kinematic one moves a light one fully
            const wa = 1 / a.mass,
              wb = 1 / b.mass
            const w = wa + wb
            const sa = a.kinematic ? 0 : b.kinematic && wb === 0 ? 1 : wa / w,
              sb = b.kinematic ? 0 : a.kinematic && wa === 0 ? 1 : wb / w
            if (sa || sb) {
              a.x -= bx * best * sa
              a.z -= bz * best * sa
              b.x += bx * best * sb
              b.z += bz * best * sb
              a.dx -= bx * best * sa
              a.dz -= bz * best * sa
              b.dx += bx * best * sb
              b.dz += bz * best * sb
              place(a)
              place(b)
            }
            if (it === 0) {
              const closing = (a.vx - b.vx) * bx + (a.vz - b.vz) * bz
              if (closing > bumpSpeed) {
                // the impulse that stops the closing (perfectly inelastic): reduced mass x closing speed
                const reduced = 1 / w
                emit({
                  t: time,
                  a: a.id,
                  b: b.id,
                  kind: b.kind,
                  speed: closing,
                  impulse: reduced * closing,
                  nx: bx,
                  nz: bz,
                  x: cx,
                  z: cz,
                })
              }
            }
          }
      }
      // the statics: each part out of each static it overlaps
      for (const b of near) {
        if (!b.statics || b.kinematic) continue
        for (let p = 0; p < b.parts.length; p++) {
          const r = b.parts[p][2],
            lo = b.y + b.parts[p][3]
          statics.around(b.px[p], b.pz[p], r + 1, (st) => {
            if (lo >= st.hi) return
            const hit = StaticField.push(st, b.px[p], b.pz[p], r, o)
            if (!hit) return
            staticHits++
            b.x += hit.nx * hit.depth
            b.z += hit.nz * hit.depth
            b.dx += hit.nx * hit.depth
            b.dz += hit.nz * hit.depth
            place(b)
            if (it === 0) {
              const closing = -(b.vx * hit.nx + b.vz * hit.nz)
              if (closing > bumpSpeed)
                emit({
                  t: time,
                  a: b.id,
                  b: st.id ?? st.kind,
                  kind: st.kind,
                  static: true,
                  speed: closing,
                  impulse: b.mass * closing,
                  nx: -hit.nx,
                  nz: -hit.nz,
                  x: b.px[p] - hit.nx * r,
                  z: b.pz[p] - hit.nz * r,
                })
            }
          })
        }
      }
    }
    Object.assign(stats, {
      bodies: bodies.length,
      pairs,
      contacts,
      statics: staticHits,
      events: events.length,
      ms: performance.now() - t0,
    })
    return events
  }

  /**
   * The bodies other than `exceptKind` near (x, z) as crowd movers: { id, x, z, r, vx, vz } (infinite mass for
   * people), only their parts that reach below `height` (people walk under Crumble's belly, round his hands and feet).
   */
  function movers(x, z, radius = 200, exceptKind = 'person', height = 1.75) {
    const out = []
    for (const b of bodies) {
      if (!b.active || b.kind === exceptKind) continue
      if ((b.x - x) ** 2 + (b.z - z) ** 2 > (radius + b.bound) ** 2) continue
      place(b)
      for (let p = 0; p < b.parts.length; p++)
        if (b.parts[p][3] < height)
          out.push({ id: b.id, x: b.px[p], z: b.pz[p], r: b.parts[p][2], vx: b.vx, vz: b.vz })
    }
    return out
  }

  /**
   * Metres to the nearest body part in a lane ahead of (x, z) along yaw (half: the lane's half width), or Infinity:
   * a driver's stop point (a giant's hands and feet, his belly too, a donkey). kinds: the kinds to stop for.
   */
  function ahead(x, z, yaw, { range = 40, half = 1, kinds = null, except = null } = {}) {
    const s = sin(yaw),
      c = cos(yaw)
    let best = Infinity
    for (const b of bodies) {
      if (!b.active || b.id === except || (kinds && !kinds.includes(b.kind))) continue
      if ((b.x - x) ** 2 + (b.z - z) ** 2 > (range + b.bound) ** 2) continue
      place(b)
      for (let p = 0; p < b.parts.length; p++) {
        const dx = b.px[p] - x,
          dz = b.pz[p] - z
        const along = dx * s + dz * c,
          side = dx * c - dz * s,
          r = b.parts[p][2]
        if (along > -r && abs(side) < r + half) best = min(best, max(0, along - r))
      }
    }
    return best
  }

  return {
    statics,
    bodies,
    stats,
    add,
    remove,
    get: (id) => byId.get(id),
    step,
    movers,
    ahead,
    get events() {
      return events
    },
    /** For list_characters and the bench: counts and the last events. */
    sense: () => ({
      ...stats,
      staticCount: statics.size,
      last: events
        .slice(-6)
        .map((e) => ({
          a: e.a,
          b: e.b,
          kind: e.kind,
          speed: +e.speed.toFixed(2),
          impulse: Math.round(e.impulse),
        })),
    }),
  }
}
