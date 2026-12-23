// The head follows the eyes: with no task for her eyes she turns head and neck toward the viewer, a moment after the eyes, so that the eyes stay near the middle of their range.
// Only the drawn links change, not the physics. Limits and method: skill faces, "Eyes and gaze".
const HEAD = 16, O = 12 * HEAD, DEG = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const FREE = 8 * DEG // the eyes take this much alone to the side
const LEVEL = 1.5 * DEG // and this much up or down: eyes that look down in a head that leans back look sleepy
const SIDE = 50 * DEG, UP = 18 * DEG, PAST = 95 * DEG, STAY = [6 * DEG, 2 * DEG], SPEED = 5

/** rest: rest place of the head link; pivot: place in the rest frame about which it turns (upper neck). Units of the links. */
export function headTurn(rest, pivot) {
  const now = [0, 0], fast = [0, 0], goal = [0, 0]; let out = null
  return {
    get angles() { return now.slice() },
    /** links: the solved links. eye: the viewer in the units of the links, or null when the task uses the eyes or she lies on the floor. Returns the links to draw. */
    step(dt, links, eye) {
      let want = [0, 0]
      if (eye) {
        const d = eye.map((v, i) => v - links[O + i]), q = [0, 1, 2].map((k) => links[O + 3 + k] * d[0] + links[O + 6 + k] * d[1] + links[O + 9 + k] * d[2] + rest[k] - pivot[k])
        const side = Math.atan2(q[2], q[0]), up = Math.atan2(q[1] - 0.09, Math.hypot(q[0], q[2])), less = (v, free) => Math.sign(v) * Math.max(0, Math.abs(v) - free)
        if (Math.abs(side) < PAST) want = [clamp(less(side, FREE), -SIDE, SIDE), clamp(less(up, LEVEL), -UP, UP)]
      }
      for (const k of [0, 1]) if (Math.abs(want[k] - goal[k]) > STAY[k] || !eye) goal[k] = want[k] // small steps of the viewer are for the eyes
      for (let t = Math.min(dt, 0.1); t > 1e-6; t -= 1 / 120) { const h = Math.min(t, 1 / 120); for (const k of [0, 1]) { fast[k] += h * (SPEED * SPEED * (goal[k] - now[k]) - 2 * SPEED * fast[k]); now[k] += h * fast[k] } }
      if (Math.abs(now[0]) + Math.abs(now[1]) < 1e-4) return links
      if (!out || out.length !== links.length) out = new Float32Array(links.length)
      out.set(links)
      const [y, p] = now, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), Q = [cp * cy, -sp * cy, -sy, sp, cp, 0, cp * sy, -sp * sy, cy] // rows; columns: front, up, right
      const a = [0, 1, 2].map((k) => rest[k] - pivot[k]), b = [0, 1, 2].map((r) => Q[3 * r] * a[0] + Q[3 * r + 1] * a[1] + Q[3 * r + 2] * a[2] - a[r])
      for (let r = 0; r < 3; r++) { const R = [links[O + 3 + 3 * r], links[O + 4 + 3 * r], links[O + 5 + 3 * r]]; out[O + r] += R[0] * b[0] + R[1] * b[1] + R[2] * b[2]; for (let k = 0; k < 3; k++) out[O + 3 + 3 * r + k] = R[0] * Q[k] + R[1] * Q[3 + k] + R[2] * Q[6 + k] }
      return out
    },
  }
}
