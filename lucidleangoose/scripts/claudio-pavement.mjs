// Claudio's pavement decisions in isolation. Distances in metres.
// From lucidleangoose: node scripts/claudio-pavement.mjs
// London data © OpenStreetMap contributors. See public/london/credits.txt.
import assert from 'node:assert/strict'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { readFileSync } from 'node:fs'
import { foxRun } from '../src/worlds/wharf-life.js'
import { moglobStatics } from '../src/worlds/moglob-contact.js'
import { lookout } from '../src/worlds/claudio.js'

const map = JSON.parse(readFileSync('public/london/map.json'))
const ground = stepSurface()
const scene = wharfDetail(map, false, null, ground)
const field = moglobStatics({
  londonMap: { data: map, context: JSON.parse(readFileSync('public/london/context.json')) },
  scene,
  scale: 1,
})
// South to north on the park side of road 1287. The footway is 4 m shorter at each end.
const [x, z, X, Z] = map.roads[1287][1].map((v) => v / 10)
const len = Math.hypot(X - x, Z - z),
  u = (X - x) / len,
  v = (Z - z) / len
const lane = -4.3,
  start = 5.3,
  end = 38.3
const xy = (s, d = lane) => [x + u * s - v * d, z + v * s + u * d]
const local = (a, b) => [(a - x) * u + (b - z) * v, -(a - x) * v + (b - z) * u]
// Swept footprint clearance in advance. Stop short of both road junctions.
for (let i = 0; i <= 344; i++) {
  const s = start - 0.7 + 0.1 * i
  for (const d of [lane - 0.32, lane, lane + 0.32]) assert.ok(ground.heightAt(...xy(s, d)) >= 4.09)
  assert.equal(field.depth(...xy(s), 0.4), 0)
}
const hz = 60,
  dt = 1 / hz
const fox = foxRun(true),
  track = []
for (let i = 0; i <= hz * 100; i++) {
  track.push(local(fox.position.x, fox.position.z))
  fox.step(dt, null)
}
const trees = field.list
  .filter((t) => t.kind === 'trunk')
  .map((t) => local(t.x, t.z))
  .filter(([s, d]) => s > start && s < end && Math.abs(d - lane) < 5)
// Keep a symbolic memory of each nearby subject only after 0.2 s of attention.
// Coarse wall/trunk test only. The eye is represented in the ground plane.
function clear(s, a, b) {
  const n = Math.ceil(Math.hypot(a - s, b - lane) / 0.15)
  for (let i = 1; i < n - 4; i++)
    if (field.depth(...xy(s + ((a - s) * i) / n, lane + ((b - lane) * i) / n), 0.04) > 0) return false
  return true
}
const top = 3.8,
  accel = 2.5,
  brake = 3.5,
  period = 6,
  poll = period / hz
const driveway = { at: 31, halfWidth: 0.95, space: 1.25 }
// lean/Pavement.lean checks this bound on the discrete straight-line proxy.
// Repeat the extremal case here so changing the model cannot silently void it.
const stopBudget = 2.42
assert.deepEqual([hz, period, top * 120, (brake * 120) / hz], [60, 6, 456, 7])
let brakingSpeed = top,
  travelAfterSample = poll * top
for (let i = 0; i < 66; i++) {
  brakingSpeed = Math.max(0, brakingSpeed - brake * dt)
  travelAfterSample += brakingSpeed * dt
}
assert.equal(brakingSpeed, 0)
assert.ok(Math.abs(travelAfterSample - 2.41125) < 1e-9 && travelAfterSample <= stopBudget)

// Between ticks the two boxes translate linearly. Enlarge the obstacle by
// the dog's half extents and measure a segment against the resulting box.
// A distance minimum occurs at an endpoint, at a corner projected onto
// the segment, or where the segment intersects the closed box.
function sweptGap([x0, z0], [x1, z1], w, h) {
  const dx = x1 - x0,
    dz = z1 - z0
  let enter = 0,
    exit = 1
  for (const [p, d, r] of [
    [x0, dx, w],
    [z0, dz, h],
  ]) {
    if (d === 0) {
      if (Math.abs(p) > r) {
        enter = 2
        break
      }
    } else {
      const a = (-r - p) / d,
        b = (r - p) / d
      enter = Math.max(enter, Math.min(a, b))
      exit = Math.min(exit, Math.max(a, b))
    }
  }
  if (enter <= exit) return 0
  const point = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, Math.abs(z) - h))
  let best = Math.min(point(x0, z0), point(x1, z1))
  const length2 = dx * dx + dz * dz
  if (!length2) return best
  for (const x of [-w, w])
    for (const z of [-h, h]) {
      const t = ((x - x0) * dx + (z - z0) * dz) / length2
      if (t > 0 && t < 1) best = Math.min(best, Math.hypot(x0 + t * dx - x, z0 + t * dz - z))
    }
  return best
}
assert.equal(sweptGap([-3, 0], [3, 0], 1, 1), 0)
assert.equal(sweptGap([-3, 2], [3, 2], 1, 1), 1)
assert.equal(sweptGap([2, 2], [2, 2], 1, 1), Math.SQRT2)
assert.ok(Math.abs(sweptGap([1, 2], [2, 1], 1, 1) - Math.SQRT1_2) < 1e-12)

// Use a separate, reproducible set of phases + speeds for stress tests.
let seed = 20261223
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
function trial(i, policy, blindUntil = 0, stress = false) {
  let s = start,
    speed = 0,
    block = false,
    seen = null,
    held = 0,
    waiting = 0
  const gaze = lookout(),
    memory = [],
    closest = { fox: Infinity, person: Infinity, car: Infinity }
  const shift = stress ? Math.floor(2400 * random()) : (i * 89) % 2400
  // A crossing pedestrian and a car traversing the pavement as if at a driveway.
  // Synthetic trajectories. A surprise trial reveals the car only at the kerb.
  const walkTime = 3.8 + (stress ? random() * 5.76 : ((i * 13) % 32) * 0.18)
  const carTime = 6.9 + (stress ? random() * 6.4 : ((i * 19) % 32) * 0.2)
  const walkSpeed = stress ? 1 + random() : 1.45,
    carSpeed = stress ? 2 + 4 * random() : 4
  if (stress) blindUntil = 5 + random() * 8
  const at = (k) => {
    const [a, b] = track[shift + k],
      t = k * dt
    return [
      ['fox', a, b, 0.35, 0.35, 1],
      ['person', 19, lane + (t - walkTime) * walkSpeed, 0.32, 0.32, 1],
      ['car', driveway.at, lane + carSpeed * (t - carTime), driveway.halfWidth, 2.2, driveway.space],
    ]
  }
  // The independent scorer sees all motions. The controller below sees only
  // the observations available at each poll.
  const before = new Map(),
    previous = new Map(),
    minimumAt = {}
  function score(agents, k) {
    for (const [id, a, b, w, h] of agents) {
      const here = [a - s, b - lane]
      const gap = sweptGap(previous.get(id) ?? here, here, w + 0.7, h + 0.25)
      previous.set(id, here)
      if (gap < closest[id]) {
        closest[id] = gap
        minimumAt[id] = { tick: k, s, speed, block, a, b }
      }
    }
  }
  for (let k = 0; k < 45 * hz; k++) {
    const agents = at(k)
    score(agents, k)
    if (k % period === 0) {
      // At 10 Hz, use only current positions and observed velocities. Yield
      // before a conflict. Keep a margin for reaction, rounding and turning.
      const blind = k * dt < blindUntil
      block =
        policy === 'guard' &&
        blind &&
        driveway.at - s <= 0.7 + driveway.halfWidth + driveway.space + stopBudget
      for (const [id, a, b, w, h, space] of agents) {
        if (k && !blind && id === 'car' && !before.has(id) && policy === 'guard') block = true
        if (blind && id === 'car' && b < lane - 2.7) {
          before.delete(id)
          continue
        }
        const [a0, b0] = before.get(id) ?? [a, b]
        const vs = (a - a0) / poll,
          vd = (b - b0) / poll
        before.set(id, [a, b])
        // For an observed transverse crossing, test whether the other
        // actor can reach the lane before our trailing edge clears it.
        // Time under a speed cap, conservatively including acceleration.
        if (policy === 'guard' && Math.abs(vs) < 0.05 && Math.abs(vd) > 0) {
          const radius = 0.7 + w + space
          const timeToClear = (a - s + radius) / top + (top - speed) ** 2 / (2 * accel * top) + poll
          const side = (b - lane) * Math.sign(vd)
          if (
            a - s > 0 &&
            side <= h + 0.25 + space + 0.4 &&
            side + timeToClear * Math.abs(vd) >= -h - 0.25 - space - 0.4 &&
            a - s <= radius + stopBudget
          )
            block = true
        }
        for (let n = 0; n <= 20; n++) {
          const t = n * 0.1,
            f = a + vs * t - s
          const r = Math.min(t, (top - speed) / accel)
          const travel = (speed + 0.5 * accel * r) * r + top * (t - r)
          const danger =
            policy !== 'brake'
              ? f > 0 && Math.abs(f - travel) < 0.7 + w + space + 0.4
              : f > -0.3 && f < 0.7 + w + space + 0.6 + speed * (0.18 + speed / (2 * brake))
          if (Math.abs(b + vd * t - lane) < h + 0.25 + space + 0.4 && danger) {
            block = true
            break
          }
        }
      }
      const samples = [track[shift + k], ...trees]
        .map(([a, b], j) => ({
          id: j ? 'tree-' + j : 'fox',
          point: [b - lane, j ? 0.4 : -0.23, a - s],
          salience: j ? 0.9 : 2.4,
        }))
        .filter(
          (p) =>
            !memory.some((m) => m.id === p.id) &&
            p.point[2] > 0 &&
            p.point[2] < 6 &&
            clear(s, p.point[2] + s, p.point[0] + lane),
        )
      const { id, yaw, pitch } = gaze(poll, samples)
      held = id === seen ? held + poll : 0
      seen = id
      if (id && held >= 0.2) {
        const target = samples.find((p) => p.id === id).point
        const pair = (a, b) => xy(a, b).map((q) => +q.toFixed(2))
        memory.push({
          id,
          second: +(k * dt).toFixed(2),
          at: pair(s, lane),
          subject: pair(s + target[2], lane + target[0]),
          yaw,
          pitch,
        })
      }
    }
    const target = block && policy !== 'go' ? 0 : Math.min(top, Math.sqrt(2 * 3 * (end - s)))
    if (block && policy !== 'go') waiting += dt
    speed += Math.max(-brake * dt, Math.min(accel * dt, target - speed))
    s += dt * speed
    if (s >= end - 0.015) {
      score(at(k + 1), k + 1)
      return {
        seconds: +((k + 1) * dt).toFixed(2),
        waiting: +waiting.toFixed(2),
        closest,
        memory,
        minimumAt,
      }
    }
  }
  return { seconds: null, waiting, closest, memory, minimumAt }
}

for (const [name, policy, blindUntil] of [
  ['continue', 'go', 0],
  ['yield', 'brake', 0],
  ['predict', 'predict', 0],
  ['late', 'predict', Infinity],
  ['clear', 'guard', 0],
  ['blind', 'guard', Infinity],
  ['clears', 'guard', 10],
  ['stress', 'guard', 0],
]) {
  const stress = name === 'stress'
  const trials = Array.from({ length: stress ? 256 : 32 }, (_, i) =>
    trial(i, policy, blindUntil, stress),
  )
  const count = (f) => trials.filter(f).length
  const minGaps = Object.fromEntries(
    ['fox', 'person', 'car'].map((id) => [
      id,
      +Math.min(...trials.map((t) => t.closest[id])).toFixed(3),
    ]),
  )
  const hit = count((t) => Object.values(t.closest).includes(0))
  const unsafe = (t) => t.closest.fox < 1 || t.closest.person < 1 || t.closest.car < 1.25
  const failures = trials.flatMap((t, i) => (unsafe(t) ? [i] : []))
  if (policy === 'guard' && !stress) {
    assert.equal(failures.length, 0)
    assert.equal(
      count((t) => !!t.seconds),
      name === 'blind' ? 0 : trials.length,
    )
  }
  console.log({
    name,
    runs: trials.length,
    finished: count((t) => !!t.seconds),
    overlaps: hit,
    minGaps,
    unsafe: failures.length,
    sawFox: count((t) => t.memory.some((m) => m.id === 'fox')),
    longest: Math.max(...trials.map((t) => t.seconds)) || null,
  })
  if (name === 'clears') {
    assert.ok(trials.some((t) => t.memory.some((m) => m.id === 'fox')))
    console.log('First memory', trials[0].memory[0])
  }
  if (stress)
    for (const i of failures) {
      const { closest, minimumAt } = trials[i]
      const id = Object.keys(closest).sort((a, b) => closest[a] - closest[b])[0]
      console.log('Clearance failure (zero based)', i, id, closest[id], minimumAt[id])
    }
}
