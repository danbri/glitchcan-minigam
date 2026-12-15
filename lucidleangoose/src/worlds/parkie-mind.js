// What a Parkie unit does (docs/parkie-20261215.md): a cranky civic robot on
// duty at a rank or a dock. Pure (no three.js): positions in the world's local
// metres (x east, z south), yaw from +Z towards +X. Each frame the world gives it
// what it can see; it returns where it is, the inputs of parkiePose
// (parkie-pose.js), a stop point for traffic while it blocks, and a line for the
// speech bubble (shown only when someone taps it).
// Actions: patrol (limp along its beat), idle (look about, rest on the strut,
// check a slot, tap the paddle on its foot: never the same one twice running),
// waveIn (beckon an arriving car into its slot), block (paddle out flat, the car
// stops), flicker then whack (its lamp fails; it stops and hits its own side
// until the lamp steadies), startle (someone comes near: a jolt, then it turns
// and grumbles at them), steer (an agent's short command; steer_character).
// Temper: 'cranky' (the default, above) or 'deranged' (the same unit on Earth -1,
// docs/multiverse-20261215.md): contrary orders (it refuses the cabs that arrive,
// beckons people instead of startling, flips between "in" and "stop" at a passing
// cab and holds traffic while it does), glitches (its heading snaps in right angles,
// its gaze jumps, its lamp stutters) and walks its beat backwards.

const { sin, cos, atan2, hypot, min, max, abs, PI } = Math
const clamp = (u, a = 0, b = 1) => max(a, min(b, u))
const wrap = (a) => atan2(sin(a), cos(a))

/** A small seeded random (mulberry32). */
export function seeded(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Lines for the bubble, by action (short, no names). */
export const LINES = Object.freeze({
  patrol: ['Forty years on this kerb.', 'Clank. Clank. Squeak.', 'Nobody oils me.'],
  idle: ['Pay at the machine. I AM the machine.', 'Rank closes when I say.', 'Who parked that?'],
  waveIn: ['In. In. IN.', 'Slot three. THREE.', 'Closer to the kerb!'],
  block: ['Wait.', 'Rank is full. Go round.', 'Not past me, you don\'t.'],
  whack: ['My lamp is fine. It is FINE.', 'Stupid. Lamp.', 'Hold still, lamp.'],
  startle: ['Mind the paddle!', 'Personal space. Two metres.', 'No loitering.'],
  queue: ['Queue on the left.', 'One at a time.', 'Doors open when I say.'],
})

/** Lines of a deranged unit (Earth -1): orders that cancel themselves, east and west mixed up. */
export const DERANGED_LINES = Object.freeze({
  patrol: ['Walking forwards. Walking forwards.', 'This kerb is the other kerb.', 'Squeak. Clank. Squeak.'],
  idle: ['Pay at the machine. The machine is me.', 'Rank closes when it opens.', 'Who parked me?'],
  refuse: ['Rank closed. Rank open. Closed.', 'No cabs here. Go round. Come back.', 'Out of my rank. Into it.'],
  beckon: ['Closer. Closer. Too close.', 'You. Stand on the road.', 'Queue on the right. The other right.'],
  flipflop: ['In! Stop! In!', 'Go. Wait. Go.', 'Slot nine. There is no slot nine.'],
  glitch: ['East is west. West is east.', 'Lamp lamp lamp lamp.', 'Re-boot. Re-boot.'],
  whack: ['Hold still, lamp. Hold still, me.', 'The lamp is fine. I am the lamp.'],
  grumble: ['Grr. Rrg.', 'Nobody oils me. Everybody oils me.'],
})

/** Walking speed (m/s) and the limp: slower while the caster takes the weight. */
export const WALK = 0.42

/**
 * home: { x, z, yaw } where it stands on duty (yaw: the way it faces, towards the road).
 * beat: [[x, z], [x, z]] the ends of its patrol (on the pavement).
 * seed: the unit's own randomness; job: 'rank' or 'queue' (which lines it says).
 */
export function createParkieMind({ home, beat = null, seed = 1, job = 'rank', temper = 'cranky' } = {}) {
  const rnd = seeded(seed)
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const span = (a, b) => a + (b - a) * rnd()
  const ends = beat ?? [
    [home.x, home.z],
    [home.x, home.z],
  ]
  const self = {
    x: home.x,
    z: home.z,
    yaw: home.yaw,
    distance: 0,
    speed: 0,
    action: 'idle',
    idle: 'look',
    timer: span(2, 5),
    line: null,
    hold: null,
    // pose weights, eased (no pops)
    w: { wave: 0, block: 0, grumble: 0, startle: 0, scowl: 0.5, strike: 0, look: 0 },
    whack: 0,
    flicker: 1,
    steer: null,
    history: [],
    temper,
    // walking with its back to where it goes (deranged)
    back: false,
  }
  let target = null,
    face = null,
    blockCool = span(15, 30),
    flickerIn = span(14, 30),
    startleCool = 0,
    lastIdle = 'look',
    hits = 0,
    t = 0,
    watching = null,
    glitchIn = span(6, 14),
    snap = 0
  function start(action, timer, extra = {}) {
    self.action = action
    self.timer = timer
    self.history.push(action === 'idle' ? 'idle:' + extra.idle : action)
    if (self.history.length > 24) self.history.shift()
    Object.assign(self, extra)
  }
  function nextIdle() {
    const kinds = ['look', 'rest', 'check', 'tap'].filter((k) => k !== lastIdle)
    lastIdle = pick(kinds)
    return lastIdle
  }
  function chooseNext() {
    // after any action: walk the beat half the time, else an idle (never the same idle twice running)
    if (rnd() < 0.5 && hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]) > 1) {
      const far = hypot(self.x - ends[0][0], self.z - ends[0][1]) > hypot(self.x - ends[1][0], self.z - ends[1][1]) ? ends[0] : ends[1]
      const u = span(0.6, 1)
      target = [self.x + (far[0] - self.x) * u, self.z + (far[1] - self.z) * u]
      start('patrol', 30)
      self.back = self.temper === 'deranged' && rnd() < 0.7
    } else start('idle', span(2.5, 7), { idle: nextIdle() })
  }
  /** Ease a weight towards a goal at `rate` per second. */
  const ease = (k, goal, rate, dt) => (self.w[k] += (goal - self.w[k]) * min(1, rate * dt))

  /**
   * One step. senses: { arrivals: [{ x, z, id }] (cars coming into a slot), passing: [{ x, z, id, lane: [x, z] }]
   * (cars on the road that it could stop: lane is the lane point level with the bot), people: [{ x, z }] }.
   */
  function step(dt, senses = {}) {
    if (!(dt > 0)) return self
    dt = min(dt, 0.1)
    t += dt
    self.timer -= dt
    blockCool -= dt
    flickerIn -= dt
    startleCool -= dt
    const goal = { wave: 0, block: 0, grumble: 0, startle: 0, scowl: 0.5, strike: 0 }
    let look = 0
    let walk = false
    const st = self.steer
    if (st && (st.until -= dt) <= 0) self.steer = null
    // reactions that interrupt: someone close, a car arriving, a car to stop, the lamp failing
    const near = (senses.people ?? []).find((p) => hypot(p.x - self.x, p.z - self.z) < 3)
    const deranged = self.temper === 'deranged'
    if (deranged) glitchIn -= dt
    if (!self.steer && deranged) {
      // contrary orders: the opposite reaction to each thing it sees
      if (near && startleCool <= 0 && self.action !== 'beckon') {
        watching = near
        startleCool = 12
        start('beckon', 3, { line: pick(DERANGED_LINES.beckon) })
      } else if (['idle', 'patrol'].includes(self.action)) {
        const arriving = (senses.arrivals ?? []).find((c) => hypot(c.x - self.x, c.z - self.z) < 45)
        const passing = (senses.passing ?? []).find((c) => {
          const d = hypot(c.x - self.x, c.z - self.z)
          return d > 10 && d < 40
        })
        if (arriving) {
          watching = arriving
          start('refuse', 7, { line: pick(DERANGED_LINES.refuse), waving: arriving.id })
        } else if (passing && blockCool <= 0) {
          watching = passing
          blockCool = span(15, 35)
          start('flipflop', span(4, 7), { line: pick(DERANGED_LINES.flipflop), lane: passing.lane, waving: passing.id })
        } else if (glitchIn <= 0) {
          glitchIn = span(8, 20)
          start('glitch', span(1.5, 3), { line: pick(DERANGED_LINES.glitch) })
        } else if (flickerIn <= 0) {
          hits = 0
          start('flicker', span(0.8, 1.6), { line: pick(DERANGED_LINES.whack) })
        }
      }
    } else if (!self.steer) {
      if (near && startleCool <= 0 && self.action !== 'startle') {
        watching = near
        startleCool = 20
        start('startle', 2.8, { line: pick(LINES.startle) })
      } else if (['idle', 'patrol'].includes(self.action)) {
        const arriving = (senses.arrivals ?? []).find((c) => hypot(c.x - self.x, c.z - self.z) < 45)
        const passing = (senses.passing ?? []).find((c) => {
          const d = hypot(c.x - self.x, c.z - self.z)
          return d > 14 && d < 40
        })
        if (arriving) {
          watching = arriving
          start('waveIn', 14, { line: pick(job === 'queue' ? LINES.queue : LINES.waveIn), waving: arriving.id })
        } else if (passing && blockCool <= 0) {
          watching = passing
          blockCool = span(40, 90)
          self.hold = { x: passing.lane[0], z: passing.lane[1], id: passing.id }
          start('block', span(4, 7), { line: pick(LINES.block) })
        } else if (flickerIn <= 0) {
          hits = 0
          start('flicker', span(1.2, 2.2), { line: pick(LINES.whack) })
        }
      }
    }
    switch (self.steer ? 'steer' : self.action) {
      case 'steer': {
        const s = self.steer
        if (s.move) {
          // move [x, z] in -1..1: a push in the bot's own frame (x its left, z forward)
          const c = cos(self.yaw),
            n = sin(self.yaw)
          target = [self.x + (s.move[0] * c + s.move[1] * n) * 2, self.z + (-s.move[0] * n + s.move[1] * c) * 2]
          walk = true
        }
        if (s.look) look = s.look[0]
        if (s.cue === 'wave') goal.wave = 1
        if (s.cue === 'block') goal.block = 1
        if (s.cue === 'grumble' || s.emotion === 'angry') goal.grumble = 1
        if (s.cue === 'whack') {
          self.whack = (self.whack + dt / 0.75) % 1
          goal.strike = 1
        }
        if (s.emotion === 'angry') goal.scowl = 1
        if (s.emotion === 'happy' || s.emotion === 'sleepy') goal.scowl = 0.05
        if (s.emotion === 'surprised') goal.startle = 1
        break
      }
      case 'patrol':
        walk = true
        goal.scowl = 0.6
        look = 0.35 * sin(t * 0.5)
        if (!target || hypot(target[0] - self.x, target[1] - self.z) < 0.15 || self.timer <= 0) chooseNext()
        break
      case 'idle':
        if (self.idle === 'look') look = sin(t * 0.9) * 0.9
        if (self.idle === 'rest') goal.scowl = 0.25
        if (self.idle === 'check') {
          look = -0.5
          goal.scowl = 0.8
        }
        if (self.idle === 'tap') goal.grumble = 0.25
        if (self.timer <= 0) chooseNext()
        break
      case 'waveIn': {
        const c = (senses.arrivals ?? []).find((a) => a.id === self.waving)
        if (c) face = [c.x, c.z]
        goal.wave = 1
        goal.scowl = 0.7
        if (!c || self.timer <= 0) start('idle', span(2, 4), { idle: 'check', line: pick(LINES.idle) })
        break
      }
      case 'block': {
        const c = (senses.passing ?? []).find((a) => a.id === self.hold?.id)
        if (c) face = [c.x, c.z]
        goal.block = 1
        goal.scowl = 1
        if (self.timer <= 0) {
          self.hold = null
          start('grumble', span(1.8, 3))
        }
        break
      }
      case 'beckon': {
        // deranged: waves the person in where a cranky unit would startle
        const p = watching
        if (p) face = [p.x, p.z]
        goal.wave = 1
        goal.scowl = 0.2
        if (self.timer <= 0) chooseNext()
        break
      }
      case 'refuse': {
        // deranged: the paddle up at the cab that the rank is waiting for
        const c = (senses.arrivals ?? []).find((a) => a.id === self.waving)
        if (c) face = [c.x, c.z]
        goal.block = 1
        goal.grumble = 0.5
        goal.scowl = 1
        if (!c || self.timer <= 0) start('grumble', span(1, 2))
        break
      }
      case 'flipflop': {
        // deranged: "in", then "stop", then "in" at a cab on the road; it holds the traffic on each "stop"
        const c = (senses.passing ?? []).find((a) => a.id === self.waving)
        if (c) face = [c.x, c.z]
        const stop = Math.floor(self.timer / 0.6) % 2 === 0
        goal.block = stop ? 1 : 0
        goal.wave = stop ? 0 : 1
        goal.scowl = 1
        self.hold = stop && self.lane ? { x: self.lane[0], z: self.lane[1], id: self.waving } : null
        if (self.timer <= 0) {
          self.hold = null
          start('grumble', span(1.2, 2.4))
        }
        break
      }
      case 'glitch':
        // deranged: the heading snaps by right angles, the gaze jumps, the lamp stutters
        snap -= dt
        if (snap <= 0) {
          snap = span(0.18, 0.4)
          self.yaw = wrap(self.yaw + (rnd() < 0.5 ? -1 : 1) * (PI / 2))
          self.w.look = rnd() < 0.5 ? -1 : 1
        }
        look = self.w.look
        self.flicker = sin(t * 53) > 0 ? 1 : 0.05
        goal.startle = 0.6
        goal.scowl = 1
        if (self.timer <= 0) start('whack', 0.75 * 2)
        break
      case 'grumble':
        goal.grumble = 1
        goal.scowl = 1
        if (self.timer <= 0) chooseNext()
        break
      case 'flicker':
        // the lamp stutters: on and off at an uneven rate; the bot freezes and glares
        self.flicker = sin(t * 37) + sin(t * 23) > 0.3 ? 1 : 0.05
        goal.scowl = 0.9
        if (self.timer <= 0) start('whack', 0.75 * (2 + Math.floor(rnd() * 2)))
        break
      case 'whack': {
        const before = self.whack
        self.whack = (self.whack + dt / 0.75) % 1
        if (self.whack < before) hits++
        goal.strike = 1
        goal.scowl = 1
        self.flicker = hits === 0 ? (sin(t * 41) > 0 ? 1 : 0.1) : 1
        if (self.timer <= 0) {
          flickerIn = span(25, 70)
          start('grumble', span(1.2, 2.2))
        }
        break
      }
      case 'startle': {
        const p = watching
        if (p) face = [p.x, p.z]
        goal.startle = self.timer > 2 ? 1 : 0
        goal.grumble = self.timer <= 2 ? 1 : 0
        goal.scowl = 1
        if (self.timer <= 0) chooseNext()
        break
      }
    }
    if (self.action !== 'flicker' && self.action !== 'whack' && self.action !== 'glitch') self.flicker = 1
    if (self.action !== 'block' && self.action !== 'flipflop') self.hold = null
    if (self.action !== 'patrol') self.back = false
    // turn and walk (the limp: speed drops while the caster carries the weight)
    let want = self.yaw
    if (walk && target) {
      const dx = target[0] - self.x,
        dz = target[1] - self.z
      const d = hypot(dx, dz)
      if (d > 0.05) {
        // backwards (deranged): it faces away from where it goes
        want = wrap(atan2(dx, dz) + (self.back ? PI : 0))
        const phase = self.distance / 0.64
        const limp = 0.7 + 0.3 * cos(2 * PI * phase)
        const facing = max(0, cos(wrap(want - self.yaw)))
        self.speed += (WALK * limp * facing * min(1, d / 0.4) - self.speed) * min(1, 3 * dt)
      } else self.speed += (0 - self.speed) * min(1, 4 * dt)
    } else {
      self.speed += (0 - self.speed) * min(1, 4 * dt)
      if (face) want = atan2(face[0] - self.x, face[1] - self.z)
      else if (self.action === 'idle' || self.action === 'grumble') want = home.yaw
    }
    face = null
    const turn = wrap(want - self.yaw)
    self.yaw = wrap(self.yaw + clamp(turn, -1.4 * dt, 1.4 * dt))
    const heading = self.back ? self.yaw + PI : self.yaw
    self.x += sin(heading) * self.speed * dt
    self.z += cos(heading) * self.speed * dt
    self.distance += self.speed * dt
    for (const k of ['wave', 'block', 'grumble', 'startle', 'scowl', 'strike']) ease(k, goal[k], k === 'startle' ? 9 : 4, dt)
    self.w.look += (look - self.w.look) * min(1, 2.5 * dt)
    return self
  }
  /** The inputs of parkiePose for this moment. */
  function pose(time) {
    const w = self.w
    return {
      time,
      distance: self.distance,
      speed: self.speed,
      look: w.look,
      wave: w.wave,
      block: w.block,
      grumble: w.grumble,
      startle: w.startle,
      scowl: w.scowl,
      whack: self.whack,
      strike: w.strike,
      flicker: self.flicker,
    }
  }
  /** An agent's command (steer_character): { move, look, cue, emotion, say }, for `seconds`. */
  function steerFor(command, seconds = 1.5) {
    self.steer = { ...self.steer, ...command, until: max(0.2, min(5, seconds)) }
    if (command.say) self.line = command.say
  }
  /** Change the temper in place (the same unit, the same position): 'cranky' or 'deranged'. */
  function setTemper(next) {
    if (next !== 'cranky' && next !== 'deranged') throw Error('Unknown temper ' + JSON.stringify(next))
    if (self.temper === next) return
    self.temper = next
    self.hold = null
    self.back = false
    self.line = null
    start('idle', span(1, 3), { idle: nextIdle() })
  }
  function say() {
    if (self.temper !== 'deranged') return self.line ?? pick(LINES[self.action] ?? LINES.idle)
    const text = self.line ?? pick(DERANGED_LINES[self.action] ?? DERANGED_LINES.idle)
    // a third of its lines come out backwards (mirror talk)
    return rnd() < 0.33 ? [...text].reverse().join('') : text
  }
  return { state: self, step, pose, steer: steerFor, say, setTemper }
}
