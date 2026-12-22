// Metres, seconds, Y up. The basket dimensions describe its inner surface.
export const RADIUS = 0.039
export const BASKET = Object.freeze({
  x: 0.30, z: 0.33, bottom: 0.685, top: 0.875, baseRadius: 0.128, radius: 0.168, rim: 0.009
})

export function inside([x, y, z], basket = BASKET) {
  const { bottom, top, baseRadius, radius } = basket
  const slope = (radius - baseRadius) / (top - bottom)
  const r = Math.hypot(x - basket.x, z - basket.z)
  // Allow round-off at rest. Measure wall clearance perpendicular to the taper.
  const reach = RADIUS - 1e-7
  return y >= bottom + reach && y <= top - reach &&
    r + reach * Math.hypot(1, slope) <= baseRadius + slope * (y - bottom)
}

// The unit normal points towards a. A held apple has prescribed velocity
// and zero inverse mass. A missing b denotes fixed scenery.
function contact(a, b, nx, ny, nz, depth) {
  const mobile = b?.state === 'free'
  const share = mobile ? 0.5 : 1
  const u = b?.v
  const speed = nx * (a.v[0] - (u?.[0] ?? 0)) + ny * (a.v[1] - (u?.[1] ?? 0)) +
    nz * (a.v[2] - (u?.[2] ?? 0))
  // Suppress the bounce from gravity at rest.
  const impulse = Math.max(0, -speed) * (speed < -0.25 ? 1.22 : 1) * share
  const shift = depth * share
  a.p[0] += nx * shift
  a.p[1] += ny * shift
  a.p[2] += nz * shift
  a.v[0] += nx * impulse
  a.v[1] += ny * impulse
  a.v[2] += nz * impulse
  if (mobile) {
    b.p[0] -= nx * shift
    b.p[1] -= ny * shift
    b.p[2] -= nz * shift
    b.v[0] -= nx * impulse
    b.v[1] -= ny * impulse
    b.v[2] -= nz * impulse
  }
}

function collide(a, b, index) {
  const x = a.p[0] - b.p[0], y = a.p[1] - b.p[1], z = a.p[2] - b.p[2]
  const d = Math.hypot(x, y, z)
  if (d >= 2 * RADIUS) return
  if (d === 0) return contact(a, b, 1, 0, 0, 2 * RADIUS)
  // Model a 1 mm variation in the apple surface on a straight vertical hit.
  // Perfect spheres dropped on the same line would balance indefinitely.
  if (b.state === 'free' && Math.abs(x) + Math.abs(z) < 1e-6 && Math.abs(a.v[1] - b.v[1]) > 0.25) {
    const angle = index * 2.4
    const tilt = 0.001 / RADIUS
    return contact(a, b, tilt * Math.cos(angle), Math.sign(y) * Math.sqrt(1 - tilt * tilt),
      tilt * Math.sin(angle), 2 * RADIUS - d)
  }
  contact(a, b, x / d, y / d, z / d, 2 * RADIUS - d)
}

function surfaces(a, basket, slope, foot) {
  const { p } = a
  if (p[1] < RADIUS) contact(a, null, 0, 1, 0, RADIUS - p[1])
  const { bottom, top, rim } = basket
  const reach = RADIUS + rim
  const base = bottom - rim
  if (p[1] < base - reach || p[1] > top + reach) return

  // In radial section the basket is two segments swept by a circle.
  // Their shared end rounds the foot. The free end makes the open lip.
  const dx = p[0] - basket.x, dz = p[2] - basket.z
  const r = Math.hypot(dx, dz)
  if (r <= foot && Math.abs(p[1] - base) < reach) {
    const dy = p[1] - base
    contact(a, null, 0, dy < 0 ? -1 : 1, 0, reach - Math.abs(dy))
  }
  const along = (p[1] - base + slope * (r - foot)) / (1 + slope * slope)
  const h = Math.max(0, Math.min(top - base, along))
  const dr = r - foot - slope * h, dy = p[1] - base - h
  const d = Math.hypot(dr, dy)
  if (d < reach && r > 0) {
    if (d === 0) return contact(a, null, 0, 1, 0, reach)
    const radial = dr / (r * d)
    contact(a, null, dx * radial, dy / d, dz * radial, reach - d)
  }
}

/** Advance free apples in place. Held apples can push them. Ignore tree fruit. */
export function stepFruit(fruits, dt, basket = BASKET) {
  if (!(dt > 0 && Number.isFinite(dt))) return
  const free = fruits.filter(a => a.state === 'free')
  if (!free.length) return
  const held = fruits.filter(a => a.state === 'held')
  const slope = (basket.radius - basket.baseRadius) / (basket.top - basket.bottom)
  const foot = basket.baseRadius + basket.rim * (Math.hypot(1, slope) - slope)
  const steps = Math.ceil(dt * 240)
  const h = dt / steps
  const drag = Math.exp(-0.12 * h), rolling = Math.exp(-5 * h)
  for (let step = 0; step < steps; step++) {
    for (const { p, v } of free) {
      v[1] -= 9.81 * h
      for (let k = 0; k < 3; k++) {
        v[k] *= drag
        p[k] += v[k] * h
      }
    }
    // Iterate so a push can propagate through a pile to the basket.
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < free.length; i++) {
        for (let j = i + 1; j < free.length; j++) collide(free[i], free[j], j)
        for (const hand of held) collide(free[i], hand)
        surfaces(free[i], basket, slope, foot)
      }
    }
    for (const { p, v } of free) {
      const onBase = Math.abs(p[1] - basket.bottom - RADIUS) < 1e-7 &&
        Math.hypot(p[0] - basket.x, p[2] - basket.z) <= foot
      if (p[1] <= RADIUS + 1e-7 || onBase) {
        v[0] *= rolling
        v[2] *= rolling
      }
    }
  }
}
