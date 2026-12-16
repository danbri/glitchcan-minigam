// Lucid Goose as the WORLD beside a FINK story (`# WORLD: goose place=<id>`): the pure half, no DOM. The story plays
// in the foafos story runner; this page shows what its tags say and writes back what happens here. The DOM half is
// src/fink-world.js (the finkgame SDK in the frame). Registry row: inklet/finkapp/apps/goose.jsonld.
// Model and lessons: the story-game-sync skill (model C) and docs/multiverse-20261215.md, section 0e.
//
//   story to world, per beat   # goose.place: <id>   travel (go_to with the place's link)
//                              # goose.body: earth | earth-1 | titan
//                              # goose.event: <scene>.<event>   start a world's event now (a placed scene's on
//                                Earth, `tour.short` or `tour.full` in Drift City)
//                              # goose.time: <time>  set_time (an ISO time, now, day, night)
//                              Drift City's own tags (drift-city/story/*.fink.js), for a Drift story opened beside
//                              #titancity: # place: <id> (a Drift place), # fly: <destination>, # time: <look>
//   Any world takes story places, gates and events: the world gives `storyEvents` ({ request(scene, event),
//   onEvent(cb) }; #moglob its placed scenes, #titancity its tours) and its places are in STORY_PLACES.
//   story to world, on change  the row's variables.read go into the page's story variables (story-vars.js), which
//                              the gates (ready_for_wizards) and Earth -1's achievements (earth1_*) already follow
//   world to story             arrival (goose_here, goose_body), an event seen (saw_breach ...), and a variable of
//                              the row's variables.write changed here (a tool, a link) go back through the broker
//
// Nothing here is a privileged path: the shell checks vars:read, vars:write and story:steer on the world's node,
// and the broker checks every name against the row's lists.

import { PLACED, placedAt, placedLink } from './placed-scenes.js'
import { VAR_NAME, storyValue } from './story-vars.js'
import TITAN_PLACES from '../worlds/titan-places.json' with { type: 'json' }
import { TITAN_DESTINATIONS } from '../worlds/titan-sites.js'
import { onSphere, titanGlobe } from '../worlds/titan-terrain.js'

const placed = (id) => PLACED.find((p) => p.id === id)
const link = (id) => placedLink(placed(id))

/**
 * The places a story names. id: the tag value. at: the point arrival is measured from (in the body's own lon, lat);
 * near_m: how close the person's looked-at point must be; link: where go_to takes the person (a deep link of #moglob).
 * The cab rank is where Parkie stands (moglob-cabs.js; docs/multiverse-20261215.md section 0b).
 */
export const STORY_PLACES = Object.freeze(
  [
    { id: 'greenland-dock', name: 'Greenland Dock', body: 'earth', at: placed('whale').anchor, near_m: 450, link: link('whale') },
    { id: 'ken-wood', name: 'Ken Wood, Hampstead Heath', body: 'earth', at: placed('fox-fight').anchor, near_m: 200, link: link('fox-fight') },
    {
      id: 'cab-rank',
      name: 'The cab rank, Canary Wharf',
      body: 'earth',
      at: { lon: -0.01965, lat: 51.504534 },
      near_m: 120,
      link: '#moglob?view=aerial&lon=-0.019606&lat=51.504641&range=15&heading=345&pitch=10',
    },
    {
      id: 'cab-rank-1',
      name: 'The cab rank, Canary Wharf, Earth -1',
      body: 'earth-1',
      at: { lon: 0.01965, lat: 51.504534 },
      near_m: 120,
      link: '#moglob?view=aerial&body=earth-1&lon=0.019606&lat=51.504641&range=15&heading=15&pitch=10',
    },
    // On Earth -1 (docs/multiverse-20261215.md section 0h): the body and lon of the placed scene's own body.
    { id: 'wizard-battle', name: 'The roofs of Bank East, Earth -1', body: placed('wizard-battle').body, at: placedAt(placed('wizard-battle')), near_m: 260, link: link('wizard-battle') },
    { id: 'stromboli', name: "Stromboli, Squibb's home of fire, Earth -1", body: placed('squibb-hearth').body, at: placedAt(placed('squibb-hearth')), near_m: 600, link: link('squibb-hearth') },
    ...titanStoryPlaces(),
  ].map((p) => Object.freeze(p)),
)
/**
 * Drift City's places (titan-places.json: Drift's 54 addresses, the four rooms among them) and Drift's destinations,
 * on Titan (IAU_2015:60600, longitude east). An address's `at` is its point on the sphere (Drift's local x, z through
 * the city's gnomonic map, titan-terrain.js); arrival within 40 m of the looked-at point (a destination: 3 km).
 */
function titanStoryPlaces() {
  const globe = titanGlobe(1)
  const ll = (x, z) => {
    const g = globe.geodetic(onSphere(x, z, 0))
    return { lon: Math.round(g.lon * 1e7) / 1e7, lat: Math.round(g.lat * 1e7) / 1e7 }
  }
  return [
    ...TITAN_PLACES.map((p) => ({ id: p.id, name: p.name, body: 'titan', at: ll(p.x, p.z), near_m: 40, link: '#titancity?place=' + p.id })),
    ...TITAN_DESTINATIONS.map((d) => ({ id: d.id, name: d.name, body: 'titan', at: { lon: d.lon, lat: d.lat }, near_m: 3000, link: '#titancity?place=' + d.id })),
  ]
}
/** Other names a story may use for a place (the placed scene's id). */
const ALIASES = Object.freeze({ whale: 'greenland-dock', 'fox-fight': 'ken-wood', 'squibb-hearth': 'stromboli' })
export const storyPlace = (id) => STORY_PLACES.find((p) => p.id === (ALIASES[id] ?? id)) ?? null

/** An event seen here sets this story variable true (a placed scene's id and event id). */
export const EVENT_VARS = Object.freeze({
  'whale.breach': 'saw_breach',
  'fox-fight.bout': 'saw_bout',
  'wizard-battle.clash': 'saw_clash',
  'squibb-hearth.wake': 'woke_squibb',
  // Drift City: a guided flight heard to its end (titan-city.js storyEvents)
  'tour.done': 'took_tour',
})
/** The events a story may start, by scene: Earth's placed scenes (placed-scenes.js) and Drift City's tours. */
const STORY_EVENTS = Object.freeze({
  ...Object.fromEntries(PLACED.map((p) => [p.id, (p.events ?? []).map((e) => e.id)])),
  tour: ['short', 'full'],
})
const BODIES = ['earth', 'earth-1', 'titan']

const TAG = /^\s*goose\.(place|body|event|time)\s*:\s*(\S+)\s*$/i
// Drift City's tags (drift-city/story: place, fly, time); other Drift tags (prop, hotspot, voice ...) are its page's
const DRIFT_TAG = /^\s*(place|fly|time)\s*:\s*(\S+)\s*$/i
const DRIFT_TIMES = ['day', 'dusk', 'dawn', 'night', 'snow']
const TOKEN = /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,79}$/

/**
 * The commands in a beat's lines ([{tags, text}] as the runner sends them): [{kind, ...}] in order. Tags of other
 * worlds and malformed values are left out, with a reason in `skipped`. A replay (after a restore) gives the same
 * commands: a place command is harmless again (the page does not travel to where the person already is), and the
 * DOM half leaves out events on a replay.
 */
export function beatCommands(lines) {
  const out = []
  const skipped = []
  for (const l of Array.isArray(lines) ? lines : []) {
    for (const raw of Array.isArray(l?.tags) ? l.tags : []) {
      const t = String(raw)
      const d = DRIFT_TAG.exec(t)
      if (d) {
        const kind = d[1].toLowerCase(),
          value = d[2]
        const p = kind !== 'time' ? storyPlace(value) : null
        if (p?.body === 'titan') out.push({ kind: 'place', id: p.id, link: p.link, body: p.body })
        else if (kind === 'time' && DRIFT_TIMES.includes(value.toLowerCase())) out.push({ kind: 'time', value: value.toLowerCase() })
        else skipped.push({ tag: t, why: 'no Drift City ' + (kind === 'time' ? 'time ' : 'place ') + value })
        continue
      }
      const m = TAG.exec(t)
      if (!m) {
        if (/^\s*goose\./i.test(t)) skipped.push({ tag: t, why: 'not a goose tag of one plain value' })
        continue
      }
      const kind = m[1].toLowerCase()
      const value = m[2]
      if (!TOKEN.test(value)) {
        skipped.push({ tag: t, why: 'the value is not a plain token' })
        continue
      }
      if (kind === 'place') {
        const p = storyPlace(value)
        if (p) out.push({ kind, id: p.id, link: p.link, body: p.body })
        else skipped.push({ tag: t, why: 'no place ' + value })
      } else if (kind === 'body') {
        if (BODIES.includes(value)) out.push({ kind, id: value })
        else skipped.push({ tag: t, why: BODIES.join(', ') })
      } else if (kind === 'event') {
        const [scene, event] = value.split('.')
        if (STORY_EVENTS[scene]?.includes(event)) out.push({ kind, scene, event })
        else skipped.push({ tag: t, why: 'no event ' + value + ' (<scene>.<event>: placed-scenes.js, tour.short, tour.full)' })
      } else out.push({ kind: 'time', value })
    }
  }
  return { commands: out, skipped }
}

/** The knot named by the beat's last `# scene:` tag, or null (the one the world may ask the story to re-enter). */
export function beatScene(lines) {
  let scene = null
  for (const l of Array.isArray(lines) ? lines : [])
    for (const t of Array.isArray(l?.tags) ? l.tags : []) {
      const m = /^\s*scene\s*:\s*(\S+)\s*$/i.exec(String(t))
      if (m) scene = m[1]
    }
  return scene
}

const R = 6371008.8
/** Mean radii (m) of the bodies whose places are not on Earth: Titan (IAU 2015, as titan-terrain.js TITAN_R). */
const RADII = Object.freeze({ titan: 2_575_000 })
const D2R = Math.PI / 180
/** Great-circle distance in metres between two lon, lat points (degrees) on a sphere of radius r (Earth's). */
export function distanceM(a, b, r = R) {
  const dlat = (b.lat - a.lat) * D2R
  const dlon = (b.lon - a.lon) * D2R
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(dlon / 2) ** 2
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * The story place the person is at: their view's body and looked-at point (get_view: globe.body, target lon, lat in
 * that body) within the place's near_m, and the eye no higher than max_range_m from it (a view from orbit is at no
 * place). Nearest first. null when none.
 */
export function placeAt(view, { max_range_m = 3000 } = {}) {
  const body = view?.globe?.body ?? null
  const t = view?.target
  if (!body || t?.lon == null || t?.lat == null) return null
  if ((view?.camera?.range ?? 0) > max_range_m) return null
  let best = null
  for (const p of STORY_PLACES) {
    if (p.body !== body) continue
    const d = distanceM(t, p.at, RADII[body])
    if (d <= p.near_m && (!best || d < best.d)) best = { id: p.id, d }
  }
  return best?.id ?? null
}

/**
 * The two-way link between the page's story variables and the story, with no echo. reads, writes: the registry
 * row's lists (the broker checks them again; this only avoids sending what it would refuse). store: the page's store
 * (story-vars.js). send(name, value): the SDK's setVariable.
 * fromStory(name, value): a variable-changed message; it goes into the store and is not sent back.
 * A store change of a name in writes goes to the story once (a removed boolean goes as false).
 */
export function createStoryLink({ reads, writes, store, send }) {
  const R = new Set(reads ?? [])
  const W = new Set(writes ?? [])
  const known = new Map() // name -> the value the story holds, as far as this page knows
  let quiet = false
  const off = store.on((name, value) => {
    if (quiet || !W.has(name)) return
    let v = value
    if (v === undefined) {
      if (typeof known.get(name) !== 'boolean') return
      v = false
    }
    if (known.get(name) === v) return
    known.set(name, v)
    send(name, v)
  })
  return {
    fromStory(name, value) {
      if (!R.has(name) || !VAR_NAME.test(String(name))) return false
      let v
      try {
        v = storyValue(value)
      } catch {
        return false
      }
      known.set(name, v)
      quiet = true
      try {
        store.set(name, v)
      } finally {
        quiet = false
      }
      return true
    },
    /** What the world found: set in the store (and so sent, if the row lets it write the name). */
    found(name, value) {
      store.set(name, value)
    },
    known: () => Object.fromEntries(known),
    dispose: off,
  }
}

/** The variables the story sends here (the registry row's variables.read; tests check that the two agree). */
export const GOOSE_READS = Object.freeze(['ready_for_wizards', 'earth1_righted', 'earth1_clear', 'earth1_calm', 'parkie_gate', 'saw_breach', 'saw_bout', 'saw_clash', 'woke_squibb', 'took_tour'])
/** The variables this world may write to the story (the row's variables.write): arrival, events seen, achievements. */
export const GOOSE_WRITES = Object.freeze(['goose_here', 'goose_body', ...GOOSE_READS])
/**
 * The achievements and gates kept between visits (the row's variables.keep): in foafos the shell keeps them (pod,
 * else its browser store); opened on its own the page keeps them in localStorage (engine/kept-vars.js). Not the
 * place or the body: a visit starts where its link says. docs/pod-achievements-20261216.md.
 */
export const GOOSE_KEEPS = Object.freeze([...GOOSE_READS])
