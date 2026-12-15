// Earth -1's achievements: whether its east and west are flipped, whether its glitch look shows and whether the
// rank's Parkie is deranged come from story state (story-vars.js), not from the body. Earth -1 stays Earth -1
// (its places, its coordinates, its Parkie); a story that earns a step sets its variable and the world follows,
// behind a short dip to dark so that the flip is never seen as a sudden mirror turn (vestibular comfort).
// Owner, 2026-12-15: "Re reversed glitchy earth-1 in games we'll want to allow user to flip it back via
// achievements". Design: docs/multiverse-20261215.md, section 0d. Pure: no DOM, no GPU.

/** The steps, in story order; each is its own story variable (true: earned). */
export const EARTH1_STEPS = Object.freeze([
  Object.freeze({ key: 'righted', name: 'earth1_righted', what: 'east and west are the right way round (the view is not mirrored)' }),
  Object.freeze({ key: 'clear', name: 'earth1_clear', what: 'the glitch look is gone (looks.js LOOK_RULES)' }),
  Object.freeze({ key: 'calm', name: 'earth1_calm', what: 'the Parkie at the cab rank is calm (moglob-cabs.js bodies)' }),
])
const NAMES = new Set(EARTH1_STEPS.map((s) => s.name))

/** True for a story variable that changes Earth -1. */
export const isEarth1Var = (name) => NAMES.has(name)

/** The steps earned: { righted, clear, calm } from a Map, a store with get(), or a plain object. Only true counts. */
export function earth1State(vars) {
  const get = (n) => (typeof vars?.get === 'function' ? vars.get(n) : vars?.[n])
  return Object.fromEntries(EARTH1_STEPS.map((s) => [s.key, get(s.name) === true]))
}

/** The story variables a state stands for, for a look rule or a deep link: { earth1_righted: true, ... } (earned only). */
export function earth1Vars(state) {
  return Object.fromEntries(EARTH1_STEPS.filter((s) => state?.[s.key]).map((s) => [s.name, true]))
}

/** Whether the view of this body is mirrored in this state: Earth -1 until its mirror is righted. */
export const mirroredFor = (body, state) => body === 'earth-1' && !state?.righted

/**
 * The dip that masks a change: the view fades to dark over the first part, the change is applied once at the
 * darkest point, then the view fades back. step(dt) returns the veil (0 clear .. 1 dark), which the finish pass
 * multiplies into its exposure (compositor-view.js). A change asked for during a dip is applied at its darkest
 * point if that is still to come, else by one more dip. Reduced motion: the same dip (a fade has no motion and the
 * flip is never shown), so it is not shortened to a cut.
 */
export function createDip({ duration_s = 0.9 } = {}) {
  let t = null
  let pending = null
  let again = null
  const d = Math.max(0.05, duration_s)
  const smooth = (a, b, x) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  return {
    /** Start a dip (or join the one running) that calls apply() once at its darkest point. */
    start(apply) {
      if (t == null) {
        t = 0
        pending = apply
      } else if (pending) pending = apply
      else again = apply
    },
    get running() {
      return t != null
    },
    /** Advance by dt seconds; returns the veil. */
    step(dt) {
      if (t == null) return 0
      t += Math.max(0, dt)
      const u = t / d
      if (u >= 0.5 && pending) {
        const f = pending
        pending = null
        f()
      }
      if (u >= 1) {
        t = null
        if (again) {
          const f = again
          again = null
          this.start(f)
        }
        return 0
      }
      return smooth(0, 0.4, u) * (1 - smooth(0.6, 1, u))
    },
  }
}
