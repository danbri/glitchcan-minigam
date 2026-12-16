// The minds of the crowd: an identity (role, age, temperament, a home and a work
// place; fictional, no names: Drift's rule), a daily schedule from the world's
// clock, needs (hunger, rest, company), goals chosen by utility, a short memory
// of recent events and reactions to the person and to each other.
// A brain is pluggable: the rule brain here, or goals set from outside
// (steer_character's goal, ?charbrain=agent). No network calls, no keys.
// Docs: docs/characters-20261215.md, section 4.
import { hash01 } from './gait.js'

export const ROLES = ['stallholder', 'worker', 'resident', 'elder', 'child']
/** Browse slots along a counter, this far apart (m): shoulder to shoulder with a little room. */
export const BROWSE_GAP = 0.9
/** The browse slots of a stall: as many as fit 0.9 m apart along 0.9 of its width, at least one. */
export const browseSlots = (pl) => Math.max(1, Math.floor(((pl.width ?? 2) * 0.9) / BROWSE_GAP) + 1)
export const GOALS = ['home', 'work', 'eat', 'browse', 'sit', 'talk', 'wander', 'follow', 'go', 'wait']
export const MEMORY = 8

/** When a role is due where: 'home', 'work' or 'free' at a given hour (0..24). */
export function dutyAt(role, hour, shift = 0) {
  const h = (((hour - shift) % 24) + 24) % 24
  switch (role) {
    case 'stallholder':
      return h >= 16.5 || h < 0.5 ? 'work' : h >= 1 && h < 10 ? 'home' : 'free'
    case 'worker':
      return h >= 9 && h < 17 ? 'work' : h >= 23 || h < 7 ? 'home' : 'free'
    case 'elder':
      return h >= 21.5 || h < 8 ? 'home' : 'free'
    case 'child':
      return h >= 20.5 || h < 7.5 ? 'home' : 'free'
    default:
      return h >= 0.5 && h < 8 ? 'home' : 'free'
  }
}

/** A fictional identity from a seed: role, age, temperament. Places are given by the world. */
export function identity(seed, k, roleHint) {
  const r = (n) => hash01(seed, k, 9100 + n)
  const role = roleHint ?? (r(0) < 0.12 ? 'elder' : r(0) < 0.2 ? 'child' : r(0) < 0.55 ? 'worker' : 'resident')
  const age = role === 'child' ? 6 + Math.floor(7 * r(1)) : role === 'elder' ? 66 + Math.floor(22 * r(1)) : 18 + Math.floor(46 * r(1))
  return {
    role,
    age,
    // temperament: sociable 0..1, patient 0..1, curious 0..1, and a base mood -1..1
    sociable: r(2),
    patient: r(3),
    curious: r(4),
    mood: (r(5) - 0.4) * 0.8,
    shift: (r(6) - 0.5) * 1.5, // hours earlier or later than the role's usual day
    appetite: 0.7 + 0.6 * r(7),
  }
}

/** One character's mind. ctx (each think): { hour, simDt (game hours), dt (s), t (s), places, rand } */
export class Mind {
  constructor(id, ident, { home, work, friends = [] } = {}) {
    this.id = id
    this.ident = ident
    this.home = home // place id
    this.work = work // place id or null
    this.friends = new Set(friends)
    this.needs = { hunger: hash01(id.length, ident.age, 3) * 0.6, rest: 0.2, company: hash01(ident.age, 5, 1) * 0.5 }
    this.goal = null // { kind, place, target: [x, z], face, until (s), with, from: 'rules' | 'agent', why }
    this.memory = []
    this.mood = ident.mood
    this.next = 0 // when to think again (s)
    this.lookAt = null // { x, z, y, until }
    this.said = null // { text, until }
    this.indoors = false
  }

  remember(t, what, who = null) {
    this.memory.push({ t: Math.round(t * 10) / 10, what, ...(who != null ? { who } : {}) })
    if (this.memory.length > MEMORY) this.memory.shift()
  }
  recalls(what, who, since, t) {
    return this.memory.some((m) => m.what === what && (who == null || m.who === who) && t - m.t < since)
  }

  /** Needs move with game time. */
  live(simDt, activity) {
    const n = this.needs
    const k = Math.min(simDt, 1)
    this.mood += (this.ident.mood - this.mood) * Math.min(1, k * 2)
    n.hunger = Math.min(1, n.hunger + k * 0.16 * this.ident.appetite)
    n.rest = activity === 'indoors' || activity === 'sit' ? Math.max(0, n.rest - k * 0.5) : Math.min(1, n.rest + k * (this.ident.role === 'elder' ? 0.2 : 0.07))
    n.company = activity === 'talk' ? Math.max(0, n.company - k * 2.5) : Math.min(1, n.company + k * 0.12 * (0.5 + this.ident.sociable))
  }

  /** Choose a goal by utility. Returns the new goal or null (keep the current one). */
  decide(ctx, self) {
    const { hour, places, t, rand } = ctx
    const id = this.ident
    const duty = dutyAt(id.role, hour, id.shift)
    const g = this.goal
    if (g && g.from === 'agent' && !(g.until < t)) return null
    if (g && g.kind === 'talk' && g.until > t) return null
    const options = []
    const add = (score, goal) => options.push([score + 0.08 * rand(), goal])
    // a place of a kind within 60 m when there is one (a market round the corner, not one across the district)
    // and not full (cap: people with a goal there, the place's busy count): null when every one is
    const pick = (list, cap = Infinity) => {
      const open = list.filter((q) => !((q.busy ?? 0) >= (typeof cap === 'function' ? cap(q) : cap)))
      if (!open.length) return null
      if (self?.x == null) return open[Math.floor(rand() * open.length)]
      const close = open.filter((q) => Math.abs(q.x - self.x) < 60 && Math.abs(q.z - self.z) < 60)
      const from = close.length ? close : open
      return from[Math.floor(rand() * from.length)]
    }
    if (duty === 'home') add(2, { kind: 'home', place: this.home })
    if (duty === 'work' && this.work) add(1.6 + 0.4 * (1 - this.needs.hunger), { kind: 'work', place: this.work })
    const free = duty === 'free' || (duty === 'work' && !this.work)
    const stalls = places.byKind('stall')
    if (stalls.length) {
      // food from the stall with the shortest queue near by; none when every queue is long
      const near = self?.x == null ? stalls : stalls.filter((q) => Math.abs(q.x - self.x) < 60 && Math.abs(q.z - self.z) < 60)
      let food = null
      for (const q of near.length ? near : stalls) {
        const n = (q.queue?.length ?? 0) + rand() * 1.5
        if (!food || n < food[0]) food = [n, q]
      }
      if (food && food[0] < 5) add(this.needs.hunger * 1.4 + (free ? 0.2 : -0.6) - 0.08 * food[0], { kind: 'eat', place: food[1].id })
      // browsers at a stall: one a slot along its counter
      const look = pick(stalls, browseSlots)
      if (look) add(free ? 0.5 + 0.5 * id.curious : -1, { kind: 'browse', place: look.id })
    }
    const benches = places.byKind('bench')
    const seat = benches.length ? pick(benches, 2) : null
    if (seat) add(this.needs.rest * (id.role === 'elder' ? 1.6 : 1.1) + (free ? 0 : -0.8), { kind: 'sit', place: seat.id })
    if (free) add(0.3 + 0.2 * (1 - id.patient), { kind: 'wander' })
    if (id.role === 'child' && self.guardian) add(free ? 1.2 : 0.1, { kind: 'follow', with: self.guardian })
    options.sort((a, b) => b[0] - a[0])
    const best = options[0]?.[1]
    if (!best) return null
    // keep doing the same kind of thing until it is done
    if (g && g.kind === best.kind && !(g.until < t) && g.place === best.place) return null
    if (g && g.kind === best.kind && g.kind !== 'wander' && !(g.until < t)) return null
    if (g && !(g.until < t) && ['eat', 'browse', 'sit', 'wander', 'follow'].includes(g.kind) && duty === 'free' && best.kind !== 'home') return null
    return { ...best, from: 'rules', why: best.kind === 'home' || best.kind === 'work' ? 'the time of day (' + duty + ')' : best.kind === 'eat' ? 'hungry' : best.kind === 'sit' ? 'tired' : 'free time' }
  }
}
