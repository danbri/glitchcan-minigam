// The camera rules that every view shares: thresholds, speeds and small helpers. No imports and no DOM, so that
// the app (through nav-math.js: Moglob and the other worlds) and the plain study pages (docs/studies/faces/orbit.js)
// use the same values. Change a value HERE, not in a page. Definition and gesture table: skills/camera-gestures.
// Tests: tests/navigation.test.js.

/** Tuning. Times in ms, angles in radians. */
export const NAV = Object.freeze({
  ROT: 0.006, // orbit, radians a pixel (Moglob's value)
  TAP_PX: 10, // a press that moves less is a tap
  TAP_MS: 350,
  DOUBLE_MS: 320, // two taps within this and DOUBLE_PX are a double tap
  DOUBLE_PX: 30,
  HOLD_MS: 550, // long press
  SAMPLE_MS: 80, // release velocity from the last 80 ms of moves
  STOPPED_MS: 60, // the finger stopped this long before it lifted: no inertia
  TAU: 0.35, // inertia decay time constant, seconds
  T_END: 3, // inertia lasts at most this, seconds
  FLY_MS: 800, // double tap flight
  WHEEL: 0.0015, // zoom per wheel pixel (100 px: x 1.16)
  PINCH_WHEEL: 0.01, // zoom per pixel of a trackpad pinch (ctrl + wheel)
  WHEEL_GAP_MS: 250, // a scroll session ends after this without a wheel event
  KEY_PX: 40, // a key moves as a 40 px drag
  KEY_TURN: 0.06,
  KEY_ZOOM: 1.18,
  // Two fingers slide the map until the gap between them changes by PINCH_ON
  // (ln of the ratio) or the line between them turns by TWIST_ON radians; only
  // then do pinch zoom and twist start (with the amount so far). A slide of
  // RELEASE_PX lets go of a followed character.
  PINCH_ON: 0.12,
  TWIST_ON: 0.22,
  RELEASE_PX: 24,
})

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
/** Signed smallest difference of two angles, in (-pi, pi]. */
export function angleDiff(a, b) {
  let d = (a - b) % (2 * Math.PI)
  if (d > Math.PI) d -= 2 * Math.PI
  if (d <= -Math.PI) d += 2 * Math.PI
  return d
}

/** Two pointers: their middle, distance and angle (screen pixels, y down). */
export function twoOf(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    d: Math.hypot(b.x - a.x, b.y - a.y),
    a: Math.atan2(b.y - a.y, b.x - a.x),
  }
}

/**
 * One inertia step of dt seconds: the distance factor k (displacement = v k)
 * and the velocity factor e (v *= e). Exponential decay with TAU.
 */
export function decayStep(dt, tau = NAV.TAU) {
  const e = Math.exp(-dt / tau)
  return { k: tau * (1 - e), e }
}

/**
 * What a wheel event is: 'pinch' (trackpad pinch: ctrl + wheel), 'wheel'
 * (a mouse wheel: line or page deltas, whole notches of 50 px or more, or
 * multiples of 4.000244 as macOS sends), or 'pan' (a trackpad two-finger
 * scroll: any deltaX, or small or fractional deltas).
 */
export function wheelKind(e) {
  if (e.ctrlKey) return 'pinch'
  if (e.deltaMode) return 'wheel'
  if (e.deltaX) return 'pan'
  const d = Math.abs(e.deltaY)
  if (!d) return 'pan'
  if (d >= 50 && Number.isInteger(d)) return 'wheel'
  const m = d / 4.000244140625
  if (Math.abs(m - Math.round(m)) < 1e-6) return 'wheel'
  return 'pan'
}
