// A short guest appearance on an existing Thames landing. The dog, fox,
// carryable, shadow camera and river reflection all share one world time.
import { followRig } from '../engine/cameras.js'
import { minJerk } from '../engine/characters/whole-body.js'
import { position } from '../engine/atlas/company.js'
import { pierPosts, deck } from '../engine/atlas/wharf-layout.js'
import { compileField } from '../engine/field-program.js'
import { foxPose } from './fox-pose.js'
import { claudioScale as scale, CLAUDIO } from './claudio-body.js'
import { makeRun } from './claudio-run.js'

const { sin, cos, atan2, PI, min, max } = Math
export const visitViews = {
  laps: [[-931.95, 6.72, 25.36], [-931.96, 4.33, 20.95], 0.36],
  gallop: [[-933.72, 4.55, 20.05], [-933.29, 4.37, 21.99], 0.44],
  delivery: [[-932.31, 5.79, 24.08], [-932.02, 4.4, 21.66], 0.375],
}

function move(actor, x, y, z, yaw) {
  actor.yaw = yaw
  actor.matrix.makeRotationY(yaw).setPosition(x, y, z)
  actor.inverse.copy(actor.matrix).invert()
}

function message() {
  const brass = [0.98, 0.48, 0.058],
    red = [0.93, 0.018, 0.007]
  const bar = (x1, x2, r, color) => ({
    type: 'taper',
    params: { start: [x1, 0, 0], end: [x2, 0, 0], r1: r, r2: r },
    material: { color, finish: 'plain' },
  })
  return compileField({
    title: 'Sealed message',
    fieldVersion: 1,
    root: {
      type: 'union',
      children: [
        bar(-0.091, 0.091, 0.022, red),
        bar(-0.104, -0.09, 0.026, brass),
        bar(0.09, 0.104, 0.026, brass),
        bar(-0.061, -0.06, 0.023, [1, 0.896, 0.54]),
        bar(0.06, 0.061, 0.023, [1, 0.896, 0.54]),
      ],
    },
  })
}

function carry({ s, sim }) {
  const [a, b, c] = sim.headPoint([0, -0.057 * scale, 0.113 * scale])
  return {
    x: s.x + a * cos(s.yaw) + c * sin(s.yaw),
    y: b,
    z: s.z - a * sin(s.yaw) + c * cos(s.yaw),
    yaw: s.yaw + s.head,
    vx: s.vx,
    vy: sim.trunk.vy - 0.38,
    vz: s.vz,
  }
}
function fall(o, dt) {
  // The capsule is horizontal. First impact dissipates most of the speed.
  if (o.rest) return
  o.vy -= 9.81 * dt
  o.y += o.vy * dt
  o.x += o.vx * dt
  o.z += o.vz * dt
  if (o.y <= 0.026) {
    o.y = 0.026
    o.vy *= -0.22
    o.vx *= 0.45
    o.vz *= 0.45
    o.rest = o.vy < 0.09
    if (o.rest) o.vx = o.vy = o.vz = 0
  }
}

export function coat(run, channels) {
  run.body.channels(channels)
  const { s } = run
  // Pelvic excursion follows the actual hip roots. Keep the lumbar bridge,
  // the cream stripe and the tail root connected during gathered flight.
  const { sim } = run
  // Flex the toes away from the metapodial. Pad normals face the deck
  // throughout stance and toes fold back as the paw leaves the ground.
  for (const p of run.paws) {
    const id = (p.l.fore ? 'hand' : 'foot') + p.l.name.slice(-1)
    channels[id + '_q'] = [p.lift / scale * (1 - p.u) * 880, 0, 0]
  }
  const translate = (id, y, z) => {
    const v = sim.trunkDir([0, scale * y, z])
    for (let j = 0; j < 3; j++) channels[id][j] += v[j]
  }
  for (const id of ['rump_c', 'flankL_c', 'flankR_c']) translate(id, 0.009 * s.tuck, s.pelvis)
  translate('loin_c', 0.035 * s.tuck - 0.007, 0.45 * s.pelvis)
  translate('belly_c', 0.021 * s.tuck, 0.14 * s.pelvis)
  // Lengthen the top line on extension. Swing the brush from the root,
  // unwinding the raised curve along the tangent rather than stretching it.
  const rate = Math.min(1, s.speed / 3.5)
  const sideAxis = sim.trunkDir([1, 0, 0]),
    a = sim.trunkDir([0, 1, 0]),
    b = sim.trunkDir([0, 0, 1])
  const shaft = channels.tail0_a.slice()
  let last = shaft,
    next = shaft.map((v, i) => v + scale * 0.009 * s.tuck * a[i] + s.pelvis * b[i])
  const yaw = 0.29 * sin(s.t * 11) + 0.12 * s.turn
  for (let j = 0; j <= 7; j++) {
    const idx = j === 7 ? '6_b' : j + '_a'
    const end = channels['tail' + idx]
    const f = j / 7
    const pitch = rate * (0.26 - 1.69 * f) + 0.22 * sin(2 * PI * s.phase - 1.4 * f)
    const bend = (delta) => {
      const y = delta.reduce((v, x, i) => v + x * a[i], 0)
      const z = delta.reduce((v, x, i) => v + x * b[i], 0)
      const x = delta.reduce((v, x, i) => v + x * sideAxis[i], 0)
      const along = z * cos(pitch) + y * sin(pitch)
      return sim.trunkDir([
        x * cos(yaw) - along * sin(yaw),
        y * cos(pitch) - z * sin(pitch),
        along * cos(yaw) + x * sin(yaw),
      ])
    }
    next = bend(end.map((v, i) => v - last[i])).map((v, i) => v + next[i])
    last = end
    const colour = bend(channels['ventral' + idx].map((v, i) => v - end[i])).map((v, i) => v + next[i])
    if (j < 7) {
      channels['tail' + j + '_a'] = next
      channels['ventral' + j + '_a'] = colour
    }
    if (j > 0) {
      channels['tail' + (j - 1) + '_b'] = next
      channels['ventral' + (j - 1) + '_b'] = colour
    }
  }
  for (const [side, d] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const bounce = sin(s.phase * 4 * PI + 0.36 * d)
    for (const id of ['ear' + side + '_b', 'fold' + side + '_c']) {
      const p = channels[id]
      p[0] += d * scale * 0.013 * (1 + bounce)
      p[1] += scale * 0.015 * bounce
      p[2] -= scale * (0.018 + 0.012 * bounce)
    }
  }
  return channels
}

export function pierVisit(actors, q) {
  const fox = actors.find((a) => a.name === 'Fox')
  move(fox, -931.94, deck, 20.63, -0.28)
  const cue = ['clue', 'distract'].includes(q.get('cue')) ? q.get('cue') : 'none'
  const direction = q.get('turn') === 'left' ? -1 : 1
  // On the near side of the fox. Scenes can instead request an angular
  // milestone in turns. There is no wall-clock trigger during a delay.
  const laps = q.get('laps') === '1' ? 1 : 2
  const at = Number(q.get('at'))
  const beat = at >= 0.15 && at <= laps ? at * 2 * PI : (direction === 1 ? 2 : 1) * PI - 0.38
  const options = { gate: -937.24, cue, laps, direction, beat }
  let run = makeRun(options),
    item = null,
    ticks = 0,
    attention = 0
  const stats = { withersM: CLAUDIO.height, massKg: CLAUDIO.mass },
    channels = {}
  const dog = position(
    { name: 'Claudio', animal: 0.6 * scale, program: compileField(run.body.field), pose() {} },
    4,
    0,
    0,
    0,
  )
  actors.push(dog)
  const tube =
    cue === 'clue'
      ? position({ name: 'Sealed message', animal: 0.12, program: message(), pose() {} }, 5, 0, 0, 0)
      : null
  if (tube) actors.push(tube)
  // Drive before the first field batch so the fox can turn on this tick.
  function advanceTo(t) {
    const target = max(1, Math.round(t / run.dt))
    if (target < ticks) {
      run = makeRun(options)
      ticks = 0
      item = null
      attention = 0
    }
    const { s, dt } = run
    const x = fox.matrix.elements[12],
      z = fox.matrix.elements[14]
    while (ticks < target && s.mode !== 'gone') {
      run.tick({ x, z }, pierPosts)
      ticks++
      if (tube) {
        if (!item || !s.event) item = carry(run)
        else {
          if (s.t === s.event.time) {
            // A sideways toss towards the fox, clear of the returning paws.
            const side = options.direction * 1.82
            item.vx += side * cos(s.yaw)
            item.vz -= side * sin(s.yaw)
            item.vy = s.vy - 0.3
          }
          fall(item, dt)
        }
      }
      const wants = s.event?.kind === 'distract' && s.t - s.event.time < 1.1
      const dx = s.x - x,
        dz = s.z - z
      const see = dx * sin(fox.yaw) + dz * cos(fox.yaw) > -0.15
      const interest = (wants ? 1 : see ? 0.53 : 0) * min(1, 2 / (dx * dx + dz * dz))
      attention += (interest - attention) * dt * (wants ? 16 : 6)
      const gaze = atan2(dx, dz) - fox.yaw
      s.foxLook =
        (s.foxLook ?? 0) +
        dt * 10 * (attention * max(-1.1, min(1.1, atan2(sin(gaze), cos(gaze)))) - (s.foxLook ?? 0))
    }
    return s
  }
  fox.pose = function (t) {
    const s = advanceTo(t)
    dog.absent = s.mode === 'gone'
    move(dog, s.x, deck, s.z, s.yaw)
    dog.program.update(coat(run, channels))
    if (tube) move(tube, item.x, deck + item.y, item.z, item.yaw)
    this.program.update(
      foxPose({
        time: t,
        look: s.foxLook + (1 - attention) * 0.21 * sin(t),
        alert: 0.35 + 0.65 * attention,
      }),
    )
    Object.assign(stats, {
      mode: s.mode,
      metresPerSecond: dog.absent ? null : s.speed,
      x: s.x,
      z: s.z,
      laps: s.arc / (2 * PI),
      event: s.event,
      attention,
      message: item && { ...item },
      stride: dog.absent ? null : s.phase % 1,
      paws: dog.absent ? 0 : run.paws.filter((p) => p.down).length,
      loads: dog.absent ? {} : Object.fromEntries(run.paws.map((p) => [p.l.name, p.l.force[1]])),
    })
  }
  return { stats, advanceTo, fox }
}

// Translate alongside the approach, rising to see across the fox and rail
// as he banks. Stop on the boards behind him so he can run out of shot.
// Both camera and field read the same tick, including after a replay.
export function gallopCamera(visit, time) {
  let wide = false
  function locate() {
    const s = visit.advanceTo(time())
    const leaving = s.mode === 'leave' || s.mode === 'gone'
    const x = leaving ? max(-934.03, s.x) : s.x
    const fox = visit.fox.matrix.elements
    const back = s.mode === 'gone' ? minJerk((time() - s.t) / 1.45) : 0
    return [x + (fox[12] - x) * back, deck + 0.285 * scale, s.z + (fox[14] - s.z) * back]
  }
  function frame() {
    const target = locate()
    const [x, y, z] = target
    const rise =
      visit.advanceTo(time()).mode === 'enter'
        ? max(minJerk((x + 934.5) / 2.42), minJerk((21.95 - z) / 1.67))
        : 1
    const distance = wide ? 1.45 : 1
    return {
      target,
      eye: [x - 0.35 * distance, y + (0.19 + 1.52 * rise) * distance, z - 2.06 * distance],
    }
  }
  const rig = followRig({
    views: { gallop: { name: 'Claudio', follows: true, frame } },
    locate,
    time,
    start: 'gallop',
    glide: 80,
  })
  return {
    rig,
    follow: rig.follow,
    get wide() {
      return wide
    },
    home() {
      wide = false
      rig.set('gallop', 'Claudio', { jump: true })
    },
    toggle() {
      wide = !wide
      rig.set('gallop', 'Claudio', { jump: true })
    },
  }
}
