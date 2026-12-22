// A short guest appearance on an existing Thames landing. The dog, fox,
// carryable, shadow camera and river reflection all share one world time.
import { position } from '../engine/atlas/company.js'
import { pierPosts, deck } from '../engine/atlas/wharf-layout.js'
import { compileField } from '../engine/field-program.js'
import { foxPose } from './fox-pose.js'
import { makeRun } from './claudio-run.js'

const { sin, cos, atan2, PI, min, max } = Math
export const visitViews = {
  laps: [[-931.95, 6.72, 25.36], [-931.96, 4.33, 20.95], 0.36],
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
  const [a, b, c] = sim.headPoint([0, -0.057, 0.113])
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

function coat(run, channels) {
  run.body.channels(channels)
  const { s } = run
  // Bend both colours around the same centreline. Keep the root attached.
  for (let i = 0; i < 7; i++)
    for (const [end, j] of [
      ['a', i],
      ['b', i + 1],
    ]) {
      const f = j / 7
      const sway = f * (0.114 * sin(s.t * 14 - f * 1.6) + 0.034 * s.turn)
      const dip = f * (0.034 * sin(s.phase * 4 * PI - f) - 0.045)
      for (const id of ['tail', 'ventral']) {
        const p = channels[id + i + '_' + end]
        p[0] += sway
        p[1] += dip
        p[2] -= f * 0.065
      }
    }
  for (const [side, d] of [
    ['L', 1],
    ['R', -1],
  ]) {
    const bounce = sin(s.phase * 4 * PI + 0.36 * d)
    for (const id of ['ear' + side + '_b', 'fold' + side + '_c']) {
      const p = channels[id]
      p[0] += d * 0.013 * (1 + bounce)
      p[1] += 0.015 * bounce
      p[2] -= 0.018 + 0.012 * bounce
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
  const stats = {},
    channels = {}
  const dog = position(
    { name: 'Claudio', animal: 0.6, program: compileField(run.body.field), pose() {} },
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
  fox.pose = function (t) {
    const target = max(1, Math.round(t / run.dt))
    if (target < ticks) {
      run = makeRun(options)
      ticks = 0
      item = null
      attention = 0
    }
    const { s, dt } = run
    const x = this.matrix.elements[12],
      z = this.matrix.elements[14]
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
      const see = dx * sin(this.yaw) + dz * cos(this.yaw) > -0.15
      const interest = (wants ? 1 : see ? 0.53 : 0) * min(1, 2 / (dx * dx + dz * dz))
      attention += (interest - attention) * dt * (wants ? 16 : 6)
      const gaze = atan2(dx, dz) - this.yaw
      s.foxLook =
        (s.foxLook ?? 0) +
        dt * 10 * (attention * max(-1.1, min(1.1, atan2(sin(gaze), cos(gaze)))) - (s.foxLook ?? 0))
    }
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
      paws: dog.absent ? 0 : run.paws.filter((p) => p.down).length,
      loads: dog.absent ? {} : Object.fromEntries(run.paws.map((p) => [p.l.name, p.l.force[1]])),
    })
  }
  return { stats }
}
