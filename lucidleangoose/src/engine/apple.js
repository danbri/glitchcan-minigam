// Unit fruit for the orchard and the Titan trays. The dimpled crown and
// base touch a horizontal plane on a ring, not at the stem axis. Set the
// maximum of y*(a-b*y^8) to 1 at y=.86. Contact uses the enclosing height.
export function applePoint(a, y, r) {
  const w = r * (1 + 0.027 * Math.cos(5 * a) * y * y) * (1 + 0.115 * y)
  const v = y / 0.86
  return [w * Math.cos(a), (v * (9 - v ** 8)) / 8, w * Math.sin(a)]
}
