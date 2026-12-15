// Drawing autonomous traffic (traffic.js) with the SDF vehicle fleets
// (vehicle-sdf.js: live SDF near the eye, the same scene baked further away,
// coarser past the mid distance). Each frame the nearest cars of each kind
// within the fleet's last distance get its instance slots; the rest are not
// drawn (they still drive). One fleet a kind (cab, private car, robotaxi), so
// the draws stay a handful whatever the number of cars.
// Docs: docs/traffic-20261215.md, section 5.
import { Quaternion, Vector3 } from 'three'

/**
 * traffic: createTraffic; fleets: { kind: createSdfFleet } (a kind with no fleet is not drawn);
 * slots: { kind: instances } (each fleet's max); distance: metres past which no car is drawn;
 * place(car, P: Vector3, Q: Quaternion): the car's pose in the fleet's frame (default: x, y, z and yaw about +y);
 * eyeAt(eye, E: Vector3): the eye in the fleet's frame (default: the same numbers); hidden(car): true for a car
 * not to draw (a car in a tunnel while the ground is solid).
 * Returns { update(eye: [x, y, z] metres, sunUp, view) -> stats, drawn: Map(kind -> [cars]) }.
 */
export function createTrafficView(traffic, { fleets, slots, distance = 520, place = null, eyeAt = null, hidden = null } = {}) {
  const P = new Vector3(),
    Q = new Quaternion(),
    up = new Vector3(0, 1, 0),
    E = new Vector3()
  const drawn = new Map()
  const lists = new Map(Object.keys(fleets).map((k) => [k, []]))
  const stats = { drawn: 0, draws: 0, triangles: 0, live: [0, 0], baked: 0, far: 0, fleets: {} }
  function update(eye, sunUp, view = {}) {
    for (const l of lists.values()) l.length = 0
    const ex = eye[0],
      ey = eye[1],
      ez = eye[2]
    const d2max = distance * distance
    for (const c of traffic.cars) {
      const l = lists.get(c.kind)
      if (!l || (hidden && hidden(c))) continue
      const d2 = (c.x - ex) ** 2 + (c.z - ez) ** 2 + (c.y - ey) ** 2
      if (d2 > d2max) continue
      c.d2 = d2
      l.push(c)
    }
    Object.assign(stats, { drawn: 0, draws: 0, triangles: 0, live: [0, 0], baked: 0, far: 0 })
    for (const [kind, fleet] of Object.entries(fleets)) {
      const l = lists.get(kind)
      const n = slots[kind] ?? 0
      if (l.length > n) l.sort((a, b) => a.d2 - b.d2).length = n
      drawn.set(kind, l)
      for (let i = 0; i < n; i++) {
        const c = l[i]
        if (!c) {
          fleet.place(i, P, Q, { hidden: true })
          continue
        }
        if (place) place(c, P, Q)
        else {
          P.set(c.x, c.y, c.z)
          Q.setFromAxisAngle(up, c.yaw)
        }
        // a taxi waiting for a fare shows side lights only; parked private cars are dark
        const parked = c.state === 'park' || c.state === 'held'
        const waiting = c.state === 'rank' || c.state === 'pause'
        fleet.place(i, P, Q, { steer: c.steer, spin: c.spin, lamps: parked ? 0.15 : waiting ? 0.45 : c.lamps, beam: !parked && !waiting })
      }
      if (eyeAt) eyeAt(eye, E)
      else E.set(ex, ey, ez)
      const s = fleet.update(E, sunUp, view)
      stats.fleets[kind] = { drawn: l.length, draws: s.draws, triangles: s.triangles, live: [...s.live], baked: s.baked, far: s.far ?? 0 }
      stats.drawn += l.length
      stats.draws += s.draws
      stats.triangles += s.triangles
      stats.live[0] += s.live[0]
      stats.live[1] += s.live[1]
      stats.baked += s.baked
      stats.far += s.far ?? 0
    }
    return stats
  }
  return { update, drawn, stats }
}
