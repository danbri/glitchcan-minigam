import { J } from './gait.js'

// Shorten the free wrist target before the muscle solve. Subtract the
// squared reach difference for a small bend from straight. This leaves a
// smooth change in flexion through the swing, even near full extension.
export function reserveBend(pose, body, radians) {
  if (!radians) return
  const delta = 2 * body.upperArm * body.foreArm * (1 - Math.cos(radians))
  for (let i = 0; i < 2; i++) {
    const s = 3 * (i ? J.rShoulder : J.lShoulder)
    const w = 3 * (i ? J.rWrist : J.lWrist)
    const dx = pose[w] - pose[s], dy = pose[w+1] - pose[s+1], dz = pose[w+2] - pose[s+2]
    const squared = dx*dx + dy*dy + dz*dz
    if (squared <= delta) continue
    const scale = Math.sqrt(1 - delta / squared)
    pose[w] = pose[s] + scale * dx
    pose[w+1] = pose[s+1] + scale * dy
    pose[w+2] = pose[s+2] + scale * dz
  }
}

// Rotate the free arm about the shoulder-to-wrist line. The two bone
// lengths, flexion, wrist and hand angle remain fixed. +X is left.
export function swivelArm(pose, tip, side, angle) {
  if (!angle) return
  const s = 3*(side > 0 ? J.lShoulder : J.rShoulder)
  const e = 3*(side > 0 ? J.lElbow : J.rElbow)
  const w = 3*(side > 0 ? J.lWrist : J.rWrist)
  const x = pose[w] - pose[s], y = pose[w + 1] - pose[s + 1], z = pose[w + 2] - pose[s + 2]
  const length = Math.sqrt(x*x + y*y + z*z)
  if (length < 1e-6) return
  const cos = Math.cos(angle), sin = side * Math.sin(angle)
  turn(pose, e, pose, s, x/length, y/length, z/length, cos, sin)
  if (tip) turn(tip, 0, pose, w, x/length, y/length, z/length, cos, sin)
}

function turn(points, i, pose, j, x, y, z, c, s) {
  const a = points[i] - pose[j], b = points[i+1] - pose[j+1], d = points[i+2] - pose[j+2]
  const t = (1-c) * (a*x + b*y + d*z)
  points[i] = pose[j] + c*a + s*(y*d-z*b) + t*x
  points[i+1] = pose[j+1] + c*b + s*(z*a-x*d) + t*y
  points[i+2] = pose[j+2] + c*d + s*(x*b-y*a) + t*z
}
