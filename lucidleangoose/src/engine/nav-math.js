// The geometry of the person's camera navigation (src/navigation.js): orbit
// about a picked pivot, pan that keeps the grabbed point under the finger (on
// a plane, or on a sphere for a globe), zoom about a point, twist, the ground
// guard, the release velocity and its decay, and the wheel classifier.
// A pose is { eye: Vector3, target: Vector3 }; functions change it in place.
// No DOM. Design, gesture table and reasons: docs/navigation-20261215.md.
// Tests: tests/navigation.test.js.
import { Quaternion, Ray, Vector3 } from 'three'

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

const _a = new Vector3(),
  _b = new Vector3(),
  _c = new Vector3(),
  _q = new Quaternion()

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
/** Signed smallest difference of two angles, in (-pi, pi]. */
export function angleDiff(a, b) {
  let d = (a - b) % (2 * Math.PI)
  if (d > Math.PI) d -= 2 * Math.PI
  if (d <= -Math.PI) d += 2 * Math.PI
  return d
}

export const copyPose = (p) => ({ eye: p.eye.clone(), target: p.target.clone() })
export function setPose(p, q) {
  p.eye.copy(q.eye)
  p.target.copy(q.target)
  return p
}

/** Rotate eye and target about the axis (unit) through P. */
export function rotateAbout(pose, P, axis, angle) {
  if (!angle) return pose
  _q.setFromAxisAngle(_a.copy(axis).normalize(), angle)
  pose.eye.sub(P).applyQuaternion(_q).add(P)
  pose.target.sub(P).applyQuaternion(_q).add(P)
  return pose
}

/** Polar angle (from `up`) of the eye about the target: 0 looks straight down. */
export function polarOf(pose, up) {
  _a.subVectors(pose.eye, pose.target)
  const L = _a.length()
  if (L < 1e-12) return 0
  return Math.acos(clamp(_a.dot(up) / (L * up.length()), -1, 1))
}

/**
 * Orbit about the pivot P: yaw about `up` through P (positive: the eye moves
 * counter-clockwise seen from above), pitch about the horizontal right axis
 * through P (positive: the eye goes up). The polar angle of eye - target stays
 * in [minPolar, maxPolar] (the pitch is cut to it before the move, so
 * OrbitControls never clamps after). `right` is used when the view looks
 * straight along up. Returns the pitch applied.
 */
export function orbitAbout(pose, P, up, yaw, pitch, { minPolar = 0, maxPolar = Math.PI, right = null } = {}) {
  const u = _b.copy(up).normalize()
  if (pitch) {
    const phi = polarOf(pose, u)
    pitch = clamp(pitch, phi - maxPolar, phi - minPolar)
  }
  rotateAbout(pose, P, u, yaw)
  if (pitch) {
    const dir = _c.subVectors(pose.target, pose.eye)
    const r = new Vector3().crossVectors(dir, u)
    if (r.lengthSq() < 1e-12) {
      if (!right) return 0
      r.copy(right).addScaledVector(u, -right.dot(u))
    }
    rotateAbout(pose, P, r.normalize(), -pitch)
  }
  return pitch
}

/** Twist: turn the heading about `up` through P (positive: counter-clockwise seen from above). */
export const twistAbout = (pose, P, up, angle) => rotateAbout(pose, P, up, angle)

/**
 * Pan on the plane through G with normal `up`: move eye and target, parallel
 * to the plane, so that `ray` (from the current eye through the finger) meets
 * the plane at G. A ray at or above the horizon, or one that meets the plane
 * beyond maxRange, uses its point at maxRange dropped onto the plane (the
 * move stays bounded near the horizon). Returns the shift, or null.
 */
export function panPlane(pose, G, up, ray, maxRange = Infinity) {
  const u = _b.copy(up).normalize()
  const denom = ray.direction.dot(u)
  let t = Math.abs(denom) > 1e-9 ? _a.subVectors(G, ray.origin).dot(u) / denom : -1
  const Q = new Vector3()
  if (t > 0 && t <= maxRange) Q.copy(ray.origin).addScaledVector(ray.direction, t)
  else {
    if (!Number.isFinite(maxRange)) return null
    Q.copy(ray.origin).addScaledVector(ray.direction, maxRange)
    Q.addScaledVector(u, -_a.subVectors(Q, G).dot(u))
  }
  const shift = Q.negate().add(G)
  shift.addScaledVector(u, -shift.dot(u)) // parallel to the plane
  pose.eye.add(shift)
  pose.target.add(shift)
  return shift
}

/** Nearest t > 0 where the ray meets the sphere (C, r), or null. */
export function raySphere(ray, C, r) {
  const oc = _a.subVectors(ray.origin, C)
  const b = oc.dot(ray.direction)
  const c = oc.lengthSq() - r * r
  const h = b * b - c
  if (h < 0) return null
  const s = Math.sqrt(h)
  const t0 = -b - s,
    t1 = -b + s
  return t0 > 0 ? t0 : t1 > 0 ? t1 : null
}

/**
 * Pan on a globe: the sphere about C through the grabbed point G. Eye and
 * target turn about C so that `ray` meets the sphere at G: from orbit a drag
 * turns the globe, near the ground it is the plane pan. A ray that misses the
 * sphere uses its point nearest C, lifted onto the sphere (the horizon).
 * Returns the rotation (Quaternion) or null.
 */
export function panSphere(pose, C, G, ray) {
  const r = _c.subVectors(G, C).length()
  if (!(r > 0)) return null
  let t = raySphere(ray, C, r)
  const Q = new Vector3()
  if (t != null) Q.copy(ray.origin).addScaledVector(ray.direction, t)
  else {
    t = Math.max(0, _a.subVectors(C, ray.origin).dot(ray.direction))
    Q.copy(ray.origin).addScaledVector(ray.direction, t)
  }
  const from = Q.sub(C).normalize()
  const to = new Vector3().subVectors(G, C).normalize()
  if (from.distanceToSquared(to) < 1e-24) return new Quaternion()
  const q = new Quaternion().setFromUnitVectors(from, to)
  pose.eye.sub(C).applyQuaternion(q).add(C)
  pose.target.sub(C).applyQuaternion(q).add(C)
  return q
}

/**
 * Zoom about P by f (< 1 in, > 1 out): eye and target scale about P, so P
 * stays at its pixel. In: stops at minRange from P. Out: eye-target distance
 * at most maxDist. An eye-target distance under minDist moves the target on
 * along the line of sight (the view does not change). Returns the f applied.
 */
export function zoomAbout(pose, P, f, { minRange = 0, minDist = 0, maxDist = Infinity } = {}) {
  if (!(f > 0) || f === 1) return 1
  const range = pose.eye.distanceTo(P)
  if (f < 1) {
    if (range <= minRange) return 1
    f = Math.max(f, minRange / range)
  } else {
    const d = pose.eye.distanceTo(pose.target)
    if (d * f > maxDist) f = Math.max(1, maxDist / Math.max(d, 1e-12))
  }
  if (f === 1) return 1
  pose.eye.sub(P).multiplyScalar(f).add(P)
  pose.target.sub(P).multiplyScalar(f).add(P)
  const d = pose.eye.distanceTo(pose.target)
  if (d < minDist && d > 0) {
    const dir = _a.subVectors(pose.target, pose.eye).normalize()
    pose.target.copy(pose.eye).addScaledVector(dir, minDist)
  }
  return f
}

/**
 * The ground guard. `apply(pose, k)` makes the move by a fraction k of it from
 * the start pose; `clearOf(eye)` is the eye's height over the ground minus the
 * clearance (>= 0 is allowed). The full move if it is clear; else the largest
 * fraction that is (bisection); a move that starts below the clearance is
 * kept only if it rises. Returns the fraction applied.
 */
export function guarded(pose, apply, clearOf) {
  const start = copyPose(pose)
  apply(pose, 1)
  const c1 = clearOf(pose.eye)
  if (!(c1 < 0)) return 1
  const c0 = clearOf(start.eye)
  if (c0 < 0) {
    if (c1 >= c0) return 1
    setPose(pose, start)
    return 0
  }
  let lo = 0,
    hi = 1
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2
    setPose(pose, start)
    apply(pose, m)
    if (clearOf(pose.eye) >= 0) lo = m
    else hi = m
  }
  setPose(pose, start)
  if (lo > 0) apply(pose, lo)
  return lo
}

/** Lift eye and target together so the eye is clear (a pan into rising ground). */
export function lift(pose, clearOf, up) {
  const c = clearOf(pose.eye)
  if (!(c < 0)) return 0
  pose.eye.addScaledVector(up, -c)
  pose.target.addScaledVector(up, -c)
  return -c
}

/** The ray from a perspective camera through pixel (x, y) of a w x h canvas. */
export function screenRay(camera, x, y, w, h, out = new Ray()) {
  camera.updateMatrixWorld()
  out.origin.setFromMatrixPosition(camera.matrixWorld)
  out.direction
    .set((x / w) * 2 - 1, -(y / h) * 2 + 1, 0.5)
    .unproject(camera)
    .sub(out.origin)
    .normalize()
  return out
}

/** Pixel of a world point, and whether it is in front of the camera and on the canvas. */
export function project(camera, P, w, h) {
  camera.updateMatrixWorld()
  const v = _a.copy(P).applyMatrix4(camera.matrixWorldInverse)
  const front = v.z < 0
  v.applyMatrix4(camera.projectionMatrix)
  const x = ((v.x + 1) / 2) * w,
    y = ((1 - v.y) / 2) * h
  return { x, y, front, onScreen: front && x >= 0 && x <= w && y >= 0 && y <= h }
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
 * Release velocity from move samples [{ t, yaw, pitch, zoom, twist, pan: Vector3|null, spin: Quaternion|null }]
 * (each the increment of one move): the sum over the last SAMPLE_MS divided
 * by its span. Zero if the finger stopped STOPPED_MS before it lifted.
 * Returns { yaw, pitch, zoom, twist, pan: Vector3, spin: { axis, rate } | null } per second, or null.
 */
export function releaseVelocity(samples, tUp, { window = NAV.SAMPLE_MS, stopped = NAV.STOPPED_MS } = {}) {
  if (samples.length < 2) return null
  const last = samples[samples.length - 1]
  if (tUp - last.t > stopped) return null
  const recent = samples.filter((s) => s.t >= last.t - window)
  const first = recent[0]
  const span = Math.max(16, last.t - first.t + 16) / 1000
  const v = { yaw: 0, pitch: 0, zoom: 0, twist: 0, pan: new Vector3(), spin: null }
  const axis = new Vector3()
  let angle = 0
  for (const s of recent) {
    v.yaw += s.yaw ?? 0
    v.pitch += s.pitch ?? 0
    v.zoom += s.zoom ?? 0
    v.twist += s.twist ?? 0
    if (s.pan) v.pan.add(s.pan)
    if (s.spin) {
      const w = Math.min(1, Math.abs(s.spin.w))
      const a = 2 * Math.acos(w)
      if (a > 1e-12) {
        axis.addScaledVector(_a.set(s.spin.x, s.spin.y, s.spin.z).normalize(), a * Math.sign(s.spin.w || 1))
        angle += a
      }
    }
  }
  for (const k of ['yaw', 'pitch', 'zoom', 'twist']) v[k] /= span
  v.pan.divideScalar(span)
  if (angle > 0 && axis.lengthSq() > 0) {
    const n = axis.length()
    v.spin = { axis: axis.divideScalar(n), rate: n / span }
  }
  return v
}

/**
 * Drop the slow parts (a careful placement stays put) and cap the fast ones.
 * `scale` is the distance that makes pan speed relative (eye to pivot).
 */
export function trimVelocity(v, scale) {
  if (!v) return null
  if (Math.abs(v.yaw) < 0.3) v.yaw = 0
  else v.yaw = clamp(v.yaw, -5, 5)
  if (Math.abs(v.pitch) < 0.3) v.pitch = 0
  else v.pitch = clamp(v.pitch, -2, 2)
  if (Math.abs(v.zoom) < 0.4) v.zoom = 0
  else v.zoom = clamp(v.zoom, -3, 3)
  if (Math.abs(v.twist) < 0.3) v.twist = 0
  else v.twist = clamp(v.twist, -4, 4)
  const ps = v.pan.length() / Math.max(scale, 1e-9)
  if (ps < 0.25) v.pan.set(0, 0, 0)
  else if (ps > 3) v.pan.multiplyScalar(3 / ps)
  if (v.spin && v.spin.rate < 0.02) v.spin = null
  else if (v.spin) v.spin.rate = Math.min(v.spin.rate, 1.5)
  const any = v.yaw || v.pitch || v.zoom || v.twist || v.pan.lengthSq() > 0 || v.spin
  return any ? v : null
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

/** Ease in and out (cubic), 0..1. */
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
