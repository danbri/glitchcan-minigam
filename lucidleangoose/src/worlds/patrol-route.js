import { Curve, Vector3 } from 'three'

// Clockwise around Jubilee Park. Control points in local OSGB metres, with
// north along -Z. Source indices refer to public/london/map.json (2026-10-03),
// © OpenStreetMap contributors, ODbL 1.0. See public/london/credits.txt.
// The export omits street names. On the west side the route uses the open
// pedestrian approach to One Canada Square, east of the dock edge.
export const patrolRoads = [918, 919, 1722, 1287, 823, 938, 880, 1933, 604, 1872]
const controls = [
  [-28, 146],
  [-23, 105],
  [-19, 77],
  // South side of One Canada Square, easing into records 918 and 919.
  [-11.8, 35.4],
  [27, 40.9],
  [53, 41.1],
  [86, 45],
  [120.5, 49.9],
  // Turn south along 1722, 1287 and 823, between the two podiums.
  [164.3, 55],
  [156, 98],
  [152.6, 143.4],
  [144.9, 186.5],
  // Follow the divided road around the park, keeping clear of the
  // low pavilion on 938 and the curbside tree at the west junction.
  [136, 237],
  [96, 230.5],
  [69, 229.5],
  [54, 227.5],
  [9, 225],
  [-34.5, 221.8],
  [-27.2, 174],
].map(([x, z]) => new Vector3(x * 0.1, 0.398, z * 0.1))

// A uniform periodic cubic B-spline keeps both heading and curvature
// continuous through the bends and across the lap boundary. Three's arc
// length lookup lets the caller advance in metres without slowing at knots.
class WharfCircuit extends Curve {
  sample(t, target, derivative) {
    const n = controls.length
    const s = (t - Math.floor(t)) * n
    const i = Math.floor(s)
    const u = s - i,
      v = 1 - u
    const a = controls[(i + n - 1) % n],
      b = controls[i % n]
    const c = controls[(i + 1) % n],
      d = controls[(i + 2) % n]
    if (derivative) {
      return target
        .copy(a)
        .multiplyScalar(-v * v)
        .addScaledVector(b, 3 * u * u - 4 * u)
        .addScaledVector(c, 4 * v - 3 * v * v)
        .addScaledVector(d, u * u)
        .normalize()
    }
    return target
      .copy(a)
      .multiplyScalar(v ** 3)
      .addScaledVector(b, 4 - 6 * u * u + 3 * u ** 3)
      .addScaledVector(c, 4 - 6 * v * v + 3 * v ** 3)
      .addScaledVector(d, u ** 3)
      .multiplyScalar(1 / 6)
  }

  getPoint(t, target = new Vector3()) {
    return this.sample(t, target, false)
  }

  getTangent(t, target = new Vector3()) {
    return this.sample(t, target, true)
  }

  getPointAt(u, target) {
    return super.getPointAt(u - Math.floor(u), target)
  }

  getTangentAt(u, target) {
    return super.getTangentAt(u - Math.floor(u), target)
  }
}

export const patrolRoute = new WharfCircuit()
patrolRoute.arcLengthDivisions = 4096
