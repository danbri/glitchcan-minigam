import { MathUtils, Spherical, Vector3 } from 'three'
const rad = Math.PI / 180
// Distance (world units), azimuth, elevation. Stay on the outside of the
// climbing turn so the skyline moves past the wings rather than spinning.
const shots = [
  [0, 1.85, 3, 1],
  [3.4, 2.05, 12, 2],
  [5, 2.2, 7, 6],
  [7.8, 3.3, -31, 16],
  [10.9, 2.6, -93, 19],
  [13.2, 2.53, -70, 22],
  [15.8, 1.94, -36, 16],
  [16.8, 1.96, 7, 21],
  [18.2, 2.9, 65, 28],
  [20.4, 2.8, 135, 9],
  [23, 3.4, 150, 6],
  [26.8, 3.7, 265, 21],
  [30.4, 4.25, 242, 22],
  [34, 3.7, 198, 22],
  [36.5, 2.45, 140, 8],
  [38, 2.73, 146, 6],
  [41, 3.8, 94, 26],
  [44, 4, 89, 18],
  [46.8, 3.4, 124, 10],
  [49, 2.6, 142, 6],
  [51, 2.36, 124, 4],
  [53.6, 3.37, 45, 14],
  [55.7, 4.05, -12, 22],
  [58, 3.9, -22, 31],
  [60.5, 3.2, -50, 34],
  [62.6, 3, -19, 28],
  [64.8, 3.6, 37, 18],
  [66.2, 2.95, 7, 19],
  [67.7, 2.22, -15, 9],
  [69, 1.85, 3, 1],
]
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
function shot(t, s) {
  let i = 1
  while (shots[i][0] < t) i++
  const a = shots[i - 1],
    b = shots[i]
  const f = MathUtils.smoothstep(t, a[0], b[0])
  const at = (k) => MathUtils.lerp(a[k], b[k], f)
  return s.set(at(1), (90 - at(3)) * rad, at(2) * rad)
}
export function flightCamera() {
  const base = new Spherical(),
    previous = new Spherical(),
    orbit = new Spherical()
  const offset = new Vector3()
  let ready = false
  return (camera, controls, f, mode, reset) => {
    const { x, y, z, yaw, air, display, time, impact } = f
    if (mode === 1)
      base.set(
        2.6 +
          air * 0.78 +
          display * 0.6 -
          1.1 * Math.exp(-1.4 * (time - 17.85) ** 2) -
          0.5 * Math.exp(-4 * (time - 67.7) ** 2),
        (75 - 9 * air - 19 * Math.max(0, -f.pitch)) * rad,
        yaw + Math.PI - 0.13,
      )
    else if (mode === 2) base.set(3.65 + 1.25 * air, 0.17, 0.64)
    else shot(time, base)
    if (!reset && ready) {
      // Keep hand orbit and dolly as an offset from the moving shot.
      orbit.setFromVector3(offset.subVectors(camera.position, controls.target))
      orbit.theta = base.theta + wrap(orbit.theta - previous.theta)
      orbit.phi = MathUtils.clamp(base.phi + (orbit.phi - previous.phi), 0.16, Math.PI - 0.08)
      orbit.radius = MathUtils.clamp((orbit.radius * base.radius) / previous.radius, 0.95, 36)
    } else orbit.copy(base)
    previous.copy(base)
    ready = true
    const lead = mode === 2 ? 0 : mode === 1 ? 0.24 : 0.11
    controls.target.set(
      x * 0.1 + lead * Math.sin(yaw),
      y * 0.1 + (mode === 2 ? 0.14 : 0.37) + 0.093 * display - 0.036 * air,
      z * 0.1 + lead * Math.cos(yaw),
    )
    camera.position.copy(controls.target).add(offset.setFromSpherical(orbit))
    // Move the entire rig for the short landing impulse. Keep hand zoom intact.
    const thud = 0.022 * impact * Math.sin(52 * time)
    camera.position.y += thud
    controls.target.y += thud
  }
}
