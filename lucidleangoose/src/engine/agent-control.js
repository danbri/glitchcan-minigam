import { animalSignals, dragonSignals, speakerSignals } from './agent-senses.js'

// Control goals cross the network. Physics, collision avoidance, facial springs
// and reflexes stay with the actor and keep running between sparse messages.
function vector(value, size, limit) {
  if (!Array.isArray(value) || value.length !== size) return false
  for (const n of value) if (!Number.isFinite(n) || Math.abs(n) > limit) return false
  return true
}
const axes = (v) => vector(v, 2, 1)
const intents = {
  say: (v) => typeof v === 'string' && v.length <= 256 && !!v.trim(),
  emotion: (v) =>
    ['neutral', 'happy', 'curious', 'sad', 'angry', 'surprised', 'thinking', 'sleepy'].includes(v),
  gesture: (v) => ['nod', 'shake', 'tilt', 'blink', 'ears', 'bounce', 'lookaway', 'wink'].includes(v),
  lure: (v) => vector(v, 3, 100),
  look: axes,
  move: axes,
  cue: (v, driver) =>
    typeof v === 'string' && (v === driver.cueName || driver.additionalCues?.includes(v) === true),
}
const channels = Object.keys(intents)
const metadata = new Set(['agent', 'seq', 'sentAt', 'ttlMs'])
const sustained = (key) => key === 'look' || key === 'move'

function releaseChannel(actor, key) {
  const goal = actor.goals[key]
  delete actor.goals[key]
  if (goal.started && sustained(key)) {
    if (key === 'move') actor.driver.move(0, 0, 0)
    actor.driver.release?.(key)
  }
}

function advance(actor, now, dt) {
  let active = false
  for (const key of channels) {
    const goal = actor.goals?.[key]
    if (!goal) continue
    const remaining = goal.until - now
    if (!(remaining > 0)) {
      releaseChannel(actor, key)
      continue
    }
    active = true
    if (!sustained(key)) {
      if (!goal.started) {
        goal.started = true
        actor.driver[key](goal.value)
      }
      continue
    }

    // Follow the newest direction, brake before expiry and never integrate a
    // missed frame's worth of travel after a suspended tab resumes.
    const h = Math.min(0.1, dt)
    const gain = -Math.expm1(-14 * h)
    goal.x += (goal.value[0] - goal.x) * gain
    goal.y += (goal.value[1] - goal.y) * gain
    const u = Math.min(1, remaining / goal.fade)
    const scale = u * u * (3 - 2 * u)
    goal.started = true
    actor.driver[key](goal.x * scale, goal.y * scale, h)
  }
  return active
}

/**
 * One trusted intent stream per actor. Timeouts use absolute milliseconds,
 * simulation steps use seconds. register() returns a removal function.
 */
export class AgentControls {
  constructor({ now = Date.now, budget = 128, maxTTL = 5000, skew = 250 } = {}) {
    if (
      typeof now !== 'function' ||
      !Number.isSafeInteger(budget) ||
      budget < 1 ||
      !Number.isSafeInteger(maxTTL) ||
      maxTTL < 1 ||
      !Number.isSafeInteger(skew) ||
      skew < 0
    )
      throw RangeError('Invalid agent control settings')
    this.now = now
    this.budget = budget
    this.maxTTL = maxTTL
    this.skew = skew
    this.time = 0
    this.cursor = 0
    this.actors = new Map()
    this.active = new Set()
    this.groups = []
    this.links = new Set()
    this.observers = new Set()
    this.closed = false
  }

  register(id, driver, { hz = 4, remote = true } = {}) {
    if (this.closed || typeof id !== 'string' || !/^[\w.-]{1,64}$/.test(id) || this.actors.has(id))
      throw Error('Invalid or duplicate actor ID')
    if (!driver || !Number.isInteger(hz) || hz < 1 || hz > 30)
      throw RangeError('Expected a driver and 1–30 Hz')
    const actor = { driver, remote, seq: -1, last: this.time, goals: null }
    this.actors.set(id, actor)
    let group
    if (driver.idle) {
      group = this.groups.find((g) => g.hz === hz)
      if (!group) {
        group = { hz, members: [], credit: 0, index: 0 }
        this.groups.push(group)
      }
      actor.index = group.members.length
      group.members.push(actor)
    }
    return () => {
      if (this.actors.get(id) !== actor) return
      this.release(id)
      this.actors.delete(id)
      for (const watcher of this.observers) if (watcher.id === id) this.observers.delete(watcher)
      if (group) {
        const last = group.members.pop()
        if (actor !== last) {
          group.members[actor.index] = last
          last.index = actor.index
        }
        if (!group.members.length) group.credit = group.index = 0
      }
    }
  }

  receive(packet) {
    if (!packet || typeof packet !== 'object' || Array.isArray(packet)) return false
    const { agent, seq, sentAt, ttlMs } = packet
    const actor = this.actors.get(agent)
    if (
      !actor?.remote ||
      !Number.isSafeInteger(seq) ||
      seq <= actor.seq ||
      !Number.isSafeInteger(sentAt) ||
      !Number.isSafeInteger(ttlMs) ||
      ttlMs < 1 ||
      ttlMs > this.maxTTL
    )
      return false
    const now = this.now()
    const until = Math.min(now, sentAt) + ttlMs
    if (!Number.isFinite(now) || sentAt > now + this.skew || until <= now) return false
    const fields = Object.keys(packet).filter((k) => !metadata.has(k))
    if (fields.length === 1 && fields[0] === 'release' && packet.release === true) {
      actor.seq = seq
      this.release(agent)
      return true
    }
    if (
      !fields.length ||
      fields.some(
        (k) =>
          !Object.hasOwn(intents, k) ||
          typeof actor.driver[k] !== 'function' ||
          !intents[k](packet[k], actor.driver),
      )
    )
      return false

    // Commit atomically after validation. At most one pending value per
    // channel, independently expiring so a greeting cannot extend locomotion.
    actor.seq = seq
    actor.goals ??= {}
    for (const key of fields) {
      let value = packet[key]
      if (Array.isArray(value)) value = value.slice()
      if (key === 'move') {
        const length = Math.max(1, Math.hypot(...value))
        value = [value[0] / length, value[1] / length]
      }
      const previous = actor.goals[key]
      const goal = { value, until, started: false }
      if (sustained(key)) {
        goal.x = previous?.until > now ? previous.x : 0
        goal.y = previous?.until > now ? previous.y : 0
        goal.fade = Math.min(350, 0.35 * ttlMs)
        goal.started = previous?.started ?? false
      }
      actor.goals[key] = goal
    }
    this.active.add(actor)
    return true
  }

  list() {
    return [...this.actors].filter(([, actor]) => actor.remote).map(([id]) => id)
  }

  /** Where an actor is in the page's frame, when its driver says (driver.where(): a placed scene's character). */
  where(id) {
    return this.actors.get(id)?.driver.where?.() ?? null
  }

  sense(id) {
    const actor = this.actors.get(id)
    if (!actor?.remote) return null
    const { driver } = actor
    const snapshot = {
      agent: id,
      time: this.time,
      ...this.status(id),
      intents: channels.filter((key) => typeof driver[key] === 'function'),
      ...(typeof driver.cue === 'function' ? { cue: driver.cueName } : {}),
      ...(driver.additionalCues ? { cues: [driver.cueName, ...driver.additionalCues] } : {}),
      signals: driver.sense?.() ?? {},
    }
    // Keep mutable vectors and nested host state private. Nonfinite readings
    // serialize as null rather than leaking NaN into an agent's arithmetic.
    return JSON.parse(JSON.stringify(snapshot))
  }

  // An observer is a local host callback. No transport sends snapshots.
  observe(id, listener, { hz = 4 } = {}) {
    if (
      !this.actors.get(id)?.remote ||
      typeof listener !== 'function' ||
      !Number.isInteger(hz) ||
      hz < 1 ||
      hz > 30
    )
      throw RangeError('Expected a controllable actor, callback and 1–30 Hz')
    const watcher = { id, listener, next: -Infinity, period: 1000 / hz, busy: false }
    this.observers.add(watcher)
    return () => this.observers.delete(watcher)
  }

  _publish() {
    const now = this.now()
    // Drop overdue samples and allow at most one pending call per observer.
    for (const w of [...this.observers]) {
      if (!this.observers.has(w) || w.busy || now < w.next) continue
      w.next = now + w.period
      w.busy = true
      const failed = (error) => {
        this.observers.delete(w)
        console.error('Agent observer disconnected', error)
      }
      try {
        const result = w.listener(this.sense(w.id))
        if (result?.then)
          Promise.resolve(result).then(() => {
            w.busy = false
          }, failed)
        else w.busy = false
      } catch (error) {
        failed(error)
      }
    }
  }

  status(id) {
    const actor = this.actors.get(id)
    if (!actor) return null
    let remainingMs = 0
    if (actor.goals) {
      const now = this.now()
      for (const goal of Object.values(actor.goals))
        remainingMs = Math.max(remainingMs, goal.until - now)
    }
    return { mode: remainingMs ? 'remote' : 'local', seq: actor.seq, remainingMs }
  }

  release(id) {
    const actor = this.actors.get(id)
    if (!actor?.goals) return
    for (const key of Object.keys(actor.goals)) releaseChannel(actor, key)
    actor.goals = null
    actor.last = this.time
    this.active.delete(actor)
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('Expected elapsed seconds')
    if (this.closed) return 0
    this.time += dt
    if (this.active.size) {
      const now = this.now()
      for (const actor of this.active) {
        if (!advance(actor, now, dt)) {
          actor.goals = null
          actor.last = this.time
          this.active.delete(actor)
        }
      }
    }

    // Fractional work credits distribute decisions across frames. Visit at
    // most budget slots, round robin across cadences, even after a long stall.
    const groups = this.groups
    for (const g of groups)
      g.credit = Math.min(g.members.length, g.credit + dt * g.hz * g.members.length)
    let idle = 0,
      empty = 0
    for (let i = 0; i < this.budget && empty < groups.length;) {
      const g = groups[this.cursor++ % groups.length]
      if (g.credit < 1 - 1e-9) {
        empty++
        continue
      }
      empty = 0
      i++
      g.credit--
      const actor = g.members[g.index++ % g.members.length]
      if (actor.goals) continue
      const elapsed = this.time - actor.last
      actor.last = this.time
      if (elapsed > 0) {
        actor.driver.idle(Math.min(1, elapsed))
        idle++
      }
    }
    if (this.observers.size) this._publish()
    return idle
  }

  dispose() {
    if (this.closed) return
    this.closed = true
    for (const unlink of this.links) unlink()
    for (const id of this.actors.keys()) this.release(id)
    this.observers.clear()
    this.actors.clear()
    this.groups.length = 0
  }
}

export function attachAgentControls(world, options) {
  const controls = new AgentControls(options)
  const speaker = world.speaker ?? world.bramble?.speaker
  if (speaker) {
    let prior, directed
    controls.register('bramble', {
      sense: () => speakerSignals(speaker, world),
      look(x, y) {
        if (speaker.target !== directed) prior = speaker.target
        speaker.look(x, y)
        directed = speaker.target
      },
      release() {
        // Respect any newer local pointer target.
        if (speaker.target === directed) speaker.look(...prior)
        directed = null
      },
      say: (text) => speaker.say(text),
      emotion: (name) => speaker.setEmotion(name),
      gesture: (name) => speaker.gesture(name),
    })
  }
  function registerCue(id, motion, cueName) {
    controls.register(id, {
      cueName,
      cue: () => motion.cue(),
      sense: () => animalSignals(world, id, motion),
    })
  }
  registerActors(controls, world)
  // Crumble: stomp; on the patrol at Canary Wharf (worlds/moglob-patrol.js, world.patrolCommand while the person is
  // there) also alarm (an alarm where he is: Squibb comes to circle over him) and patrol (back to his walk)
  if (world.crumble)
    controls.register('crumble', {
      cueName: 'stomp',
      additionalCues: ['alarm', 'patrol'],
      cue(action) {
        const c = world.crumble
        if (action === 'alarm') return world.patrolCommand?.alarm(c.position.x, c.position.z) ?? false
        if (action === 'patrol') return c.release?.() ?? false
        return c.cue()
      },
      sense: () => animalSignals(world, 'crumble', world.crumble),
    })
  // Parkie units (worlds/parkie.js): cues whack, wave, block, grumble; say, emotion, gesture, look, move
  for (const unit of world.parkies?.units ?? []) controls.register(unit.id, unit.driver)
  for (const [id, { motion, species }] of Object.entries(world.wildlife?.actors ?? {}))
    registerCue(id, motion, species === 'fox' ? 'rustle' : 'swoop')
  world.animate((_, dt) => controls.update(dt))
  world.cleanup(() => controls.dispose())
  return controls
}

/**
 * Register a scene's own actors (Squibb, the rival foxes, the fox pack and the encounter's Crumble) on a set of
 * controls; returns the undo. scope: a world, or a placed scene's sub-world while the person is in it (src/main.js,
 * worlds/placed.js focus). locate(id): where an actor is in the page's frame (a placed scene's lent locate).
 */
export function registerActors(controls, scope, { locate = null } = {}) {
  const offs = []
  const mind = scope.dragon?.mind
  if (mind)
    offs.push(
      controls.register('squibb', {
        // on patrol (worlds/moglob-patrol.js): breathe (fire in the air, a crystal on the street), spot (circle over
        // something near the tower, Crumble goes to it), alarm (both go south of the tower), and the circuit's chapters
        ...(scope.patrolCommand
          ? {
              cueName: 'breathe',
              additionalCues: ['spot', 'alarm', 'trees', 'leap', 'climb', 'summit', 'dive', 'walk'],
              cue: (action) => scope.patrolCommand.cue(action),
            }
          : {}),
        sense: () => dragonSignals(scope),
        look: (x, y) => mind.look(8 * x, 4 + 4 * y, 11, 0.12),
        lure: (point) => mind.launch(mind.lure.pos.clone().fromArray(point)),
      }),
    )
  const arena = scope.sparring
  // the foxes (the third only in the encounter with Crumble): spar gives a fox the turn, grapple a grab
  if (arena)
    [...arena.actors, ...(arena.extras ?? [])].forEach((fox, i) =>
      offs.push(
        controls.register(fox.id, {
          cueName: 'spar',
          additionalCues: ['grapple'],
          cue: (action) => arena.cue(i, action),
          sense: fox.sense,
          ...(locate ? { where: () => locate(fox.id) } : {}),
        }),
      ),
    )
  // the encounter's Crumble (not 'crumble': the street Crumble of #moglob): stomp makes him grab at the nearest fox
  if (arena?.roster === 'crumble' && arena.giant)
    offs.push(
      controls.register('kenwoodCrumble', {
        cueName: 'stomp',
        cue: () => arena.strike(),
        sense: () => arena.giantSense(),
        ...(locate ? { where: () => locate('kenwoodCrumble') } : {}),
      }),
    )
  // slow lorises (worlds/loris.js): freeze, and defend, groom, climb
  for (const loris of scope.lorises ?? [])
    offs.push(
      controls.register(loris.id, {
        cueName: 'freeze',
        additionalCues: ['defend', 'groom', 'climb'],
        cue: (action) => loris.cue(action),
        sense: loris.sense,
        ...(locate ? { where: () => locate(loris.id) } : {}),
      }),
    )
  return () => offs.splice(0).forEach((off) => off())
}

// Optional receive-only bridge for a connected @xmpp/client-style emitter.
// The host owns authentication and explicitly pins both sender and actor.
export function bindXMPP(client, controls, { from, agent } = {}) {
  const actor = controls.actors.get(agent)
  const off = client?.off ?? client?.removeListener
  if (
    !actor?.remote ||
    typeof from !== 'string' ||
    !/^[^/\s]+\/\S+$/.test(from) ||
    typeof client?.on !== 'function' ||
    typeof off !== 'function'
  )
    throw Error('Expected a trusted sender, actor and connected XMPP client')
  const onStanza = (stanza) => {
    if (
      controls.actors.get(agent) !== actor ||
      !stanza?.is?.('message') ||
      stanza.attrs?.type !== 'chat' ||
      stanza.attrs.from !== from ||
      stanza.getChild?.('delay', 'urn:xmpp:delay')
    )
      return
    const body = stanza.getChildText?.('body')
    if (typeof body !== 'string' || body.length > 2048) return
    let packet
    try {
      packet = JSON.parse(body)
    } catch {
      return
    }
    if (packet?.agent === agent) controls.receive(packet)
  }
  client.on('stanza', onStanza)
  const unlink = () => {
    if (controls.links.delete(unlink)) off.call(client, 'stanza', onStanza)
  }
  controls.links.add(unlink)
  return unlink
}
