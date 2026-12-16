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
 * The glitch after a crossing (owner, 2026-12-15: "it should only glitch for a minute after transit to avoid
 * annoyance"): full for hold_s seconds after the person comes to Earth -1, then eased out over fade_s, then 0 (a
 * clean view, earth1_clear or not). Reduced motion: a short tint only (the caller drops the band and the colour
 * split): 6 s, eased over the last 4. t: seconds since the crossing (null: no crossing seen: 0).
 */
export const GLITCH_TIMES = Object.freeze({ hold_s: 50, fade_s: 10, reduced_hold_s: 2, reduced_fade_s: 4 })
export function glitchStrength(t, { reduced = false } = {}) {
  if (t == null || Number.isNaN(t)) return 0
  const hold = reduced ? GLITCH_TIMES.reduced_hold_s : GLITCH_TIMES.hold_s
  const fade = reduced ? GLITCH_TIMES.reduced_fade_s : GLITCH_TIMES.fade_s
  if (t <= hold) return 1
  if (t >= hold + fade) return 0
  const u = (t - hold) / fade
  return 1 - u * u * (3 - 2 * u)
}

/**
 * The dip that masks a change: the view fades to dark over the first part, the change is applied once at the
 * darkest point, then the view fades back. step(dt) returns the veil (0 clear .. 1 dark), which the finish pass
 * multiplies into its exposure (compositor-view.js). A change asked for during a dip is applied at its darkest
 * point if that is still to come, else by one more dip. Reduced motion: the same dip (a fade has no motion and the
 * flip is never shown), so it is not shortened to a cut. key: changes of one kind (the default 'state': the
 * Earth -1 achievements; 'body': a crossing) replace each other, the later wins; changes of other kinds all run.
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
  const run = (m) => {
    for (const f of m.values()) f()
  }
  return {
    /** Start a dip (or join the one running) that calls apply() once at its darkest point. */
    start(apply, key = 'state') {
      if (t == null) {
        t = 0
        pending = new Map([[key, apply]])
      } else if (pending) pending.set(key, apply)
      else (again ??= new Map()).set(key, apply)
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
        const m = pending
        pending = null
        run(m)
      }
      if (u >= 1) {
        t = null
        if (again) {
          const m = again
          again = null
          t = 0
          pending = m
        }
        return 0
      }
      return smooth(0, 0.4, u) * (1 - smooth(0.6, 1, u))
    },
  }
}

/**
 * Earth -1's geography is Earth's with the longitude negated (owner, 2026-12-15: "imagine flipping that texture
 * east-west so flying 'east' first ireland then you see atlantic, and when you fly over Mediterranean the Italy boot
 * looks backwards"). The reflection in the plane of the prime meridian (body-fixed y negated), in a local frame
 * (geo-frame.js localFrame): R = F diag(1, -1, 1) F^-1, F the frame's ECEF -> local matrix. scale: world units a
 * metre (Moglob 0.1): the translation is scaled. Column-major 16 numbers (Matrix4.fromArray); R is its own
 * inverse. Every layer of Moglob is drawn through it while Earth -1 is not righted (moglob.js world.mirror): the
 * data is not copied, and the camera, the controls, the compass and the sun are not mirrored.
 */
export function bodyMirror(frame, scale = 1) {
  const F = frame.matrix() // column-major ECEF -> local
  const at = (m, r, c) => m[c * 4 + r]
  // F^-1 for a rigid-plus-scale 3 x 3: the inverse of the 3 x 3 part, then the translation.
  const a = [0, 1, 2].map((r) => [0, 1, 2].map((c) => at(F, r, c)))
  const det = a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  const inv = [
    [(a[1][1] * a[2][2] - a[1][2] * a[2][1]) / det, (a[0][2] * a[2][1] - a[0][1] * a[2][2]) / det, (a[0][1] * a[1][2] - a[0][2] * a[1][1]) / det],
    [(a[1][2] * a[2][0] - a[1][0] * a[2][2]) / det, (a[0][0] * a[2][2] - a[0][2] * a[2][0]) / det, (a[0][2] * a[1][0] - a[0][0] * a[1][2]) / det],
    [(a[1][0] * a[2][1] - a[1][1] * a[2][0]) / det, (a[0][1] * a[2][0] - a[0][0] * a[2][1]) / det, (a[0][0] * a[1][1] - a[0][1] * a[1][0]) / det],
  ]
  const t = [at(F, 0, 3), at(F, 1, 3), at(F, 2, 3)]
  // L = A D A^-1 (3 x 3), D = diag(1, -1, 1); the translation: t - L t (x_local = A e + t)
  const L = [0, 1, 2].map((r) => [0, 1, 2].map((c) => a[r][0] * inv[0][c] - a[r][1] * inv[1][c] + a[r][2] * inv[2][c]))
  const tt = [0, 1, 2].map((r) => (t[r] - (L[r][0] * t[0] + L[r][1] * t[1] + L[r][2] * t[2])) * scale)
  return [L[0][0], L[1][0], L[2][0], 0, L[0][1], L[1][1], L[2][1], 0, L[0][2], L[1][2], L[2][2], 0, tt[0], tt[1], tt[2], 1]
}

/** A point through a column-major 4 x 4 (an affine one). */
export function applyAffine(m, [x, y, z]) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]
}
