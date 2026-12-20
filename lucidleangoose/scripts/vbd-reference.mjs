// Double-precision CPU reference for Chen et al., Vertex Block Descent (2024).
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const cross = (a, b) => [
  a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0],
]

// Eliminate the symmetric positive definite 3x3 block in place.
function solve(H, f) {
  for (let k = 0; k < 3; k++) {
    for (let i = k + 1; i < 3; i++) {
      const factor = H[i][k] / H[k][k]
      for (let j = k + 1; j < 3; j++) H[i][j] -= factor * H[k][j]
      f[i] -= factor * f[k]
    }
  }
  for (let i = 2; i >= 0; i--) {
    for (let j = i + 1; j < 3; j++) f[i] -= H[i][j] * f[j]
    f[i] /= H[i][i]
  }
  return f
}

export function reference({ points, tets, fixed, colors }, options) {
  const { dt, steps, iterations, mu, lambda, rho, kd, gravity, initialVelocity } = options
  const pinned = new Set(fixed)
  const order = colors.flat().filter(i => !pinned.has(i))
  const incident = points.map(() => [])
  const mass = points.map(() => 0)

  // Use the opposite face p,q,r as the base for each apex i. The three
  // weights are inner products of rest shape gradients with grad N_i.
  for (const tet of tets) {
    for (const i of tet) {
      const [p, q, r] = tet.filter(j => j !== i)
      const a = sub(points[i], points[p])
      const b = sub(points[q], points[p])
      const c = sub(points[r], points[p])
      const normal = cross(b, c)
      const det = dot(a, normal)
      if (!det) throw new Error('Degenerate rest tetrahedron')
      const volume = Math.abs(det) / 6
      const weights = [normal, cross(c, a), cross(a, b)].map(n => dot(n, normal) / (det*det))
      incident[i].push({ p, q, r, volume, det, weights })
      mass[i] += rho * volume / 4
    }
  }

  const h2 = dt * dt, damping = kd / dt, g2 = dot(gravity, gravity)
  let x = points
  let v = points.map(() => initialVelocity)
  let prevV = v
  for (let step = 0; step < steps; step++) {
    const start = x
    const y = start.map((p, i) => p.map((s, k) => s + dt*v[i][k] + h2*gravity[k]))
    x = start.map((p, i) => {
      if (pinned.has(i)) return p
      // Eq. 17 scales only the initial guess. The inertial target y uses full gravity.
      const ratio = g2 ? dot(sub(v[i], prevV[i]), gravity) / (dt*g2) : 0
      const scale = Math.max(0, Math.min(1, ratio))
      return p.map((s, k) => s + dt*v[i][k] + scale*h2*gravity[k])
    })

    for (let sweep = 0; sweep < iterations; sweep++) {
      for (const i of order) {
        if (!incident[i].length) continue
        const inertia = mass[i] / h2
        const f = sub(y[i], x[i]).map(s => inertia*s)
        const H = [[0,0,0], [0,0,0], [0,0,0]]
        for (const { p, q, r, volume, det, weights } of incident[i]) {
          const a = sub(x[i], x[p]), b = sub(x[q], x[p]), c = sub(x[r], x[p])
          // J is affine in the apex, so its second derivative here is zero.
          const dJ = cross(b, c).map(s => s / det)
          const pressure = lambda * (dot(a, dJ) - 1) - mu
          for (let k = 0; k < 3; k++) {
            const Fg = weights[0]*a[k] + weights[1]*b[k] + weights[2]*c[k]
            f[k] -= volume * (mu*Fg + pressure*dJ[k])
            H[k][k] += volume * mu * weights[0]
            for (let j = 0; j < 3; j++) H[k][j] += volume * lambda * dJ[k]*dJ[j]
          }
        }
        // Eqs. 10–11 apply stiffness damping before adding inertial curvature.
        const displacement = sub(x[i], start[i])
        for (let k = 0; k < 3; k++) {
          f[k] -= damping * dot(H[k], displacement)
          for (let j = 0; j < 3; j++) H[k][j] *= 1 + damping
          H[k][k] += inertia
        }
        const dx = solve(H, f)
        for (let k = 0; k < 3; k++) x[i][k] += dx[k]
      }
    }
    prevV = v
    v = x.map((p, i) => sub(p, start[i]).map(s => s / dt))
  }
  return x.flat()
}
