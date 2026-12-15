// Continuous movement of the person's camera from sticks and held keys, in every world (src/navigation.js):
// the foafos host's two sticks (finkgame SDK onSticks: the on-screen sticks and a gamepad's, through the shell's
// input service), a gamepad read by the page itself outside foafos, and held keys. No DOM here (Node tests in
// tests/nav-drive.test.js). Layout, comfort rules and reasons: docs/navigation-20261215.md section 2,
// "Sticks, gamepads and held keys".
//
// The stick layout (the same in the headset, engine/world-xr.js, where the right stick already turned and went in):
//   left stick   y: forward and back over the ground   x: slide sideways
//   right stick  x: turn (about the centre point)       y: in toward the centre point (up) and out (down)
// Keys (held): W S or Up Down forward and back, A D or Left Right slide, Q E turn, + - in and out.
// Drift City's own page had left: climb and slide, right: go and turn (src/expedition/main.js); the shared camera
// has no cruise speed to go faster or slower, so its "go" is the move over the ground, and its climb is "out".
import { Quaternion, Vector3 } from 'three'

export const DRIVE = Object.freeze({
  DEAD: 0.12, // stick dead zone (the foafos input service uses the same; a gamepad read here gets it too)
  MOVE: 0.55, // top ground speed: this many times the range to the centre point a second (a map's rule)
  MOVE_MIN_M: 3, // ... and at least this many metres a second near the ground
  TURN: 0.8, // top turn rate, radians a second (46 degrees a second)
  CLIMB: 0.6, // top climb: the range grows by e^0.6 a second
  ACCEL: 2.2, // a speed may rise by this fraction of its top a second (0 to full in 0.45 s)
  DECEL: 4, // ... and fall by this (full to 0 in 0.25 s)
  REDUCED: 0.5, // reduced motion: top speeds halved, and the motion stops at once on release
  KEY_HOLD_MS: 250, // a key held longer than this drives; a press under it is one step (the key's old step)
})

// climb: + out (the range to the centre point grows), - in
const AXES = ['fwd', 'side', 'turn', 'climb']
const dead = (v, d = DRIVE.DEAD) => {
  const a = Math.abs(v)
  if (!(a > d)) return 0
  return Math.sign(v) * Math.min(1, (a - d) / (1 - d))
}

/**
 * The wanted motion, each part -1..1, from the sticks ({ l: [x, y], r: [x, y] }, y up +) and the held keys (a Set of
 * lower-case key names). Sticks and keys add, then clamp.
 */
export function wantFrom(sticks, keys = new Set()) {
  const l = sticks?.l ?? [0, 0],
    r = sticks?.r ?? [0, 0]
  const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0)
  const fwd = dead(l[1]) + k('w', 'arrowup') - k('s', 'arrowdown')
  const side = dead(l[0]) + k('d', 'arrowright') - k('a', 'arrowleft')
  const turn = dead(r[0]) + k('e', '') - k('q', '')
  const climb = -dead(r[1]) + k('-', '_') - k('+', '=')
  const c = (v) => Math.max(-1, Math.min(1, v))
  return { fwd: c(fwd), side: c(side), turn: c(turn), climb: c(climb) }
}

/** Sticks from a standard-mapping gamepad (navigator.getGamepads): axes 0, 1 left, 2, 3 right; y turned so up is +. */
export function sticksOfPad(pad) {
  const a = pad?.axes ?? []
  return { l: [a[0] ?? 0, -(a[1] ?? 0)], r: [a[2] ?? 0, -(a[3] ?? 0)] }
}

/**
 * The speeds, each -1..1 of its top, limited in how fast they change (the comfort rule: no sudden start or stop).
 * step(want, dt, { reduced }) returns the speeds for this frame; reduced motion halves the top and stops at once.
 */
export function createDrive() {
  const v = { fwd: 0, side: 0, turn: 0, climb: 0 }
  return {
    v,
    step(want, dt, { reduced = false } = {}) {
      const top = reduced ? DRIVE.REDUCED : 1
      for (const a of AXES) {
        const goal = (want?.[a] ?? 0) * top
        const d = goal - v[a]
        // slowing (toward 0 or a smaller speed of the same sign) may be quicker than speeding up
        const slowing = Math.abs(goal) < Math.abs(v[a]) || (v[a] !== 0 && Math.sign(goal) !== Math.sign(v[a]))
        if (reduced && goal === 0) {
          v[a] = 0
          continue
        }
        const lim = (slowing ? DRIVE.DECEL : DRIVE.ACCEL) * dt
        v[a] += Math.max(-lim, Math.min(lim, d))
        if (Math.abs(v[a]) < 1e-4 && goal === 0) v[a] = 0
      }
      return v
    },
    stop() {
      for (const a of AXES) v[a] = 0
    },
    get moving() {
      return AXES.some((a) => v[a] !== 0)
    },
  }
}

const _a = new Vector3(),
  _b = new Vector3(),
  _q = new Quaternion()

/**
 * The direction over the ground for "forward": the view's forward laid on the plane normal to `up`; looking straight
 * down, the screen's up. `fwd` and `upScreen` are the camera's local -Z and +Y in the world. Returns [forward, right].
 */
export function groundAxes(fwd, upScreen, up) {
  const u = _a.copy(up).normalize()
  const f = new Vector3().copy(fwd).addScaledVector(u, -fwd.dot(u))
  const s = new Vector3().copy(upScreen).addScaledVector(u, -upScreen.dot(u))
  // blend toward the screen's up as the view turns down (no flip at the nadir)
  const w = Math.min(1, f.length() / 0.35)
  const dir = f.normalize().multiplyScalar(w).addScaledVector(s.normalize(), 1 - w)
  if (dir.lengthSq() < 1e-12) dir.copy(s.lengthSq() ? s : new Vector3(0, 0, -1))
  dir.normalize()
  const right = new Vector3().crossVectors(dir, u).normalize()
  return [dir, right]
}

/**
 * Move eye and target over the ground by `d` (a vector in the plane of the ground). On a globe (C, the body's
 * centre, given) they turn about C through the angle that carries the point P by |d|, so the height over the ground
 * holds; on a plane they shift by d. Returns the distance moved at P.
 */
export function travel(pose, d, P, C = null) {
  const len = d.length()
  if (!(len > 0)) return 0
  if (!C) {
    pose.eye.add(d)
    pose.target.add(d)
    return len
  }
  const r = _b.subVectors(P, C)
  const R = r.length()
  if (!(R > 0)) return 0
  const axis = new Vector3().crossVectors(r, d).normalize()
  _q.setFromAxisAngle(axis, len / R)
  pose.eye.sub(C).applyQuaternion(_q).add(C)
  pose.target.sub(C).applyQuaternion(_q).add(C)
  return len
}

/** The ground speed (scene units a second) at range `range` from the centre point; `unit` scene units a metre. */
export const groundSpeed = (range, unit = 1) => Math.max(DRIVE.MOVE * range, DRIVE.MOVE_MIN_M * unit)
