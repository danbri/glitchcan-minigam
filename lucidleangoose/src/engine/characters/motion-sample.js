// Positions are in data metres, after any world scale or Earth reflection.
// Use the same discontinuity test for a camera cut and for surface inertia.
export function positionJump(dx, dy, dz, dt) {
  return Math.hypot(dx, dy, dz) > .25 + 6*dt
}

/** A kinematic player among the crowd. The caller borrows one mutable
 * capsule for this update. An arrival gives a position without a velocity. */
export function createPlayerContact() {
  const body = { x: 0, z: 0, r: .3, vx: 0, vz: 0 }
  let present = false, lastY = 0
  return (eye, height, dt) => {
    if (!eye || !(height < 2.4)) {
      present = false
      return null
    }
    const dx = eye[0] - body.x, dz = eye[2] - body.z
    const moving = present && dt > 0 && !positionJump(dx, eye[1] - lastY, dz, dt)
    body.vx = moving ? dx / Math.max(dt, .001) : 0
    body.vz = moving ? dz / Math.max(dt, .001) : 0
    body.x = eye[0]
    body.z = eye[2]
    lastY = eye[1]
    present = true
    return body
  }
}
