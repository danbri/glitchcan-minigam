// A small XPBD particle solver on typed arrays, for the characters' secondary
// motion (coat hems, bags), hanging lanterns and loose props that fall and settle.
// Same method as Lucid's lucid/core/physics/xpbd.js (Macklin, Müller and Chentanez,
// "XPBD", 2016: compliance alpha / dt^2, a Lagrange multiplier per constraint),
// rewritten on Float32Arrays with a fixed capacity, kinematic anchors, a ground
// function, static boxes and sleeping, so hundreds of particles cost no garbage.
// Metres, seconds. Docs: docs/characters-20261215.md, section 3.

export class Xpbd {
  constructor({ capacity = 1024, links = 1024, gravity = -9.81, groundAt = () => 0, damping = 0.9995 } = {}) {
    this.n = 0
    this.capacity = capacity
    this.p = new Float32Array(capacity * 3)
    this.q = new Float32Array(capacity * 3) // previous position
    this.w = new Float32Array(capacity) // inverse mass, 0 = kinematic anchor
    this.r = new Float32Array(capacity) // radius
    this.awake = new Uint8Array(capacity)
    this.still = new Float32Array(capacity) // seconds below the sleep speed
    this.friction = new Float32Array(capacity)
    this.on = new Uint8Array(capacity)
    this.free = []
    this.ln = 0
    this.linkCap = links
    this.a = new Int32Array(links)
    this.b = new Int32Array(links)
    this.rest = new Float32Array(links)
    this.alpha = new Float32Array(links)
    this.lambda = new Float32Array(links)
    this.linkOn = new Uint8Array(links)
    this.freeLinks = []
    this.gravity = gravity
    this.groundAt = groundAt
    this.damping = damping
    this.boxes = [] // static [x0, y0, z0, x1, y1, z1]
    this.solved = 0
  }

  add(x, y, z, { mass = 1, radius = 0.05, friction = 0.6 } = {}) {
    const i = this.free.length ? this.free.pop() : this.n++
    if (i >= this.capacity) throw new RangeError('Xpbd: particle capacity ' + this.capacity + ' reached')
    this.p[i * 3] = this.q[i * 3] = x
    this.p[i * 3 + 1] = this.q[i * 3 + 1] = y
    this.p[i * 3 + 2] = this.q[i * 3 + 2] = z
    this.w[i] = mass > 0 ? 1 / mass : 0
    this.r[i] = radius
    this.friction[i] = friction
    this.awake[i] = 1
    this.still[i] = 0
    this.on[i] = 1
    return i
  }
  remove(i) {
    if (!this.on[i]) return
    this.on[i] = 0
    this.awake[i] = 0
    this.free.push(i)
  }
  link(i, j, { rest, compliance = 0 } = {}) {
    const k = this.freeLinks.length ? this.freeLinks.pop() : this.ln++
    if (k >= this.linkCap) throw new RangeError('Xpbd: link capacity ' + this.linkCap + ' reached')
    this.a[k] = i
    this.b[k] = j
    this.rest[k] = rest ?? Math.hypot(this.p[i * 3] - this.p[j * 3], this.p[i * 3 + 1] - this.p[j * 3 + 1], this.p[i * 3 + 2] - this.p[j * 3 + 2])
    this.alpha[k] = compliance
    this.linkOn[k] = 1
    return k
  }
  unlink(k) {
    if (!this.linkOn[k]) return
    this.linkOn[k] = 0
    this.freeLinks.push(k)
  }
  /** Move a kinematic anchor (w = 0); it wakes what hangs from it when it moves. */
  pin(i, x, y, z) {
    const o = i * 3
    const moved = Math.abs(this.p[o] - x) + Math.abs(this.p[o + 1] - y) + Math.abs(this.p[o + 2] - z)
    this.q[o] = this.p[o]
    this.q[o + 1] = this.p[o + 1]
    this.q[o + 2] = this.p[o + 2]
    this.p[o] = x
    this.p[o + 1] = y
    this.p[o + 2] = z
    if (moved > 1e-4) this.awake[i] = 1
  }
  /** Add a velocity change (m/s) to a particle and wake it. */
  push(i, dx, dy, dz) {
    if (!this.w[i]) return
    this.q[i * 3] -= dx * this._h
    this.q[i * 3 + 1] -= dy * this._h
    this.q[i * 3 + 2] -= dz * this._h
    this.awake[i] = 1
    this.still[i] = 0
  }
  get _h() {
    return this.h ?? 1 / 60
  }

  /** One frame: substeps of h = dt / substeps, each one pass of the links (XPBD's small-steps form). */
  step(dt, substeps = 4) {
    if (!(dt > 0)) return
    dt = Math.min(dt, 1 / 20)
    const h = dt / substeps
    this.h = h
    const { p, q, w, n } = this
    // a link wakes its particles if the other end is awake
    for (let k = 0; k < this.ln; k++) {
      if (!this.linkOn[k]) continue
      const i = this.a[k], j = this.b[k]
      if (this.awake[i] || this.awake[j]) this.awake[i] = this.awake[j] = 1
    }
    let solved = 0
    for (let s = 0; s < substeps; s++) {
      for (let i = 0; i < n; i++) {
        if (!this.on[i] || !w[i] || !this.awake[i]) continue
        const o = i * 3
        const vx = (p[o] - q[o]) * this.damping, vy = (p[o + 1] - q[o + 1]) * this.damping, vz = (p[o + 2] - q[o + 2]) * this.damping
        q[o] = p[o]
        q[o + 1] = p[o + 1]
        q[o + 2] = p[o + 2]
        p[o] += vx
        p[o + 1] += vy + this.gravity * h * h
        p[o + 2] += vz
        solved++
      }
      for (let k = 0; k < this.ln; k++) {
        if (!this.linkOn[k]) continue
        const i = this.a[k], j = this.b[k]
        const wi = w[i], wj = w[j]
        if (!(wi + wj) || !(this.awake[i] || this.awake[j])) continue
        const oi = i * 3, oj = j * 3
        const dx = p[oj] - p[oi], dy = p[oj + 1] - p[oi + 1], dz = p[oj + 2] - p[oi + 2]
        const d = Math.hypot(dx, dy, dz)
        if (d < 1e-9) continue
        const at = this.alpha[k] / (h * h)
        // one iteration per substep, so the multiplier starts at zero each substep
        const dl = (this.rest[k] - d) / (wi + wj + at)
        const ux = dx / d, uy = dy / d, uz = dz / d
        p[oi] -= ux * dl * wi
        p[oi + 1] -= uy * dl * wi
        p[oi + 2] -= uz * dl * wi
        p[oj] += ux * dl * wj
        p[oj + 1] += uy * dl * wj
        p[oj + 2] += uz * dl * wj
      }
      for (let i = 0; i < n; i++) {
        if (!this.on[i] || !w[i] || !this.awake[i]) continue
        this.collide(i)
      }
    }
    // sleep: a particle that has moved less than 2 cm/s for half a second stops being integrated,
    // unless it hangs from (or holds) another awake free particle
    const busy = this.busy && this.busy.length >= n ? this.busy : (this.busy = new Uint8Array(this.capacity))
    busy.fill(0, 0, n)
    for (let k = 0; k < this.ln; k++) {
      if (!this.linkOn[k]) continue
      const i = this.a[k], j = this.b[k]
      if (this.awake[j] && w[j]) busy[i] = 1
      if (this.awake[i] && w[i]) busy[j] = 1
    }
    for (let i = 0; i < n; i++) {
      if (!this.on[i] || !w[i] || !this.awake[i]) continue
      const o = i * 3
      const sp = Math.hypot(p[o] - q[o], p[o + 1] - q[o + 1], p[o + 2] - q[o + 2]) / h
      this.still[i] = sp < 0.02 ? this.still[i] + dt : 0
      if (this.still[i] > 0.5 && !busy[i]) {
        this.awake[i] = 0
        q[o] = p[o]
        q[o + 1] = p[o + 1]
        q[o + 2] = p[o + 2]
      }
    }
    // kinematic anchors wake their links only in a frame they were moved in (pin sets the flag again)
    for (let i = 0; i < n; i++) if (this.on[i] && !w[i]) this.awake[i] = 0
    this.solved = solved
  }

  collide(i) {
    const { p, q } = this
    const o = i * 3, r = this.r[i]
    const g = this.groundAt(p[o], p[o + 2]) + r
    if (p[o + 1] < g) this.contact(o, 0, g - p[o + 1], 0, i)
    for (const bx of this.boxes) {
      const x = p[o], y = p[o + 1], z = p[o + 2]
      if (x < bx[0] - r || x > bx[3] + r || y < bx[1] - r || y > bx[4] + r || z < bx[2] - r || z > bx[5] + r) continue
      // push out along the axis of least penetration
      const pen = [x - (bx[0] - r), bx[3] + r - x, y - (bx[1] - r), bx[4] + r - y, z - (bx[2] - r), bx[5] + r - z]
      let best = 0
      for (let a = 1; a < 6; a++) if (pen[a] < pen[best]) best = a
      const s = best % 2 ? 1 : -1
      const d = pen[best]
      if (best < 2) this.contact(o, s * d, 0, 0, i)
      else if (best < 4) this.contact(o, 0, s * d, 0, i)
      else this.contact(o, 0, 0, s * d, i)
    }
    void q
  }

  // A position correction out of a surface, with friction on the sliding part (position-based friction).
  contact(o, nx, ny, nz, i) {
    const { p, q } = this
    p[o] += nx
    p[o + 1] += ny
    p[o + 2] += nz
    const nl = Math.hypot(nx, ny, nz) || 1
    const ux = nx / nl, uy = ny / nl, uz = nz / nl
    let dx = p[o] - q[o], dy = p[o + 1] - q[o + 1], dz = p[o + 2] - q[o + 2]
    const dn = dx * ux + dy * uy + dz * uz
    dx -= ux * dn
    dy -= uy * dn
    dz -= uz * dn
    // position-based friction: static while the slide is under mu times the push-out, else reduced by it
    const slide = Math.hypot(dx, dy, dz)
    const mu = this.friction[i]
    const f = slide < 1e-9 ? 0 : slide <= mu * nl ? 1 : (mu * nl) / slide
    q[o] += dx * f
    q[o + 1] += dy * f
    q[o + 2] += dz * f
    // restitution: none (props settle); the bounce of a fall comes from the substeps only
    void nl
  }

  get(i, out = [0, 0, 0]) {
    out[0] = this.p[i * 3]
    out[1] = this.p[i * 3 + 1]
    out[2] = this.p[i * 3 + 2]
    return out
  }
}
