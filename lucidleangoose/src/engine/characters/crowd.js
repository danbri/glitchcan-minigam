// Bodies of the crowd as upright capsules (a circle on the ground plane and a
// height): characters push each other apart by mass, are pushed out of stalls,
// benches and walls (static capsules and boxes), and the person (the eye, when it
// stands among them) pushes them without being pushed back. A spatial hash keeps
// it near linear in the number of characters. Contacts with a closing speed are
// reported as bumps, for the mind (memory, reactions) and the props.
// Metres, seconds. Docs: docs/characters-20261215.md, section 3.

const NONE = []

export class Crowd {
  constructor({ cell = 2 } = {}) {
    this.cell = cell
    this.bumpSpeed = 0.5 // closing m/s for a contact to count as a bump
    this.statics = [] // { kind: 'box', x0, z0, x1, z1, id } | { kind: 'circle', x, z, r, id }
    this.pairs = 0
  }
  addBox(x0, z0, x1, z1, id = null) {
    this.staticCells = null
    this.statics.push({ kind: 'box', x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), id })
  }
  addCircle(x, z, r, id = null) {
    this.staticCells = null
    this.statics.push({ kind: 'circle', x, z, r, id })
  }

  // Statics by 4 m cell, built once (stalls and walls do not move).
  staticsNear(x, z) {
    if (!this.staticCells) {
      this.staticCells = new Map()
      for (const st of this.statics) {
        const [x0, z0, x1, z1] = st.kind === 'box' ? [st.x0, st.z0, st.x1, st.z1] : [st.x - st.r, st.z - st.r, st.x + st.r, st.z + st.r]
        for (let ix = Math.floor((x0 - 1) / 4); ix <= Math.floor((x1 + 1) / 4); ix++)
          for (let iz = Math.floor((z0 - 1) / 4); iz <= Math.floor((z1 + 1) / 4); iz++) {
            const k = ix * 100003 + iz
            if (!this.staticCells.has(k)) this.staticCells.set(k, [])
            this.staticCells.get(k).push(st)
          }
      }
    }
    return this.staticCells.get(Math.floor(x / 4) * 100003 + Math.floor(z / 4)) ?? NONE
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
              // two people held up face to face turn their shoulders and squeeze past (squeeze 0..1, system.js)
              const rr = (a.r + b.r) * (1 - 0.45 * Math.max(a.squeeze ?? 0, b.squeeze ?? 0))
              const d2 = ex * ex + ez * ez
              pairs++
              if (d2 >= rr * rr) continue
              const d = Math.sqrt(d2) || 1e-6
              const nx = d2 ? ex / d : 1, nz = d2 ? ez / d : 0
              const pen = rr - d
              const wa = 1 / a.mass, wb = 1 / b.mass
              const sa = wa / (wa + wb), sb = wb / (wa + wb)
              a.x -= nx * pen * sa
              a.z -= nz * pen * sa
              b.x += nx * pen * sb
              b.z += nz * pen * sb
              if (it === 0) {
                const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
                if (closing > this.bumpSpeed) events.push({ a: i, b: j, speed: closing, nx, nz })
              }
            }
          }
        }
        // the person: infinite mass
        if (person) {
          const ex = a.x - person.x, ez = a.z - person.z
          const rr = a.r + person.r
          const d2 = ex * ex + ez * ez
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 1e-6
            const nx = d2 ? ex / d : 1, nz = d2 ? ez / d : 0
            a.x += nx * (rr - d)
            a.z += nz * (rr - d)
            if (it === 0) events.push({ a: i, b: 'person', speed: Math.max(0.3, Math.hypot(person.vx ?? 0, person.vz ?? 0)), nx: -nx, nz: -nz })
          }
        }
        for (const s of this.staticsNear(a.x, a.z)) {
          let px, pz
          if (s.kind === 'box') {
            px = Math.max(s.x0, Math.min(a.x, s.x1))
            pz = Math.max(s.z0, Math.min(a.z, s.z1))
          } else {
            const ex = a.x - s.x, ez = a.z - s.z
            const d = Math.hypot(ex, ez) || 1e-6
            px = s.x + (ex / d) * Math.min(d, s.r)
            pz = s.z + (ez / d) * Math.min(d, s.r)
          }
          const ex = a.x - px, ez = a.z - pz
          const d2 = ex * ex + ez * ez
          if (d2 >= a.r * a.r) continue
          let d = Math.sqrt(d2), nx, nz
          if (d < 1e-6) {
            // centre inside a box: out through the nearest side
            const sides = [a.x - s.x0, s.x1 - a.x, a.z - s.z0, s.z1 - a.z]
            const m = sides.indexOf(Math.min(...sides))
            nx = m === 0 ? -1 : m === 1 ? 1 : 0
            nz = m === 2 ? -1 : m === 3 ? 1 : 0
            d = -sides[m]
          } else {
            nx = ex / d
            nz = ez / d
          }
          a.x += nx * (a.r - d)
          a.z += nz * (a.r - d)
          if (it === 0) {
            const closing = -(a.vx * nx + a.vz * nz)
            if (closing > 0.35) events.push({ a: i, b: s.id ?? 'wall', speed: closing, nx: -nx, nz: -nz, static: true })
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
