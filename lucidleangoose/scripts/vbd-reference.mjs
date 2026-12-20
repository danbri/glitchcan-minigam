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
  // Express the AVBD pressure in Pa here. The GPU stores Pa times
  // rest volume. Compute the constraint directly from oriented volumes.
  const aug = options.avbd
  const ratio = ([i,j,k,l], p) =>
    dot(sub(p[j],p[i]), cross(sub(p[k],p[i]),sub(p[l],p[i])))
  const bulk = tets.map(t => ({ rest:ratio(t,points), k:aug?0:lambda, bias:0, dual:0 }))
  for (const [id,tet] of tets.entries()) {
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
      incident[i].push({ p, q, r, volume, det, weights, material:bulk[id] })
      mass[i] += rho * volume / 4
    }
  }

  const h2 = dt * dt, damping = kd / dt, g2 = dot(gravity, gravity)
  let x = points
  let v = points.map(() => initialVelocity)
  let prevV = v
  for (let step = 0; step < steps; step++) {
    const start = x
    if (aug) bulk.forEach((b,id) => {
      b.k = Math.max(aug.start*lambda, aug.gamma*b.k)
      b.dual *= aug.alpha * aug.gamma
      if (aug.mode === 'hard') b.bias = aug.alpha*(ratio(tets[id],start)/b.rest-1)
    })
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
        for (const { p, q, r, volume, det, weights, material } of incident[i]) {
          const a = sub(x[i], x[p]), b = sub(x[q], x[p]), c = sub(x[r], x[p])
          // J is affine in the apex, so its second derivative here is zero.
          const dJ = cross(b, c).map(s => s / det)
          const pressure = material.k * (dot(a, dJ) - 1 - material.bias) + material.dual - mu
          for (let k = 0; k < 3; k++) {
            const Fg = weights[0]*a[k] + weights[1]*b[k] + weights[2]*c[k]
            f[k] -= volume * (mu*Fg + pressure*dJ[k])
            H[k][k] += volume * mu * weights[0]
            for (let j = 0; j < 3; j++) H[k][j] += volume * material.k * dJ[k]*dJ[j]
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
      if (aug) bulk.forEach((b,id) => {
        const c = ratio(tets[id],x)/b.rest-1-b.bias
        if (aug.mode === 'hard') b.dual += b.k*c
        b.k += aug.beta*lambda*Math.abs(c)
        if (aug.mode === 'finite') b.k = Math.min(lambda,b.k)
      })
    }
    prevV = v
    v = x.map((p, i) => sub(p, start[i]).map(s => s / dt))
  }
  return x.flat()
}
