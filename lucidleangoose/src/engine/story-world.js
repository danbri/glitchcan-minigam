// Lucid Goose as the WORLD beside a FINK story (`# WORLD: goose place=<id>`): the pure half, no DOM. The story plays
// in the foafos story runner; this page shows what its tags say and writes back what happens here. The DOM half is
// src/fink-world.js (the finkgame SDK in the frame). Registry row: inklet/finkapp/apps/goose.jsonld.
// Model and lessons: the story-game-sync skill (model C) and docs/multiverse-20261215.md, section 0e.
//
//   story to world, per beat   # goose.place: <id>   travel (go_to with the place's link)
//                              # goose.body: earth | earth-1
//                              # goose.event: <scene>.<event>   start a placed scene's event now
//                              # goose.time: <time>  set_time (an ISO time, now, day, night)
//   story to world, on change  the row's variables.read go into the page's story variables (story-vars.js), which
//                              the gates (ready_for_wizards) and Earth -1's achievements (earth1_*) already follow
//   world to story             arrival (goose_here, goose_body), an event seen (saw_breach ...), and a variable of
//                              the row's variables.write changed here (a tool, a link) go back through the broker
//
// Nothing here is a privileged path: the shell checks vars:read, vars:write and story:steer on the world's node,
// and the broker checks every name against the row's lists.

import { PLACED, placedLink } from './placed-scenes.js'
import { VAR_NAME, storyValue } from './story-vars.js'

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
      link: '#moglob?view=aerial&lon=-0.01965&lat=51.504534&range=9&heading=300&pitch=14',
    },
    {
      id: 'cab-rank-1',
      name: 'The cab rank, Canary Wharf, Earth -1',
      body: 'earth-1',
      at: { lon: 0.01965, lat: 51.504534 },
      near_m: 120,
      link: '#moglob?view=aerial&body=earth-1&lon=0.01965&lat=51.504534&range=9&heading=60&pitch=14',
    },
    { id: 'wizard-battle', name: 'The roofs of Bank East', body: 'earth', at: placed('wizard-battle').anchor, near_m: 260, link: link('wizard-battle') },
    { id: 'stromboli', name: "Stromboli, Squibb's home of fire", body: 'earth', at: placed('squibb-hearth').anchor, near_m: 600, link: link('squibb-hearth') },
  ].map((p) => Object.freeze(p)),
)
/** Other names a story may use for a place (the placed scene's id). */
const ALIASES = Object.freeze({ whale: 'greenland-dock', 'fox-fight': 'ken-wood', 'squibb-hearth': 'stromboli' })
export const storyPlace = (id) => STORY_PLACES.find((p) => p.id === (ALIASES[id] ?? id)) ?? null

/** An event seen here sets this story variable true (a placed scene's id and event id). */
export const EVENT_VARS = Object.freeze({
  'whale.breach': 'saw_breach',
  'fox-fight.bout': 'saw_bout',
  'wizard-battle.clash': 'saw_clash',
  'squibb-hearth.wake': 'woke_squibb',
})

const TAG = /^\s*goose\.(place|body|event|time)\s*:\s*(\S+)\s*$/i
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
        if (value === 'earth' || value === 'earth-1') out.push({ kind, id: value })
        else skipped.push({ tag: t, why: 'earth or earth-1' })
      } else if (kind === 'event') {
        const [scene, event] = value.split('.')
        const p = placed(scene)
        if (p && (p.events ?? []).some((e) => e.id === event)) out.push({ kind, scene, event })
        else skipped.push({ tag: t, why: 'no event ' + value + ' (<scene>.<event>, placed-scenes.js)' })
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
const D2R = Math.PI / 180
/** Great-circle distance in metres between two lon, lat points (degrees). */
export function distanceM(a, b) {
  const dlat = (b.lat - a.lat) * D2R
  const dlon = (b.lon - a.lon) * D2R
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(dlon / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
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
    const d = distanceM(t, p.at)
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
export const GOOSE_READS = Object.freeze(['ready_for_wizards', 'earth1_righted', 'earth1_clear', 'earth1_calm', 'saw_breach', 'saw_bout', 'saw_clash', 'woke_squibb'])
/** The variables this world may write to the story (the row's variables.write): arrival, events seen, achievements. */
export const GOOSE_WRITES = Object.freeze(['goose_here', 'goose_body', ...GOOSE_READS])
