import { MathUtils } from 'three'
import { patrolRoute } from './patrol-route.js'

// Local OSGB metres. The ground anchor and return share the same spline as
// the foot patrol. Other contacts correspond to map.json 147, 248 and 1457.
const rad = Math.PI / 180,
  smooth = MathUtils.smoothstep,
  mix = MathUtils.lerp
const strideSpeed = 2.23
export const period = 69
export const acts = [
  { id: 'trees', name: 'Tree line', time: 0 },
  { id: 'leap', name: 'Pavilion leaps', time: 10.45 },
  { id: 'climb', name: 'Tower climb', time: 20.5 },
  { id: 'summit', name: 'One Canada Square', time: 43.3 },
  { id: 'dive', name: 'Power dive', time: 54.5 },
  { id: 'walk', name: 'Street patrol', time: null },
]
const pavement = 3.98
const roofs = {
  pavilion: [69.8, 8.31, 201.8],
  tower: [84.8, 203.81, 106.8],
  crown: [1.375, 238.81, -3.275],
}
const floor = { street: pavement, pavilion: 8.3, tower: 203.8, crown: 238.8 }
const ground = (u) => patrolRoute.getPointAt(u).multiplyScalar(10).toArray()
const street = (t) => 0.55 + (t * strideSpeed) / (patrolRoute.getLength() * 10)
const takeoff = ground(street(4.8)),
  plaza = ground(0.722),
  start = ground(0.55)
const { pavilion, tower, crown } = roofs
// Time, position, incoming velocity, optional outgoing velocity. Separate
// tangents at contacts preserve the impulse that compresses legs on touchdown.
// In the two short leaps the vertical component is ballistic (g=9.81).
const stop = [0, 0, 0]
const key = (time, p, v = stop, out = v) => ({ time, p, v, out })
function jump(t, from, to, duration) {
  const speed = from.map((v, i) => (to[i] - v) / duration)
  const launch = speed.slice(),
    land = speed.slice()
  launch[1] += 4.905 * duration
  land[1] -= 4.905 * duration
  return [key(t, from, stop, launch), key(t + duration, to, land, stop)]
}
const track = [
  key(4.8, takeoff),
  key(5.6, takeoff, stop, [-4, 11, 4]),
  key(7.9, [119, 21, 190], [-21, 2, 8]),
  key(9.55, [85, 17, 199], [-16, -6, 3]),
  key(11, pavilion, [-3, -6, 1], stop),
  ...jump(12.8, pavilion, plaza, 2.65),
  ...jump(17.65, plaza, pavilion, 2.8),
  key(21.9, pavilion, stop, [5, 12, 0]),
  key(24.4, [112, 42, 185], [19, 17, -12]),
  key(26.6, [122, 87, 153], [-14, 22, -11]),
  key(29.3, [62, 147, 155], [-17, 19, 14]),
  key(31.7, [54, 192, 177], [9, 15, -6]),
  key(34, [81, 214, 139], [4, 0, -23]),
  key(36.1, tower, [0, -6, -4], stop),
  key(38.3, tower, stop, [-4, 12, -5]),
  key(40.6, [51, 237, 73], [-21, 14, -15]),
  key(42.7, [-1, 259, 34], [-13, 0, -20]),
  key(44.1, [-7, 250, 10], [6, -10, -13]),
  key(45.5, crown, [2, -6, -2], stop),
  key(55.6, crown, stop, [4, 10, -5]),
  key(57.5, [36, 248, -11], [26, -7, 7]),
  key(59.6, [65, 204, 29], [1, -36, 19]),
  key(61.9, [48, 117, 91], [-1, -34, 29]),
  key(63.7, [67, 66, 155], [24, -23, 23]),
  key(65.5, [119, 30, 169], [25, -16, -6]),
  key(67, [146, 12, 153], [6, -8, -2]),
  key(68.3, start, [0, -5, 1], stop),
  key(period, start),
]
function sample(t) {
  if (t < 4.8) return ground(street(t))
  let i = 1
  while (track[i].time < t) i++
  const a = track[i - 1],
    b = track[i],
    dt = b.time - a.time
  const f = (t - a.time) / dt,
    w = f * f * (3 - 2 * f)
  return a.p.map((v, k) => mix(v, b.p[k], w) + dt * f * (1 - f) * ((1 - f) * a.out[k] - f * b.v[k]))
}
// Unwrapped headings keep the turn over Jubilee Park continuous past north.
// Airborne banks lean into each turn, never into the street on landing.
const bearings = [
  [0, -9],
  [4.35, -10],
  [5.8, -47],
  [8.5, -74],
  [10.7, -79],
  [11.34, -79],
  [12.9, 22],
  [15.7, 29],
  [17.64, 204],
  [20.8, 210],
  [22.7, 104],
  [24.4, 118],
  [25.8, 180],
  [27.4, 262],
  [30.4, 372],
  [32.4, 499],
  [34.4, 538],
  [36.4, 540],
  [38.5, 576],
  [41.7, 594],
  [43, 556],
  [45.4, 514],
  [46.3, 514],
  [49, 463],
  [53, 447],
  [55.6, 462],
  [57.2, 445],
  [59.7, 354],
  [61, 339],
  [62, 359],
  [64, 412],
  [65.6, 463],
  [66.7, 458],
  [68.45, 351],
  [69, 351],
]
function value(list, t, k = 1) {
  let i = 1
  while (i < list.length - 1 && list[i][0] < t) i++
  const a = list[i - 1],
    b = list[i]
  return mix(a[k], b[k], smooth(t, a[0], b[0]))
}
const lean = [
  [0, 0, 0],
  [5.6, 0, 0],
  [7.6, 14, 14],
  [9, 4, -5],
  [11, 0, 0],
  [12.8, 0, 0],
  [13.4, 5, 10],
  [14.9, 0, -13],
  [15.45, 0, 0],
  [17.65, 0, 0],
  [18.4, 0, 18],
  [19.9, 0, -8],
  [20.45, 0, 0],
  [21.9, 0, 0],
  [23, 8, 23],
  [25.7, -38, 33],
  [28, -12, 31],
  [30.9, -40, 25],
  [33, -12, 15],
  [35.2, 0, -6],
  [36.1, 0, 0],
  [38.3, 0, 0],
  [40.3, -17, 22],
  [42.8, 28, 0],
  [44.2, 13, -15],
  [45.5, 0, 0],
  [55.6, 0, 0],
  [57.4, 15, 4],
  [59.2, 29, -38],
  [61.3, 0, -51],
  [63.35, -27, -31],
  [65.2, -20, -20],
  [66.9, 17, -2],
  [68.3, 0, 0],
  [69, 0, 0],
]
// Heading held by the planted paws during a turn. Measure actual yaw
// traversed, so that steps slow as the body comes to rest. Takeoff and
// touchdown velocities are independent of this local gait.
const pivots = [
  [11.34, 12.8],
  [15.7, 17.64],
  [20.8, 21.9],
  [36.4, 38.3],
  [46.3, 49],
  [49, 53],
  [53, 55.6],
]
function pivotAt(t) {
  for (const [a, b] of pivots)
    if (t >= a && t < b) {
      const start = value(bearings, a)
      return { angle: (value(bearings, t) - start) * rad, total: (value(bearings, b) - start) * rad }
    }
  return null
}
const flights = [
  [5.6, 11, 'street', 'pavilion', 'Over the park'],
  [12.8, 15.45, 'pavilion', 'street', 'Pounce'],
  [17.65, 20.45, 'street', 'pavilion', 'Leap'],
  [21.9, 36.1, 'pavilion', 'tower', 'Tower climb'],
  [38.3, 45.5, 'tower', 'crown', 'To the summit'],
  [55.6, 68.3, 'crown', 'street', 'Power dive'],
]
export function sampleFlight(seconds) {
  const time = seconds - Math.floor(seconds / period) * period
  const [x, y, z] = sample(time)
  const pulse = (a, b, c, d) => smooth(time, a, b) * (1 - smooth(time, c, d))
  let surface = 'street',
    air = 0,
    crouch = 0,
    impact = 0,
    leg = null
  for (const [a, b, from, to, name] of flights) {
    if (time > (a + b) / 2) surface = to
    const elapsed = time - b
    crouch = Math.max(
      crouch,
      pulse(a - 0.75, a - 0.18, a - 0.18, a + 0.17) * 0.94,
      pulse(b - 0.04, b + 0.11, b + 0.11, b + 0.62),
    )
    if (elapsed >= -1e-9) impact = Math.max(impact, Math.exp(-Math.max(0, elapsed) * 6.8))
    if (time >= a && time <= b) {
      const gap = Math.max(0, y - floor[time < (a + b) / 2 ? from : to])
      air = pulse(a, a + 0.53, b - 0.51, b)
      if (time - a < 1 || b - time < 1) air = Math.min(air, 0.5 + 0.5 * smooth(gap, 2.8, 5.1))
      leg = name
    }
  }
  const weight = pulse(4.0, 4.92, 68.64, 69)
  const display = Math.max(pulse(46, 47.55, 53.4, 55.1), 0.6 * pulse(36.3, 36.9, 37.45, 38.3))
  const fire = Math.max(pulse(48, 48.52, 49.7, 50.28), pulse(50.9, 51.38, 52.8, 53.66))
  const gust = pulse(2, 2.94, 3.48, 4.46)
  const power =
    0.91 -
    0.55 * pulse(7.8, 8.6, 9.1, 10.1) -
    0.88 * pulse(56.4, 58.3, 63.3, 66.8) -
    0.49 * pulse(12, 12.8, 20.3, 21.8)
  const flap = 2 * Math.PI * ((time - 5.6) * 0.86 + 0.09 * Math.sin((time - 5.6) * 2.1))
  const label =
    leg ??
    (surface === 'crown'
      ? fire > 0.02
        ? 'Firestorm'
        : 'One Canada Square'
      : surface === 'tower'
        ? 'High perch'
        : surface === 'pavilion'
          ? 'Pavilion'
          : gust > 0.15
            ? 'Tree line'
            : time > 11 && time < 20
              ? 'On the prowl'
              : 'Patrol')
  return {
    time,
    x,
    y,
    z,
    air,
    pivot: pivotAt(time),
    surface,
    floor: floor[surface],
    weight,
    display,
    fire,
    gust,
    power,
    flap,
    crouch,
    impact,
    label,
    yaw: value(bearings, time) * rad,
    bank: value(lean, time) * rad * air,
    pitch: value(lean, time, 2) * rad * air,
  }
}
