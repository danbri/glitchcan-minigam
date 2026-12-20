// Bodies of the crowd as upright capsules (a circle on the ground plane and a
// height): characters push each other apart by mass, are pushed out of stalls,
// benches and walls (static capsules and boxes), and the person (the eye, when it
// stands among them) pushes them without being pushed back. A spatial hash keeps
// it near linear in the number of characters. Contacts with a closing speed are
// reported as bumps, for the mind (memory, reactions) and the props.
// Metres, seconds. Docs: docs/characters-20261215.md, section 3.

import { StaticField } from '../contact.js'

const out = {}
const RELEASE = .02 // metres of clear air before another impact

export class Crowd {
  /** statics: a StaticField (engine/contact.js) shared with the world's other bodies; a private one by default. */
  constructor({ cell = 2, statics = null } = {}) {
    this.cell = cell
    this.bumpSpeed = 0.5 // closing m/s for a contact to count as a bump
    this.field = statics ?? new StaticField({ cell: 4 })
    this.pairs = 0
  }
  get statics() {
    return this.field.list
  }
  addBox(x0, z0, x1, z1, id = null) {
    this.field.addBox(x0, z0, x1, z1, id)
  }
  addCircle(x, z, r, id = null) {
    this.field.addCircle(x, z, r, id, 'circle')
  }
  /** The statics in the 4 m cell of (x, z): stalls, benches, walls, trunks, building edges. */
  staticsNear(x, z) {
    return this.field.near(x, z)
  }

  // A counting-sort grid over the bodies' bounds: no maps, no garbage per frame.
  build(bodies) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (const b of bodies) {
      if (!b.active) continue
      if (b.x < x0) x0 = b.x
      if (b.x > x1) x1 = b.x
      if (b.z < z0) z0 = b.z
      if (b.z > z1) z1 = b.z
    }
    let c = this.cell
    if (!(x1 >= x0)) x0 = z0 = x1 = z1 = 0
    while ((x1 - x0) / c > 255 || (z1 - z0) / c > 255) c *= 2
    const nx = Math.floor((x1 - x0) / c) + 1, nz = Math.floor((z1 - z0) / c) + 1
    const cells = nx * nz
    if (!this.start || this.start.length < cells + 1) this.start = new Int32Array(cells + 1)
    if (!this.items || this.items.length < bodies.length) this.items = new Int32Array(bodies.length)
    if (!this.cellOf || this.cellOf.length < bodies.length) this.cellOf = new Int32Array(bodies.length)
    const start = this.start
    start.fill(0, 0, cells + 1)
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]
      if (!b.active) {
        this.cellOf[i] = -1
        continue
      }
      const k = Math.floor((b.x - x0) / c) * nz + Math.floor((b.z - z0) / c)
      this.cellOf[i] = k
      start[k + 1]++
    }
    for (let k = 0; k < cells; k++) start[k + 1] += start[k]
    const fill = (this.fill && this.fill.length >= cells) ? this.fill : (this.fill = new Int32Array(Math.max(cells, 64)))
    fill.set(start.subarray(0, cells))
    for (let i = 0; i < bodies.length; i++) {
      const k = this.cellOf[i]
      if (k >= 0) this.items[fill[k]++] = i
    }
    Object.assign(this, { gx0: x0, gz0: z0, gc: c, gnx: nx, gnz: nz })
  }

  /** Visit active bodies within radius of (x, z): fn(index, distance). */
  each(bodies, x, z, radius, fn, skip = -1) {
    if (!this.start) return
    const c = this.gc
    const ax = Math.max(0, Math.floor((x - radius - this.gx0) / c)), bx = Math.min(this.gnx - 1, Math.floor((x + radius - this.gx0) / c))
    const az = Math.max(0, Math.floor((z - radius - this.gz0) / c)), bz = Math.min(this.gnz - 1, Math.floor((z + radius - this.gz0) / c))
    for (let ix = ax; ix <= bx; ix++)
      for (let iz = az; iz <= bz; iz++) {
        const k = ix * this.gnz + iz
        for (let m = this.start[k]; m < this.start[k + 1]; m++) {
          const j = this.items[m]
          if (j === skip) continue
          const d = Math.hypot(bodies[j].x - x, bodies[j].z - z)
          if (d < radius) fn(j, d)
        }
      }
  }

  /**
   * Resolve overlaps among bodies (each { x, z, vx, vz, r, mass, active }) in place.
   * person: { x, z, r } or null. Returns bump events [{ a, b (index or 'person' or a static id),
   * speed (closing m/s), nx, nz }].
   */
  solve(bodies, person = null, iterations = 2) {
    this.build(bodies)
    const events = []
    let pairs = 0
    for (let it = 0; it < iterations; it++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i]
        if (it === 0 && a.personAdvance) a.personAdvance = 0
        if (it === 0 && a.touchingPerson && (!person || !a.active)) a.touchingPerson = false
        if (!a.active && !a.out) continue
        const ka = a.active ? this.cellOf[i] : -1
        if (ka >= 0) {
        const cx = Math.floor(ka / this.gnz), cz = ka - cx * this.gnz
        for (let ix = Math.max(0, cx - 1); ix <= Math.min(this.gnx - 1, cx + 1); ix++)
          for (let iz = Math.max(0, cz - 1); iz <= Math.min(this.gnz - 1, cz + 1); iz++) {
            const k = ix * this.gnz + iz
            for (let m = this.start[k]; m < this.start[k + 1]; m++) {
              const j = this.items[m]
              if (j <= i) continue
              const b = bodies[j]
              const ex = b.x - a.x, ez = b.z - a.z
              // two walkers held up face to face turn their shoulders and squeeze past (squeeze 0..1, system.js): a
              // shoulder's turn, 15 % of the radii, never through each other; two people standing (talking, in a queue,
              // at a counter) keep their personal space (space, system.js), softly
              const walking = a.activity === 'walk' && b.activity === 'walk'
              const body = (a.r + b.r) * (walking ? 1 - 0.15 * Math.max(a.squeeze ?? 0, b.squeeze ?? 0) : 1)
              const room = walking ? 0 : (a.space ?? 0) + (b.space ?? 0)
              const rr = Math.max(body, room)
              const d2 = ex * ex + ez * ez
              pairs++
              if (d2 >= rr * rr) continue
              const d = Math.sqrt(d2) || 1e-6
              const nx = d2 ? ex / d : 1, nz = d2 ? ez / d : 0
              // inside the body: all of it at once; inside the personal space only: a third an iteration (a step aside)
              const pen = d < body ? body - d : (rr - d) * 0.35
              const wa = 1 / a.mass, wb = 1 / b.mass
              const sa = wa / (wa + wb), sb = wb / (wa + wb)
              a.x -= nx * pen * sa
              a.z -= nz * pen * sa
              b.x += nx * pen * sb
              b.z += nz * pen * sb
              if (it === 0 && d < body) {
                const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
                if (closing > this.bumpSpeed) events.push({ a: i, b: j, speed: closing, nx, nz })
              }
            }
          }
        }
        // the person: infinite mass
        if (person && a.active) {
          const ex = a.x - person.x, ez = a.z - person.z
          const parcel = a.carry && a.parcel
          const rr = (parcel ? (a.rKind ?? a.r) : a.r) + person.r
          const d2 = ex * ex + ez * ez
          let gap = RELEASE, nx = 1, nz = 0
          if (d2 < (rr + RELEASE) ** 2) {
            const d = Math.sqrt(d2)
            gap = d - rr
            if (d) { nx = ex / d; nz = ez / d }
          }
          if (parcel && d2 < (person.r + parcel.reach + RELEASE) ** 2) {
            const s = Math.sin(a.heading), c = Math.cos(a.heading)
            const hit = StaticField.push(parcel, s * ez - c * ex, -s * ex - c * ez, person.r + RELEASE, out)
            if (hit && RELEASE - hit.depth < gap) {
              gap = RELEASE - hit.depth
              nx = -c * hit.nx - s * hit.nz
              nz = s * hit.nx - c * hit.nz
            }
          }
          if (a.touchingPerson && gap >= RELEASE) a.touchingPerson = false
          if (gap < 0) {
            // Signed metres from the player alone, across both passes. A
            // lingering bump latch or a stall correction earns no step.
            if (a.heading != null)
              a.personAdvance = (a.personAdvance ?? 0) - gap * (nx * Math.sin(a.heading) + nz * Math.cos(a.heading))
            a.x -= nx * gap
            a.z -= nz * gap
            if (!a.touchingPerson) {
              const speed = ((person.vx ?? 0) - a.vx) * nx + ((person.vz ?? 0) - a.vz) * nz
              if (speed > 0) events.push({ a: i, b: 'person', speed, nx: -nx, nz: -nz })
              a.touchingPerson = true
            }
          }
        }
        for (const s of this.staticsNear(a.x, a.z)) {
          const hit = StaticField.push(s, a.x, a.z, a.r, out)
          if (!hit) continue
          a.x += hit.nx * hit.depth
          a.z += hit.nz * hit.depth
          if (it === 0) {
            const closing = -(a.vx * hit.nx + a.vz * hit.nz)
            if (closing > 0.35) events.push({ a: i, b: s.id ?? 'wall', speed: closing, nx: -hit.nx, nz: -hit.nz, static: true })
          }
        }
      }
    }
    this.pairs = pairs
    return events
  }

  /** Indices of active bodies within radius of (x, z), nearest first, at most max. */
  near(bodies, x, z, radius, max = 8, skip = -1) {
    const out = []
    this.each(bodies, x, z, radius, (j, d) => out.push([d, j]), skip)
    out.sort((a, b) => a[0] - b[0])
    return out.slice(0, max).map((e) => e[1])
  }
}
