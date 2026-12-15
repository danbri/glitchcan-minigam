// The `drift` world protocol on Lucid Goose's #titancity: the rules, with no DOM (Node tests:
// tests/drift-world.test.js). A Drift story (drift-city/story/*.fink.js, `# WORLD: drift`) plays in the foafos
// story runner; this is what Drift City's own page did with the tags of each beat (drift-city/src/tales.js
// taleTags, worldBeat, worldVar, taleSync, taleFound), as state and commands that src/fink-world.js carries out on
// the city. The protocol is the registry row inklet/finkapp/apps/drift.jsonld: want_time and want_weather in;
// here, hour and snowing out; the clues of `# hotspot:` tags read (a found one is not offered again) and written
// (then the story re-enters the reader's scene, story:steer); the tags `# scene:`, `# prop:`, `# place:`,
// `# time:`, `# weather:`, `# hotspot:`, `# live`, `# voice:`, `# speech:`, `# fly:`, `# restart`, `# morse:` (the
// masts key the story's message, engine/morse.js). The runner does `# FINK:` and `# LINKREL:` itself; `# title:` and
// `# mood:` are the runner's and the speech's.
import PLACES from '../worlds/titan-places.json' with { type: 'json' }
import { ROOM_WALLS, roomClamp } from '../worlds/titan-props.js'

/** Drift's addresses by id (titan-places.json: Drift's src/places.json and the four rooms). */
export const DRIFT_PLACES = new Map(PLACES.map((p) => [p.id, p]))
/** Drift's hours (taleSync: hour = day, dusk, night or snow) from #titancity's looks. */
export const HOUR_OF_LOOK = Object.freeze({ day: 'day', dusk: 'dusk', dawn: 'dusk', night: 'night', snow: 'snow' })
/** The variables the registry row lets the world write besides the clues. */
export const DRIFT_OUT = Object.freeze(['here', 'hour', 'snowing'])
const SKIP = new Set(['FINK', 'LINKREL', 'title', 'mood', 'WORLD', 'APP'])

/** Split a tag into key and value as Drift does (`k: v`, a bare `k`). */
export function tagKV(tag) {
  const t = String(tag)
  const i = t.indexOf(':')
  return i < 0 ? [t.trim(), ''] : [t.slice(0, i).trim(), t.slice(i + 1).trim()]
}

/**
 * The story's side of the city: scene, place, props, clues, live, the story's variables as last seen. beat(lines,
 * meta) applies Drift's taleTags to each line's tags and returns the commands for the page: { kind: 'place', id },
 * { kind: 'time', value }, { kind: 'weather', value }, { kind: 'fly', id }, { kind: 'voice', who, text },
 * { kind: 'speech', src, text }, { kind: 'props' } (the props changed). A replay (after a restore) rebuilds places
 * and props, not voices (worldBeat). Unknown or skipped tags go to `skipped`.
 */
export function createDriftStory() {
  const S = { scene: null, place: null, props: [], hot: [], live: false, vars: {}, here: '', skipped: [], beats: 0, base: null, morse: null }
  function beat(lines, meta = {}) {
    const replay = !!meta.replay
    if (meta.base) S.base = meta.base
    S.beats++
    const out = []
    let propsChanged = false
    for (const l of Array.isArray(lines) ? lines : []) {
      let tags = (l && Array.isArray(l.tags) ? l.tags : []).map(String)
      if (replay) tags = tags.filter((t) => !/^\s*(voice|speech)\s*(:|$)/i.test(t))
      const text = String(l?.text ?? '')
      for (const tag of tags) {
        const [k, v] = tagKV(tag)
        if (k === 'scene') {
          S.scene = v
          S.hot = []
          S.live = false
          S.props = S.props.filter((p) => !p.clue)
          propsChanged = true
        } else if (k === 'prop') {
          if (S.place && DRIFT_PLACES.has(S.place)) S.props.push({ value: v, place: S.place, clue: null })
          propsChanged = true
        } else if (k === 'live') S.live = true
        else if (k === 'voice') out.push({ kind: 'voice', who: v, text })
        else if (k === 'place') {
          // a new place clears the last place's props; staying put keeps them (taleGo)
          if (S.place !== v) S.props = []
          S.place = v
          propsChanged = true
          out.push({ kind: 'place', id: v })
        } else if (k === 'time') out.push({ kind: 'time', value: v })
        else if (k === 'weather') out.push({ kind: 'weather', value: v })
        else if (k === 'hotspot') {
          const f = v.split('@').map((x) => x.trim())
          if (f.length >= 4 && S.vars[f[0]] !== true) {
            const h = { v: f[0], label: f[1], bearingDeg: +f[2], elevDeg: +f[3], place: S.place }
            // a room's walls may move the thing nearer: the glint points at where it lies (taleTags)
            const pl = DRIFT_PLACES.get(S.place)
            if (pl?.room && ROOM_WALLS[pl.room]) {
              const dist = Math.min(14, Math.max(1.4, 1.7 / Math.tan(Math.max((-h.elevDeg * Math.PI) / 180, 0.05))))
              const b = (h.bearingDeg * Math.PI) / 180
              const [lx, lz] = roomClamp(ROOM_WALLS[pl.room], Math.cos(b) * dist, Math.sin(b) * dist, 0.6)
              h.bearingDeg = (Math.atan2(lz, lx) * 180) / Math.PI
              h.elevDeg = (Math.atan2(-1.65, Math.hypot(lx, lz)) * 180) / Math.PI
            }
            S.hot.push(h)
            if (S.place) S.props.push({ hot: h, place: S.place, clue: f[0] })
            propsChanged = true
          }
        } else if (k === 'fly') out.push({ kind: 'fly', id: v })
        else if (k === 'morse') {
          // Drift's MORSE.override: the masts and the radio key the story's message; empty brings back the city's
          S.morse = v ? v.toUpperCase() : null
          out.push({ kind: 'morse', value: S.morse })
        }
        else if (k === 'speech') out.push({ kind: 'speech', src: v, text })
        else if (k === 'restart') {
          S.scene = null
          S.place = null
          S.props = []
          S.hot = []
          propsChanged = true
        } else if (k) S.skipped.push(SKIP.has(k) ? k : k + ' (unknown)')
      }
    }
    if (propsChanged) out.push({ kind: 'props' })
    return out
  }
  /** A story variable seen (onInit, onVariableChanged): want_time and want_weather become commands. */
  function variable(name, value) {
    S.vars[name] = value
    if (name === 'want_time') return { kind: 'time', value }
    if (name === 'want_weather') return { kind: 'weather', value }
    // a clue the story already has is not offered again
    if (value === true && S.hot.some((h) => h.v === name)) {
      S.hot = S.hot.filter((h) => h.v !== name)
      S.props = S.props.filter((p) => p.clue !== name)
      return { kind: 'props' }
    }
    return null
  }
  /** A clue found in the city (taleFound): its variable to set, and the scene to re-enter. */
  function found(name) {
    const h = S.hot.find((x) => x.v === name)
    if (!h) return null
    S.vars[name] = true
    S.hot = S.hot.filter((x) => x !== h)
    S.props = S.props.filter((p) => p.clue !== name)
    return { set: name, reenter: S.scene, label: h.label }
  }
  return { state: S, beat, variable, found }
}

/**
 * Drift's `here` (taleSync): the place nearest the eye within 60 m, counting half the height difference; '' when
 * none. eye: Drift's local { x, y, z } (y the height above the sphere). Rooms count at their door.
 */
export function hereOf(eye) {
  let best = 60,
    here = ''
  for (const p of DRIFT_PLACES.values()) {
    const d = Math.hypot(p.x - eye.x, p.z - eye.z) + Math.abs(p.y - eye.y) * 0.5
    if (d < best) {
      best = d
      here = p.id
    }
  }
  return here
}

/** A clue's direction in Drift's local axes (x, up, z) from its place's heading (taleHotspots). */
export function hotDir(h, yaw) {
  const a = yaw + (h.bearingDeg * Math.PI) / 180,
    e = (h.elevDeg * Math.PI) / 180
  return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]
}

/**
 * Drift's hotspot finding (taleHotspots): the clue whose direction from its place is nearest the view direction f
 * (Drift's local axes); found when within 0.12 rad for 0.8 s, its glint shown under 0.6 rad. yawOf(place id) gives
 * the place's heading. Returns { h, angle, dir } of the nearest, or null.
 */
export function nearestHot(hot, f, yawOf) {
  let best = null,
    bestA = 9,
    bestD = null
  for (const h of hot) {
    const dv = hotDir(h, yawOf(h.place))
    const a = Math.acos(Math.max(-1, Math.min(1, dv[0] * f[0] + dv[1] * f[1] + dv[2] * f[2])))
    if (a < bestA) {
      bestA = a
      best = h
      bestD = dv
    }
  }
  return best ? { h: best, angle: bestA, dir: bestD } : null
}

/** The dwell rule: feed it the nearest clue each step; it returns the clue when found (0.12 rad, 0.8 s). */
export function createDwell() {
  let on = null,
    t = 0
  return (near, dt) => {
    if (!near || near.angle >= 0.12) {
      t = 0
      return null
    }
    if (on !== near.h) (on = near.h), (t = 0)
    t += dt
    if (t > 0.8) {
      t = 0
      return near.h
    }
    return null
  }
}
