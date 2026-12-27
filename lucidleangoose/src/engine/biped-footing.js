// A skill shared by two-footed actors. The body supplies contact pads in its own
// foot frame. The world supplies signed distance and outward normal in metres.
// Inputs are proposed landings, never instructions to place a bone.
// See docs/biped-footing.md and lean/Footing.lean.
const tolerance = 0.002

/** A landing is { leg: 0 | 1, x, y, z, yaw }. Y is the proposed sole plane.
 * X forward, Y up, Z right. Pads are [forward, right] from the foot origin.
 * The inherited rule applies to every pad, including those added by a new body. */
export function bipedFooting(pads) {
  if (!Array.isArray(pads) || pads.length !== 2) throw TypeError('Expected two feet')
  const feet = Array.from(pads, (foot) => {
    if (!Array.isArray(foot) || !foot.length) throw TypeError('Missing sole contacts')
    return Array.from(foot, (p) => {
      if (!p || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))
        throw TypeError('Invalid sole contact')
      return [p[0], p[1]]
    })
  })
  return function supported(sample, landing) {
    if (!landing) return false
    const { leg, x, y, z, yaw = 0 } = landing
    if ((leg !== 0 && leg !== 1) || ![x, y, z, yaw].every(Number.isFinite)) return false
    const c = Math.cos(yaw), s = Math.sin(yaw)
    for (const [f, r] of feet[leg]) {
      const hit = sample(x + c * f + s * r, y, z - s * f + c * r)
      // A nearby wall, underside or deeply intersecting foot is not a floor.
      if (!Number.isFinite(hit?.distance) || !Number.isFinite(hit.ny)) return false
      if (!(Math.abs(hit.distance) <= tolerance && hit.ny > 0.5 && hit.ny <= 1)) return false
    }
    return true
  }
}

/** Running is an additional demand on any biped. Look one landing further
 * ahead against the CURRENT world. Recheck after contact, never queue it. */
export function runnerFooting(supported) {
  return (sample, landing) =>
    supported(sample, landing) &&
    landing.next?.leg === 1 - landing.leg &&
    supported(sample, landing.next)
}

/** Candidates come from the actor in preference order. null means withhold
 * the voluntary step. Losing balance can still trigger a recovery reflex. */
export function chooseStep(supported, sample, candidates) {
  return candidates.find((landing) => supported(sample, landing)) ?? null
}
