// Compile axis-aligned boxes in the object's frame. The query returns the
// signed distance below the origin after applying a unit [x, y, z, w] rotation.
export function boxSupport(boxes) {
  const data = new Float64Array(boxes.length * 6)
  for (let i = 0; i < boxes.length; i++) {
    data.set(boxes[i].center, i * 6)
    data.set(boxes[i].half, i * 6 + 3)
  }

  return function support(q) {
    const x = q[0], y = q[1], z = q[2], w = q[3]
    // The second row of the rotation matrix projects local points onto world Y.
    const rx = 2 * (x * y + w * z)
    const ry = 1 - 2 * (x * x + z * z)
    const rz = 2 * (y * z - w * x)
    const ax = Math.abs(rx), ay = Math.abs(ry), az = Math.abs(rz)

    let distance = -Infinity
    for (let i = 0; i < data.length; i += 6) {
      const centerY = rx * data[i] + ry * data[i + 1] + rz * data[i + 2]
      const halfY = ax * data[i + 3] + ay * data[i + 4] + az * data[i + 5]
      distance = Math.max(distance, halfY - centerY)
    }
    return distance
  }
}
