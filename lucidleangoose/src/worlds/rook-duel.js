import { Vector3, MathUtils, Color } from 'three'
import { random } from '../engine/nature.js'
import { windUp, holdCharge, orbit } from './rook-charge.js'
import { towers } from './rook-towers.js'
import { squads } from './rook-flight.js'

const { min, max, sin, cos, PI, exp } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const ease = (x) => MathUtils.smoothstep(x, 0, 1)
const UP = new Vector3(0, 1, 0)
const saveKey = 'lucid-goose.rookstorm.towers.v1'

// Wind-up, interval, defences, preferred altitude, sway. The NPC advertises
// a throw with its wand and flock before committing to the line of flight.
export const rivals = [
  { name: 'Ember', cue: 1.65, pace: [5.4, 5.1], guard: 0, arc: 0.46, sway: 0.24 },
  { name: 'Amethyst', cue: 1.5, pace: [5.2, 4.55], guard: 0.51, arc: 1.45, sway: -0.42 },
  { name: 'Verdigris', cue: 1.37, pace: [4.3, 5.1, 4.5], guard: 0.68, arc: 0.54, sway: 0.81 },
  { name: 'Thorn', cue: 1.32, pace: [4.6, 3.95], guard: 0.77, arc: 0.31, sway: -0.63 },
  { name: 'Sol', cue: 1.24, pace: [4.2, 4.85, 3.8], guard: 0.9, arc: 1.64, sway: 0.14 },
  { name: 'Tempest', cue: 1.13, pace: [4, 3.5, 4.6], guard: 1.02, arc: 0.78, sway: -1.03 },
  { name: 'Eclipse', cue: 1.1, pace: [3.85, 3.5, 4.05], guard: 1.13, arc: 1.18, sway: 0.62 },
]
const fresh = () => ({
  center: new Vector3(),
  charge: 0,
  base: 0,
  input: 0,
  held: 0,
  energy: 0,
  gather: 0,
  spin: 0,
  chargePhase: 0,
  power: 0,
  travel: -1,
  light: 0,
  socket: new Vector3(),
  tint: new Color(),
  cast: 0,
  flight: 0,
  hit: 0,
  near: 0,
  pan: 0,
})
const height = (rank) => 100 + rank * 8
function load(storage) {
  try {
    const n = Number(storage?.getItem(saveKey))
    if (Number.isInteger(n) && n > 0 && n <= towers.length) return n
  } catch {}
  return 1
}
function spell(i) {
  return {
    i,
    t: 0,
    progress: 0,
    duration: 0,
    active: false,
    ward: 0,
    cool: 0,
    guardCool: 0,
    power: 0,
    thrownAt: -9,
    miss: 0,
    sway: 0,
    arc: 0,
    from: new Vector3(),
    to: new Vector3(),
    goal: new Vector3(),
    position: new Vector3(),
    aim: new Vector3(),
  }
}

// The world and the headset drive the very same simulation. It accepts
// world-space releases, never raw XR coordinates or DOM events.
export function createDuel(storage) {
  const guides = new Float32Array(2 * squads * 8),
    clouds = [0, 1].map(() => ({ ...fresh(), serial: 0 }))
  const rand = random(19387)
  const seeds = Array.from({ length: squads * 2 }, () => [
    rand() * PI * 2,
    0.48 + rand() * 0.53,
    rand(),
    rand() * 1.25 + 1,
  ])
  const axis = new Vector3(),
    right = new Vector3(),
    temp = new Vector3(),
    p = new Vector3()
  let count = load(storage)
  const game = {
    guides,
    clouds,
    roosts: [],
    time: 0,
    age: 0,
    level: 0,
    epoch: 0,
    elapsed: 0,
    phase: 'rising',
    flash: 0,
    collision: new Vector3(),
    scale: 1,
    spells: [spell(0), spell(1)],
    hp: [0, 0],
    limit: [0, 0],
    result: null,
    notice: '',
    noticeTime: 0,
    stored: true,
    aim: new Vector3(),
    anchor: new Vector3(),
    inHand: false,
    aimPoint: new Vector3(),
    aimValid: true,
    castSerial: 0,
    impactSerial: 0,
    impactSide: -1,
    get owned() {
      return towers.slice(0, count)
    },
    get count() {
      return count
    },
    get home() {
      return towers[this.level]
    },
    get next() {
      return towers[this.level + 1]
    },
    get rival() {
      return rivals[this.level]
    },
    get ended() {
      return this.phase === 'won' || this.phase === 'lost' || this.phase === 'complete'
    },
    get wake() {
      return ease(this.age / 1.72)
    },
    get wardBonus() {
      return (count - 1) * 8
    },
    get distance() {
      return this.roosts[0].distanceTo(this.roosts[1])
    },
    get ready() {
      return this.phase === 'ready' || this.phase === 'duel'
    },
    get charging() {
      return this.inHand && this.ready
    },
    get bonus() {
      return 2 * (count - 1)
    },
    get danger() {
      const npc = this.spells[1]
      return npc.active ? npc.duration - npc.t : Infinity
    },
    get power() {
      return this.clouds[0].charge
    },
    get flashText() {
      return this.noticeTime > 0 ? this.notice : ''
    },
    start,
    step,
    cast,
    hold,
    guard,
    releaseHold,
    advance,
    guide,
    resolveAim,
    pointAt,
    trace,
  }
  let nextCast = 0,
    volley = 0
  function note(text, seconds = 1.2) {
    game.notice = text
    game.noticeTime = seconds
  }
  function start(level) {
    if (!Number.isInteger(level) || level < 0 || level >= rivals.length || level >= count) return false
    game.level = level
    game.roosts = [game.home.position, game.next.position]
    game.scale = clamp(Math.sqrt(game.distance / 5.06), 1, 2.05)
    game.epoch++
    game.elapsed = game.age = game.flash = game.noticeTime = 0
    guides.fill(0)
    game.phase = 'rising'
    game.result = null
    nextCast = 2.75 + game.rival.cue
    volley = 0
    game.limit = [height(count - 1), 78 + 12 * level]
    game.inHand = false
    for (const i of [0, 1]) {
      game.spells[i] = spell(i)
      game.hp[i] = game.limit[i]
      Object.assign(clouds[i], fresh())
    }
    axis.subVectors(game.roosts[1], game.roosts[0]).setY(0).normalize()
    right.crossVectors(axis, UP)
    const a = pointAt(0),
      b = pointAt(1)
    game.aim.subVectors(b, a).normalize()
    game.aimPoint.copy(b)
    game.anchor.copy(a)
    game.aimValid = true
    updatePositions(0)
    return true
  }
  function pointAt(i, out = new Vector3()) {
    out.copy(game.roosts[i])
    out.y += game.scale * 0.72
    return out
  }
  function advance() {
    if (!game.ended) return false
    if (game.phase === 'lost') return start(game.level)
    if (game.level === rivals.length - 1) return start(0)
    return start(game.level + 1)
  }
  // Aim at the opponent's plane. The cone is a soft magnetic catch close
  // to the target. Sideways and backwards throws can miss completely.
  function resolveAim(origin, dir, out) {
    const centre = pointAt(1, temp)
    const range = centre.distanceTo(origin)
    const d = dir.dot(axis)
    const far = d > 0.05 ? ((centre.x - origin.x) * axis.x + (centre.z - origin.z) * axis.z) / d : range
    out.copy(origin).addScaledVector(dir, clamp(far, 0.01, range * 2.5))
    out.sub(centre)
    const miss = out.length()
    const lock = game.scale * 0.51 + range * 0.155
    if (d < 0.1) out.copy(dir).multiplyScalar(0.7 * range)
    else if (miss < lock) out.multiplyScalar(0.12 + (0.29 * miss) / lock)
    else out.multiplyScalar(1 - (0.59 * lock) / max(0.01, miss))
    out.clampLength(0, max(2, range * 0.7))
    const hit = d > 0.1 && out.length() < game.scale * 0.92
    out.add(centre)
    // Keep the intended point for miss scoring. Only the rendered birds avoid the roof.
    return hit
  }
  function hold(power, origin, direction) {
    const s = game.spells[0]
    if (
      !game.ready ||
      s.active ||
      s.cool > 0 ||
      !Number.isFinite(power) ||
      (origin && !Number.isFinite(origin.lengthSq())) ||
      (direction && (!Number.isFinite(direction.lengthSq()) || direction.lengthSq() < 1e-8))
    )
      return false
    if (!game.inHand) {
      clouds[0].base = clamp(power)
      clouds[0].held = 0
    }
    game.inHand = true
    game.anchor.copy(origin ?? pointAt(0))
    if (direction) game.aim.copy(direction).normalize()
    else game.aim.subVectors(pointAt(1), game.anchor).normalize()
    game.aimValid = resolveAim(game.anchor, game.aim, game.aimPoint)
    holdCharge(clouds[0], clamp(power))
    return true
  }
  function releaseHold() {
    game.inHand = false
    clouds[0].charge = clouds[0].held = clouds[0].energy = 0
  }
  function cast(power = 0.44, origin, direction) {
    if (!Number.isFinite(power) || !hold(power, origin, direction)) return false
    game.phase = 'duel'
    launch(0, clamp(game.power, 0.24, 1), game.anchor, game.aimPoint)
    game.castSerial++
    releaseHold()
    return true
  }
  function guide(dir, dt) {
    const s = game.spells[0]
    if (
      !(dt > 0) ||
      !Number.isFinite(dt) ||
      !Number.isFinite(dir.lengthSq()) ||
      !s.active ||
      s.progress > 0.72 ||
      dir.dot(axis) < 0.25
    )
      return
    // A small follow-through can bend a throw. It cannot reverse or
    // replace the release trajectory.
    resolveAim(s.from, dir, game.aimPoint)
    game.aimPoint
      .sub(s.aim)
      .clampLength(0, game.scale * 0.6)
      .add(s.aim)
    s.to.lerp(game.aimPoint, 1 - exp(-dt * 5))
  }
  function guard() {
    const s = game.spells[0]
    if (!game.ready || s.guardCool > 0) return false
    s.ward = 1.38
    s.guardCool = 2.65
    return true
  }
  function launch(i, power, from, to) {
    const s = game.spells[i]
    s.active = true
    s.t = 0
    s.progress = 0
    s.power = power
    s.duration =
      (i ? 1.95 - 0.055 * game.level : 1.82 - 0.65 * power) + min(0.58, (game.distance - 5) * 0.03)
    s.thrownAt = game.time
    s.from.copy(from)
    s.position.copy(from)
    s.to.copy(to)
    s.aim.copy(to)
    s.arc = (i ? game.rival.arc : 0.49 + 0.35 * power) * game.scale
    s.sway = i ? game.rival.sway : 0.06
    s.cool = s.duration + (i ? 0.25 : 0.42)
    const c = clouds[i]
    c.power = power
    c.travel = 0
    c.serial++
    c.cast = 1
  }
  function impact(s) {
    const i = s.i,
      other = 1 - i
    s.active = false
    clouds[i].gather = 0
    s.miss = s.to.distanceTo(pointAt(other, temp))
    const caught = s.miss <= 0.92 * game.scale
    const blocked = game.spells[other].ward > 0
    const damage =
      caught && !blocked
        ? Math.round(i ? 15 + game.level * 1.65 + 5 * s.power : 12 + 22 * s.power + game.bonus)
        : 0
    game.hp[other] = max(0, game.hp[other] - damage)
    game.collision.copy(s.to)
    game.flash = caught ? 1 : 0.28
    clouds[i].hit = caught ? 1 : 0
    game.impactSide = other
    game.impactSerial++
    note(
      !caught
        ? 'Missed'
        : blocked
          ? i
            ? 'Deflected!'
            : 'Shielded'
          : i
            ? '−' + damage + ' health'
            : damage + ' damage',
    )
    if (game.hp[other] === 0) {
      game.phase = i ? 'lost' : game.level === rivals.length - 1 ? 'complete' : 'won'
      game.result = game.time
      game.inHand = false
      for (const q of game.spells) q.active = false
      for (const c of clouds) {
        c.energy = c.held = c.gather = 0
        c.travel = -1
      }
      clouds[0].charge = clouds[1].charge = 0
      if (!i) {
        count = max(count, load(storage), game.level + 2)
        try {
          if (!storage) throw Error()
          storage.setItem(saveKey, String(count))
        } catch {
          game.stored = false
        }
      }
    }
  }
  function tick(dt) {
    game.age += dt
    game.time += dt
    game.flash *= exp(-dt * 4)
    game.noticeTime -= dt
    if (game.phase === 'rising' && game.age >= 1.72) game.phase = 'ready'
    for (const s of game.spells) {
      const c = clouds[s.i]
      s.cool = max(0, s.cool - dt)
      s.ward = max(0, s.ward - dt)
      s.guardCool = max(0, s.guardCool - dt)
      c.cast *= exp(-dt * 4.8)
      c.hit *= exp(-dt * 3.75)
      windUp(c, dt, !s.i && game.inHand, s.i === 1, s.active)
    }
    if (game.phase !== 'duel') return
    game.elapsed += dt
    const { rival, spells } = game
    const before = nextCast - game.elapsed
    clouds[1].charge = clamp(1 - before / rival.cue)
    const foe = spells[1]
    if (before <= 0 && !foe.active) {
      launch(1, 0.55 + 0.4 * Math.sin(volley * 1.39 + game.level) ** 2, pointAt(1), pointAt(0))
      nextCast += rival.pace[volley % rival.pace.length]
      volley++
      clouds[1].energy = clouds[1].charge = 0
    }
    // The rival braces after selected volleys, giving repeatable windows.
    const age = game.time - foe.thrownAt
    if (rival.guard && volley % 3 !== 0 && age > 0.64 && age < 0.64 + rival.guard)
      foe.ward = 0.64 + rival.guard - age
    for (const s of spells) {
      if (!s.active) continue
      s.t += dt
      const u = (s.progress = clamp(s.t / s.duration))
      s.position.lerpVectors(s.from, s.to, u)
      s.position.y += s.arc * 4 * u * (1 - u)
      s.position.addScaledVector(right, s.sway * sin(PI * u))
      if (u >= 1) impact(s)
    }
  }
  function step(time, dt) {
    if (!Number.isFinite(dt) || dt < 0) return
    let left = min(dt, 0.5)
    while (left > 0) {
      const h = min(1 / 60, left)
      tick(h)
      left -= h
    }
    updatePositions(min(dt, 0.5))
  }
  // The head of a wisp samples the actual flock guide. Reconstruct its
  // recent curve at the current angular speed, even on low refresh displays.
  function trace(k, ago, p) {
    const i = Math.floor(k / squads),
      c = clouds[i],
      s = game.spells[i]
    const scale = game.scale,
      time = game.time - ago
    const drive = s.active ? c.power : c.energy
    const spin = c.spin - 2 * PI * (0.29 + 0.96 * drive) * ago
    const phase = c.chargePhase - 2 * PI * (1.8 + 2.7 * drive) * ago
    const gather = ease(c.gather)
    const back = time - s.thrownAt - s.duration
    const returning = !s.active && back >= 0 && back < 1.7
    const progress = s.active ? max(0, s.progress - ago / s.duration) : 0
    const [a, b, r, v] = seeds[k]
    const angle = time * v * (i ? 1 : -1) + a
    const wind = sin(time * 0.97 + a * 1.2)
    p.copy(game.roosts[i])
    p.y += scale * (1.62 + 0.45 * sin(angle) + 0.24 * wind)
    p.addScaledVector(axis, scale * 1.02 * (b * cos(angle) * 1.42 + (i ? 0.26 : -0.26)))
    p.addScaledVector(right, scale * 1.02 * (sin(angle) * b * 0.93))
    if (returning) {
      temp.copy(s.to)
      temp.y += scale * 1.8 * sin((PI * back) / 1.7)
      p.lerp(temp, 1 - ease(back / 1.7))
    }
    const scatter = scale * (0.52 + 0.54 * c.hit)
    p.addScaledVector(right, scatter * b * cos(2.75 * angle))
    p.y += scatter * 0.68 * sin(a * 1.3 + time * 3) + 0.19 * scale
    p.addScaledVector(axis, scatter * 0.57 * wind)
    if (gather > 0.00001) {
      orbit(temp, game.roosts[i], axis, right, scale, k, a, wind, spin, phase)
      p.lerp(temp, gather)
    }
    if (s.active) {
      // Each wave peels away in turn. It keeps turning around the travel
      // axis until the last few metres, instead of switching to a ball.
      const lag = 0.23 * r * r
      const u = clamp((progress - lag) / (1 - lag))
      temp.lerpVectors(s.from, s.to, u)
      temp.y += s.arc * 4 * u * (1 - u)
      temp.addScaledVector(right, s.sway * sin(PI * u))
      const turn = angle + spin * (k % 2 ? 1 : -1) + u * 5
      const radius = scale * (0.16 + 0.3 * b) * (0.62 + 0.38 * sin(PI * u))
      temp.addScaledVector(right, radius * cos(turn))
      temp.y += radius * sin(turn)
      temp.addScaledVector(axis, scale * 0.15 * wind)
      p.lerp(temp, ease(progress / (0.18 + 0.54 * lag)))
    }
    if (i && game.phase === 'rising') p.y -= scale * 1.5 * (1 - game.wake)

    return p
  }
  // Send a compact guide per neighbourhood. Aggregate steering lives here,
  // local collisions, alignment, culling and wing animation live on the GPU.
  function updatePositions(dt) {
    for (let i = 0; i < 2; i++) {
      const s = game.spells[i],
        c = clouds[i],
        scale = game.scale
      const sinceHit = game.time - s.thrownAt - s.duration
      const returning = !s.active && sinceHit >= 0 && sinceHit < 1.7
      c.travel = s.active ? s.progress : -1
      c.flight = s.active ? 0.98 : returning ? 0.55 : 0.12 + 0.47 * c.energy
      const gather = ease(c.gather)
      // Brightest at the instant of release. The charge trails off through
      // the flight so the birds are silhouettes again on the return path.
      const trail = s.active ? (0.41 + 0.46 * c.power) * (1 - 0.64 * s.progress) : 0
      c.light = min(
        1.38,
        0.14 * gather + 0.86 * c.energy + trail + c.cast * (0.27 + 0.22 * c.power) + 0.46 * c.hit,
      )
      c.center.setScalar(0)
      for (let k = i * squads; k < (i + 1) * squads; k++) {
        const j = 8 * k
        trace(k, 0, p)
        c.center.add(p)
        if (dt > 0)
          temp
            .fromArray(guides, j)
            .sub(p)
            .multiplyScalar(-1 / dt)
            .clampLength(0, max(16 * scale, game.distance * 1.75 + 3))
            .toArray(guides, j + 4)
        p.toArray(guides, j)
        guides[j + 3] =
          scale * (0.69 + 0.5 * c.hit - 0.42 * gather * (s.active ? 1 - ease(s.progress / 0.55) : 1))
        guides[j + 7] = 0.34 * c.cast + 0.96 * c.hit + 0.32 * c.energy
      }
      c.center.multiplyScalar(1 / squads)
    }
  }
  start(count === towers.length ? rivals.length - 1 : count - 1)
  return game
}
