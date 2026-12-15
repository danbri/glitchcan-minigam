// A small XPBD particle solver on typed arrays, for the characters' secondary
// motion (coat hems, bags), hanging lanterns and loose props that fall and settle.
// Same method as Lucid's lucid/core/physics/xpbd.js (Macklin, Müller and Chentanez,
// "XPBD", 2016: compliance alpha / dt^2, a Lagrange multiplier per constraint),
// rewritten on Float32Arrays with a fixed capacity, kinematic anchors, a ground
// function, static boxes and sleeping, so hundreds of particles cost no garbage.
// Metres, seconds. Docs: docs/characters-20261215.md, section 3.
import { SOFT, CON_U, NONE, forceLength, forceVelocity, forcePassive, pulseAt } from '../../../../lucid/core/physics/soft-model.js'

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

// ---- Soft bodies from a model's physics section --------------------------------------------------------------
// The CPU back end of the soft-body model (lucid/core/physics/soft-model.js compileSoft): the same tables and
// the same order of work as the WebGPU solver (lucid/core/physics/xpbd-gpu.js SoftSolverGPU), so one
// description drives both. Per frame: kinematic points take their pose; per substep: muscle activation,
// hydrostat state (cavity volume, jet, leash), integration (gravity with buoyancy, viscous damping, quadratic
// water drag), then the constraints one colour after another (distance, Hill muscle, soft socket, shape
// matching, volume), then the ground and the water surface. Float32 state, as on the GPU. Several instances
// of one model step together (the crowd case). Design: lucidleangoose/docs/gpu-soft-physics-20261215.md.

const hillF = (a, l, v) => a * forceLength(l) * forceVelocity(v) + forcePassive(l)

export class SoftXpbd {
  constructor(model, { instances = 1 } = {}) {
    this.model = model
    this.instances = instances
    const { n } = model
    const I = instances
    this.n = n
    this.P = new Float32Array(I * n * 4)
    this.Q = new Float32Array(I * n * 4)
    this.G = new Float32Array(n * 4)
    this.M = new Float32Array(I * model.muscles.length * 4) // a, previous length, force, filtered velocity
    this.C = new Float32Array(I * model.clusters.length * 4) // cluster rotation (quaternion x, y, z, w)
    this.B = new Float32Array(I * model.bodies.length * 12) // axis+accel, centroid+volume, steer
    this.U = new Float32Array(I * model.muscles.length) // host excitation
    this.A = new Float32Array(I * n * 4) // host poses of the kinematic points (read at pin)
    this.time = 0
    this.reset()
  }
  reset() {
    const { model, instances: I, n } = this
    for (let k = 0; k < I; k++) {
      this.P.set(model.pos, k * n * 4)
      this.Q.set(model.pos, k * n * 4)
      this.A.set(model.pos, k * n * 4)
      model.muscles.forEach((m, j) => this.M.set([0, m.rest, 0, 0], (k * model.muscles.length + j) * 4))
      for (let c = 0; c < model.clusters.length; c++) this.C.set([0, 0, 0, 1], (k * model.clusters.length + c) * 4)
      model.bodies.forEach((b, j) => {
        const o = (k * model.bodies.length + j) * 12
        this.B.set([0, 1, 0, 0, b.home[0], b.home[1], b.home[2], b.rest, 0, 0, 0, 0], o)
      })
    }
    this.time = 0
  }
  /** Move a kinematic point (an anchor of the model, by id or index) of one instance. */
  setPose(id, x, y, z, k = 0) {
    const i = typeof id === 'number' ? id : this.model.index.get(id)
    const o = (k * this.n + i) * 4
    this.A[o] = x
    this.A[o + 1] = y
    this.A[o + 2] = z
  }
  excite(muscle, u, k = 0) {
    this.U[k * this.model.muscles.length + muscle] = u
  }
  get(id, out = [0, 0, 0], k = 0) {
    const i = typeof id === 'number' ? id : this.model.index.get(id)
    const o = (k * this.n + i) * 4
    out[0] = this.P[o]
    out[1] = this.P[o + 1]
    out[2] = this.P[o + 2]
    return out
  }
  /** One frame: the anchors' previous positions are where they were; substeps of dt / substeps. */
  step(dt, anchorsMoved = true) {
    if (!(dt > 0)) return
    dt = Math.min(dt, 0.1)
    const S = this.model.substeps,
      h = dt / S
    if (anchorsMoved) this.pin()
    for (let s = 0; s < S; s++) {
      this.time += h
      this.activate(h)
      this.hydrostats(h)
      this.integrate(h)
      for (const [start, count] of this.model.colours) for (let k = 0; k < this.instances; k++) for (let c = 0; c < count; c++) this.solve(start + c, k, h)
      this.collide()
    }
  }
  // Kinematic points take the host's pose once per frame (the GPU's pin kernel).
  pin() {
    const { model, n, P, Q, A } = this
    for (let k = 0; k < this.instances; k++)
      for (const { i } of model.anchors) {
        const o = (k * n + i) * 4
        for (let c = 0; c < 3; c++) {
          Q[o + c] = P[o + c]
          P[o + c] = A[o + c]
        }
      }
  }
  activate(h) {
    const { model, M, B, P, n } = this
    const nm = model.muscles.length,
      nb = model.bodies.length
    const [rise, fall] = model.activation
    for (let k = 0; k < this.instances; k++)
      for (let j = 0; j < nm; j++) {
        const m = model.muscles[j]
        let u = m.mode ? pulseAt(this.time, m.hz, m.duty, m.phase) : this.U[k * nm + j]
        if (m.body >= 0 && m.steer) {
          const b = (k * nb + m.body) * 12
          const rec = this._muscleRec(j)
          const ia = (k * n + rec[0]) * 4,
            ib = (k * n + rec[1]) * 4
          let dx = 0.5 * (P[ia] + P[ib]) - B[b + 4],
            dz = 0.5 * (P[ia + 2] + P[ib + 2]) - B[b + 6]
          const l = Math.hypot(dx, dz) || 1
          u *= 1 + m.steer * B[b + 10] * ((dx / l) * B[b + 8] + (dz / l) * B[b + 9])
          u = Math.max(0, Math.min(1, u))
        }
        const o = (k * nm + j) * 4
        const a = M[o]
        M[o] = a + ((u - a) * h) / (u > a ? rise : fall)
      }
  }
  _muscleRec(j) {
    this._mrec ??= (() => {
      const out = []
      const { conU, count } = this.model
      for (let c = 0; c < count; c++) if (conU[c * 24] === SOFT.MUSCLE) out[conU[c * 24 + 6]] = [conU[c * 24 + 1], conU[c * 24 + 2]]
      return out
    })()
    return this._mrec[j]
  }
  hydrostats(h) {
    const { model, P, B, n } = this
    const rho = model.medium.fluid
    const nb = model.bodies.length
    const p = (k, i, c) => P[(k * n + i) * 4 + c]
    for (let k = 0; k < this.instances; k++)
      model.bodies.forEach((b, j) => {
        const o = (k * nb + j) * 12
        let cx = 0,
          cy = 0,
          cz = 0
        for (let i = b.p0; i < b.p0 + b.count; i++) {
          cx += p(k, i, 0)
          cy += p(k, i, 1)
          cz += p(k, i, 2)
        }
        cx /= b.count
        cy /= b.count
        cz /= b.count
        let mx = 0,
          my = 0,
          mz = 0
        const ring = model.tris.slice(b.ringOff, b.ringOff + b.ringCount)
        for (const [i] of ring) {
          mx += p(k, i, 0) / ring.length
          my += p(k, i, 1) / ring.length
          mz += p(k, i, 2) / ring.length
        }
        let V = 0
        const det = (i, j2, l) => {
          const ax = p(k, i, 0), ay = p(k, i, 1), az = p(k, i, 2)
          const bx = p(k, j2, 0), by = p(k, j2, 1), bz = p(k, j2, 2)
          const qx = p(k, l, 0), qy = p(k, l, 1), qz = p(k, l, 2)
          return (ax * (by * qz - bz * qy) + ay * (bz * qx - bx * qz) + az * (bx * qy - by * qx)) / 6
        }
        for (let t = b.triOff; t < b.triOff + b.triCount; t++) V += det(...model.tris[t])
        for (let s = 0; s < ring.length; s++) {
          const a = ring[s][0],
            c = ring[(s + 1) % ring.length][0]
          const ax = p(k, a, 0), ay = p(k, a, 1), az = p(k, a, 2)
          const bx = p(k, c, 0), by = p(k, c, 1), bz = p(k, c, 2)
          V += (mx * (ay * bz - az * by) + my * (az * bx - ax * bz) + mz * (ax * by - ay * bx)) / 6
        }
        let ax = p(k, b.apex, 0) - mx,
          ay = p(k, b.apex, 1) - my,
          az = p(k, b.apex, 2) - mz
        const al = Math.hypot(ax, ay, az) || 1
        // The jet leaves along the axis, bent toward the steer direction by the uneven margin.
        const bend = b.deflect * B[o + 10]
        ax = ax / al + bend * B[o + 8]
        ay /= al
        az = az / al + bend * B[o + 9]
        const bl = Math.hypot(ax, ay, az) || 1
        ax /= bl
        ay /= bl
        az /= bl
        const q = (V - B[o + 7]) / h
        const T = q < 0 ? (rho * q * q) / b.aperture : (-b.refill * rho * q * q) / b.aperture
        B.set([ax, ay, az, rho ? T / b.mass : 0, cx, cy, cz, V], o)
        if (b.leash > 0) {
          const rx = cx - b.home[0],
            rz = cz - b.home[2]
          const d = Math.hypot(rx, rz)
          // Near home it keeps its heading (+x at first); past half the leash it turns round home and back in.
          if (d > 0.5 * b.leash) {
            const ux = rx / d,
              uz = rz / d
            const pull = Math.min(2, d / b.leash)
            const dx = -uz * 0.7 - ux * pull,
              dz = ux * 0.7 - uz * pull
            const dl = Math.hypot(dx, dz) || 1
            B[o + 8] = dx / dl
            B[o + 9] = dz / dl
            B[o + 10] = 1
          } else if (!B[o + 10]) B.set([1, 0, 1], o + 8)
        }
      })
  }
  integrate(h) {
    const { model, P, Q, B, n } = this
    const g = model.medium.gravity,
      t = model.ptmpl,
      nb = model.bodies.length
    for (let k = 0; k < this.instances; k++)
      for (let i = 0; i < n; i++) {
        const o = (k * n + i) * 4
        if (!P[o + 3]) continue
        const keep = Math.exp(-t[i * 8] * h)
        let vx = (P[o] - Q[o]) * keep,
          vy = (P[o + 1] - Q[o + 1]) * keep,
          vz = (P[o + 2] - Q[o + 2]) * keep
        const drag = 1 / (1 + t[i * 8 + 1] * Math.hypot(vx, vy, vz))
        vx *= drag
        vy *= drag
        vz *= drag
        const gs = t[i * 8 + 2]
        let ax = g[0] * gs,
          ay = g[1] * gs,
          az = g[2] * gs
        const body = t[i * 8 + 3]
        if (body >= 0) {
          const b = (k * nb + body) * 12
          ax += B[b] * B[b + 3]
          ay += B[b + 1] * B[b + 3]
          az += B[b + 2] * B[b + 3]
        }
        Q[o] = P[o]
        Q[o + 1] = P[o + 1]
        Q[o + 2] = P[o + 2]
        P[o] += vx + ax * h * h
        P[o + 1] += vy + ay * h * h
        P[o + 2] += vz + az * h * h
      }
  }
  collide() {
    const { model, P, n } = this
    const { ground, surface } = model.medium
    if (ground == null && surface == null) return
    for (let k = 0; k < this.instances; k++)
      for (let i = 0; i < n; i++) {
        const o = (k * n + i) * 4
        if (!P[o + 3]) continue
        const r = model.ptmpl[i * 8 + 4]
        if (ground != null && P[o + 1] < ground + r) P[o + 1] = ground + r
        if (surface != null && P[o + 1] > surface - r) P[o + 1] = surface - r
      }
  }
  solve(c, k, h) {
    const { model, P } = this
    const U = model.conU,
      F = model.conF
    const u = c * 24,
      f = c * 24 + CON_U
    const base = k * this.n
    const type = U[u]
    const at = (i) => (base + i) * 4
    if (type === SOFT.DISTANCE) {
      const ia = at(U[u + 1]),
        ib = at(U[u + 2])
      const wa = P[ia + 3],
        wb = P[ib + 3]
      if (!(wa + wb)) return
      let rest = F[f]
      if (U[u + 3] !== NONE) {
        const ic = at(U[u + 3]),
          id = at(U[u + 4])
        rest = F[f + 2] * Math.hypot(P[id] - P[ic], P[id + 1] - P[ic + 1], P[id + 2] - P[ic + 2])
      }
      const dx = P[ib] - P[ia],
        dy = P[ib + 1] - P[ia + 1],
        dz = P[ib + 2] - P[ia + 2]
      const d = Math.hypot(dx, dy, dz)
      if (d < 1e-9) return
      const dl = (rest - d) / (wa + wb + F[f + 1] / (h * h))
      const s = dl / d
      P[ia] -= dx * s * wa
      P[ia + 1] -= dy * s * wa
      P[ia + 2] -= dz * s * wa
      P[ib] += dx * s * wb
      P[ib + 1] += dy * s * wb
      P[ib + 2] += dz * s * wb
    } else if (type === SOFT.MUSCLE) {
      const ia = at(U[u + 1]),
        ib = at(U[u + 2])
      const o = (k * model.muscles.length + U[u + 6]) * 4
      const M = this.M
      const dx = P[ib] - P[ia],
        dy = P[ib + 1] - P[ia + 1],
        dz = P[ib + 2] - P[ia + 2]
      const L = Math.hypot(dx, dy, dz)
      const [fmax, lopt, slack, vmax] = [F[f], F[f + 1], F[f + 2], F[f + 3]]
      const lnorm = (L - slack) / lopt
      // shortening velocity, low-passed over 20 ms: a raw per-substep velocity inside the steep
      // force-velocity curve makes a stiff feedback loop that chatters
      const v = M[o + 3] + ((L - M[o + 1]) / (h * vmax * lopt) - M[o + 3]) * Math.min(1, h / 0.02)
      const force = fmax * hillF(M[o], lnorm, v)
      M[o + 1] = L
      M[o + 2] = force
      M[o + 3] = v
      const wa = P[ia + 3],
        wb = P[ib + 3]
      if (!(force > 0) || L < 1e-9 || !(wa + wb)) return
      // the Hill force as a zero-rest constraint of compliance L / F: its XPBD force at length L is F
      const dl = -L / (wa + wb + L / force / (h * h))
      const s = dl / L
      P[ia] -= dx * s * wa
      P[ia + 1] -= dy * s * wa
      P[ia + 2] -= dz * s * wa
      P[ib] += dx * s * wb
      P[ib + 1] += dy * s * wb
      P[ib + 2] += dz * s * wb
    } else if (type === SOFT.SOCKET) this.socket(U, F, u, f, at, h)
    else if (type === SOFT.CLUSTER) this.cluster(U, F, u, f, k, at, h)
    else if (type === SOFT.VOLUME) this.volume(U, F, u, f, at, h)
  }
  socket(U, F, u, f, at, h) {
    const P = this.P
    const ia = at(U[u + 1]),
      ib = at(U[u + 2]),
      ic = at(U[u + 3]),
      id = at(U[u + 4])
    const kind = U[u + 6]
    const a = [P[ia], P[ia + 1], P[ia + 2]],
      b = [P[ib], P[ib + 1], P[ib + 2]],
      c = [P[ic], P[ic + 1], P[ic + 2]],
      d = [P[id], P[id + 1], P[id + 2]]
    const fr = frameOf(a, b, d)
    const xl = [F[f], F[f + 1], F[f + 2]],
      yl = [F[f + 3], F[f + 4], F[f + 5]]
    const Jx = toWorld(fr, xl),
      Jy = toWorld(fr, yl),
      Jz = crs(Jx, Jy)
    const ux = c[0] - b[0], uy = c[1] - b[1], uz = c[2] - b[2]
    const len = Math.hypot(ux, uy, uz)
    if (len < 1e-9) return
    const un = [ux / len, uy / len, uz / len]
    const s = [dt3(un, Jx), dt3(un, Jy), dt3(un, Jz)]
    const t = socketTarget(kind, s, F, f)
    const compliance = F[f + 10] / (h * h)
    if (t) {
      const T = [t[0] * Jx[0] + t[1] * Jy[0] + t[2] * Jz[0], t[0] * Jx[1] + t[1] * Jy[1] + t[2] * Jz[1], t[0] * Jx[2] + t[1] * Jy[2] + t[2] * Jz[2]]
      const gx = c[0] - (b[0] + T[0] * len),
        gy = c[1] - (b[1] + T[1] * len),
        gz = c[2] - (b[2] + T[2] * len)
      const C = Math.hypot(gx, gy, gz)
      const wc = P[ic + 3],
        wa = P[ia + 3]
      if (C > 1e-9 && wc + wa) {
        const dl = -C / (wc + wa + compliance)
        const sc = dl / C
        P[ic] += gx * sc * wc
        P[ic + 1] += gy * sc * wc
        P[ic + 2] += gz * sc * wc
        P[ia] -= gx * sc * wa
        P[ia + 1] -= gy * sc * wa
        P[ia + 2] -= gz * sc * wa
      }
    }
    // twist: the child's side point about the child bone, measured from the parent's side axis
    if (U[u + 5] === NONE) return
    const ie = at(U[u + 5])
    const e = [P[ie], P[ie + 1], P[ie + 2]]
    const cu = [P[ic] - b[0], P[ic + 1] - b[1], P[ic + 2] - b[2]]
    const cl = Math.hypot(...cu) || 1
    const ax = [cu[0] / cl, cu[1] / cl, cu[2] / cl]
    const ref = nrm(sub3(fr[0], sc3(ax, dt3(fr[0], ax))))
    const se = sub3(e, b)
    const along = dt3(se, ax)
    const perp = sub3(se, sc3(ax, along))
    const pl = Math.hypot(...perp)
    if (pl < 1e-9) return
    const side = sc3(perp, 1 / pl)
    let tau = Math.atan2(dt3(crs(ref, side), ax), dt3(ref, side)) - F[f + 13]
    tau = Math.atan2(Math.sin(tau), Math.cos(tau))
    const tc = Math.max(F[f + 11], Math.min(F[f + 12], tau))
    if (tc === tau) return
    const ang = tc + F[f + 13]
    const want = add3(sc3(ref, Math.cos(ang)), sc3(crs(ax, ref), Math.sin(ang)))
    const goal = add3(add3(b, sc3(ax, along)), sc3(want, pl))
    const g = sub3(e, goal)
    const C = Math.hypot(...g)
    const we = P[ie + 3],
      wd = P[id + 3]
    if (C < 1e-9 || !(we + wd)) return
    const sc = -C / (we + wd + compliance) / C
    for (let k = 0; k < 3; k++) {
      P[ie + k] += g[k] * sc * we
      P[id + k] -= g[k] * sc * wd
    }
  }
  cluster(U, F, u, f, k, at, h) {
    const P = this.P,
      model = this.model
    const off = U[u + 6],
      cnt = U[u + 7]
    const qo = (k * model.clusters.length + U[u + 1]) * 4
    let mt = 0
    const cm = [0, 0, 0]
    for (let j = 0; j < cnt; j++) {
      const o = at(model.members[off + j][3])
      const m = P[o + 3] ? 1 / P[o + 3] : 1e9
      mt += m
      for (let c = 0; c < 3; c++) cm[c] += m * P[o + c]
    }
    for (let c = 0; c < 3; c++) cm[c] /= mt
    const A = [0, 0, 0, 0, 0, 0, 0, 0, 0] // columns a0, a1, a2
    for (let j = 0; j < cnt; j++) {
      const r = model.members[off + j]
      const o = at(r[3])
      const m = P[o + 3] ? 1 / P[o + 3] : 1e9
      for (let c = 0; c < 3; c++) {
        const d = m * (P[o + c] - cm[c])
        A[c] += d * r[0]
        A[3 + c] += d * r[1]
        A[6 + c] += d * r[2]
      }
    }
    const q = this.C.subarray(qo, qo + 4)
    extractRotation(A, q, 6)
    const R = quatCols(q)
    const alpha = F[f] / (h * h)
    for (let j = 0; j < cnt; j++) {
      const r = model.members[off + j]
      const o = at(r[3])
      const w = P[o + 3]
      if (!w) continue
      const s = w / (w + alpha)
      for (let c = 0; c < 3; c++) {
        const goal = cm[c] + R[c] * r[0] + R[3 + c] * r[1] + R[6 + c] * r[2]
        P[o + c] += (goal - P[o + c]) * s
      }
    }
  }
  volume(U, F, u, f, at, h) {
    const P = this.P,
      G = this.G,
      model = this.model
    const lo = U[u + 1],
      cnt = U[u + 2],
      off = U[u + 6],
      nt = U[u + 7]
    G.fill(0, lo * 4, (lo + cnt) * 4)
    let V = 0
    for (let t = off; t < off + nt; t++) {
      const [i, j, l] = model.tris[t]
      const a = at(i),
        b = at(j),
        c = at(l)
      const ax = P[a], ay = P[a + 1], az = P[a + 2]
      const bx = P[b], by = P[b + 1], bz = P[b + 2]
      const cx = P[c], cy = P[c + 1], cz = P[c + 2]
      const bc = [by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx]
      const ca = [cy * az - cz * ay, cz * ax - cx * az, cx * ay - cy * ax]
      const ab = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
      V += (ax * bc[0] + ay * bc[1] + az * bc[2]) / 6
      for (let k = 0; k < 3; k++) {
        G[i * 4 + k] += bc[k] / 6
        G[j * 4 + k] += ca[k] / 6
        G[l * 4 + k] += ab[k] / 6
      }
    }
    let den = 0
    for (let i = lo; i < lo + cnt; i++) den += P[at(i) + 3] * (G[i * 4] ** 2 + G[i * 4 + 1] ** 2 + G[i * 4 + 2] ** 2)
    const dl = -(V - F[f]) / (den + F[f + 1] / (h * h))
    if (!Number.isFinite(dl)) return
    for (let i = lo; i < lo + cnt; i++) {
      const o = at(i),
        w = P[o + 3]
      for (let k = 0; k < 3; k++) P[o + k] += w * G[i * 4 + k] * dl
    }
  }
  /** Kinetic energy and the largest relative distance error (for tests and the bench). */
  measure(k = 0) {
    const { model, P, Q, n } = this
    let ke = 0
    const h = this.model.substeps
    void h
    for (let i = 0; i < n; i++) {
      const o = (k * n + i) * 4
      if (!P[o + 3]) continue
      const v2 = (P[o] - Q[o]) ** 2 + (P[o + 1] - Q[o + 1]) ** 2 + (P[o + 2] - Q[o + 2]) ** 2
      ke += (0.5 * v2) / P[o + 3]
    }
    let err = 0
    for (let c = 0; c < model.count; c++) {
      if (model.conU[c * 24] !== SOFT.DISTANCE || model.conU[c * 24 + 3] !== NONE) continue
      const a = (k * n + model.conU[c * 24 + 1]) * 4,
        b = (k * n + model.conU[c * 24 + 2]) * 4
      const rest = model.conF[c * 24 + CON_U]
      if (rest < 1e-6 || model.conF[c * 24 + CON_U + 1] > 1e-5) continue
      const d = Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2])
      err = Math.max(err, Math.abs(d - rest) / rest)
    }
    return { kineticPerSubstep: ke, distanceError: err }
  }
}

const dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sc3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const nrm = (a) => sc3(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))
function frameOf(a, b, d) {
  const y = nrm(sub3(b, a))
  const x0 = sub3(d, a)
  const x = nrm(sub3(x0, sc3(y, dt3(x0, y))))
  return [x, y, crs(x, y)]
}
const toWorld = (fr, l) => [0, 1, 2].map((c) => l[0] * fr[0][c] + l[1] * fr[1][c] + l[2] * fr[2][c])

/** The allowed direction nearest the child's direction s (joint frame), or null when s is allowed. */
export function socketTarget(kind, s, F, f) {
  const y = Math.max(-1, Math.min(1, s[1]))
  if (kind === 0) {
    const cone = F[f + 6]
    if (Math.acos(y) <= cone) return null
    const pl = Math.hypot(s[0], s[2])
    if (pl < 1e-9) return null
    return [(Math.sin(cone) * s[0]) / pl, Math.cos(cone), (Math.sin(cone) * s[2]) / pl]
  }
  // flex in the y-z plane (about the joint's x axis), and the angle out of that plane
  const flex = Math.atan2(s[2], s[1])
  const out = Math.atan2(s[0], Math.hypot(s[1], s[2]))
  const fc = Math.max(F[f + 6], Math.min(F[f + 7], flex))
  const oc = kind === 1 ? 0 : Math.max(F[f + 8], Math.min(F[f + 9], out))
  if (fc === flex && oc === out) return null
  return [Math.sin(oc), Math.cos(oc) * Math.cos(fc), Math.cos(oc) * Math.sin(fc)]
}

/** Rotation part of A (columns a0, a1, a2), warm-started from q (Müller et al. 2016). */
export function extractRotation(A, q, iterations) {
  for (let it = 0; it < iterations; it++) {
    const R = quatCols(q)
    let ox = 0,
      oy = 0,
      oz = 0,
      den = 0
    for (let c = 0; c < 3; c++) {
      const r = [R[c * 3], R[c * 3 + 1], R[c * 3 + 2]],
        a = [A[c * 3], A[c * 3 + 1], A[c * 3 + 2]]
      const x = crs(r, a)
      ox += x[0]
      oy += x[1]
      oz += x[2]
      den += dt3(r, a)
    }
    const s = 1 / (Math.abs(den) + 1e-9)
    ox *= s
    oy *= s
    oz *= s
    const wl = Math.hypot(ox, oy, oz)
    if (wl < 1e-9) break
    const hs = Math.sin(wl / 2) / wl,
      hc = Math.cos(wl / 2)
    const rx = ox * hs, ry = oy * hs, rz = oz * hs
    const [x, y, z, w] = q
    q[0] = hc * x + rx * w + ry * z - rz * y
    q[1] = hc * y - rx * z + ry * w + rz * x
    q[2] = hc * z + rx * y - ry * x + rz * w
    q[3] = hc * w - rx * x - ry * y - rz * z
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1
    for (let i = 0; i < 4; i++) q[i] /= l
  }
}
/** Columns of the rotation matrix of quaternion q = (x, y, z, w). */
export function quatCols([x, y, z, w]) {
  return [
    1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y),
    2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x),
    2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y),
  ]
}
