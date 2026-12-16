// Crumb, the street-scale study. Built from the shared anatomy without
// changing the giant's rooftop encounter. Metres, kg, +Y up, +Z forward.
import { crumbleAuthored, crumbleCHeight, similar } from './crumble-c-body.js'

export const apeScale = 1.42 / 19
export const apeMass = 355 // provisional support mass, not a measured animal

export function streetApeBody() {
  const b = similar(crumbleAuthored, apeScale)
  const m = apeMass / b.trunk.mass
  // The solver uses trunk.mass for full support. Segment effective masses
  // enter joint gravity and inertia separately. Keep the ratios explicit.
  b.trunk.mass = apeMass
  b.trunk.inertia = b.trunk.inertia.map((v, i) => v * m * (i ? 0.77 : 0.87))
  for (const key of ['k', 'c', 'kt', 'ct']) b.contact[key] *= m
  b.head.mass = 19
  b.head.length = 0.15
  b.head.base = [0, 0.255, 0.444]
  b.head.radius = 0.178
  for (const limb of b.limbs) {
    limb.attach[0] = limb.side * (limb.fore ? 0.334 : 0.221)
    const fractions = limb.fore ? [0.052, 0.033, 0.009] : [0.068, 0.031, 0.009]
    limb.segments.forEach((s, i) => { s.mass = apeMass * fractions[i] })
  }
  // Keep muscle origin and insertion in their actual parent frames.
  for (const a of b.muscles) {
    a.fmax *= m
    a.radius *= /^(fex|ffl)/.test(a.name) ? 0.77 : 0.92
    for (const pt of [a.origin, a.insertion]) {
      if (pt?.frame === 'trunk') pt.p[0] *= 0.8
    }
  }
  // Retain about the same *relative* gravity sag. Leaving the giant's
  // frequency fixed displaced the small animal's cheeks below the jaw.
  b.tissueRate = Math.sqrt(crumbleCHeight / (19 * apeScale))
  for (const f of b.fat) {
    if (f.at.frame === 'trunk') f.at.p[0] *= 0.78
    f.radii = f.radii.map(x => x * 0.86)
    if (f.name === 'belly') f.at.p[1] = -0.22
    if (f.name === 'saddle') {
      f.at.p = [0, 0.218, -0.128]
      f.radii = [0.25, 0.13, 0.287]
    }
  }
  return b
}

// Change duty before the fast swing runs out of time. Each actor owns its
// gait descriptor. The anatomy clock retains phase across transitions.
export function apePace(gait, speed) {
  const t = Math.max(0, Math.min(1, (Math.abs(speed) - 1) / 1.4))
  gait.stride = 0.79 + 0.26 * t
  gait.duty = 0.6 - 0.08 * t
  return gait
}
