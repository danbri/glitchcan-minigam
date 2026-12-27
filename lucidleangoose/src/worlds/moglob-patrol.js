// Squibb and Crumble on patrol: the normal state of Canary Wharf in #moglob (a placed scene, worlds/placed.js, in
// the Docklands frame itself). Squibb patrols the air: the circuit of the old #patrol scene (sky-route.js: the tree
// line, the pavilion leaps, the tower climb, the crown of One Canada Square, the power dive), with sorties out of it
// to circle over a point. Crumble patrols the ground: his walk on the real Moglob roads (moglob.js, crumble.js), in
// the contact layer with the cars and the street crowd. They work together: from the crown Squibb spots something
// (a car, a cab, the Parkie) and circles over it, and Crumble walks along his route to it; on an alarm both go to
// the alarm's point. The patrol stands aside while the rooftop stand (another placed scene on the roof of One Canada
// Square) runs, or while anything holds world.patrolYield. Design and measurements: docs/patrol-moglob-20261215.md.
import { Group, Vector3 } from 'three'
import { dragon, squibb } from './dragon.js'
import { makePatrol } from './patrol.js'
import { acts } from './sky-route.js'
import { crownPerch } from './crown-perch.js'

/** The chapters of the circuit (sky-route.js acts; walk: Squibb on foot round Jubilee Park), as events. */
export const PATROL_CHAPTERS = Object.freeze(acts.map((a) => a.id))
// Where an alarm with no point of its own is (metres, Docklands frame): the open approach south of One Canada Square
// (patrol-route.js), on Crumble's side of the tower.
export const ALARM_POINT = Object.freeze([-11.8, 35.4])
// The crown of One Canada Square in the circuit: Squibb looks out from here from 47 s, and spots at 53.6 s
// (sky-route.js: the firestorm ends at 53.66 s, the dive starts at 55.6 s).
const SPOT_AT = 53.7
// metres round the tower in which Squibb picks what he spots
const SPOT_REACH = 380

/** Is a rooftop stand (a placed scene whose id starts with 'rooftop') shown now? Then the patrol stands aside. */
export function rooftopRunning(host) {
  const placed = host.moglob?.placed
  for (const r of placed?.states?.records?.values() ?? []) if (/^rooftop/.test(r.entry.id) && (r.state === 'active' || r.state === 'loading')) return true
  return (host.patrolYield?.size ?? 0) > 0
}

/**
 * The placed scene's content (placed.js CONTENT 'squibb-patrol'). sub: its sub-world (the anchor is the Docklands
 * frame, world units of 10 m). host: the #moglob world (its crumble, contact layer, options).
 */
export function patrolContent(sub, { host }) {
  sub.simulationEye = host.simulationEye
  const route = (sub.patrol = makePatrol())
  route.seek('trees')
  // Ride with Squibb (the follow camera drives the view) only when the link asks (view=squibb) or the person taps Ride.
  route.riding = host.moglob?.options?.view === 'squibb'
  // The service deck on the crown he lands on (crown-perch.js, metres, in a 0.1 group as the London world draws it).
  const perch = new Group()
  perch.scale.setScalar(0.1)
  perch.add(crownPerch())
  sub.add('crown-perch', perch)
  dragon(sub, host.edits?.get('dragon') ?? squibb)
  const actor = sub.objects.get('dragon')
  route.actor = actor
  const mind = sub.dragon.mind
  const log = []
  const note = (what, extra = {}) => {
    log.push({ t: Math.round(sub.time * 10) / 10, what, ...extra })
    while (log.length > 8) log.shift()
  }
  // Crumble's errand: where he goes and what he does there
  let errand = null
  let spots = 0
  let yielded = false
  const crumble = () => host.crumble ?? null
  function send(x, z, label, hold) {
    const c = crumble()
    if (!c?.goTo) return null
    const left = c.goTo(x, z, label)
    errand = { x, z, label, hold, stomped: false, since: null }
    return Math.round(left)
  }
  /** Squibb spots something from above (a car, a cab, the Parkie near the tower): he circles over it, Crumble goes. */
  function spot() {
    const p = route.position
    const movers = host.contact?.movers?.(p.x * 10, p.z * 10, SPOT_REACH, 'person', 3) ?? []
    const seen = new Map()
    for (const m of movers) if (m.id !== 'crumble' && !seen.has(m.id)) seen.set(m.id, m)
    const list = [...seen.values()]
    let x, z, what
    if (list.length) {
      const m = list[(spots * 7 + 3) % list.length]
      x = m.x
      z = m.z
      what = m.id
    } else {
      // nothing moving near: a point of Crumble's route a quarter of a lap round the tower
      const a = spots * 1.7
      x = Math.sin(a) * 160
      z = Math.cos(a) * 160
      what = 'the street'
    }
    spots++
    route.sortie(x, z, { label: 'Spotted ' + what, hold: 12, height: 60 })
    const left = send(x, z, 'Checking what Squibb saw', 8)
    note('spot', { seen: what, at: [Math.round(x), Math.round(z)], crumble_m: left })
    return { what, at: [x, z], crumble_m: left }
  }
  /** An alarm at (x, z) metres (default: south of the tower): both go there, Squibb roars over it. */
  function alarm(x = ALARM_POINT[0], z = ALARM_POINT[1]) {
    route.sortie(x, z, { label: 'Alarm', hold: 24, height: 45, radius: 35, force: true })
    route.roar()
    const left = send(x, z, 'Alarm!', 14)
    note('alarm', { at: [Math.round(x), Math.round(z)], crumble_m: left })
    return { at: [x, z], crumble_m: left }
  }
  /** The lure: in the air a breath of fire, on the street a crystal thrown in front of him (as #patrol). */
  function lure() {
    if (route.flight) route.roar()
    else mind.launch(new Vector3(-2.5, 0, 7.1))
    note('lure')
  }
  let lastClock = null
  sub.animate((t, dt) => {
    const stand = rooftopRunning(host)
    if (stand !== yielded) {
      yielded = stand
      // the rooftop stand has its own Squibb and Crumble: the patrol's are hidden and Crumble stops his errand
      actor.visible = !stand
      const c = crumble()
      if (c && host.objects?.get('crumble')) host.objects.get('crumble').visible = !stand
      if (stand) {
        c?.release?.()
        errand = null
      }
      host.revision++
      note(stand ? 'yield' : 'resume')
    }
    if (stand) return
    // the circuit's clock (null on foot or in a sortie): he spots once a lap, from the crown
    const f = route.flight
    const clock = f && !f.sortie ? f.time : null
    if (clock != null && lastClock != null && lastClock < SPOT_AT && clock >= SPOT_AT && !route.away) spot()
    lastClock = clock
    // Crumble at the spot: a stomp, a while standing guard, then back to his walk
    const c = crumble()
    if (errand && c?.goal) {
      if (c.goal.left_m < 1.5 && errand.since == null) errand.since = t
      if (errand.since != null && !errand.stomped && t - errand.since > 0.6) {
        errand.stomped = c.cue?.() !== false
      }
      if (errand.since != null && t - errand.since > errand.hold) {
        c.release()
        note('crumble back on patrol')
        errand = null
      }
    } else if (errand && !c?.goal) errand = null
  })
  // the breath and the lure in the world's passes: the fire (gpu-fire.js, field-gpu.js world.fires) in Squibb's frame,
  // the lure's field as a standalone program with his matrix (field-actors.js), his pose for the patrol sound
  const fire = () => {
    const v = sub.fieldView()
    return { actor, pose: v.pose, mouth: v.mouth, lure: v.lure, crystal: v.crystal, shadow: true, showLure: false }
  }
  let before = null
  const view = () => {
    const base = before?.() ?? { programs: [] }
    const v = sub.fieldView()
    const lit = actor.visible && v.showLure && v.lure.visible
    return { ...base, programs: [...(base.programs ?? []), ...(lit ? [v.lureProgram] : [])], lureProgram: v.lureProgram, actor, pose: v.pose, mouth: v.mouth, lure: v.lure }
  }
  function trigger(event) {
    if (PATROL_CHAPTERS.includes(event)) {
      mind.lure.visible = false
      route.seek(event)
      note('chapter', { id: event })
      return true
    }
    if (event === 'spot') return spot()
    if (event === 'alarm') return alarm()
    if (event === 'lure' || event === 'breathe') return lure() ?? true
    if (event === 'ride') return (route.riding = true)
    return false
  }
  // the agent's handle (agent-control.js registerActors: steer_character's cues) and the page's (main.js)
  const command = (sub.patrolCommand = { spot, alarm, lure, cue: trigger, log: () => log.slice() })
  return {
    visible(on) {
      host.revision++
      if (on) {
        ;(host.fires ??= new Set()).add(fire)
        if (host.fieldView !== view) {
          before = host.fieldView
          host.fieldView = view
        }
      } else {
        host.fires?.delete(fire)
        if (host.fieldView === view) host.fieldView = before
        before = null
      }
    },
    trigger,
    // While the person is at Canary Wharf: the page's patrol controls (chapters, lure, sound, the ride view and its
    // camera modes) and Squibb as an agent (agent-control.js registerActors: list_characters, steer_character).
    lend: {
      patrol: route,
      dragon: sub.dragon,
      patrolCommand: command,
    },
    share: () => (route.riding ? ['ride'] : []),
    sense: () => ({
      squibb: route.away?.label ?? route.flight?.label ?? mind.pose.state ?? null,
      chapter: route.flight && !route.flight.sortie ? acts.findLast((a) => a.time !== null && a.time <= route.flight.time)?.id : route.flight ? 'sortie' : 'walk',
      riding: route.riding,
      crumble: crumble()?.goal ?? (crumble() ? 'Patrol' : null),
      yielded,
      log: log.slice(-4),
    }),
  }
}
