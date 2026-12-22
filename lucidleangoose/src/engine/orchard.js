// Ana's right arm in metres, +X forward, +Y up, +Z to her right.
// Reduced arm model with fixed shoulder, elbow flexion and shoulder yaw.
// IK supplies a reflex reference only. No joint is positioned by the planner.
import { BASKET, inside, stepFruit } from './fruit-contact.js'
const { sin, cos, acos, atan2, hypot, exp, min, max } = Math
const limit = (x, lo, hi) => max(lo, min(x, hi))
const dist = (a, b) => hypot(...a.map((x, i) => x - b[i]))
export const bough = [0.855, 1.662, 0.146]
export const shoulder = [-0.021, 1.379, 0.23]
const A = 0.2785,
  B = 0.364,
  dt = 1 / 240,
  appleMass = 0.165
// Fruit on two spurs, ordered with the lowest fruit first. The high
// outsides of the tree are intentionally beyond her standing workspace.
export const crop = [
  [0.457, 1.333, 0.324],
  [0.493, 1.38, 0.127],
  [0.497, 1.493, 0.38],
  [0.463, 1.535, 0.18],
  [0.409, 1.644, 0.345],
  [0.461, 1.702, 0.217],
]
export function grasp(q) {
  const [a, b, r] = q
  const x = A * sin(a) + B * sin(a + b)
  return [
    shoulder[0] + x * cos(r) + 0.032 * sin(r),
    shoulder[1] - A * cos(a) - B * cos(a + b),
    shoulder[2] + x * sin(r) - 0.032 * cos(r),
  ]
}
function reference(p) {
  const [x, y, z] = p.map((v, i) => v - shoulder[i])
  const D = hypot(x, z)
  const h = Math.sqrt(max(0.0001, D * D - 0.032 ** 2))
  const flex = acos(limit((h * h + y * y - A * A - B * B) / (2 * A * B), -0.83, 0.998))
  return [
    limit(atan2(h, -y) - atan2(B * sin(flex), A + B * cos(flex)), -0.56, 2.86),
    flex,
    limit(atan2(z, x) + atan2(0.032, h), -0.58, 0.97),
  ]
}
const idle = [0.185, 1.005, 0.292]
export function arm(strength = 1) {
  const q = reference(idle),
    v = [0, 0, 0],
    activation = new Float64Array(6),
    tensions = new Float64Array(6)
  // Effective tendon moment arms and isometric capacities, flexor/extensor.
  const radii = [0.036, 0.031, 0.035, 0.026, 0.03, 0.03],
    capacity = [1770, 1460, 1100, 1250, 1300, 1300]
  let work = 0
  function advance(target, m) {
    const [a, b] = q,
      [u, w] = v
    // Planar double pendulum mass matrix. Lump the grasped load at the palm.
    const ma = 2.02,
      mb = 1.54,
      ca = 0.126,
      cb = 0.151
    const I = 0.018 + mb * cb * cb + m * B * B,
      H = A * (mb * cb + m * B)
    const J = 0.021 + ma * ca * ca + (mb + m) * A * A + I + 2 * H * cos(b)
    const K = I + H * cos(b)
    const yaw =
      0.043 +
      ma * (ca * sin(a)) ** 2 +
      mb * (A * sin(a) + cb * sin(a + b)) ** 2 +
      m * (A * sin(a) + B * sin(a + b)) ** 2
    const lower = 9.81 * (mb * cb + m * B) * sin(a + b)
    const gravity = [9.81 * (ma * ca + (mb + m) * A) * sin(a) + lower, lower, 0]
    const coriolis = [-H * sin(b) * w * (2 * u + w), H * sin(b) * u * u, 0]
    const goal = reference(target)
    const acceleration = q.map((angle, i) => limit(360 * (goal[i] - angle) - 32 * v[i], -65, 65))
    const demand = [
      J * acceleration[0] + K * acceleration[1],
      K * acceleration[0] + I * acceleration[1],
      yaw * acceleration[2],
    ]
    const torque = [0, 0, 0]
    for (let i = 0; i < 3; i++) {
      const want = demand[i] + gravity[i] + coriolis[i] + 0.55 * v[i]
      for (let side = 0; side < 2; side++) {
        const k = 2 * i + side,
          sign = side ? -1 : 1
        const r = radii[k] * (i === 1 ? 0.72 + 0.28 * sin(b) : 0.94 + 0.06 * cos(q[i]))
        const force = capacity[k] * strength * limit(1 - (sign * r * v[i]) / 1.15, 0.35, 1.35)
        const drive = limit(((sign * want) / r + 13) / max(1, force), 0, 1)
        activation[k] +=
          (drive - activation[k]) * (1 - exp(-dt / (drive > activation[k] ? 0.016 : 0.032)))
        tensions[k] = force * activation[k]
        torque[i] += sign * r * tensions[k]
        work += max(0, sign * r * tensions[k] * v[i]) * dt
      }
      torque[i] -= gravity[i] + coriolis[i] + 0.55 * v[i]
    }
    const det = I * J - K * K
    const dd = [
      (I * torque[0] - K * torque[1]) / det,
      (J * torque[1] - K * torque[0]) / det,
      torque[2] / yaw,
    ]
    for (let i = 0; i < 3; i++) {
      v[i] += dt * dd[i]
      const next = q[i] + dt * v[i]
      q[i] = limit(next, [-0.61, 0.01, -0.65][i], [2.92, 2.63, 1.03][i])
      if (q[i] !== next) v[i] = 0
    }
  }
  return {
    q,
    v,
    advance,
    activation,
    tensions,
    get work() {
      return work
    },
  }
}
export function harvest({ strength = 1, branches = crop, basket = BASKET, breeze = 1, observe } = {}) {
  const drive = arm(strength)
  const fruit = branches.map((p, id) => ({
    id,
    p: p.slice(),
    v: [0, 0, 0],
    state: 'tree',
    base: p.slice(),
  }))
  let grip = 0,
    phase = 'survey',
    index = -1,
    age = 0,
    t = 0,
    carry = null,
    graspError = 0
  let hold = 0,
    guide = idle.slice(),
    goal = idle.slice(),
    eye = branches[0]?.slice() ?? idle.slice(),
    hand = grasp(drive.q)
  let accumulator = 0,
    ticks = 0
  const settled = (f) => f.state === 'free' && inside(f.p, basket) && hypot(...f.v) < 0.13
  const events = [],
    skipped = new Set()
  let desiredWind = breeze
  const gust = (i, time) => breeze * (0.016 * sin(time * 1.7 + i) + 0.008 * sin(time * 2.9 - i))
  function change(name) {
    events.push({ time: t, phase: name, index, hand: hand.slice() })
    phase = name
    age = hold = 0
  }
  function choose() {
    const choices = fruit.filter(
      (f) => f.state === 'tree' && !skipped.has(f.id) && dist(grasp(reference(f.p)), f.p) < 0.013,
    )
    choices.sort((a, b) => a.p[1] - b.p[1] + 0.22 * (dist(hand, a.p) - dist(hand, b.p)))
    index = choices[0]?.id ?? -1
    change(index === -1 ? 'rest' : 'reach')
  }
  function tick() {
    breeze += (desiredWind - breeze) * (1 - exp(-dt * 3))
    age += dt
    t += dt
    for (const f of fruit)
      if (f.state === 'tree') {
        f.p = [
          f.base[0] + 0.42 * gust(f.id, t),
          f.base[1] + 0.005 * sin(t * 1.41 + f.id),
          f.base[2] + gust(f.id, t),
        ]
      }
    if (phase === 'survey' && age > 0.22) choose()
    const target = fruit[index]
    const hole = [
      basket.x + 0.061 * cos(2.4 * index),
      basket.top + 0.146,
      basket.z + 0.061 * sin(2.4 * index),
    ]
    if (phase === 'reach' || phase === 'close') goal = target.p.slice()
    else if (phase === 'pluck')
      goal = [target.base[0] - 0.108, target.base[1] + 0.023, target.base[2] + 0.015]
    else if (phase === 'lower') goal = hole
    else if (phase === 'open') goal = hole
    else if (phase === 'clear') goal = [0.225, 1.18, 0.35]
    else if (phase === 'rest') goal = idle
    // Watch the last drop settle before looking up the branch. A missed
    // or unreachable apple must not produce a successful reaction.
    const full = phase === 'rest' && fruit.length > 0 && fruit.every(settled)
    const focus = full
      ? bough
      : ['lower', 'open', 'rest', 'clear'].includes(phase)
        ? [basket.x, basket.top, basket.z]
        : goal
    for (let i = 0; i < 3; i++) eye[i] += (focus[i] - eye[i]) * (1 - exp(-dt * 7))
    const speed = phase === 'pluck' ? 0.47 : carry ? 0.92 : 1.15
    const gain = min(1 - exp(-dt * 11), (speed * dt) / max(0.001, dist(goal, guide)))
    guide = guide.map((x, i) => x + (goal[i] - x) * gain)
    drive.advance(guide, carry ? appleMass : 0)
    const last = hand
    hand = grasp(drive.q)
    const rate = dist(hand, last) / dt
    const gap = dist(hand, goal)
    grip = limit(grip + dt * (['close', 'pluck', 'lower'].includes(phase) ? 7 : -8), 0, 1)
    if (phase === 'reach') {
      if (gap < 0.021 && rate < 0.155) change('close')
      else if (age > 2.6) {
        skipped.add(index)
        change('survey')
      }
    } else if (phase === 'close') {
      if (gap > 0.028) change('reach')
      else if (grip === 1 && gap < 0.013) {
        graspError = max(graspError, gap)
        carry = target
        carry.state = 'held'
        carry.caught = t
        carry.offset = carry.p.map((x, i) => x - hand[i])
        change('pluck')
      }
    } else if (phase === 'pluck' && gap < 0.034) change('lower')
    else if (phase === 'lower') {
      hold = gap < 0.025 && rate < 0.17 ? hold + dt : 0
      if (hold > 0.045) change('open')
    } else if (phase === 'open' && grip < 0.46) {
      carry.state = 'free'
      carry = null
      change('clear')
    } else if (phase === 'clear' && age > 0.36) choose()
    if (carry) {
      // Let a newly acquired, off-centre fruit seat in the closing grip.
      // Critical decay of relative displacement starts with zero relative
      // velocity. Use this same centre for the picture, collisions and drop.
      const u = (t - carry.caught) / 0.033
      const residual = (1 + u) * exp(-u)
      const p = hand.map((x, i) => x + residual * carry.offset[i])
      carry.v = p.map((x, i) => (x - carry.p[i]) / dt)
      carry.p = p
    }
    stepFruit(fruit, dt, basket)
    // The face receives the actual reach history even when skipping to ?time=.
    if (observe && ++ticks % 4 === 0) observe(4 * dt, eye, drive, grip, phase, full)
  }
  return {
    drive,
    fruit,
    events,
    basket,
    get time() {
      return t
    },
    get hand() {
      return hand
    },
    get eye() {
      return eye
    },
    get phase() {
      return phase
    },
    get grip() {
      return grip
    },
    get target() {
      return index
    },
    get graspError() {
      return graspError
    },
    get count() {
      return fruit.filter(settled).length
    },
    wind(value) {
      desiredWind = limit(value, 0, 4)
    },
    advance(seconds) {
      accumulator += seconds
      while (accumulator + 1e-10 >= dt) {
        tick()
        accumulator -= dt
      }
    },
  }
}
